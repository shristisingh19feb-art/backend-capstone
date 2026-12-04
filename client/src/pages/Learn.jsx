import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext.jsx';

// Convert a normal YouTube link into an embeddable one
const embedUrl = (url) => {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
};

export default function Learn() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStudent = user.role === 'student';
  const [course, setCourse] = useState(null);
  const [status, setStatus] = useState({ completedLessons: [], progress: 0 });
  const [cur, setCur] = useState(null);
  const [tab, setTab] = useState('lessons');
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const c = (await api.get(`/courses/${id}/learn`)).data;
        setCourse(c);
        setCur(c.sections.flatMap((s) => s.lessons)[0] || null);
        if (isStudent) setStatus((await api.get(`/enrollments/status/${id}`)).data);
      } catch (e) { setErr(errMsg(e)); }
    })();
  }, [id]);

  if (err) return <div className="alert error">{err} <Link to="/courses">Back to courses</Link></div>;
  if (!course) return <p className="muted">Loading...</p>;

  const flat = course.sections.flatMap((s) => s.lessons);
  const idx = cur ? flat.findIndex((l) => l._id === cur._id) : -1;
  const done = (lid) => status.completedLessons.includes(lid);

  const toggle = async () => {
    try { const r = await api.post(`/enrollments/${id}/lessons/${cur._id}/toggle`); setStatus((s) => ({ ...s, ...r.data })); }
    catch (e) { setErr(errMsg(e)); }
  };

  return (
    <>
      <div className="row between">
        <h2>{course.title}</h2>
        {isStudent && <div style={{ minWidth: 200 }}><div className="bar"><div style={{ width: `${status.progress}%` }} /></div><small>{status.progress}% complete{status.progress === 100 ? ' 🎉' : ''}</small></div>}
      </div>
      <div className="tabs">
        {['lessons', 'assignments', 'quizzes'].map((t) => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}
      </div>

      {tab === 'lessons' && (
        <div className="learn-layout">
          <aside className="card">
            {course.sections.map((s) => (
              <div key={s._id}>
                <b>{s.title}</b>
                <ul className="lesson-list">{s.lessons.map((l) => (
                  <li key={l._id} className={cur?._id === l._id ? 'current' : ''} onClick={() => setCur(l)}>
                    {isStudent && (done(l._id) ? '✅ ' : '⬜ ')}{l.title}
                  </li>
                ))}</ul>
              </div>
            ))}
            {flat.length === 0 && <p className="muted">No lessons yet.</p>}
          </aside>
          <section className="card">
            {!cur ? <p className="muted">Select a lesson.</p> : (
              <>
                <h3>{cur.title}</h3>
                {cur.type === 'text' && <p className="submission-text">{cur.content}</p>}
                {cur.type === 'video' && (embedUrl(cur.resourceUrl)
                  ? <iframe className="video" src={embedUrl(cur.resourceUrl)} title={cur.title} allowFullScreen />
                  : <a className="btn" href={cur.resourceUrl} target="_blank" rel="noreferrer">Open video</a>)}
                {cur.type === 'pdf' && <a className="btn" href={cur.resourceUrl} target="_blank" rel="noreferrer">Open resource</a>}
                <div className="row between" style={{ marginTop: 20 }}>
                  <button className="btn small outline" disabled={idx <= 0} onClick={() => setCur(flat[idx - 1])}>← Previous</button>
                  {isStudent && <button className={`btn ${done(cur._id) ? 'outline' : ''}`} onClick={toggle}>{done(cur._id) ? 'Mark as incomplete' : 'Mark as complete'}</button>}
                  <button className="btn small outline" disabled={idx >= flat.length - 1} onClick={() => setCur(flat[idx + 1])}>Next →</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {tab === 'assignments' && <StudentAssignments courseId={id} isStudent={isStudent} />}
      {tab === 'quizzes' && <StudentQuizzes courseId={id} isStudent={isStudent} />}
    </>
  );
}

function StudentAssignments({ courseId, isStudent }) {
  const [list, setList] = useState(null);
  const [text, setText] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const load = () => api.get(`/assignments/course/${courseId}`).then((r) => setList(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const submit = async (a) => {
    setMsg(''); setErr('');
    try { await api.post(`/assignments/${a._id}/submit`, { content: text[a._id] ?? a.mySubmission?.content ?? '' }); setMsg('Submitted!'); load(); }
    catch (e) { setErr(errMsg(e)); }
  };

  if (!list) return <p className="muted">Loading...</p>;
  return (
    <>
      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}
      {list.length === 0 && <p className="muted">No assignments for this course.</p>}
      {list.map((a) => {
        const s = a.mySubmission;
        const late = new Date() > new Date(a.dueDate);
        return (
          <div className="card" key={a._id}>
            <b>{a.title}</b> <span className="muted">· {a.marks} marks · due {new Date(a.dueDate).toLocaleDateString()}</span>
            <p>{a.instructions}</p>
            {isStudent && (
              s?.status === 'graded' ? (
                <div className="alert success"><b>Score: {s.score}/{a.marks}</b><br />Feedback: {s.feedback || '—'}</div>
              ) : late ? <p className="bad">Deadline passed.</p> : (
                <>
                  <textarea rows="3" placeholder="Write your answer or paste a link (GitHub, Drive...)" value={text[a._id] ?? s?.content ?? ''} onChange={(e) => setText({ ...text, [a._id]: e.target.value })} />
                  <button className="btn small" onClick={() => submit(a)}>{s ? 'Update submission' : 'Submit'}</button>
                  {s && <span className="muted"> · submitted, awaiting grade</span>}
                </>
              )
            )}
          </div>
        );
      })}
    </>
  );
}

function StudentQuizzes({ courseId, isStudent }) {
  const [list, setList] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState({});
  const [err, setErr] = useState('');
  const load = () => api.get(`/quizzes/course/${courseId}`).then((r) => setList(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const submit = async (q) => {
    setErr('');
    const a = q.questions.map((_, i) => answers[q._id]?.[i]);
    if (a.some((x) => x === undefined)) return setErr('Answer every question before submitting');
    try {
      const r = await api.post(`/quizzes/${q._id}/attempt`, { answers: a });
      setResult({ ...result, [q._id]: r.data });
      load();
    } catch (e) { setErr(errMsg(e)); }
  };

  if (!list) return <p className="muted">Loading...</p>;
  return (
    <>
      {err && <div className="alert error">{err}</div>}
      {list.length === 0 && <p className="muted">No quizzes for this course.</p>}
      {list.map((q) => {
        const r = result[q._id];
        return (
          <div className="card" key={q._id}>
            <h3>{q.title}</h3>
            {!isStudent && <p className="muted">{q.questions.length} questions (students attempt these).</p>}
            {isStudent && q.questions.map((qu, i) => (
              <div key={i} className="sub">
                <b>{i + 1}. {qu.text}</b>
                {qu.options.map((o, j) => (
                  <label key={j} className="opt">
                    <input type="radio" name={`${q._id}-${i}`} style={{ width: 'auto' }}
                      checked={answers[q._id]?.[i] === j}
                      onChange={() => setAnswers({ ...answers, [q._id]: { ...(answers[q._id] || {}), [i]: j } })} />
                    {' '}{o}{r && (r.correctAnswers[i] === j ? ' ✅' : answers[q._id]?.[i] === j ? ' ❌' : '')}
                  </label>
                ))}
              </div>
            ))}
            {r && <div className="alert success">You scored {r.attempt.score} / {r.attempt.total}</div>}
            {isStudent && <button className="btn small" onClick={() => submit(q)}>{q.attempts?.length ? 'Retake / Submit' : 'Submit quiz'}</button>}
            {isStudent && q.attempts?.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <b>Attempt history</b>
                <ul>{q.attempts.map((a) => <li key={a._id}>{new Date(a.createdAt).toLocaleString()} — {a.score}/{a.total}</li>)}</ul>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
