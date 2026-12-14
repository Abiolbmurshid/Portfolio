import Notice from '../components/Notice.jsx';

export default function StudentDashboard({ student, onSignOut }) {
  return <section className="student-time-view student-profile-view">
    <div className="student-time-heading"><span className="eyebrow dark-eyebrow"><i/>MY STUDENT PROFILE</span><button className="text-button" onClick={onSignOut}>Sign out →</button></div>
    <h1>Welcome, {student.name}.</h1>
    <p className="student-time-subtitle">{student.student_id} <span>·</span> {student.class_level}</p>
    <div className="profile-grid student-self-profile">
      <Detail label="First name" value={student.name}/>
      <Detail label="Surname" value={student.surname}/>
      <Detail label="Class" value={student.class_level}/>
      <Detail label="Gender" value={student.gender}/>
      <Detail label="Phone number" value={student.phone}/>
      <Detail label="Address" value={student.address}/>
      <Detail label="Enrollment status" value={student.status}/>
    </div>
    <Notice type="info">Need to correct a detail? Please ask a school administrator for help.</Notice>
    <p className="privacy-note">Your passport photo is kept private and can be viewed by school administrators.</p>
  </section>;
}

function Detail({ label, value }) {
  return <div><small>{label}</small><b>{value || '—'}</b></div>;
}
