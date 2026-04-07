import express, { Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import pool, { initDB } from './db';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });
const PORT = Number(process.env.PORT) || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'stroyin-dev-secret-key';

app.use(express.json());

// Serve client in production
const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));

// --- Auth ---

interface AuthRequest extends Request {
  userId?: number;
  userRole?: string;
}

function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { res.status(401).json({ error: 'Требуется авторизация' }); return; }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { id: number };
    req.userId = payload.id;
    pool.query('SELECT role FROM users WHERE id = $1', [payload.id]).then(r => {
      if (r.rows[0]) req.userRole = r.rows[0].role;
      next();
    }).catch(() => next());
  } catch {
    res.status(401).json({ error: 'Недействительный токен' });
  }
}

// --- Auth routes ---

app.post('/api/auth/signup', async (req, res) => {
  const { phone, password, name, role, companyName } = req.body;
  if (!phone || !password || !name) { res.status(400).json({ error: 'phone, password, name обязательны' }); return; }
  if (!/^\+7\d{10}$/.test(phone)) { res.status(400).json({ error: 'Формат телефона: +7XXXXXXXXXX' }); return; }
  if (password.length < 6) { res.status(400).json({ error: 'Пароль минимум 6 символов' }); return; }

  const userRole = role === 'supplier' ? 'supplier' : 'buyer';
  if (userRole === 'supplier' && !companyName) { res.status(400).json({ error: 'companyName обязательно' }); return; }

  const existing = await pool.query('SELECT id FROM users WHERE phone = $1', [phone]);
  if (existing.rows.length > 0) { res.status(409).json({ error: 'Пользователь с таким номером уже существует' }); return; }

  const hash = bcrypt.hashSync(password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userRes = await client.query('INSERT INTO users (phone, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id', [phone, hash, name, userRole]);
    const userId = userRes.rows[0].id;
    if (userRole === 'supplier') {
      await client.query('INSERT INTO suppliers (user_id, company_name) VALUES ($1, $2)', [userId, companyName]);
    }
    await client.query('COMMIT');
    const token = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: userId, phone, name, role: userRole } });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'server error' });
  } finally { client.release(); }
});

app.post('/api/auth/login', async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) { res.status(400).json({ error: 'phone и password обязательны' }); return; }
  const r = await pool.query('SELECT * FROM users WHERE phone = $1', [phone]);
  const user = r.rows[0];
  if (!user || !bcrypt.compareSync(password, user.password_hash)) { res.status(401).json({ error: 'Неверный номер или пароль' }); return; }
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, user: { id: user.id, phone: user.phone, name: user.name, role: user.role } });
});

app.get('/api/auth/me', auth, async (req: AuthRequest, res) => {
  const r = await pool.query('SELECT id, phone, name, role FROM users WHERE id = $1', [req.userId]);
  if (!r.rows[0]) { res.status(404).json({ error: 'user not found' }); return; }
  res.json(r.rows[0]);
});

// --- Socket.IO ---

io.on('connection', (socket) => {
  socket.on('join_offer', (offerId: number) => { socket.join(`offer:${offerId}`); });
  socket.on('send_message', async ({ offerId, sender, text }: { offerId: number; sender: string; text: string }) => {
    await pool.query('INSERT INTO messages (offer_id, sender, text) VALUES ($1, $2, $3)', [offerId, sender, text]);
    const r = await pool.query('SELECT * FROM messages WHERE offer_id = $1 ORDER BY id DESC LIMIT 1', [offerId]);
    io.to(`offer:${offerId}`).emit('new_message', r.rows[0]);
  });
});

// --- Helper ---

async function expireUnpaidOrders() {
  await pool.query(`UPDATE orders SET status = 'cancelled' WHERE status = 'selected' AND selected_at IS NOT NULL AND selected_at + interval '24 hours' < NOW()`);
}

// ==================== BUYER ROUTES ====================

app.post('/api/orders', auth, async (req: AuthRequest, res) => {
  const { materials } = req.body;
  if (!Array.isArray(materials) || materials.length === 0) { res.status(400).json({ error: 'materials array is required' }); return; }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const orderRes = await client.query('INSERT INTO orders (user_id) VALUES ($1) RETURNING id', [req.userId]);
    const orderId = orderRes.rows[0].id;
    for (const name of materials) await client.query('INSERT INTO order_items (order_id, material_name) VALUES ($1, $2)', [orderId, String(name)]);
    await client.query('COMMIT');
    io.emit('new_order', { orderId });
    res.status(201).json({ id: orderId });
  } catch { await client.query('ROLLBACK'); res.status(500).json({ error: 'server error' }); }
  finally { client.release(); }
});

