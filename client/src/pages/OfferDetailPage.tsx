import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Chat } from '../components/Chat';
import { apiFetch } from '../lib/api';

interface OfferDetail {
  id: number;
  order_id: number;
  supplier_name: string;
  total_price: number;
  items: { material_name: string; price: number }[];
}

export function OfferDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferDetail | null>(null);

  useEffect(() => {
    apiFetch(`/api/offers/${id}`)
      .then(r => r.json())
      .then(setOffer)
      .catch(() => {});
  }, [id]);

  const formatPrice = (n: number) => n.toLocaleString('ru-RU') + ' тг';

  if (!offer) {
    return (
      <div className="app-shell" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
      }}>
        <p style={{ color: 'var(--text-secondary)' }}>Загрузка...</p>
      </div>
    );
  }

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
      }}>
        <button
          onClick={() => navigate(`/order/${offer.order_id}/offers`)}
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
          {offer.supplier_name}
        </h1>

        {/* Offer card */}
        <div style={{
          padding: '20px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          backdropFilter: 'blur(var(--glass-blur))',
          WebkitBackdropFilter: 'blur(var(--glass-blur))',
          marginBottom: '24px',
        }}>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            Предлагаем вам
          </p>
          {offer.items.map((item, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: i < offer.items.length - 1 ? '1px solid var(--glass-border)' : 'none',
            }}>
              <span style={{ fontSize: '15px' }}>— {item.material_name}</span>
              <span style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>{formatPrice(item.price)}</span>
            </div>
          ))}

          <div style={{
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid var(--glass-border)',
            display: 'flex',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: '18px', fontWeight: 600 }}>Итого</span>
            <span style={{ fontSize: '18px', fontWeight: 700 }}>{formatPrice(offer.total_price)}</span>
          </div>
        </div>

        {/* Chat */}
        <Chat offerId={offer.id} />

        {/* Select button */}
        <Button
          variant="primary"
          fullWidth
          onClick={async () => {
            await apiFetch(`/api/orders/${offer.order_id}/select`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ offerId: offer.id }),
            });
            navigate(`/order/${offer.order_id}/payment`);
          }}
          style={{ padding: '20px', fontSize: '18px', borderRadius: 'var(--radius-xl)', marginTop: '12px' }}
        >
          Выбрать поставщика
        </Button>
      </div>
    </div>
  );
}
