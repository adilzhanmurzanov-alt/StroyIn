import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: React.ReactNode;
  role?: 'buyer' | 'supplier';
}

export function ProtectedRoute({ children, role }: Props) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="app-shell" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(160deg, #1a3a0e 0%, #0d2b0a 25%, #0a1f0a 50%, #0e2a10 75%, #132e0b 100%)',
      }}>
        <p style={{ color: 'var(--text-secondary)' }}>Загрузка...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/welcome" replace />;

  // Role check — redirect to correct home if wrong role
  if (role && user.role !== role) {
    const home = user.role === 'supplier' ? '/supplier' : '/';
    if (location.pathname !== home) return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}
