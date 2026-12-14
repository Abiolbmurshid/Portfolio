import { useState } from 'react';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

export default function TeacherLogin() {
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setSuccess('');
    setBusy(true);
    try {
      const values = new FormData(event.currentTarget);
      const email = String(values.get('email') || '').trim().toLowerCase();
      const password = String(values.get('password') || '');
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const { data: teacher, error: teacherError } = await supabase
        .from('teachers')
        .select('id')
        .ilike('email', email)
        .maybeSingle();
      if (teacherError || !teacher) {
        await supabase.auth.signOut();
        throw new Error('This login is not linked to a teacher account. Ask the school admin to check your teacher record.');
      }

      setSuccess('Teacher login successful. Opening your class portal…');
      window.setTimeout(() => window.location.assign('/teacher'), 1800);
    } catch (error) {
      setMessage(error.message || 'Sign-in failed. Check the email and password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <a className="login-back" href="/">← Back to home</a>
      <section className="login-card">
        <Brand />
        <div className="login-heading">
          <span className="eyebrow dark-eyebrow"><i />TEACHER ACCESS</span>
          <h1>Welcome, teacher.</h1>
          <p>Sign in to view the students in your assigned class.</p>
        </div>
        {!isSupabaseConfigured && <Notice type="error">Connect the Supabase project in <code>.env</code> first.</Notice>}
        <form onSubmit={submit}>
          <Field label="Teacher email" name="email" type="email" autoComplete="username" placeholder="teacher@school.edu" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" />
          <Notice type="error">{message}</Notice>
          <Notice type="success">{success}</Notice>
          <button className="button button-primary full-button" disabled={busy || !isSupabaseConfigured}>
            {busy ? 'Signing in…' : 'Sign in to teacher portal'} <b>→</b>
          </button>
        </form>
        <p className="login-help">Teacher accounts are set up by the school admin. This portal is read-only.</p>
      </section>
    </main>
  );
}
