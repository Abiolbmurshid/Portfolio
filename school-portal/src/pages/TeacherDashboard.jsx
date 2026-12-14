import { useEffect, useState } from 'react';
import Brand from '../components/Brand.jsx';
import Notice from '../components/Notice.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { dateLabel } from '../lib/studentTools.js';

export default function TeacherDashboard() {
  const [teacher, setTeacher] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    const loadPortal = async () => {
      if (!isSupabaseConfigured) {
        setMessage('Connect the Supabase project in .env first.');
        setLoading(false);
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const email = sessionData.session?.user?.email;
      if (!email) {
        window.location.replace('/teacher/login');
        return;
      }

      const { data: teacherRecord, error: teacherError } = await supabase
        .from('teachers')
        .select('id,name,email,class_level')
        .ilike('email', email)
        .maybeSingle();
      if (cancelled) return;
      if (teacherError || !teacherRecord) {
        setMessage('This account is not linked to an active teacher record. Ask the school admin for help.');
        setLoading(false);
        return;
      }
      setTeacher(teacherRecord);

      const { data, error } = await supabase
        .from('students')
        .select('student_id,name,surname,class_level,status,created_at')
        .eq('class_level', teacherRecord.class_level)
        .order('name');
      if (cancelled) return;
      if (error) setMessage(error.message || 'Could not load your class roster.');
      setStudents(data || []);
      setLoading(false);
    };
    loadPortal();
    return () => { cancelled = true; };
  }, []);

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    window.location.assign('/teacher/login');
  };

  return (
    <main className="teacher-portal">
      <header className="teacher-portal-topbar">
        <a href="/"><Brand /></a>
        <button className="button button-quiet" onClick={logout}>Sign out</button>
      </header>
      <section className="teacher-portal-content">
        <div className="teacher-portal-welcome">
          <span className="eyebrow dark-eyebrow"><i />TEACHER PORTAL</span>
          <h1>{teacher ? `Welcome, ${teacher.name}.` : 'Your class portal'}</h1>
          <p>This is a read-only class roster. Only school admins can change student profiles.</p>
        </div>
        {teacher && (
          <section className="teacher-class-banner">
            <div><small>YOUR ASSIGNED CLASS</small><strong>{teacher.class_level}</strong></div>
            <div><small>STUDENTS</small><strong>{students.length}</strong></div>
          </section>
        )}
        <Notice type="error">{message}</Notice>
        <section className="data-card teacher-roster-card">
          <div className="panel-head"><span><b>{teacher ? `${teacher.class_level} student roster` : 'Student roster'}</b><small>Student profiles are view-only in the teacher portal.</small></span></div>
          {loading ? <div className="loading-card">Loading your class roster…</div> : students.length === 0 ? (
            <div className="teacher-empty"><span>No students in this class yet</span><p>Students assigned to {teacher?.class_level || 'your class'} will appear here.</p></div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead><tr><th>STUDENT</th><th>CLASS</th><th>REGISTERED</th><th>STATUS</th></tr></thead>
                <tbody>{students.map((student) => (
                  <tr key={student.student_id}>
                    <td><div className="teacher-name-cell"><i>{student.name[0]}{student.surname[0]}</i><span><b>{student.name} {student.surname}</b><small>{student.student_id}</small></span></div></td>
                    <td><span className="teacher-class-badge">{student.class_level}</span></td>
                    <td>{dateLabel(student.created_at)}</td>
                    <td><span className={`status-pill ${student.status.toLowerCase()}`}>{student.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
        <p className="teacher-portal-note">Need a student detail corrected? Please contact the school admin.</p>
      </section>
    </main>
  );
}
