import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext.jsx';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get(`/courses/${id}`).then((r) => setCourse(r.data)).catch((e) => setErr(errMsg(e)));
    if (user?.role === 'student') api.get(`/enrollments/status/${id}`).then((r) => setEnrolled(r.data.enrolled)).catch(() => {});
  }, [id, user]);

  const enrol = async () => {
    if (!user) return nav('/login');
    try { await api.post('/enrollments', { courseId: id }); setEnrolled(true); setMsg('Enrolled successfully!'); setErr(''); }
    catch (e) { setErr(errMsg(e)); }
  };

  if (err && !course) return <div className="alert error">{err}</div>;
  if (!course) return <p className="muted">Loading...</p>;
  const lessonCount = course.sections.reduce((n, s) => n + s.lessons.length, 0);
  const isOwner = user && (user.role === 'admin' || user._id === course.instructor?._id);

  return (
    <>
      <div className="card detail-head">
        {course.thumbnail && <img src={course.thumbnail} alt="" className="detail-img" />}
        <div>
          <span className="tag">{course.category}</span> <span className="tag alt">{course.level}</span>
          {course.status === 'draft' && <span className="tag warn">Draft</span>}
          <h2>{course.title}</h2>
          <p className="muted">By {course.instructor?.name} · {lessonCount} lessons</p>
          <p>{course.description}</p>
          {msg && <div className="alert success">{msg}</div>}
          {err && <div className="alert error">{err}</div>}
          {user?.role === 'student' && (enrolled
            ? <Link className="btn" to={`/learn/${id}`}>Continue learning</Link>
            : <button className="btn" onClick={enrol}>Enrol now</button>)}
          {!user && <button className="btn" onClick={enrol}>Login to enrol</button>}
          {isOwner && <><Link className="btn" to={`/learn/${id}`}>Open course</Link>{' '}<Link className="btn outline" to={`/builder/${id}`}>Edit course</Link></>}
        </div>
      </div>
      <h3>Syllabus</h3>
      {course.sections.length === 0 && <p className="muted">No content added yet.</p>}
      {course.sections.map((s, i) => (
        <div className="card" key={s._id}>
          <b>Section {i + 1}: {s.title}</b>
          <ul>{s.lessons.map((l) => <li key={l._id}>{l.type === 'video' ? '🎬' : l.type === 'pdf' ? '📄' : '📝'} {l.title}</li>)}</ul>
        </div>
      ))}
    </>
  );
}
