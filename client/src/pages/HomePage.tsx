import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../context/AuthContext';
import { useOrder } from '../context/OrderContext';
import { apiFetch } from '../lib/api';

interface Order {
  id: number;
  status: string;
  materials: string[];
  supplier_name: string | null;
  created_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидает откликов',
  selected: 'Ожидает оплаты',
  paid: 'Доставляется',
  delivering: 'В пути',
  delivered: 'Доставлено',
  completed: 'Завершён',
  cancelled: 'Отменён',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'rgba(255,255,255,0.5)',
  selected: '#FFD54F',
  paid: 'var(--accent)',
  delivering: 'var(--accent)',
  delivered: 'var(--accent)',
  completed: 'rgba(255,255,255,0.3)',
  cancelled: '#FF6B6B',
};

export function HomePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { setRawText } = useOrder();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/orders')
      .then(r => r.json())
      .then(d => { setOrders(d); setLoading(false); })
      .catch(() => {});
  }, []);

  const activeStatuses = ['pending', 'selected', 'paid', 'delivering', 'delivered'];
  const activeOrders = orders.filter(o => activeStatuses.includes(o.status));
  const historyOrders = orders.filter(o => !activeStatuses.includes(o.status));

  const handleOrderClick = (order: Order) => {
    if (order.status === 'pending') navigate(`/order/${order.id}/offers`);
    else if (order.status === 'selected') navigate(`/order/${order.id}/payment`);
    else if (['paid', 'delivering', 'delivered'].includes(order.status)) navigate(`/order/${order.id}/delivery`);
  };

  const handleRepeatOrder = (order: Order) => {
    setRawText(order.materials.join('\n'));
    navigate('/order/new');
  };

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      {/* Green gradient blobs */}
      <div style={{
        position: 'absolute',
        top: '-20%',
        left: '-10%',
        width: '130%',
        height: '60%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.5) 0%, rgba(80, 180, 30, 0.25) 40%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0,
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute',
        top: '40%',
        right: '-20%',
        width: '70%',
        height: '40%',
        background: 'radial-gradient(circle, rgba(100, 200, 60, 0.3) 0%, rgba(60, 150, 30, 0.1) 50%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0,
        filter: 'blur(60px)',
      }} />

      {/* Content */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        padding: '50px 24px 120px',
        position: 'relative',
        zIndex: 1,
        overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '24px',
        }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--glass-bg)',
            backdropFilter: 'blur(var(--glass-blur))',
            WebkitBackdropFilter: 'blur(var(--glass-blur))',
            border: '1px solid var(--glass-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
          }}>
            🏗
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Привет, {user?.name}</h1>
          </div>
          <button onClick={logout} style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '13px',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}>
            Выйти
          </button>
        </div>

        {/* Active orders */}
        {activeOrders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Активные заказы
            </p>
            {activeOrders.map(order => (
              <div
                key={order.id}
                onClick={() => handleOrderClick(order)}
                style={{
                  padding: '16px', borderRadius: 'var(--radius-lg)',
                  background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 600 }}>Заказ #{order.id}</span>
                  <span style={{
                    fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px',
                    background: 'rgba(255,255,255,0.06)',
                    color: STATUS_COLORS[order.status] || 'var(--text-secondary)',
                  }}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  {order.materials.join(', ')}
                </p>
                {order.supplier_name && (
                  <p style={{ fontSize: '12px', color: 'var(--accent)' }}>{order.supplier_name}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* History */}
        {historyOrders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              История
            </p>
            {historyOrders.map(order => (
              <div key={order.id} style={{
                padding: '16px', borderRadius: 'var(--radius-lg)',
                background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                opacity: 0.7,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 600 }}>Заказ #{order.id}</span>
                  <span style={{
                    fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '20px',
                    background: 'rgba(255,255,255,0.06)',
                    color: STATUS_COLORS[order.status] || 'var(--text-secondary)',
                  }}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  {order.materials.join(', ')}
                </p>
                {order.status === 'completed' && (
                  <button
                    onClick={() => handleRepeatOrder(order)}
                    style={{
                      background: 'none', border: '1px solid var(--glass-border)',
                      borderRadius: 'var(--radius-sm)', padding: '8px 16px',
                      color: 'var(--accent)', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
                    }}
                  >
                    ↻ Повторить заказ
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {orders.length === 0 && !loading && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '8px' }}>
            <p style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>У вас пока нет заказов</p>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', opacity: 0.6 }}>Создайте заявку на стройматериалы</p>
          </div>
        )}

        {/* Spacer to push button down */}
        <div style={{ flex: 1 }} />

        {/* Create order button */}
        <Button
          variant="primary"
          fullWidth
          onClick={() => navigate('/order/new')}
          style={{ padding: '36px 32px', fontSize: '22px', borderRadius: 'var(--radius-xl)' }}
        >
          Создать заявку
        </Button>
      </div>

      <BottomNav />
    </div>
  );
}
