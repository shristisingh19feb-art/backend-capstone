import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';

export default function Notifications() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.get('/notifications').then((r) => setList(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const readAll = async () => { await api.put('/notifications/read-all'); load(); };

  return (
    <>
      <div className="row between"><h2>Notifications</h2><button className="btn small outline" onClick={readAll}>Mark all as read</button></div>
      {err && <div className="alert error">{err}</div>}
      {!list ? <p className="muted">Loading...</p> : list.length === 0 ? <p className="muted">You have no notifications.</p> : list.map((n) => (
        <div key={n._id} className={`card note ${n.read ? '' : 'unread'}`}>
          {n.message}<br /><small className="muted">{new Date(n.createdAt).toLocaleString()}</small>
        </div>
      ))}
    </>
  );
}
