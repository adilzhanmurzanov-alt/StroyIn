import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { Button } from '../components/Button';
import { SupplierBottomNav } from '../components/SupplierBottomNav';

interface MyOffer {
  offer_id: number;
  order_id: number;
  total_price: number;
  order_status: string;
  materials: string[];
  is_selected: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидает выбора',
  selected: 'Выбран!',
  paid: 'Оплачен',
  delivering: 'В доставке',
  delivered: 'Доставлено',
  completed: 'Завершён',
};

export function SupplierMyOffersPage() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState<MyOffer[]>([]);

  useEffect(() => {
    apiFetch('/api/supplier/my-offers')
      .then(r => r.json())
      .then(setOffers)
      .catch(() => {});
  }, []);

  const formatPrice = (n: number) => n.toLocaleString('ru-RU') + ' тг';

  return (
    <div className="app-shell" style={{
      display: 'flex', flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      <div style={{
        position: 'absolute', top: '-20%', left: '-10%', width: '130%', height: '60%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.5) 0%, rgba(80, 180, 30, 0.25) 40%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0, filter: 'blur(50px)',
      }} />

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        padding: '60px 24px 120px', position: 'relative', zIndex: 1, overflowY: 'auto',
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

        <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '20px' }}>Мои заявки</h1>

        {offers.length === 0 && (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
            Вы ещё не откликались на заявки
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {offers.map(offer => (
            <div key={offer.offer_id} style={{
              padding: '16px', borderRadius: 'var(--radius-lg)',
              background: 'var(--glass-bg)',
              border: offer.is_selected ? '1px solid var(--accent)' : '1px solid var(--glass-border)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '15px', fontWeight: 600 }}>Заявка #{offer.order_id}</span>
                <span style={{
                  fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px',
                  background: offer.is_selected ? 'rgba(168,224,108,0.15)' : 'rgba(255,255,255,0.06)',
                  color: offer.is_selected ? 'var(--accent)' : 'var(--text-secondary)',
                }}>
                  {offer.is_selected ? STATUS_LABELS[offer.order_status] || 'Выбран' : 'Ожидает'}
                </span>
              </div>
              {offer.materials.map((m, i) => (
                <p key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>— {m}</p>
              ))}
              <p style={{ fontSize: '14px', fontWeight: 600, marginTop: '8px' }}>{formatPrice(offer.total_price)}</p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                <Button
                  variant="glass"
                  fullWidth
                  onClick={() => navigate(`/supplier/order/${offer.order_id}`)}
                  style={{ padding: '12px', fontSize: '14px' }}
                >
                  Открыть чат
                </Button>
                {offer.is_selected && offer.order_status === 'paid' && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={async () => {
                      await apiFetch(`/api/supplier/orders/${offer.order_id}/start-delivery`, { method: 'POST' });
                      setOffers(prev => prev.map(o => o.offer_id === offer.offer_id ? { ...o, order_status: 'delivering' } : o));
                    }}
                    style={{ padding: '12px', fontSize: '14px' }}
                  >
                    Начать доставку
                  </Button>
                )}
                {offer.is_selected && offer.order_status === 'delivering' && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={async () => {
                      await apiFetch(`/api/supplier/orders/${offer.order_id}/delivered`, { method: 'POST' });
                      setOffers(prev => prev.map(o => o.offer_id === offer.offer_id ? { ...o, order_status: 'delivered' } : o));
                    }}
                    style={{ padding: '12px', fontSize: '14px' }}
                  >
                    Доставлено
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <SupplierBottomNav />
    </div>
  );
}
