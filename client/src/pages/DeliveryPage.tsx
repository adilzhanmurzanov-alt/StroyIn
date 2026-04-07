import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { apiFetch } from '../lib/api';

type OrderStatus = 'paid' | 'delivering' | 'delivered' | 'completed';

const STATUS_LABELS: Record<string, string> = {
  paid: 'Ожидает отправки',
  delivering: 'В пути',
  delivered: 'Доставлено',
  completed: 'Завершён',
};

const ALL_STATUSES: OrderStatus[] = ['paid', 'delivering', 'delivered', 'completed'];

export function DeliveryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [orderStatus, setOrderStatus] = useState<string>('paid');
  const [supplierName, setSupplierName] = useState('');
  const [rating, setRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  useEffect(() => {
    const fetchStatus = () => {
      apiFetch(`/api/orders/${id}/status`)
        .then(r => r.json())
        .then(d => {
          setOrderStatus(d.status);
          if (d.offer) setSupplierName(d.offer.supplier_name);
        })
        .catch(() => {});
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const handleConfirmReceipt = async () => {
    await apiFetch(`/api/orders/${id}/complete`, { method: 'POST' });
    setOrderStatus('completed');
  };

  const statusIndex = ALL_STATUSES.indexOf(orderStatus as OrderStatus);

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: '#0a1f0a',
      position: 'relative',
    }}>
      {/* Map placeholder */}
      <div style={{
        flex: 1,
        position: 'relative',
        background: `
          radial-gradient(circle at 30% 40%, rgba(120, 220, 50, 0.15) 0%, transparent 50%),
          radial-gradient(circle at 70% 60%, rgba(80, 180, 30, 0.1) 0%, transparent 40%),
          linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 30%, #0a1f0a 60%, #0e2a10 100%)
        `,
        minHeight: '300px',
        overflow: 'hidden',
      }}>
        {/* Back button */}
        <button
          onClick={() => navigate('/')}
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            zIndex: 10,
            width: 40,
            height: 40,
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(10,10,10,0.7)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text)',
            fontSize: '18px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ←
        </button>

        {/* Grid lines to simulate map */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.08 }}>
          {Array.from({ length: 20 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={`${i * 5}%`} x2="100%" y2={`${i * 5}%`} stroke="var(--accent)" strokeWidth="0.5" />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={`v${i}`} x1={`${i * 9}%`} y1="0" x2={`${i * 9}%`} y2="100%" stroke="var(--accent)" strokeWidth="0.5" />
          ))}
        </svg>

        {/* Animated delivery dot */}
        <div style={{
          position: 'absolute',
          top: orderStatus === 'paid' ? '30%' : orderStatus === 'delivering' ? '45%' : '60%',
          left: orderStatus === 'paid' ? '25%' : orderStatus === 'delivering' ? '50%' : '65%',
          transition: 'top 2s, left 2s',
        }}>
          <div style={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: 'var(--accent)',
            boxShadow: '0 0 20px rgba(168, 224, 108, 0.6)',
            animation: 'dotPulse 1.5s ease-in-out infinite',
          }} />
        </div>

        {/* Destination marker */}
        <div style={{
          position: 'absolute',
          top: '65%',
          left: '70%',
          width: 12,
          height: 12,
          borderRadius: '50%',
          border: '2px solid var(--accent)',
          background: 'transparent',
        }} />

        {/* Map label */}
        <p style={{
          position: 'absolute',
          bottom: 12,
          left: 16,
          fontSize: '11px',
          color: 'rgba(168, 224, 108, 0.3)',
          letterSpacing: '0.05em',
        }}>
          КАРТА • MVP
        </p>

        <style>{`
          @keyframes dotPulse {
            0%, 100% { box-shadow: 0 0 10px rgba(168,224,108,0.4); }
            50% { box-shadow: 0 0 25px rgba(168,224,108,0.8); }
          }
        `}</style>
      </div>

      {/* Bottom panel */}
      <div style={{
        padding: '20px 24px env(safe-area-inset-bottom, 24px)',
        background: 'rgba(10, 10, 10, 0.9)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--glass-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}>
        {/* ETA */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {supplierName}
            </p>
            <p style={{ fontSize: '22px', fontWeight: 700 }}>
              {orderStatus === 'paid' && 'Ожидает отправки'}
              {orderStatus === 'delivering' && 'В пути к вам'}
              {orderStatus === 'delivered' && 'Доставлено!'}
              {orderStatus === 'completed' && 'Заказ завершён'}
            </p>
          </div>
          <div style={{
            padding: '8px 14px',
            borderRadius: 'var(--radius-sm)',
            background: orderStatus === 'delivered' || orderStatus === 'completed' ? 'var(--accent)' : 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            color: orderStatus === 'delivered' || orderStatus === 'completed' ? '#0A0A0A' : 'var(--text)',
            fontSize: '12px',
            fontWeight: 600,
          }}>
            {STATUS_LABELS[orderStatus] || orderStatus}
          </div>
        </div>

        {/* Progress steps */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {ALL_STATUSES.map((s, i) => (
            <div key={s} style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              background: statusIndex >= i ? 'var(--accent)' : 'var(--glass-bg)',
              transition: 'background 0.5s',
            }} />
          ))}
        </div>

        {/* Action buttons */}
        {orderStatus !== 'completed' && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <Button variant="glass" fullWidth style={{ padding: '14px', fontSize: '14px' }}>
              📞 Позвонить
            </Button>
            <Button variant="glass" fullWidth style={{ padding: '14px', fontSize: '14px' }}>
              💬 Написать
            </Button>
          </div>
        )}

        {/* Confirm receipt */}
        {orderStatus === 'delivered' && (
          <Button variant="primary" fullWidth onClick={handleConfirmReceipt}
            style={{ padding: '18px', fontSize: '16px', borderRadius: 'var(--radius-xl)' }}>
            ✓ Подтвердить получение
          </Button>
        )}

        {orderStatus === 'completed' && !reviewSent && (
          <div style={{
            padding: '16px', borderRadius: 'var(--radius-lg)',
            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
          }}>
            <p style={{ fontSize: '14px', marginBottom: '10px' }}>Оцените поставщика</p>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              {[1,2,3,4,5].map(n => (
                <button key={n} onClick={() => setRating(n)} style={{
                  width: 40, height: 40, borderRadius: '50%', border: 'none', cursor: 'pointer',
                  background: rating >= n ? 'var(--accent)' : 'var(--glass-bg)',
                  color: rating >= n ? '#0A0A0A' : 'var(--text-secondary)',
                  fontSize: '16px', fontWeight: 700,
                }}>
                  {n}
                </button>
              ))}
            </div>
            <input
              placeholder="Комментарий (необязательно)"
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              style={{
                width: '100%', padding: '12px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.05)',
                color: 'var(--text)', fontSize: '14px', fontFamily: 'inherit', outline: 'none',
                marginBottom: '10px',
              }}
            />
            <Button variant="primary" fullWidth onClick={async () => {
              if (rating === 0) return;
              await apiFetch(`/api/orders/${id}/review`, {
                method: 'POST',
                body: JSON.stringify({ rating, comment: reviewComment || undefined }),
              });
              setReviewSent(true);
            }} style={{ padding: '14px', fontSize: '14px', opacity: rating === 0 ? 0.5 : 1 }}>
              Отправить отзыв
            </Button>
          </div>
        )}

        {orderStatus === 'completed' && (
          <Button variant={reviewSent ? 'primary' : 'glass'} fullWidth onClick={() => navigate('/')}
            style={{ padding: '18px', fontSize: '16px', borderRadius: 'var(--radius-xl)' }}>
            {reviewSent ? 'Создать новую заявку' : 'Пропустить'}
          </Button>
        )}

        {orderStatus !== 'completed' && orderStatus !== 'delivered' && (
          <Button variant="glass" fullWidth onClick={() => navigate('/')}
            style={{ padding: '14px', fontSize: '14px' }}>
            На главную
          </Button>
        )}
      </div>
    </div>
  );
}