app.get('/api/orders', auth, async (req: AuthRequest, res) => {
  await expireUnpaidOrders();
  const orders = await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC', [req.userId]);
  const result = [];
  for (const order of orders.rows) {
    const items = await pool.query('SELECT material_name FROM order_items WHERE order_id = $1', [order.id]);
    let supplier_name = null;
    if (order.selected_offer_id) {
      const s = await pool.query('SELECT s.company_name as name FROM offers o JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = $1', [order.selected_offer_id]);
      if (s.rows[0]) supplier_name = s.rows[0].name;
    }
    result.push({ ...order, materials: items.rows.map(i => i.material_name), supplier_name });
  }
  res.json(result);
});

app.get('/api/orders/:id', auth, async (req: AuthRequest, res) => {
  const r = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!r.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  const items = await pool.query('SELECT material_name FROM order_items WHERE order_id = $1', [r.rows[0].id]);
  res.json({ ...r.rows[0], materials: items.rows.map(i => i.material_name) });
});

app.get('/api/orders/:id/offers', auth, async (req: AuthRequest, res) => {
  const order = await pool.query('SELECT id FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!order.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  const offers = await pool.query(`SELECT o.id, o.total_price, o.created_at, s.company_name as supplier_name FROM offers o JOIN suppliers s ON s.id = o.supplier_id WHERE o.order_id = $1 ORDER BY o.total_price ASC`, [req.params.id]);
  const result = [];
  for (const o of offers.rows) {
    const items = await pool.query('SELECT material_name, price FROM offer_items WHERE offer_id = $1', [o.id]);
    result.push({ ...o, items: items.rows });
  }
  res.json(result);
});

app.get('/api/offers/:id', auth, async (req: AuthRequest, res) => {
  const r = await pool.query('SELECT o.id, o.order_id, o.total_price, o.created_at, s.company_name as supplier_name FROM offers o JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = $1', [req.params.id]);
  if (!r.rows[0]) { res.status(404).json({ error: 'offer not found' }); return; }
  const items = await pool.query('SELECT material_name, price FROM offer_items WHERE offer_id = $1', [r.rows[0].id]);
  res.json({ ...r.rows[0], items: items.rows });
});

app.get('/api/offers/:id/messages', auth, async (_req: AuthRequest, res) => {
  const r = await pool.query('SELECT * FROM messages WHERE offer_id = $1 ORDER BY id ASC', [_req.params.id]);
  res.json(r.rows);
});

app.post('/api/orders/:id/cancel', auth, async (req: AuthRequest, res) => {
  const r = await pool.query('SELECT id, status FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!r.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  if (r.rows[0].status !== 'pending' && r.rows[0].status !== 'selected') { res.status(400).json({ error: 'Нельзя отменить' }); return; }
  await pool.query("UPDATE orders SET status = 'cancelled' WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/orders/:id/select', auth, async (req: AuthRequest, res) => {
  const { offerId } = req.body;
  if (!offerId) { res.status(400).json({ error: 'offerId is required' }); return; }
  const order = await pool.query('SELECT id FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!order.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  await pool.query("UPDATE orders SET selected_offer_id = $1, status = 'selected', selected_at = NOW() WHERE id = $2", [offerId, req.params.id]);
  io.emit('order_status_changed', { orderId: Number(req.params.id), status: 'selected', offerId });
  res.json({ ok: true });
});

app.post('/api/orders/:id/pay', auth, async (req: AuthRequest, res) => {
  const order = await pool.query('SELECT id FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!order.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  await pool.query("UPDATE orders SET status = 'paid', paid_at = NOW() WHERE id = $1", [req.params.id]);
  io.emit('order_status_changed', { orderId: Number(req.params.id), status: 'paid' });
  res.json({ ok: true });
});

app.get('/api/orders/:id/status', auth, async (req: AuthRequest, res) => {
  const r = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (!r.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  const order = r.rows[0];
  let eta_minutes: number | null = null;
  if (order.paid_at) {
    const elapsed = (Date.now() - new Date(order.paid_at).getTime()) / 60000;
    eta_minutes = Math.max(0, Math.round(40 - elapsed));
  }
  let offer = null;
  if (order.selected_offer_id) {
    const s = await pool.query('SELECT o.id, o.total_price, s.company_name as supplier_name FROM offers o JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = $1', [order.selected_offer_id]);
    offer = s.rows[0] || null;
  }
  res.json({ id: order.id, status: order.status, paid_at: order.paid_at, eta_minutes, offer });
});

app.post('/api/orders/:id/complete', auth, async (req: AuthRequest, res) => {
  const r = await pool.query("SELECT id FROM orders WHERE id = $1 AND user_id = $2 AND status = 'delivered'", [req.params.id, req.userId]);
  if (!r.rows[0]) { res.status(400).json({ error: 'Заказ не найден или не доставлен' }); return; }
  await pool.query("UPDATE orders SET status = 'completed' WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/orders/:id/review', auth, async (req: AuthRequest, res) => {
  const r = await pool.query("SELECT * FROM orders WHERE id = $1 AND user_id = $2 AND status = 'completed'", [req.params.id, req.userId]);
  if (!r.rows[0]) { res.status(400).json({ error: 'Заказ не найден или не завершён' }); return; }
  const order = r.rows[0];
  if (!order.selected_offer_id) { res.status(400).json({ error: 'Нет поставщика' }); return; }
  const existing = await pool.query('SELECT id FROM reviews WHERE order_id = $1', [order.id]);
  if (existing.rows.length > 0) { res.status(409).json({ error: 'Отзыв уже оставлен' }); return; }
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) { res.status(400).json({ error: 'rating 1-5' }); return; }
  const offer = await pool.query('SELECT supplier_id FROM offers WHERE id = $1', [order.selected_offer_id]);
  await pool.query('INSERT INTO reviews (order_id, supplier_id, user_id, rating, comment) VALUES ($1, $2, $3, $4, $5)', [order.id, offer.rows[0].supplier_id, req.userId, rating, comment || null]);
  res.status(201).json({ ok: true });
});

app.get('/api/suppliers/:id/rating', async (_req, res) => {
  const r = await pool.query('SELECT COUNT(*) as count, ROUND(AVG(rating), 1) as avg_rating FROM reviews WHERE supplier_id = $1', [_req.params.id]);
  res.json({ rating: r.rows[0].avg_rating || 0, count: Number(r.rows[0].count) });
});

// ==================== SUPPLIER ROUTES ====================

app.get('/api/supplier/orders', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const orders = await pool.query(`SELECT o.*, u.name as buyer_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'pending' AND o.id NOT IN (SELECT order_id FROM offers WHERE supplier_id = $1) ORDER BY o.id DESC`, [sup.rows[0].id]);
  const result = [];
  for (const o of orders.rows) {
    const items = await pool.query('SELECT material_name FROM order_items WHERE order_id = $1', [o.id]);
    result.push({ ...o, materials: items.rows.map(i => i.material_name) });
  }
  res.json(result);
});

app.get('/api/supplier/my-offers', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const offers = await pool.query(`SELECT off.id as offer_id, off.total_price, off.order_id, ord.status as order_status, ord.selected_offer_id FROM offers off JOIN orders ord ON ord.id = off.order_id WHERE off.supplier_id = $1 ORDER BY off.id DESC`, [sup.rows[0].id]);
  const result = [];
  for (const o of offers.rows) {
    const items = await pool.query('SELECT material_name FROM order_items WHERE order_id = $1', [o.order_id]);
    result.push({ ...o, materials: items.rows.map(i => i.material_name), is_selected: o.selected_offer_id === o.offer_id });
  }
  res.json(result);
});

app.post('/api/supplier/offers', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const { orderId, items } = req.body;
  if (!orderId || !Array.isArray(items) || items.length === 0) { res.status(400).json({ error: 'orderId and items[] required' }); return; }
  const order = await pool.query("SELECT id FROM orders WHERE id = $1 AND status = 'pending'", [orderId]);
  if (!order.rows[0]) { res.status(404).json({ error: 'order not found or not pending' }); return; }
  const existing = await pool.query('SELECT id FROM offers WHERE order_id = $1 AND supplier_id = $2', [orderId, sup.rows[0].id]);
  if (existing.rows.length > 0) { res.status(409).json({ error: 'already offered' }); return; }
  const totalPrice = items.reduce((s: number, i: any) => s + Number(i.price), 0);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const offerRes = await client.query('INSERT INTO offers (order_id, supplier_id, total_price) VALUES ($1, $2, $3) RETURNING id', [orderId, sup.rows[0].id, totalPrice]);
    const offerId = offerRes.rows[0].id;
    for (const item of items) await client.query('INSERT INTO offer_items (offer_id, material_name, price) VALUES ($1, $2, $3)', [offerId, item.material_name, Number(item.price)]);
    await client.query('COMMIT');
    io.emit('new_offer', { orderId, offerId });
    res.status(201).json({ id: offerId });
  } catch { await client.query('ROLLBACK'); res.status(500).json({ error: 'server error' }); }
  finally { client.release(); }
});

app.put('/api/supplier/offers/:id', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const offer = await pool.query('SELECT * FROM offers WHERE id = $1 AND supplier_id = $2', [req.params.id, sup.rows[0].id]);
  if (!offer.rows[0]) { res.status(404).json({ error: 'offer not found' }); return; }
  const order = await pool.query('SELECT status FROM orders WHERE id = $1', [offer.rows[0].order_id]);
  if (order.rows[0].status !== 'pending') { res.status(400).json({ error: 'Нельзя изменить' }); return; }
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) { res.status(400).json({ error: 'items[] required' }); return; }
  const totalPrice = items.reduce((s: number, i: any) => s + Number(i.price), 0);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM offer_items WHERE offer_id = $1', [offer.rows[0].id]);
    await client.query('UPDATE offers SET total_price = $1 WHERE id = $2', [totalPrice, offer.rows[0].id]);
    for (const item of items) await client.query('INSERT INTO offer_items (offer_id, material_name, price) VALUES ($1, $2, $3)', [offer.rows[0].id, item.material_name, Number(item.price)]);
    await client.query('COMMIT');
    io.emit('new_offer', { orderId: offer.rows[0].order_id, offerId: offer.rows[0].id });
    res.json({ ok: true });
  } catch { await client.query('ROLLBACK'); res.status(500).json({ error: 'server error' }); }
  finally { client.release(); }
});

