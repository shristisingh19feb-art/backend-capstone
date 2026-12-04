import { Link } from 'react-router-dom';

export default function CourseCard({ course }) {
  return (
    <div className="card course-card">
      <div className="thumb" style={course.thumbnail ? { backgroundImage: `url(${course.thumbnail})` } : {}}>
        {!course.thumbnail && <span>📘</span>}
      </div>
      <div className="card-body">
        <span className="tag">{course.category}</span> <span className="tag alt">{course.level}</span>
        <h3>{course.title}</h3>
        <p className="muted">By {course.instructor?.name || 'Instructor'}</p>
        <p className="clamp">{course.description}</p>
        <Link className="btn small" to={`/courses/${course._id}`}>View course</Link>
      </div>
    </div>
  );
}
