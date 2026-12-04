import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';

export default function CourseBuilder() {
  const { id } = useParams();
  const nav = useNavigate();
  const [course, setCourse] = useState(null);
  const [tab, setTab] = useState('details');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => api.get(`/courses/${id}`).then((r) => setCourse(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { if (id !== 'new') load(); }, [id]);

  const flash = (m) => { setMsg(m); setErr(''); setTimeout(() => setMsg(''), 2500); };
  const fail = (e) => { setErr(errMsg(e)); setMsg(''); };

  if (id === 'new') return <DetailsForm initial={{ title: '', description: '', category: '', level: 'Beginner', thumbnail: '' }}
    onSave={async (f) => { const r = await api.post('/courses', f); nav(`/builder/${r.data._id}`, { replace: true }); }} isNew />;
  if (err && !course) return <div className="alert error">{err}</div>;
  if (!course) return <p className="muted">Loading...</p>;

  const togglePublish = async () => {
    try { await api.put(`/courses/${id}`, { status: course.status === 'published' ? 'draft' : 'published' }); await load(); flash('Status updated'); } catch (e) { fail(e); }
  };

  return (
    <>
      <div className="row between">
        <h2>{course.title} <span className={`tag ${course.status === 'draft' ? 'warn' : ''}`}>{course.status}</span></h2>
        <button className="btn" onClick={togglePublish}>{course.status === 'published' ? 'Unpublish' : 'Publish'}</button>
      </div>
      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}
      <div className="tabs">
        {['details', 'content', 'assignments', 'quizzes', 'students'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      {tab === 'details' && <DetailsForm initial={course} onSave={async (f) => { await api.put(`/courses/${id}`, f); await load(); flash('Course saved'); }} />}
      {tab === 'content' && <Content course={course} reload={load} flash={flash} fail={fail} />}
      {tab === 'assignments' && <Assignments courseId={id} flash={flash} fail={fail} />}
      {tab === 'quizzes' && <Quizzes courseId={id} flash={flash} fail={fail} />}
      {tab === 'students' && <Students courseId={id} />}
    </>
  );
}

function DetailsForm({ initial, onSave, isNew }) {
  const [f, setF] = useState({ title: initial.title, description: initial.description, category: initial.category, level: initial.level, thumbnail: initial.thumbnail || '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!f.title.trim() || !f.description.trim() || !f.category.trim()) return setErr('Title, description and category are required');
    try { await onSave(f); } catch (ex) { setErr(errMsg(ex)); }
  };
  return (
    <form className="card form-card" onSubmit={submit}>
      <h3>{isNew ? 'Create a new course' : 'Course details'}</h3>
      {err && <div className="alert error">{err}</div>}
      <label>Title</label><input value={f.title} onChange={set('title')} />
      <label>Description</label><textarea rows="4" value={f.description} onChange={set('description')} />
      <label>Category</label><input value={f.category} onChange={set('category')} placeholder="e.g. Programming" />
      <label>Level</label>
      <select value={f.level} onChange={set('level')}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
      <label>Thumbnail image URL (optional)</label><input value={f.thumbnail} onChange={set('thumbnail')} />
      <button className="btn">{isNew ? 'Create course' : 'Save changes'}</button>
    </form>
  );
}

function Content({ course, reload, flash, fail }) {
  const [secTitle, setSecTitle] = useState('');
  const [lesson, setLesson] = useState({ sectionId: '', title: '', type: 'video', resourceUrl: '', content: '' });

  const addSection = async (e) => {
    e.preventDefault();
    try { await api.post(`/courses/${course._id}/sections`, { title: secTitle }); setSecTitle(''); await reload(); flash('Section added'); } catch (ex) { fail(ex); }
  };
  const delSection = async (sid) => {
    if (!window.confirm('Delete this section and its lessons?')) return;
    try { await api.delete(`/courses/${course._id}/sections/${sid}`); await reload(); } catch (ex) { fail(ex); }
  };
  const addLesson = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/courses/${course._id}/sections/${lesson.sectionId}/lessons`, lesson);
      setLesson({ ...lesson, title: '', resourceUrl: '', content: '' });
      await reload(); flash('Lesson added');
    } catch (ex) { fail(ex); }
  };
  const delLesson = async (sid, lid) => {
    if (!window.confirm('Delete this lesson?')) return;
    try { await api.delete(`/courses/${course._id}/sections/${sid}/lessons/${lid}`); await reload(); } catch (ex) { fail(ex); }
  };

  return (
    <>
      {course.sections.length === 0 && <p className="muted">No sections yet. Add your first section below.</p>}
      {course.sections.map((s, i) => (
        <div className="card" key={s._id}>
          <div className="row between"><b>Section {i + 1}: {s.title}</b><button className="btn small danger" onClick={() => delSection(s._id)}>Delete</button></div>
          <ul>{s.lessons.map((l) => (
            <li key={l._id}>{l.type === 'video' ? '🎬' : l.type === 'pdf' ? '📄' : '📝'} {l.title}{' '}
              <button className="link-btn" onClick={() => delLesson(s._id, l._id)}>remove</button></li>
          ))}</ul>
        </div>
      ))}
      <form className="card row" onSubmit={addSection}>
        <input placeholder="New section title" value={secTitle} onChange={(e) => setSecTitle(e.target.value)} />
        <button className="btn">Add section</button>
      </form>
      {course.sections.length > 0 && (
        <form className="card" onSubmit={addLesson}>
          <h4>Add lesson</h4>
          <label>Section</label>
          <select value={lesson.sectionId} onChange={(e) => setLesson({ ...lesson, sectionId: e.target.value })} required>
            <option value="">Select section</option>
            {course.sections.map((s) => <option key={s._id} value={s._id}>{s.title}</option>)}
          </select>
          <label>Lesson title</label><input value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} />
          <label>Type</label>
          <select value={lesson.type} onChange={(e) => setLesson({ ...lesson, type: e.target.value })}>
            <option value="video">Video link</option><option value="pdf">PDF / resource link</option><option value="text">Text</option>
          </select>
          {lesson.type === 'text'
            ? <><label>Content</label><textarea rows="4" value={lesson.content} onChange={(e) => setLesson({ ...lesson, content: e.target.value })} /></>
            : <><label>URL</label><input value={lesson.resourceUrl} onChange={(e) => setLesson({ ...lesson, resourceUrl: e.target.value })} placeholder="https://..." /></>}
          <button className="btn">Add lesson</button>
        </form>
      )}
    </>
  );
}

function Assignments({ courseId, flash, fail }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ title: '', instructions: '', dueDate: '', marks: 10 });
  const [open, setOpen] = useState(null);
  const [subs, setSubs] = useState([]);
  const load = () => api.get(`/assignments/course/${courseId}`).then((r) => setList(r.data)).catch(fail);
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.dueDate) return fail({ message: 'Title and due date are required' });
    try { await api.post('/assignments', { ...f, courseId }); setF({ title: '', instructions: '', dueDate: '', marks: 10 }); load(); flash('Assignment created'); } catch (ex) { fail(ex); }
  };
  const del = async (id) => {
    if (!window.confirm('Delete this assignment and its submissions?')) return;
    try { await api.delete(`/assignments/${id}`); if (open === id) setOpen(null); load(); } catch (ex) { fail(ex); }
  };
  const view = async (id) => {
    if (open === id) return setOpen(null);
    try { setSubs((await api.get(`/assignments/${id}/submissions`)).data); setOpen(id); } catch (ex) { fail(ex); }
  };
  const grade = async (sid, score, feedback) => {
    try { await api.put(`/assignments/submissions/${sid}/grade`, { score, feedback }); setSubs((await api.get(`/assignments/${open}/submissions`)).data); flash('Graded'); } catch (ex) { fail(ex); }
  };

  return (
    <>
      {list.length === 0 && <p className="muted">No assignments yet.</p>}
      {list.map((a) => (
        <div className="card" key={a._id}>
          <div className="row between">
            <div><b>{a.title}</b> <span className="muted">· {a.marks} marks · due {new Date(a.dueDate).toLocaleDateString()}</span></div>
            <div className="actions"><button className="btn small" onClick={() => view(a._id)}>Submissions</button><button className="btn small danger" onClick={() => del(a._id)}>Delete</button></div>
          </div>
          <p>{a.instructions}</p>
          {open === a._id && (subs.length === 0 ? <p className="muted">No submissions yet.</p> : subs.map((s) => <GradeRow key={s._id} sub={s} max={a.marks} onGrade={grade} />))}
        </div>
      ))}
      <form className="card" onSubmit={create}>
        <h4>New assignment</h4>
        <label>Title</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <label>Instructions</label><textarea rows="3" value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} />
        <div className="row">
          <div><label>Due date</label><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></div>
          <div><label>Total marks</label><input type="number" min="1" value={f.marks} onChange={(e) => setF({ ...f, marks: e.target.value })} /></div>
        </div>
        <button className="btn">Create assignment</button>
      </form>
    </>
  );
}

function GradeRow({ sub, max, onGrade }) {
  const [score, setScore] = useState(sub.score ?? '');
  const [feedback, setFeedback] = useState(sub.feedback || '');
  return (
    <div className="sub">
      <b>{sub.student?.name}</b> <span className="muted">({sub.student?.email})</span> — <span className={sub.status === 'graded' ? 'ok' : 'bad'}>{sub.status}</span>
      <p className="submission-text">{sub.content}</p>
      <div className="row">
        <input type="number" min="0" max={max} placeholder={`Score /${max}`} value={score} onChange={(e) => setScore(e.target.value)} style={{ maxWidth: 120 }} />
        <input placeholder="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <button className="btn small" onClick={() => onGrade(sub._id, score, feedback)}>Save grade</button>
      </div>
    </div>
  );
}

function Quizzes({ courseId, flash, fail }) {
  const blank = () => ({ text: '', options: ['', '', '', ''], correctIndex: 0 });
  const [list, setList] = useState([]);
  const [title, setTitle] = useState('');
  const [qs, setQs] = useState([blank()]);
  const load = () => api.get(`/quizzes/course/${courseId}`).then((r) => setList(r.data)).catch(fail);
  useEffect(() => { load(); }, []);

  const upd = (i, patch) => setQs(qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  const setOpt = (i, j, v) => upd(i, { options: qs[i].options.map((o, k) => (k === j ? v : o)) });

  const create = async (e) => {
    e.preventDefault();
    try { await api.post('/quizzes', { courseId, title, questions: qs }); setTitle(''); setQs([blank()]); load(); flash('Quiz created'); } catch (ex) { fail(ex); }
  };
  const del = async (id) => {
    if (!window.confirm('Delete this quiz?')) return;
    try { await api.delete(`/quizzes/${id}`); load(); } catch (ex) { fail(ex); }
  };

  return (
    <>
      {list.length === 0 && <p className="muted">No quizzes yet.</p>}
      {list.map((q) => (
        <div className="card row between" key={q._id}>
          <span><b>{q.title}</b> <span className="muted">· {q.questions.length} questions</span></span>
          <button className="btn small danger" onClick={() => del(q._id)}>Delete</button>
        </div>
      ))}
      <form className="card" onSubmit={create}>
        <h4>New quiz</h4>
        <label>Quiz title</label><input value={title} onChange={(e) => setTitle(e.target.value)} />
        {qs.map((q, i) => (
          <div className="sub" key={i}>
            <label>Question {i + 1}</label>
            <input value={q.text} onChange={(e) => upd(i, { text: e.target.value })} />
            {q.options.map((o, j) => (
              <div className="row" key={j}>
                <input type="radio" name={`c${i}`} checked={q.correctIndex === j} onChange={() => upd(i, { correctIndex: j })} style={{ width: 'auto' }} />
                <input placeholder={`Option ${j + 1}`} value={o} onChange={(e) => setOpt(i, j, e.target.value)} />
              </div>
            ))}
            <small className="muted">Select the radio button next to the correct option.</small>
            {qs.length > 1 && <div><button type="button" className="link-btn" onClick={() => setQs(qs.filter((_, k) => k !== i))}>Remove question</button></div>}
          </div>
        ))}
        <button type="button" className="btn small outline" onClick={() => setQs([...qs, blank()])}>+ Add question</button>{' '}
        <button className="btn">Create quiz</button>
      </form>
    </>
  );
}

function Students({ courseId }) {
  const [list, setList] = useState(null);
  useEffect(() => { api.get(`/enrollments/course/${courseId}`).then((r) => setList(r.data)).catch(() => setList([])); }, []);
  if (!list) return <p className="muted">Loading...</p>;
  if (list.length === 0) return <p className="muted">No students enrolled yet.</p>;
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Enrolled</th><th>Progress</th></tr></thead>
      <tbody>{list.map((e) => <tr key={e._id}><td>{e.student?.name}</td><td>{e.student?.email}</td><td>{new Date(e.enrolledAt).toLocaleDateString()}</td><td>{e.progress}%</td></tr>)}</tbody>
    </table></div>
  );
}
