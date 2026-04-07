const tabs = [
  { label: 'Главная', icon: '⌂', active: true },
  { label: 'Заявки', icon: '☰' },
  { label: 'Профиль', icon: '⚙' },
];

export function BottomNav() {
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
      {tabs.map(tab => (
        <button
          key={tab.label}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px',
            background: 'none',
            border: 'none',
            color: tab.active ? 'var(--accent)' : 'var(--text-secondary)',
            fontSize: '20px',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          <span>{tab.icon}</span>
          <span style={{ fontSize: '10px', fontWeight: 500 }}>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
