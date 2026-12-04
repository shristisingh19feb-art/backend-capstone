import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errMsg } from '../api';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!f.email || !f.password) return setErr('Email and password are required');
    setBusy(true);
    try { await login(f.email, f.password); nav('/dashboard'); }
    catch (ex) { setErr(errMsg(ex)); }
    setBusy(false);
  };

  return (
    <div className="card form-card">
      <h2>Login</h2>
      {err && <div className="alert error">{err}</div>}
      <form onSubmit={submit}>
        <label>Email</label>
        <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <label>Password</label>
        <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button className="btn" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>
      </form>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
      <div className="demo">
        <b>Demo accounts</b><br />
        admin@lms.com / admin123<br />instructor@lms.com / instructor123<br />student@lms.com / student123
      </div>
    </div>
  );
}
