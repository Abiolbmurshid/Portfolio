import { useState } from 'react';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import PageFrame from '../components/PageFrame.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import StudentDashboard from './StudentDashboard.jsx';

export default function StudentLogin() {
  const [studentId, setStudentId] = useState(''); const [password, setPassword] = useState(''); const [student, setStudent] = useState(null); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [showRecovery, setShowRecovery] = useState(false);
  const verify = async (event) => {
    event.preventDefault(); setMessage(''); setBusy(true);
    try {
      const { data, error } = await supabase.rpc('get_student_profile', { p_student_id: studentId.trim(), p_password: password });
      if (error) throw error;
      if (!data?.length) throw new Error('Student ID or password did not match an active student.');
      setStudent(data[0]);
    } catch (error) { setMessage(error.message || 'Could not open the student portal.'); }
    finally { setBusy(false); }
  };
  if (student) return <PageFrame label="STUDENT PORTAL"><StudentDashboard student={student} onSignOut={() => setStudent(null)}/></PageFrame>;
  return <PageFrame label="STUDENT PORTAL"><header className="form-page-heading"><span className="eyebrow dark-eyebrow"><i/>Your school profile</span><h1>Welcome to your portal.</h1><p>Sign in with your student ID and password to view your details.</p></header><div className="time-layout"><form className="form-card time-card" onSubmit={verify}><div className="form-section-title"><span className="section-number">♙</span><span><b>Student sign in</b><small>Use the ID and password created during registration.</small></span></div>{!isSupabaseConfigured && <Notice type="error">Connect the Supabase project in .env first.</Notice>}<div className="time-fields"><Field label="Student ID" name="studentId" value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder="e.g. ALEX-JOHNSON" autoComplete="username"/><Field label="Password" name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" autoComplete="current-password"/></div><Notice type="error">{message}</Notice><button className="button button-primary full-button" disabled={busy || !isSupabaseConfigured}>{busy ? 'Opening profile…' : 'Open student portal'} <b>→</b></button><button type="button" className="text-button full-text" onClick={() => setShowRecovery((shown) => !shown)}>Forgot password?</button>{showRecovery && <Notice type="info">Ask a school administrator to reset it. They will verify the parent or guardian contact saved with the student record and give you a temporary password. Keep the temporary password private.</Notice>}</form><aside className="time-aside"><span className="time-aside-icon">✦</span><span className="eyebrow dark-eyebrow"><i/>Northstar Academy</span><h2>Your school details, together.</h2><p>View your registered name, class, and contact details in one place.</p></aside></div></PageFrame>;
}
