export default function StudentCard({ student }) {
  return <article className="student-card">
    <div className="card-top"><span className={`avatar ${student.color}`} aria-hidden="true">{student.initials}</span><span className="id">{student.id}</span></div>
    <h3>{student.name}</h3><p>{student.course}</p>
    <div className="card-bottom"><span className="level-dot"></span>{student.level}<span className="card-arrow" aria-hidden="true">↗</span></div>
  </article>;
}
