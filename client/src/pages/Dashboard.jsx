import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <>
      <h2>Welcome, {user.name} 👋</h2>
      {user.role === 'student' && <StudentDashboard />}
      {user.role === 'instructor' && <InstructorDashboard />}
      {user.role === 'admin' && <AdminDashboard />}
    </>
  );
}

function StudentDashboard() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/enrollments/mine').then((r) => setList(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  return (
    <>
      <h3>My courses</h3>
      {err && <div className="alert error">{err}</div>}
      {!list ? <p className="muted">Loading...</p> : list.length === 0 ? <p className="muted">You have not enrolled in any course yet. <Link to="/courses">Browse courses</Link></p> : (
        <div className="grid">
          {list.map((e) => (
            <div className="card" key={e._id}>
              <span className="tag">{e.course.category}</span>
              <h3>{e.course.title}</h3>
              <p className="muted">By {e.course.instructor?.name}</p>
              <div className="bar"><div style={{ width: `${e.progress}%` }} /></div>
              <p>{e.progress}% · <b className={e.status === 'Completed' ? 'ok' : ''}>{e.status}</b></p>
              <Link className="btn small" to={`/learn/${e.course._id}`}>{e.progress ? 'Continue' : 'Start'}</Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function InstructorDashboard() {
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.get('/courses/mine').then((r) => setList(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!window.confirm('Delete this course and all its data? This cannot be undone.')) return;
    try { await api.delete(`/courses/${id}`); load(); } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <>
      <div className="row between"><h3>My courses</h3><button className="btn" onClick={() => nav('/builder/new')}>+ New course</button></div>
      {err && <div className="alert error">{err}</div>}
      {!list ? <p className="muted">Loading...</p> : list.length === 0 ? <p className="muted">You have not created any courses yet.</p> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Title</th><th>Status</th><th>Students</th><th>Actions</th></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c._id}>
              <td>{c.title}</td>
              <td><span className={`tag ${c.status === 'draft' ? 'warn' : ''}`}>{c.status}</span>{!c.active && <span className="tag warn">deactivated</span>}</td>
              <td>{c.students}</td>
              <td className="actions">
                <Link className="btn small" to={`/builder/${c._id}`}>Manage</Link>
                <button className="btn small danger" onClick={() => del(c._id)}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}

function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      setStats((await api.get('/admin/stats')).data);
      setUsers((await api.get('/admin/users')).data);
      setCourses((await api.get('/admin/courses')).data);
    } catch (e) { setErr(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);

  const toggleUser = async (id) => { try { await api.put(`/admin/users/${id}/toggle`); load(); } catch (e) { setErr(errMsg(e)); } };
  const toggleCourse = async (id) => { try { await api.put(`/admin/courses/${id}/toggle`); load(); } catch (e) { setErr(errMsg(e)); } };
  const delCourse = async (id) => {
    if (!window.confirm('Delete this course permanently?')) return;
    try { await api.delete(`/admin/courses/${id}`); load(); } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <>
      {err && <div className="alert error">{err}</div>}
      {stats && (
        <div className="stats">
          {[['Students', stats.students], ['Instructors', stats.instructors], ['Courses', stats.courses], ['Published', stats.published], ['Enrolments', stats.enrollments]].map(([k, v]) => (
            <div className="card stat" key={k}><h2>{v}</h2><span className="muted">{k}</span></div>
          ))}
        </div>
      )}
      <div className="tabs">
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button>
        <button className={tab === 'courses' ? 'active' : ''} onClick={() => setTab('courses')}>Courses</button>
      </div>
      {tab === 'users' ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{u.active ? <span className="ok">Active</span> : <span className="bad">Deactivated</span>}</td>
              <td><button className="btn small outline" onClick={() => toggleUser(u._id)}>{u.active ? 'Deactivate' : 'Activate'}</button></td></tr>
          ))}</tbody>
        </table></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>Title</th><th>Instructor</th><th>Category</th><th>Status</th><th></th></tr></thead>
          <tbody>{courses.map((c) => (
            <tr key={c._id}><td>{c.title}</td><td>{c.instructor?.name}</td><td>{c.category}</td>
              <td>{c.status} / {c.active ? <span className="ok">visible</span> : <span className="bad">deactivated</span>}</td>
              <td className="actions">
                <button className="btn small outline" onClick={() => toggleCourse(c._id)}>{c.active ? 'Deactivate' : 'Activate'}</button>
                <button className="btn small danger" onClick={() => delCourse(c._id)}>Delete</button>
              </td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
