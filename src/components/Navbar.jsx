import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SurveyHub</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Explore
          </NavLink>

          {user && (user.role === 'owner' || user.role === 'admin') && (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/surveys/new"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                New Survey
              </NavLink>
            </>
          )}

          {user && (
            <NavLink
              to="/my-responses"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              My Responses
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin Moderation
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="badge badge-role">{user.role}</span>
              <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{user.name}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