app.delete('/api/supplier/offers/:id', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const offer = await pool.query('SELECT * FROM offers WHERE id = $1 AND supplier_id = $2', [req.params.id, sup.rows[0].id]);
  if (!offer.rows[0]) { res.status(404).json({ error: 'offer not found' }); return; }
  const order = await pool.query('SELECT status FROM orders WHERE id = $1', [offer.rows[0].order_id]);
  if (order.rows[0].status !== 'pending') { res.status(400).json({ error: 'Нельзя отозвать' }); return; }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM offer_items WHERE offer_id = $1', [offer.rows[0].id]);
    await client.query('DELETE FROM messages WHERE offer_id = $1', [offer.rows[0].id]);
    await client.query('DELETE FROM offers WHERE id = $1', [offer.rows[0].id]);
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch { await client.query('ROLLBACK'); res.status(500).json({ error: 'server error' }); }
  finally { client.release(); }
});

app.get('/api/supplier/orders/:id', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const r = await pool.query('SELECT o.*, u.name as buyer_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = $1', [req.params.id]);
  if (!r.rows[0]) { res.status(404).json({ error: 'order not found' }); return; }
  const items = await pool.query('SELECT material_name FROM order_items WHERE order_id = $1', [r.rows[0].id]);
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  let myOfferId = null;
  if (sup.rows[0]) {
    const myOffer = await pool.query('SELECT id FROM offers WHERE order_id = $1 AND supplier_id = $2', [r.rows[0].id, sup.rows[0].id]);
    myOfferId = myOffer.rows[0]?.id || null;
  }
  res.json({ ...r.rows[0], materials: items.rows.map(i => i.material_name), my_offer_id: myOfferId });
});

