import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function navClass({ isActive }) {
  return `nav-link${isActive ? ' active' : ''}`;
}

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar-shell">
      <div className="navbar container">
        <Link to={token ? '/my-parcels' : '/'} className="brand">
          <span className="brand-mark" aria-hidden="true">
            SP
          </span>
          <span>
            <strong>SwiftParcel</strong>
            <small>Courier booking &amp; tracking</small>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && <NavLink to="/" className={navClass}>Login</NavLink>}

          {token && (
            <>
              <NavLink to="/book" className={navClass}>Book parcel</NavLink>
              <NavLink to="/my-parcels" className={navClass}>My parcels</NavLink>
              {role === 'agent' && (
                <NavLink to="/agent" className={navClass}>Agent panel</NavLink>
              )}
            </>
          )}
        </nav>

        {token ? (
          <div className="nav-account">
            <span className="account-chip">
              <span className="account-avatar" aria-hidden="true">
                {(customer?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <span>
                <strong>{customer?.name || 'User'}</strong>
                <small>{role}</small>
              </span>
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : (
          <span className="nav-note">Set A · ITUE301</span>
        )}
      </div>
    </header>
  );
}
