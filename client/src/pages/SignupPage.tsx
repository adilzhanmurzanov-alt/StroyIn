import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';

export function SignupPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'buyer' | 'supplier'>('buyer');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    setError('');
    if (!name || !phone || !password) { setError('Заполните все поля'); return; }
    if (!/^\+7\d{10}$/.test(phone)) { setError('Формат: +7XXXXXXXXXX'); return; }
    if (password.length < 6) { setError('Пароль минимум 6 символов'); return; }
    if (role === 'supplier' && !companyName) { setError('Введите название компании'); return; }
    const err = await signup({ phone, password, name, role, companyName: role === 'supplier' ? companyName : undefined });
    if (err) setError(err);
    else navigate(role === 'supplier' ? '/supplier' : '/');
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
        position: 'absolute', top: '-20%', left: '-10%', width: '130%', height: '60%',
        background: 'radial-gradient(ellipse at 50% 50%, rgba(120, 220, 50, 0.5) 0%, rgba(80, 180, 30, 0.25) 40%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0, filter: 'blur(50px)',
      }} />

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '40px 24px', position: 'relative', zIndex: 1, gap: '16px', overflowY: 'auto',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{ fontSize: '40px', marginBottom: '8px' }}>🏗</div>
          <h1 style={{ fontSize: '28px', fontWeight: 700 }}>Регистрация</h1>
        </div>

        {/* Role toggle */}
        <div style={{ display: 'flex', gap: '8px', padding: '4px', borderRadius: 'var(--radius-md)', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
          {(['buyer', 'supplier'] as const).map(r => (
            <button
              key={r}
              onClick={() => setRole(r)}
              style={{
                flex: 1, padding: '12px', borderRadius: 'var(--radius-sm)',
                border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px', fontWeight: 600,
                background: role === r ? 'var(--accent)' : 'transparent',
                color: role === r ? '#0A0A0A' : 'var(--text-secondary)',
                transition: 'all 0.15s',
              }}
            >
              {r === 'buyer' ? 'Покупатель' : 'Поставщик'}
            </button>
          ))}
        </div>

        <input type="text" placeholder="Ваше имя" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
        <input type="tel" placeholder="Номер телефона" value={phone} onChange={e => setPhone(e.target.value)} style={inputStyle} />
        <input type="password" placeholder="Пароль" value={password} onChange={e => setPassword(e.target.value)} style={inputStyle} />

        {role === 'supplier' && (
          <input type="text" placeholder="Название компании" value={companyName} onChange={e => setCompanyName(e.target.value)} style={inputStyle} />
        )}

        {error && <p style={{ color: '#FF6B6B', fontSize: '14px', textAlign: 'center' }}>{error}</p>}

        <Button variant="primary" fullWidth onClick={handleSubmit} style={{ padding: '18px', fontSize: '18px', borderRadius: 'var(--radius-xl)' }}>
          Зарегистрироваться
        </Button>

        <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Уже есть аккаунт?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Войти</Link>
        </p>
      </div>
    </div>
  );
}
