import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errMsg } from '../api';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!f.name.trim()) return setErr('Name is required');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email');
    if (f.password.length < 6) return setErr('Password must be at least 6 characters');
    setBusy(true);
    try { await register(f); nav('/dashboard'); }
    catch (ex) { setErr(errMsg(ex)); }
    setBusy(false);
  };

  return (
    <div className="card form-card">
      <h2>Create account</h2>
      {err && <div className="alert error">{err}</div>}
      <form onSubmit={submit}>
        <label>Full name</label>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <label>Email</label>
        <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <label>Password (min 6 characters)</label>
        <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <label>I want to join as</label>
        <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
        </select>
        <button className="btn" disabled={busy}>{busy ? 'Creating...' : 'Register'}</button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Login</Link></p>
    </div>
  );
}
