import { useState } from 'react';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

export default function AdminLogin() {
  const [message, setMessage] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setMessage(''); setSuccess(''); setBusy(true);
    try {
      const values = new FormData(event.currentTarget);
      const { data, error } = await supabase.auth.signInWithPassword({ email: values.get('email'), password: values.get('password') });
      if (error) throw error;
      const { data: membership, error: accessError } = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (accessError || !membership) { await supabase.auth.signOut(); throw new Error('This account is not an admin yet. Ask the school admin to add its user ID to the admins table.'); }
      setSuccess('Admin login successful. Opening your dashboard…');
      window.setTimeout(() => window.location.assign('/admin'), 4000);
    } catch (error) { setMessage(error.message || 'Sign-in failed. Check the email and password.'); }
    finally { setBusy(false); }
  };
  return <main className="login-page"><a className="login-back" href="/">← Back to home</a><section className="login-card"><Brand/><div className="login-heading"><span className="eyebrow dark-eyebrow"><i/>School staff only</span><h1>Welcome back.</h1><p>Sign in with the school administrator account.</p></div>{!isSupabaseConfigured && <Notice type="error">Add your Supabase URL and publishable key to <code>.env</code>, then restart Vite.</Notice>}<form onSubmit={submit}><Field label="Admin email" name="email" type="email" autoComplete="username" placeholder="admin@school.edu"/><Field label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password"/><Notice type="error">{message}</Notice><Notice type="success">{success}</Notice><button className="button button-primary full-button" disabled={busy || !isSupabaseConfigured}>{busy ? 'Signing in…' : 'Sign in to admin'} <b>→</b></button></form><p className="login-help">Admin accounts use Supabase Auth. New admin access is granted in the Supabase SQL Editor.</p></section></main>;
}
