import { useEffect, useState } from 'react';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import PageFrame from '../components/PageFrame.jsx';
import { isSupabaseConfigured, passportBucket, supabase } from '../lib/supabase.js';
import { validateStudentDetails } from '../lib/validation.js';

const fileTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export default function StudentRegister() {
  const [photo, setPhoto] = useState(null); const [preview, setPreview] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [success, setSuccess] = useState(null); const [copied, setCopied] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pickPhoto = (event) => {
    const file = event.target.files?.[0]; setMessage('');
    if (!file) { setPhoto(null); setPreview(''); return; }
    if (!fileTypes[file.type]) { setMessage('Choose a JPG, PNG or WebP image.'); if (preview) URL.revokeObjectURL(preview); setPhoto(null); setPreview(''); event.target.value = ''; return; }
    if (file.size > 4 * 1024 * 1024) { setMessage('Passport image must be 4 MB or smaller.'); if (preview) URL.revokeObjectURL(preview); setPhoto(null); setPreview(''); event.target.value = ''; return; }
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file); setPreview(URL.createObjectURL(file));
  };
  const submit = async (event) => {
    event.preventDefault(); const formElement = event.currentTarget; setMessage(''); setBusy(true);
    if (!isSupabaseConfigured) { setMessage('Connect the Supabase URL and publishable key in .env first.'); setBusy(false); return; }
    const form = new FormData(formElement);
    const password = String(form.get('password') || '');
    const validationError = validateStudentDetails({
      name: form.get('name'),
      surname: form.get('surname'),
      address: form.get('address'),
      phone: form.get('phone'),
      guardianPhone: form.get('guardianPhone'),
      gender: form.get('gender'),
      classLevel: form.get('classLevel'),
      password,
      confirmPassword: form.get('confirmPassword')
    }, true);
    if (validationError) { setMessage(validationError); setBusy(false); return; }
    if (!photo) { setMessage('Choose a passport photo to continue.'); setBusy(false); return; }
    let passportPath = '';
    try {
      passportPath = `incoming/${crypto.randomUUID()}.${fileTypes[photo.type]}`;
      const { error: uploadError } = await supabase.storage.from(passportBucket).upload(passportPath, photo, { contentType: photo.type, upsert: false });
      if (uploadError) throw new Error(`Passport upload failed: ${uploadError.message}`);
      const { data, error } = await supabase.rpc('register_student', {
        p_name: form.get('name'), p_surname: form.get('surname'), p_address: form.get('address'),
        p_phone: form.get('phone'), p_guardian_phone: form.get('guardianPhone'),
        p_gender: form.get('gender'), p_class_level: form.get('classLevel'),
        p_passport_path: passportPath, p_password: password
      });
      if (error) throw new Error(error.message);
      const student = Array.isArray(data) ? data[0] : data;
      setSuccess({ studentId: student.student_id, name: String(form.get('name')) });
      formElement.reset(); setPhoto(null); if (preview) URL.revokeObjectURL(preview); setPreview('');
    } catch (error) { setMessage(error.message || 'Registration failed. Check your Supabase setup and try again.'); }
    finally { setBusy(false); }
  };
  const copy = async (label, value) => { try { await navigator.clipboard.writeText(value); setCopied(label); } catch { setMessage('Copy was blocked by the browser. Select and copy the value instead.'); } };
  if (success) return <PageFrame><section className="success-card"><div className="success-mark">✓</div><Notice type="success">Student successfully created!</Notice><span className="eyebrow dark-eyebrow"><i/>Registration complete</span><h1>Welcome to Northstar, {success.name}.</h1><p>Your student record is ready. Keep the student ID and the password you created so the student can sign in later.</p><div className="access-details"><div><small>STUDENT ID</small><strong>{success.studentId}</strong><button className="copy-button" onClick={() => copy('id', success.studentId)}>{copied === 'id' ? 'Copied' : 'Copy ID'}</button></div><div><small>STUDENT PORTAL SIGN-IN</small><strong className="access-code">ID + Password</strong><span className="code-help">The password is not displayed or stored in plain text.</span></div></div><a className="button button-primary full-button" href="/student/login">Continue to student portal →</a><a className="text-button full-text" href="/">Return home</a></section></PageFrame>;
  return <PageFrame><header className="form-page-heading"><span className="eyebrow dark-eyebrow"><i/>Student enrollment</span><h1>Let’s get you started.</h1><p>Complete the student details below. Required fields are marked with an asterisk.</p></header><form className="form-card" onSubmit={submit}><div className="form-section-title"><span className="section-number">01</span><span><b>Student information</b><small>Basic details for the school record</small></span></div><div className="form-grid"><Field label="Name" name="name" autoComplete="given-name" placeholder="First name" maxLength="80"/><Field label="Surname" name="surname" autoComplete="family-name" placeholder="Last name" maxLength="80"/><Field label="Address" name="address" autoComplete="street-address" placeholder="Home address" maxLength="240"/><Field label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="e.g. +234 800 000 0000" maxLength="30"/><Field label="Gender" name="gender"><option value="">Choose an option</option><option>Female</option><option>Male</option><option>Prefer not to say</option></Field><Field label="Class" name="classLevel"><option value="">Choose a class</option>{['JSS1','JSS2','JSS3','SS1','SS2','SS3'].map((item) => <option key={item}>{item}</option>)}</Field></div><div className="form-section-title passport-heading"><span className="section-number">02</span><span><b>Parent or guardian and portal login</b><small>Add a contact number and create a password for the student.</small></span></div><div className="form-grid"><Field label="Parent or guardian phone" name="guardianPhone" type="tel" autoComplete="tel" placeholder="e.g. +234 800 000 0000" maxLength="30"/><Field label="Create password" name="password" type="password" minLength="8" maxLength="100" autoComplete="new-password" placeholder="At least 8 characters" hint="At least 8 characters"/><Field label="Confirm password" name="confirmPassword" type="password" minLength="8" maxLength="100" autoComplete="new-password" placeholder="Enter the same password"/></div><div className="form-section-title passport-heading"><span className="section-number">03</span><span><b>Passport photograph</b><small>Recent, clear head-and-shoulders photo</small></span></div><label className={`upload-box ${preview ? 'has-preview' : ''}`}><input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} required/><span className="upload-symbol">↑</span>{preview ? <img src={preview} alt="Passport preview"/> : <span className="upload-copy"><b>Choose a passport photo</b><small>JPG, PNG or WebP · max 4 MB</small></span>}<span className="upload-action">Browse files</span></label><p className="privacy-note">The portal password is stored securely as a hash. Only an admin account can view student records and passport photos.</p><Notice type="error">{message}</Notice><div className="form-footer"><a className="button button-quiet" href="/">Cancel</a><button className="button button-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit registration'} <b>→</b></button></div></form></PageFrame>;
}
