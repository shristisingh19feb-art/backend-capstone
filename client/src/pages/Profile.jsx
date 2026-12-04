import { useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, bio: user.bio || '', photo: user.photo || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { const r = await api.put('/auth/me', f); setUser(r.data); setMsg('Profile updated'); }
    catch (ex) { setErr(errMsg(ex)); }
  };
  const savePw = async (e) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); setMsg('Password changed'); }
    catch (ex) { setErr(errMsg(ex)); }
  };

  return (
    <div className="form-card">
      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}
      <form className="card" onSubmit={saveProfile}>
        <h2>My profile</h2>
        {f.photo && <img src={f.photo} alt="profile" className="avatar" />}
        <p className="muted">{user.email} · {user.role}</p>
        <label>Name</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <label>Bio</label><textarea rows="3" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
        <label>Profile photo URL</label><input value={f.photo} onChange={(e) => setF({ ...f, photo: e.target.value })} />
        <button className="btn">Save profile</button>
      </form>
      <form className="card" onSubmit={savePw}>
        <h3>Change password</h3>
        <label>Current password</label><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        <label>New password</label><input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        <button className="btn">Change password</button>
      </form>
    </div>
  );
}
