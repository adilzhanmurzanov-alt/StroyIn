import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { socket } from '../lib/socket';

interface OfferItem {
  material_name: string;
  price: number;
}

interface Offer {
  id: number;
  supplier_name: string;
  total_price: number;
  items: OfferItem[];
}

export function OffersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOffers = useCallback(() => {
    apiFetch(`/api/orders/${id}/offers`)
      .then(r => r.json())
      .then(data => { setOffers(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchOffers();
    const handler = (data: { orderId: number }) => {
      if (data.orderId === Number(id)) fetchOffers();
    };
    socket.on('new_offer', handler);
    return () => { socket.off('new_offer', handler); };
  }, [id, fetchOffers]);

  const formatPrice = (n: number) => n.toLocaleString('ru-RU') + ' тг';

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      <div style={{
        position: 'absolute',
        top: '-15%',
        left: '-10%',
        width: '130%',
        height: '50%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.35) 0%, rgba(80, 180, 30, 0.15) 40%, transparent 65%)',
        pointerEvents: 'none',
        zIndex: 0,
        filter: 'blur(50px)',
      }} />

      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        padding: '60px 24px 40px',
        position: 'relative',
        zIndex: 1,
        overflowY: 'auto',
      }}>
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '16px',
            cursor: 'pointer',
            alignSelf: 'flex-start',
            marginBottom: '16px',
            fontFamily: 'inherit',
          }}
        >
          ← Назад
        </button>

        <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px' }}>
          Отклики
        </h1>

        {loading && (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
            Загрузка...
          </p>
        )}

        {!loading && offers.length === 0 && (
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '16px' }}>
              Ожидаем откликов от поставщиков...
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '8px', opacity: 0.6 }}>
              Обычно это занимает несколько минут
            </p>
          </div>
        )}

        {/* Cancel button */}
        {!loading && (
          <button
            onClick={async () => {
              if (!confirm('Отменить заявку?')) return;
              await apiFetch(`/api/orders/${id}/cancel`, { method: 'POST' });
              navigate('/');
            }}
            style={{
              background: 'none', border: 'none', color: 'rgba(255,107,107,0.7)',
              fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
              marginTop: '24px', alignSelf: 'center',
            }}
          >
            Отменить заявку
          </button>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {offers.map(offer => (
            <div
              key={offer.id}
              style={{
                padding: '20px',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                backdropFilter: 'blur(var(--glass-blur))',
                WebkitBackdropFilter: 'blur(var(--glass-blur))',
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}>
                <h2 style={{ fontSize: '20px', fontWeight: 700 }}>
                  {offer.supplier_name}
                </h2>
                <button
                  onClick={() => navigate(`/offer/${offer.id}`)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--glass-bg)',
                    color: 'var(--accent)',
                    fontSize: '20px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  +
                </button>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Предлагаем вам
              </p>
              {offer.items.map((item, i) => (
                <p key={i} style={{ fontSize: '14px', padding: '2px 0' }}>
                  — {item.material_name}
                </p>
              ))}

              <p style={{
                fontSize: '18px',
                fontWeight: 600,
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: '1px solid var(--glass-border)',
              }}>
                {formatPrice(offer.total_price)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
