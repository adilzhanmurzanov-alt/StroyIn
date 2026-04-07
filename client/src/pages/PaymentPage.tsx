import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { apiFetch } from '../lib/api';

interface OrderStatus {
  id: number;
  status: string;
  offer: {
    id: number;
    total_price: number;
    supplier_name: string;
  } | null;
}

export function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<OrderStatus | null>(null);
  const [offerItems, setOfferItems] = useState<{ material_name: string; price: number }[]>([]);

  useEffect(() => {
    apiFetch(`/api/orders/${id}/status`)
      .then(r => r.json())
      .then((d: OrderStatus) => {
        setData(d);
        if (d.offer) {
          apiFetch(`/api/offers/${d.offer.id}`)
            .then(r => r.json())
            .then(o => setOfferItems(o.items));
        }
      })
      .catch(() => {});
  }, [id]);

  const formatPrice = (n: number) => n.toLocaleString('ru-RU') + ' тг';

  const handlePay = async () => {
    await apiFetch(`/api/orders/${id}/pay`, { method: 'POST' });
    navigate(`/order/${id}/delivery`);
  };

  if (!data || !data.offer) {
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
        <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>
          Счёт на оплату
        </h1>
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Оплатите в течение 24 часов, иначе заявка будет отменена
        </p>

        {/* Supplier + materials */}
        <div style={{
          padding: '20px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          backdropFilter: 'blur(var(--glass-blur))',
          WebkitBackdropFilter: 'blur(var(--glass-blur))',
          marginBottom: '24px',
        }}>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            {data.offer.supplier_name}
          </p>
          <p style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            Предлагаем вам
          </p>
          {offerItems.map((item, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: i < offerItems.length - 1 ? '1px solid var(--glass-border)' : 'none',
            }}>
              <span style={{ fontSize: '15px' }}>— {item.material_name}</span>
              <span style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>{formatPrice(item.price)}</span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>
            Итого
          </p>
          <p style={{ fontSize: '42px', fontWeight: 700 }}>
            {formatPrice(data.offer.total_price)}
          </p>
        </div>

        {/* Pay button */}
        <Button
          variant="primary"
          fullWidth
          onClick={handlePay}
          style={{ padding: '22px', fontSize: '18px', borderRadius: 'var(--radius-xl)' }}
        >
          Оплатить
        </Button>
      </div>
    </div>
  );
}
