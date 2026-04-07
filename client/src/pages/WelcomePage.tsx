import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';

export function WelcomePage() {
  const navigate = useNavigate();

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
        justifyContent: 'space-between',
        padding: '80px 24px 60px',
        position: 'relative',
        zIndex: 1,
      }}>
        {/* Heading */}
        <div>
          <h1 style={{
            fontSize: '42px',
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            marginTop: '40px',
          }}>
            Все{' '}
            <span style={{ color: 'var(--accent)' }}>стройматериалы</span>
            {' '}в одном приложении
          </h1>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate('/login')}
            style={{ padding: '28px 32px', fontSize: '20px', borderRadius: 'var(--radius-xl)' }}
          >
            Войти
          </Button>
          <Button
            variant="glass"
            fullWidth
            onClick={() => navigate('/signup')}
            style={{ padding: '20px 32px', fontSize: '18px' }}
          >
            Зарегистрироваться
          </Button>
        </div>
      </div>
    </div>
  );
}
