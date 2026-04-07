import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';

export function LoginPage() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    setError('');
    const err = await login(phone, password);
    if (err) { setError(err); return; }
    // Role-based redirect happens in useEffect below
  };

  // Redirect after user state updates
  if (user) {
    navigate(user.role === 'supplier' ? '/supplier' : '/');
    return null;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '16px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--glass-border)',
    background: 'var(--glass-bg)',
    color: 'var(--text)',
    fontSize: '16px',
    fontFamily: 'inherit',
    outline: 'none',
    backdropFilter: 'blur(var(--glass-blur))',
    WebkitBackdropFilter: 'blur(var(--glass-blur))',
  };

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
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
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '40px 24px',
        position: 'relative',
        zIndex: 1,
        gap: '24px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🏗</div>
          <h1 style={{ fontSize: '28px', fontWeight: 700 }}>StroyIn</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '8px' }}>
            Войдите в аккаунт
          </p>
        </div>

        <input
          type="tel"
          placeholder="Номер телефона"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          onKeyDown={handleKeyDown}
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Пароль"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={handleKeyDown}
          style={inputStyle}
        />

        {error && (
          <p style={{ color: '#FF6B6B', fontSize: '14px', textAlign: 'center' }}>{error}</p>
        )}

        <Button variant="primary" fullWidth onClick={handleSubmit} style={{ padding: '18px', fontSize: '18px', borderRadius: 'var(--radius-xl)' }}>
          Войти
        </Button>

        <button
          onClick={() => alert('Свяжитесь с поддержкой для сброса пароля')}
          style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center',
          }}
        >
          Забыли пароль?
        </button>

        <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Нет аккаунта?{' '}
          <Link to="/signup" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </div>
  );
}
