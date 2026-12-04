import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import CourseCard from '../components/CourseCard.jsx';

export default function Home() {
  const [courses, setCourses] = useState([]);
  useEffect(() => { api.get('/courses').then((r) => setCourses(r.data.courses.slice(0, 3))).catch(() => {}); }, []);
  return (
    <>
      <section className="hero">
        <h1>Learn new skills, one lesson at a time</h1>
        <p>Browse courses, enrol, track your progress, submit assignments and take quizzes.</p>
        <Link to="/courses" className="btn">Browse courses</Link>{' '}
        <Link to="/register" className="btn outline light">Get started</Link>
      </section>
      <h2>Featured courses</h2>
      {courses.length === 0 ? <p className="muted">No courses yet.</p> : <div className="grid">{courses.map((c) => <CourseCard key={c._id} course={c} />)}</div>}
    </>
  );
}
