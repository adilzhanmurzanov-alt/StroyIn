import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { Button } from '../components/Button';
import { Chat } from '../components/Chat';

interface OrderDetail {
  id: number;
  materials: string[];
  buyer_name: string;
  status: string;
  my_offer_id: number | null;
}

export function SupplierOrderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch(`/api/supplier/orders/${id}`)
      .then(r => r.json())
      .then(setOrder)
      .catch(() => {});
  }, [id]);

  const handleSubmitOffer = async () => {
    if (!order) return;
    const items = order.materials.map(m => ({
      material_name: m,
      price: Number(prices[m]) || 0,
    }));
    if (items.some(i => i.price <= 0)) return;

    setSubmitting(true);
    const res = await apiFetch('/api/supplier/offers', {
      method: 'POST',
      body: JSON.stringify({ orderId: order.id, items }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrder(prev => prev ? { ...prev, my_offer_id: data.id } : prev);
    }
    setSubmitting(false);
  };

  if (!order) {
    return (
      <div className="app-shell" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
      }}>
        <p style={{ color: 'var(--text-secondary)' }}>Загрузка...</p>
      </div>
    );
  }

  const formatPrice = (n: number) => n.toLocaleString('ru-RU') + ' тг';
  const total = order.materials.reduce((s, m) => s + (Number(prices[m]) || 0), 0);

  return (
    <div className="app-shell" style={{
      display: 'flex', flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      <div style={{
        position: 'absolute', top: '-15%', left: '-10%', width: '130%', height: '50%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.35) 0%, rgba(80, 180, 30, 0.15) 40%, transparent 65%)',
        pointerEvents: 'none', zIndex: 0, filter: 'blur(50px)',
      }} />

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        padding: '60px 24px 40px', position: 'relative', zIndex: 1, overflowY: 'auto',
      }}>
        <button
          onClick={() => navigate('/supplier')}
          style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            fontSize: '16px', cursor: 'pointer', alignSelf: 'flex-start',
            marginBottom: '16px', fontFamily: 'inherit',
          }}
        >
          ← Назад
        </button>

        {/* Order card */}
        <div style={{
          padding: '20px', borderRadius: 'var(--radius-lg)',
          background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
          marginBottom: '16px',
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
            {order.my_offer_id ? `Заявка #${order.id}` : 'Новая заявка!'}
          </h2>
          {order.materials.map((m, i) => (
            <p key={i} style={{ fontSize: '15px', padding: '2px 0' }}>— {m}</p>
          ))}
        </div>

        {/* Price form or chat */}
        {!order.my_offer_id ? (
          <div style={{
            padding: '20px', borderRadius: 'var(--radius-lg)',
            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
            marginBottom: '16px',
          }}>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Предложите цену</p>
            {order.materials.map((m, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ flex: 1, fontSize: '14px' }}>{m}</span>
                <input
                  type="number"
                  placeholder="Цена"
                  value={prices[m] || ''}
                  onChange={e => setPrices(p => ({ ...p, [m]: e.target.value }))}
                  style={{
                    width: '110px', padding: '10px', borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.05)',
                    color: 'var(--text)', fontSize: '14px', fontFamily: 'inherit', outline: 'none',
                    textAlign: 'right',
                  }}
                />
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>тг</span>
              </div>
            ))}
            {total > 0 && (
              <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '8px', textAlign: 'right' }}>
                Итого: {formatPrice(total)}
              </p>
            )}
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmitOffer}
              disabled={submitting || total <= 0}
              style={{ padding: '16px', fontSize: '16px', marginTop: '12px', borderRadius: 'var(--radius-lg)', opacity: total <= 0 ? 0.5 : 1 }}
            >
              {submitting ? 'Отправка...' : 'Отправить предложение'}
            </Button>
          </div>
        ) : (
          <>
            <Chat offerId={order.my_offer_id} />
            {order.status === 'pending' && (
              <button
                onClick={async () => {
                  if (!confirm('Отозвать предложение?')) return;
                  await apiFetch(`/api/supplier/offers/${order.my_offer_id}`, { method: 'DELETE' });
                  navigate('/supplier');
                }}
                style={{
                  background: 'none', border: 'none', color: 'rgba(255,107,107,0.7)',
                  fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
                  marginTop: '12px', alignSelf: 'center',
                }}
              >
                Отозвать предложение
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
