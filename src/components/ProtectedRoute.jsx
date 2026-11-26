import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ paddingBlock: '3rem' }}>
        <p className="muted">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container container-narrow" style={{ paddingBlock: '2rem' }}>
        <div className="alert alert-error">
          <strong>Access denied.</strong> Your role ({user.role}) does not have permission to view this page.
        </div>
      </div>
    );
  }

  return children;
}
