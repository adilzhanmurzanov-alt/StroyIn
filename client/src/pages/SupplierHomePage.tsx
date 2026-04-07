import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { socket } from '../lib/socket';
import { Button } from '../components/Button';
import { SupplierBottomNav } from '../components/SupplierBottomNav';

interface Order {
  id: number;
  materials: string[];
  buyer_name: string;
  created_at: string;
}

export function SupplierHomePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  const fetchOrders = useCallback(() => {
    apiFetch('/api/supplier/orders')
      .then(r => r.json())
      .then(setOrders)
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchOrders();
    socket.on('new_order', fetchOrders);
    return () => { socket.off('new_order', fetchOrders); };
  }, [fetchOrders]);

  const newest = orders[0];
  const rest = orders.slice(1);

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      <div style={{
        position: 'absolute', top: '-20%', left: '-10%', width: '130%', height: '60%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.5) 0%, rgba(80, 180, 30, 0.25) 40%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0, filter: 'blur(50px)',
      }} />

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        padding: '50px 24px 120px', position: 'relative', zIndex: 1, overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>StroyIn</h1>
          <button onClick={logout} style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
          }}>
            {user?.name} • Выйти
          </button>
        </div>

        {/* Newest order highlight */}
        {newest && (
          <div style={{
            padding: '20px', borderRadius: 'var(--radius-lg)',
            background: 'var(--glass-bg)', border: '1px solid var(--accent)',
            backdropFilter: 'blur(var(--glass-blur))',
            marginBottom: '24px',
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px', color: 'var(--accent)' }}>
              Новая заявка!
            </h2>
            {newest.materials.map((m, i) => (
              <p key={i} style={{ fontSize: '15px', padding: '2px 0' }}>— {m}</p>
            ))}
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate(`/supplier/order/${newest.id}`)}
              style={{ padding: '16px', fontSize: '16px', marginTop: '16px', borderRadius: 'var(--radius-lg)' }}
            >
              Предложить цену
            </Button>
          </div>
        )}

        {/* Rest of orders */}
        {rest.length > 0 && (
          <>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
              Остальные заявки
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {rest.map(order => (
                <div
                  key={order.id}
                  onClick={() => navigate(`/supplier/order/${order.id}`)}
                  style={{
                    padding: '16px', borderRadius: 'var(--radius-lg)',
                    background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                    cursor: 'pointer',
                  }}
                >
                  <p style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Заявка #{order.id}</p>
                  {order.materials.map((m, i) => (
                    <p key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>— {m}</p>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}

        {orders.length === 0 && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Пока нет новых заявок</p>
          </div>
        )}
      </div>

      <SupplierBottomNav />
    </div>
  );
}
