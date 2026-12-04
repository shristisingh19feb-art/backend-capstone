import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import CourseCard from '../components/CourseCard.jsx';

export default function Courses() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ courses: [], pages: 1, categories: [] });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/courses', { params: { search, category, page } })
      .then((r) => { setData(r.data); setErr(''); })
      .catch((e) => setErr(errMsg(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [category, page]);

  return (
    <>
      <h2>Course catalogue</h2>
      <form className="row" onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }}>
        <input placeholder="Search by title or instructor..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {data.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn">Search</button>
      </form>
      {err && <div className="alert error">{err}</div>}
      {loading ? <p className="muted">Loading courses...</p> : data.courses.length === 0 ? <p className="muted">No courses found.</p> : (
        <div className="grid">{data.courses.map((c) => <CourseCard key={c._id} course={c} />)}</div>
      )}
      {data.pages > 1 && (
        <div className="pager">
          <button className="btn small outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button className="btn small outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
