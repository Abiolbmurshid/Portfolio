import { useRef, useState } from 'react';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const topics = ['Admissions', 'Student support', 'Teacher support', 'General question'];

export default function Contact() {
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!isSupabaseConfigured) {
      setError('The school contact form is not connected yet. Please try again later.');
      return;
    }

    const values = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error: submitError } = await supabase.rpc('submit_contact_message', {
        p_name: String(values.get('name') || '').trim(),
        p_email: String(values.get('email') || '').trim(),
        p_topic: String(values.get('topic') || ''),
        p_message: String(values.get('message') || '').trim(),
        p_website: String(values.get('website') || '')
      });
      if (submitError) {
        setError(submitError.message || 'Your message could not be sent. Please try again.');
        return;
      }
      formRef.current?.reset();
      setSuccess('Thanks for reaching out! Your message has been sent to the Northstar school admin.');
    } catch (submitError) {
      setError(submitError.message || 'Your message could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="public-page contact-page">
      <header className="public-nav">
        <a href="/" aria-label="Northstar Academy home"><Brand /></a>
        <nav>
          <a href="/#welcome">Our school</a>
          <a href="/#portals">Portals</a>
          <a className="nav-admin" href="/">Back home</a>
        </nav>
      </header>

      <main>
        <section className="contact-hero">
          <span className="eyebrow dark-eyebrow"><i />WE’RE HERE TO LISTEN</span>
          <h1>Let’s start a <em>conversation.</em></h1>
          <p>Questions, ideas, or a little help finding your next step? Send Northstar Academy a message and the school admin will see it in the portal.</p>
        </section>

        <section className="contact-layout">
          <aside className="contact-side-card">
            <span className="contact-side-icon" aria-hidden="true">✦</span>
            <span className="eyebrow"><i />A NOTE FROM NORTHSTAR</span>
            <h2>Every question deserves a kind answer.</h2>
            <p>Whether you’re a student, family member, or teacher, we’re glad you reached out. Tell us what you need and we’ll do our best to point you in the right direction.</p>
            <div className="contact-side-points">
              <span><i>✓</i> Choose the topic closest to your question</span>
              <span><i>✓</i> Add an email so the school can reply</span>
              <span><i>✓</i> Keep your message clear and respectful</span>
            </div>
            <small className="contact-private-note">Your message is visible only to signed-in school admins.</small>
          </aside>

          <section className="contact-card">
            <div className="contact-card-heading">
              <span className="eyebrow dark-eyebrow"><i />SEND A MESSAGE</span>
              <h2>How can we help?</h2>
              <p>We’ll save your message securely in the school admin inbox.</p>
            </div>
            <form ref={formRef} onSubmit={submit} className="contact-form">
              <div className="contact-form-row">
                <Field label="Your name" name="name" maxLength="100" autoComplete="name" placeholder="Enter your name" />
                <Field label="Your email" name="email" type="email" maxLength="254" autoComplete="email" placeholder="you@example.com" />
              </div>
              <Field label="What is your message about?" name="topic">
                <option value="">Choose a topic</option>
                {topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
              </Field>
              <label className="contact-message-field">
                <span>Your message <b>*</b></span>
                <textarea name="message" required minLength="10" maxLength="2000" rows="6" placeholder="Tell us how we can help (10–2000 characters)" />
              </label>
              <label className="contact-honeypot" aria-hidden="true">
                Website <input type="text" name="website" tabIndex="-1" autoComplete="off" />
              </label>
              {error && <Notice type="error">{error}</Notice>}
              {success && <Notice type="success">{success}</Notice>}
              <button className="button button-primary contact-submit" type="submit" disabled={busy}>
                {busy ? 'Sending message…' : 'Send message'} <b>→</b>
              </button>
              <small className="contact-form-footnote">Please don’t include passwords or sensitive private information in your message.</small>
            </form>
          </section>
        </section>
      </main>

      <footer className="public-footer">
        <Brand light />
        <span>Learning · Community · Possibility</span>
        <small>© {new Date().getFullYear()} Northstar Academy</small>
      </footer>
    </div>
  );
}