app.post('/api/supplier/orders/:id/start-delivery', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const order = await pool.query(`SELECT o.id FROM orders o JOIN offers off ON off.id = o.selected_offer_id WHERE o.id = $1 AND off.supplier_id = $2 AND o.status = 'paid'`, [req.params.id, sup.rows[0].id]);
  if (!order.rows[0]) { res.status(400).json({ error: 'Заказ не найден или не оплачен' }); return; }
  await pool.query("UPDATE orders SET status = 'delivering' WHERE id = $1", [req.params.id]);
  io.emit('order_status_changed', { orderId: Number(req.params.id), status: 'delivering' });
  res.json({ ok: true });
});

app.post('/api/supplier/orders/:id/delivered', auth, async (req: AuthRequest, res) => {
  if (req.userRole !== 'supplier') { res.status(403).json({ error: 'forbidden' }); return; }
  const sup = await pool.query('SELECT id FROM suppliers WHERE user_id = $1', [req.userId]);
  if (!sup.rows[0]) { res.status(404).json({ error: 'supplier not found' }); return; }
  const order = await pool.query(`SELECT o.id FROM orders o JOIN offers off ON off.id = o.selected_offer_id WHERE o.id = $1 AND off.supplier_id = $2 AND o.status = 'delivering'`, [req.params.id, sup.rows[0].id]);
  if (!order.rows[0]) { res.status(400).json({ error: 'Заказ не в доставке' }); return; }
  await pool.query("UPDATE orders SET status = 'delivered' WHERE id = $1", [req.params.id]);
  io.emit('order_status_changed', { orderId: Number(req.params.id), status: 'delivered' });
  res.json({ ok: true });
});

// SPA fallback — serve index.html for all non-API routes
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

// --- Start ---

initDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to init DB:', err);
  process.exit(1);
});
