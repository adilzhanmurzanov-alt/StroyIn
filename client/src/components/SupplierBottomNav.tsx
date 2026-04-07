import { useLocation, useNavigate } from 'react-router-dom';

const tabs = [
  { label: 'Заявки', icon: '☰', path: '/supplier' },
  { label: 'Мои отклики', icon: '📋', path: '/supplier/my-offers' },
  { label: 'Профиль', icon: '⚙', path: '/supplier/profile' },
];

export function SupplierBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: '428px',
      display: 'flex',
      justifyContent: 'space-around',
      alignItems: 'center',
      padding: '12px 0 env(safe-area-inset-bottom, 16px)',
      background: 'rgba(10, 10, 10, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderTop: '1px solid var(--glass-border)',
      zIndex: 100,
    }}>
      {tabs.map(tab => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.label}
            onClick={() => navigate(tab.path)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              color: active ? 'var(--accent)' : 'var(--text-secondary)',
              fontSize: '20px',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span>{tab.icon}</span>
            <span style={{ fontSize: '10px', fontWeight: 500 }}>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
