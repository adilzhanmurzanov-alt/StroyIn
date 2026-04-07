import { useNavigate } from 'react-router-dom';
import { useOrder } from '../context/OrderContext';
import { Button } from '../components/Button';

export function CreateOrderPage() {
  const { rawText, setRawText } = useOrder();
  const navigate = useNavigate();

  return (
    <div className="app-shell" style={{
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
    }}>
      {/* Green blob */}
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
        {/* Back */}
        <button
          onClick={() => navigate('/')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text)',
            fontSize: '18px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px',
            backdropFilter: 'blur(var(--glass-blur))',
            WebkitBackdropFilter: 'blur(var(--glass-blur))',
          }}
        >
          ←
        </button>

        <h1 style={{
          fontSize: '28px',
          fontWeight: 700,
          marginBottom: '20px',
        }}>
          Какой материал нужен?
        </h1>

        {/* Textarea */}
        <textarea
          value={rawText}
          onChange={e => setRawText(e.target.value)}
          placeholder="Введите текстом"
          style={{
            flex: 1,
            padding: '20px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--glass-border)',
            background: 'var(--glass-bg)',
            color: 'var(--text)',
            fontSize: '16px',
            fontFamily: 'inherit',
            outline: 'none',
            resize: 'none',
            backdropFilter: 'blur(var(--glass-blur))',
            WebkitBackdropFilter: 'blur(var(--glass-blur))',
            lineHeight: 1.6,
            minHeight: '200px',
          }}
        />

        {/* Attachment buttons */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
          <button
            style={{
              flex: 1,
              padding: '20px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              backdropFilter: 'blur(var(--glass-blur))',
              WebkitBackdropFilter: 'blur(var(--glass-blur))',
              color: 'var(--text-secondary)',
              fontSize: '24px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>+</span>
            <span style={{ fontSize: '11px' }}>прикрепить фото</span>
          </button>
          <button
            style={{
              flex: 1,
              padding: '20px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              backdropFilter: 'blur(var(--glass-blur))',
              WebkitBackdropFilter: 'blur(var(--glass-blur))',
              color: 'var(--text-secondary)',
              fontSize: '24px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>🎤</span>
            <span style={{ fontSize: '11px' }}>надиктовать</span>
          </button>
        </div>

        {/* Next button */}
        {rawText.trim().length >= 5 && (
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate('/order/confirm')}
            style={{ padding: '20px', fontSize: '18px', marginTop: '16px', borderRadius: 'var(--radius-xl)' }}
          >
            Далее →
          </Button>
        )}
      </div>
    </div>
  );
}
