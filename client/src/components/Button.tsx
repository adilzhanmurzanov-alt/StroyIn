import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'glass';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

export function Button({ variant = 'primary', fullWidth = false, children, style, ...props }: ButtonProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '16px 32px',
    borderRadius: 'var(--radius-lg)',
    border: 'none',
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
    transition: 'transform 0.15s, opacity 0.15s',
    width: fullWidth ? '100%' : undefined,
    ...style,
  };

  const variants: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      background: 'var(--accent)',
      color: '#0A0A0A',
    },
    glass: {
      background: 'var(--glass-bg)',
      color: 'var(--text)',
      backdropFilter: `blur(var(--glass-blur))`,
      WebkitBackdropFilter: `blur(var(--glass-blur))`,
      border: '1px solid var(--glass-border)',
    },
  };

  return (
    <button style={{ ...base, ...variants[variant] }} {...props}>
      {children}
    </button>
  );
}
