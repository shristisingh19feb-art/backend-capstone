import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import api from '../api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return setUnread(0);
    api.get('/notifications').then((r) => setUnread(r.data.filter((n) => !n.read).length)).catch(() => {});
  }, [user, loc.pathname]);

  return (
    <nav className="navbar">
      <Link to="/" className="brand">🎓 LearnHub</Link>
      <div className="nav-links">
        <Link to="/courses">Courses</Link>
        {user ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/notifications">Notifications{unread > 0 && <span className="badge">{unread}</span>}</Link>
            <Link to="/profile">{user.name.split(' ')[0]} ({user.role})</Link>
            <button className="btn small outline" onClick={() => { logout(); nav('/'); }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn small">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
