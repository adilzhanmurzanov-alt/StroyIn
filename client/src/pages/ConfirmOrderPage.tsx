import { useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../context/OrderContext';
import { Button } from '../components/Button';
import { apiFetch } from '../lib/api';

export function ConfirmOrderPage() {
  const { rawText, getMaterials, clearOrder } = useOrder();
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const materials = useMemo(() => getMaterials(), [rawText]);

  const estimatedPrice = useMemo(() => {
    const base = materials.length * (30000 + Math.floor(Math.random() * 30000));
    return base;
  }, [materials.length]);

  const formatPrice = (n: number) =>
    n.toLocaleString('ru-RU') + ' тг';

  const handleConfirm = async () => {
    submittingRef.current = true;
    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ materials }),
      });
      const { id } = await res.json();
      clearOrder();
      navigate(`/order/${id}/offers`);
      return;
    } catch {
      // Backend не запущен
    }
    clearOrder();
    navigate('/');
  };

  if (materials.length === 0 && !submittingRef.current) {
    navigate('/order/new');
    return null;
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
          onClick={() => navigate('/order/new')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '16px',
            cursor: 'pointer',
            alignSelf: 'flex-start',
            marginBottom: '24px',
            fontFamily: 'inherit',
          }}
        >
          ← Назад
        </button>

        <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px' }}>
          Подтвердите
        </h1>

        {/* Materials card */}
        <div style={{
          padding: '20px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          backdropFilter: 'blur(var(--glass-blur))',
          WebkitBackdropFilter: 'blur(var(--glass-blur))',
          marginBottom: '24px',
        }}>
          {materials.map((mat, i) => (
            <div key={i} style={{
              fontSize: '16px',
              padding: '8px 0',
              borderBottom: i < materials.length - 1 ? '1px solid var(--glass-border)' : 'none',
            }}>
              — {mat}
            </div>
          ))}
        </div>

        {/* Price */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>
            примерно
          </p>
          <p style={{ fontSize: '36px', fontWeight: 700 }}>
            {formatPrice(estimatedPrice)}
          </p>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button
            variant="glass"
            fullWidth
            onClick={() => navigate('/order/new')}
            style={{ padding: '20px', fontSize: '16px' }}
          >
            Изменить
          </Button>
          <Button
            variant="primary"
            fullWidth
            onClick={handleConfirm}
            style={{ padding: '20px', fontSize: '16px' }}
          >
            Да
          </Button>
        </div>
      </div>
    </div>
  );
}
