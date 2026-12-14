import { Fragment, useEffect, useMemo, useState } from 'react';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import Notice from '../components/Notice.jsx';
import { isSupabaseConfigured, passportBucket, supabase } from '../lib/supabase.js';
import { dateLabel, generateAccessCode } from '../lib/studentTools.js';
import { validateStudentDetails } from '../lib/validation.js';

const studentFields = 'id,student_id,name,surname,address,phone,guardian_phone,gender,class_level,status,passport_path,created_at';
const classLevels = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'];

function downloadStudentCsv(student) {
  const fields = [
    ['Student ID', student.studentId],
    ['Name', student.name],
    ['Surname', student.surname],
    ['Address', student.address],
    ['Student phone', student.phone],
    ['Parent/guardian phone', student.guardianPhone],
    ['Gender', student.gender],
    ['Class', student.classLevel],
    ['Status', student.status],
    ['Registration date', student.createdAt ? new Date(student.createdAt).toLocaleDateString() : '']
  ];
  const escapeCsv = (value) => {
    let text = value == null ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const csv = `\uFEFF${fields.map(([label, value]) => `${escapeCsv(label)},${escapeCsv(value)}`).join('\r\n')}`;
  const file = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  const safeName = `${student.name}-${student.surname}-${student.studentId}`.replace(/[^a-z0-9_-]+/gi, '-');
  link.href = url;
  link.download = `${safeName}-student-file.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('Overview');
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [adminName, setAdminName] = useState('School admin');
  const [teachers, setTeachers] = useState([]);
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherInitialPassword, setTeacherInitialPassword] = useState('');
  const [teacherClass, setTeacherClass] = useState('JSS1');
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [resettingTeacher, setResettingTeacher] = useState(null);
  const [expandedTeacherId, setExpandedTeacherId] = useState(null);
  const [teacherLoading, setTeacherLoading] = useState(true);
  const [teacherMessage, setTeacherMessage] = useState('');
  const [contactMessages, setContactMessages] = useState([]);
  const [contactLoading, setContactLoading] = useState(true);
  const [contactError, setContactError] = useState('');
  const [contactNotice, setContactNotice] = useState('');
  const [expandedMessageId, setExpandedMessageId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      if (!isSupabaseConfigured) {
        setMessage('Add your Supabase URL and publishable key in .env first.');
        setLoading(false);
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        window.location.replace('/admin/login');
        return;
      }

      setAdminName(sessionData.session.user.email || 'School admin');

      const { data: membership } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', sessionData.session.user.id)
        .maybeSingle();

      if (!membership) {
        await supabase.auth.signOut();
        window.location.replace('/admin/login');
        return;
      }

      const [studentResult, teacherResult, contactResult] = await Promise.all([
        supabase.rpc('admin_list_students'),
        supabase.from('teachers').select('id,name,email,class_level,created_at').order('name'),
        supabase.from('contact_messages').select('id,name,email,topic,message,status,created_at').order('created_at', { ascending: false })
      ]);

      if (cancelled) return;
      if (studentResult.error) setMessage(studentResult.error.message || 'Could not load student records.');
      setStudents((studentResult.data || []).map(toStudent));
      if (teacherResult.error) {
        setTeacherMessage('Teachers are not set up yet. Run supabase/add-teachers.sql in your Supabase SQL Editor, then refresh this page.');
      } else {
        setTeachers((teacherResult.data || []).map(toTeacher));
        setTeacherMessage('');
      }
      if (contactResult.error) {
        setContactError('Contact inbox is not set up yet. Run supabase/contact-page.sql in your Supabase SQL Editor.');
      } else {
        setContactMessages(contactResult.data || []);
        setContactError('');
      }
      setLoading(false);
      setTeacherLoading(false);
      setContactLoading(false);
    };

    start();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => students.filter((student) =>
    `${student.name} ${student.surname} ${student.studentId} ${student.classLevel}`
      .toLowerCase().includes(search.toLowerCase()) &&
      (classFilter === 'All' || student.classLevel === classFilter)
  ), [students, search, classFilter]);

  const updateStatus = async (student) => {
    const nextStatus = student.status === 'Active' ? 'Inactive' : 'Active';
    const { error } = await supabase
      .from('students')
      .update({ status: nextStatus })
      .eq('id', student.id);

    if (error) { setMessage(error.message); return; }
    const updated = { ...student, status: nextStatus };
    setStudents((items) => items.map((item) => item.id === student.id ? updated : item));
    setSelected((item) => item?.id === student.id ? updated : item);
    setEditing((item) => item?.id === student.id ? updated : item);
  };

  const saveStudent = async (student, values) => {
    const { error } = await supabase
      .from('students')
      .update(values)
      .eq('id', student.id);

    if (error) { setMessage(error.message); return false; }
    const updated = {
      ...student,
      name: values.name,
      surname: values.surname,
      address: values.address,
      phone: values.phone,
      guardianPhone: values.guardian_phone,
      gender: values.gender,
      classLevel: values.class_level
    };
    setStudents((items) => items.map((item) => item.id === student.id ? updated : item));
    setSelected((item) => item?.id === student.id ? updated : item);
    setEditing(null);
    return true;
  };

  const saveTeacher = async (event) => {
    event.preventDefault();
    const cleanName = teacherName.trim();
    const cleanEmail = teacherEmail.trim().toLowerCase();
    const cleanPassword = teacherInitialPassword;
    const emailChanged = Boolean(editingTeacher && cleanEmail !== (editingTeacher.email || '').toLowerCase());
    const creatingLogin = !editingTeacher || cleanPassword.length > 0 || emailChanged;
    if (cleanName.length < 2 || cleanName.length > 100) {
      setTeacherMessage('Enter a teacher name between 2 and 100 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setTeacherMessage('Enter a valid teacher email address.');
      return;
    }
    if (emailChanged && editingTeacher?.email) {
      setTeacherMessage('To protect the teacher login, its email cannot be changed here.');
      return;
    }
    if (creatingLogin && (cleanPassword.length < 8 || cleanPassword.length > 100)) {
      setTeacherMessage('Enter an initial password between 8 and 100 characters.');
      return;
    }

    setTeacherMessage('');
    let savedData;
    if (creatingLogin) {
      const { data, error } = await supabase.functions.invoke('clever-endpoint', {
        body: {
          teacherId: editingTeacher?.id,
          name: cleanName,
          email: cleanEmail,
          classLevel: teacherClass,
          password: cleanPassword
        }
      });
      if (error || data?.error) {
        let reason = data?.error || error?.message || 'Could not create the teacher login.';
        if (error?.context && typeof error.context.json === 'function') {
          try {
            const details = await error.context.json();
            reason = details?.error || details?.message || reason;
          } catch {
            // Keep the normal Supabase error message if no JSON details are returned.
          }
        }
        setTeacherMessage(reason);
        return;
      }
      savedData = data.teacher;
    } else {
      const { data, error } = await supabase.from('teachers')
        .update({ name: cleanName, class_level: teacherClass })
        .eq('id', editingTeacher.id)
        .select('id,name,email,class_level,created_at')
        .single();
      if (error) {
        setTeacherMessage(error.message || 'Could not save the teacher.');
        return;
      }
      savedData = data;
    }

    const saved = toTeacher(savedData);
    setTeachers((items) => editingTeacher
      ? items.map((item) => item.id === saved.id ? saved : item).sort((a, b) => a.name.localeCompare(b.name))
      : [...items, saved].sort((a, b) => a.name.localeCompare(b.name)));
    setTeacherName('');
    setTeacherEmail('');
    setTeacherInitialPassword('');
    setTeacherClass('JSS1');
    setEditingTeacher(null);
    setTeacherMessage(creatingLogin ? 'Teacher and portal login created. Share the initial password privately.' : 'Teacher details updated.');
  };

  const editTeacher = (teacher) => {
    setEditingTeacher(teacher);
    setTeacherName(teacher.name);
    setTeacherEmail(teacher.email || '');
    setTeacherInitialPassword('');
    setTeacherClass(teacher.classLevel);
    setTeacherMessage('');
  };

  const resetTeacherPassword = async (teacher, password) => {
    const { data, error } = await supabase.functions.invoke('clever-endpoint', {
      body: { action: 'reset-password', teacherId: teacher.id, password }
    });
    if (error || data?.error) {
      let reason = data?.error || error?.message || 'Could not reset the teacher password.';
      if (error?.context && typeof error.context.json === 'function') {
        try {
          const details = await error.context.json();
          reason = details?.error || details?.message || reason;
        } catch {
          // Keep the normal Supabase error message when no JSON details are returned.
        }
      }
      setTeacherMessage(reason);
      return { ok: false, message: reason };
    }
    setTeacherMessage('Teacher password reset successfully. Share the new password privately.');
    return { ok: true };
  };

  const deleteTeacher = async (teacher) => {
    if (!window.confirm(`Delete ${teacher.name} from the teacher list?`)) return;
    const { error } = await supabase.from('teachers').delete().eq('id', teacher.id);
    if (error) {
      setTeacherMessage(error.message || 'Could not delete the teacher.');
      return;
    }
    setTeachers((items) => items.filter((item) => item.id !== teacher.id));
    if (editingTeacher?.id === teacher.id) {
      setEditingTeacher(null);
      setTeacherName('');
      setTeacherEmail('');
      setTeacherInitialPassword('');
      setTeacherClass('JSS1');
    }
  };

  const updateContactStatus = async (item) => {
    const nextStatus = item.status === 'New' ? 'Read' : 'New';
    const { error } = await supabase.from('contact_messages').update({ status: nextStatus }).eq('id', item.id);
    if (error) { setContactNotice(error.message); return; }
    setContactMessages((items) => items.map((messageItem) => messageItem.id === item.id ? { ...messageItem, status: nextStatus } : messageItem));
    setContactNotice(nextStatus === 'Read' ? 'Message marked as read.' : 'Message marked as new.');
  };

  const deleteContactMessage = async (item) => {
    if (!window.confirm(`Delete the message from ${item.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from('contact_messages').delete().eq('id', item.id);
    if (error) { setContactNotice(error.message); return; }
    setContactMessages((items) => items.filter((messageItem) => messageItem.id !== item.id));
    setContactNotice('Message deleted.');
    setExpandedMessageId((current) => current === item.id ? null : current);
  };

  const deleteStudent = async (student) => {
    const fullName = `${student.name} ${student.surname}`;
    if (!window.confirm(`Permanently delete ${fullName}'s student record? This cannot be undone.`)) return;

    const { data, error } = await supabase.rpc('admin_delete_student', {
      p_student_uuid: student.id
    });

    if (error) { setMessage(error.message); return; }

    setStudents((items) => items.filter((item) => item.id !== student.id));
    setSelected((item) => item?.id === student.id ? null : item);
    setEditing((item) => item?.id === student.id ? null : item);

    const result = Array.isArray(data) ? data[0] : data;
    if (result?.passport_path) {
      const { error: photoError } = await supabase.storage
        .from(passportBucket)
        .remove([result.passport_path]);
      if (photoError) {
        setMessage('Student record deleted, but the passport image could not be removed. Ask your Supabase administrator for help.');
      }
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.assign('/');
  };

  const downloadStudentList = () => {
    if (!filtered.length) return;

    const columns = [
      ['Student ID', 'studentId'],
      ['Name', 'name'],
      ['Surname', 'surname'],
      ['Address', 'address'],
      ['Student phone', 'phone'],
      ['Parent/guardian phone', 'guardianPhone'],
      ['Gender', 'gender'],
      ['Class', 'classLevel'],
      ['Status', 'status'],
      ['Registration date', 'createdAt']
    ];

    const escapeCsv = (value) => {
      let text = value == null ? '' : String(value);
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };

    const rows = [
      columns.map(([heading]) => escapeCsv(heading)).join(','),
      ...filtered.map((student) => columns.map(([, key]) =>
        escapeCsv(key === 'createdAt' && student.createdAt
          ? new Date(student.createdAt).toLocaleDateString()
          : student[key])
      ).join(','))
    ];

    const csv = `\uFEFF${rows.join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    link.href = downloadUrl;
    link.download = `northstar-students-${date}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
  };

  const activeCount = students.filter((student) => student.status === 'Active').length;
  const femaleCount = students.filter((student) => student.gender === 'Female').length;
  const maleCount = students.filter((student) => student.gender === 'Male').length;
  const juniorCount = students.filter((student) => ['JSS1', 'JSS2', 'JSS3'].includes(student.classLevel)).length;
  const seniorCount = students.filter((student) => ['SS1', 'SS2', 'SS3'].includes(student.classLevel)).length;
  const juniorPercent = students.length ? Math.round((juniorCount / students.length) * 100) : 0;

  if (!isSupabaseConfigured) {
    return (
      <div className="setup-screen">
        <a href="/"><Brand /></a>
        <h1>Connect Supabase first</h1>
        <Notice type="error">{message}</Notice>
        <p>Add the project URL and publishable key in .env, then restart Vite.</p>
        <a href="/">Return home</a>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Brand light />
        <small className="sidebar-label">SCHOOL MANAGEMENT</small>
        <nav>
          {[
            ['Overview', '▦'],
            ['Students', '♙'],
            ['Teachers', '♟'],
            ['Messages', '✉']
          ].map(([name, icon]) => (
            <button
              key={name}
              className={tab === name ? 'selected' : ''}
              onClick={() => { setTab(name); setSearch(''); }}
            >
              <i>{icon}</i>{name}
            </button>
          ))}
        </nav>
        <div className="admin-side-bottom">
          <div className="school-year">
            <small>ACADEMIC YEAR</small>
            <b>2025 — 2026</b>
            <span>Northstar Academy</span>
          </div>
          <button className="signout" onClick={logout}>↪ &nbsp; Sign out</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <span><small>ADMIN WORKSPACE</small><b>Northstar Academy</b></span>
          <span className="admin-profile"><i>{adminName[0]?.toUpperCase()}</i>{adminName}</span>
        </header>

        <section className="admin-content">
          <header className="admin-title-row">
            <div>
              <span className="eyebrow dark-eyebrow"><i />School management</span>
              <h1>{tab === 'Overview' ? 'Good morning, Admin.' : tab}</h1>
              <p>{tab === 'Overview' ? 'Here’s an overview of your student records.' : tab === 'Teachers' ? 'Add teachers and assign the classes they handle.' : tab === 'Messages' ? 'Read and manage questions sent through the contact page.' : 'Manage student profiles and enrollment details.'}</p>
            </div>
          </header>

          {tab === 'Overview' && (
            <section className="admin-welcome-image" aria-label="Students learning together">
              <img
                src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1600&q=85"
                alt="Students learning together in a classroom"
              />
              <div className="admin-welcome-image__shade" />
              <div className="admin-welcome-image__copy">
                <span>Northstar Academy</span>
                <h2>Every student has a bright future.</h2>
                <p>Keep track of your school community from one place.</p>
              </div>
            </section>
          )}

          <Notice type="error">{message}</Notice>

          {loading ? (
            <div className="loading-card">Loading student records from Supabase…</div>
          ) : (
            <>
              {tab === 'Overview' && (
                <>
                  <div className="metric-grid">
                    <Metric label="Total students" value={students.length} icon="♙" hint="Enrolled student records" tone="blue" />
                    <Metric label="Female students" value={femaleCount} icon="♀" hint="Female enrollment" tone="lilac" />
                    <Metric label="Male students" value={maleCount} icon="♂" hint="Male enrollment" tone="blue" />
                    <Metric label="Active students" value={activeCount} icon="✓" hint="Currently active" tone="green" />
                    <Metric label="Inactive students" value={students.length - activeCount} icon="○" hint="Not currently active" tone="amber" />
                    <Metric label="Classes" value="6" icon="▤" hint="JSS1 through SS3" tone="lilac" />
                  </div>
                  <div className="admin-panels">
                    <section className="data-card full-card">
                      <PanelHead title="Students by school section" subtitle="Junior and senior secondary enrollment" />
                      <SectionPie total={students.length} junior={juniorCount} senior={seniorCount} juniorPercent={juniorPercent} />
                    </section>
                    <section className="data-card full-card">
                      <PanelHead title="Recently registered" subtitle="Latest student profiles" action="View all →" onAction={() => setTab('Students')} />
                      <StudentTable students={students.slice(0, 5)} onSelect={setSelected} onEdit={setEditing} onDownload={downloadStudentCsv} onStatus={updateStatus} onDelete={deleteStudent} compact />
                    </section>
                  </div>
                </>
              )}

              {tab === 'Students' && (
                <section className="data-card full-card">
                  <PanelHead title="Student directory" subtitle={`${students.length} student records`} />
                  <div className="table-tools">
                    <div className="directory-tools">
                      <label className="search-box">⌕ <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students" /></label>
                      <label className="class-filter-wrap">Class
                        <select className="class-filter" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
                          <option value="All">All classes ({students.length})</option>
                          {classLevels.map((level) => <option key={level} value={level}>{level} ({students.filter((student) => student.classLevel === level).length})</option>)}
                        </select>
                      </label>
                      <button className="button button-primary download-button" type="button" onClick={downloadStudentList} disabled={!filtered.length}>
                        ↓ &nbsp; Download list
                      </button>
                    </div>
                  </div>
                  <StudentTable students={filtered} onSelect={setSelected} onEdit={setEditing} onDownload={downloadStudentCsv} onStatus={updateStatus} onDelete={deleteStudent} />
                </section>
              )}

              {tab === 'Teachers' && (
                <div className="teacher-page">
                  <section className="data-card teacher-form-card">
                    <div className="teacher-form-heading">
                      <span className="teacher-icon">♟</span>
                      <div><b>{editingTeacher ? 'Edit teacher' : 'Add a teacher'}</b><small>{editingTeacher ? 'Update their details or add a password to create their portal login.' : 'Create their teacher profile and portal login together.'}</small></div>
                    </div>
                    <form className="teacher-form" onSubmit={saveTeacher}>
                      <Field label="Teacher name" name="teacher_name" value={teacherName} onChange={(event) => setTeacherName(event.target.value)} maxLength="100" placeholder="e.g. Ada Okafor" />
                      <Field label="Teacher email" name="teacher_email" type="email" value={teacherEmail} onChange={(event) => setTeacherEmail(event.target.value)} readOnly={Boolean(editingTeacher?.email)} maxLength="254" placeholder="teacher@school.edu" />
                      <Field label="Initial password" name="teacher_password" type="password" value={teacherInitialPassword} onChange={(event) => setTeacherInitialPassword(event.target.value)} required={!editingTeacher} minLength="8" maxLength="100" autoComplete="new-password" hint={editingTeacher ? 'Leave blank to only update details.' : 'At least 8 characters'} placeholder={editingTeacher ? 'Leave blank to skip' : 'Create a password'} />
                      <Field label="Class handled" name="teacher_class" value={teacherClass} onChange={(event) => setTeacherClass(event.target.value)}>
                        {classLevels.map((level) => <option key={level} value={level}>{level}</option>)}
                      </Field>
                      <div className="teacher-form-actions">
                        {editingTeacher && <button type="button" className="button button-quiet" onClick={() => { setEditingTeacher(null); setTeacherName(''); setTeacherEmail(''); setTeacherInitialPassword(''); setTeacherClass('JSS1'); setTeacherMessage(''); }}>Cancel</button>}
                        <button className="button button-primary" type="submit">{editingTeacher ? 'Save changes' : '+ Add teacher'}</button>
                      </div>
                    </form>
                    {teacherMessage && <p className={`teacher-message ${teacherMessage.includes('created.') || teacherMessage.includes('updated.') || teacherMessage.includes('successfully.') ? 'is-success' : 'is-error'}`} role="status">{teacherMessage}</p>}
                  </section>

                  <section className="data-card teacher-list-card">
                    <PanelHead title="Teacher list" subtitle={`${teachers.length} ${teachers.length === 1 ? 'teacher' : 'teachers'} assigned`} />
                    {teacherLoading ? <div className="loading-card">Loading teachers…</div> : teacherMessage.includes('not set up') ? <div className="teacher-empty"><span>Database setup needed</span><p>{teacherMessage}</p></div> : teachers.length === 0 ? <div className="teacher-empty"><span>No teachers added yet</span><p>Add your first teacher using the form above.</p></div> : (
                      <div className="table-scroll">
                        <table className="teacher-table">
                          <thead><tr><th>TEACHER</th><th>EMAIL</th><th>CLASS HANDLED</th><th>ADDED</th><th>ACTIONS</th></tr></thead>
                          <tbody>{teachers.map((teacher) => (
                            <Fragment key={teacher.id}>
                              <tr>
                                <td><div className="teacher-name-cell"><i>{teacher.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</i><b>{teacher.name}</b></div></td>
                                <td>{teacher.email || 'Login not set up'}</td>
                                <td><span className="teacher-class-badge">{teacher.classLevel}</span></td>
                                <td>{dateLabel(teacher.createdAt)}</td>
                                <td className="row-actions teacher-actions">
                                  <button type="button" className="row-action icon-action" title="View students in this class" aria-label={`${expandedTeacherId === teacher.id ? 'Hide' : 'View'} students for ${teacher.name}`} aria-expanded={expandedTeacherId === teacher.id} onClick={() => setExpandedTeacherId((current) => current === teacher.id ? null : teacher.id)}><ActionIcon name="view" /></button>
                                  <button type="button" className="row-action icon-action" title="Reset teacher password" aria-label={`Reset password for ${teacher.name}`} onClick={() => { setTeacherMessage(''); setResettingTeacher(teacher); }}><ActionIcon name="key" /></button>
                                  <button type="button" className="row-action icon-action" title="Edit teacher" aria-label={`Edit ${teacher.name}`} onClick={() => editTeacher(teacher)}><ActionIcon name="edit" /></button>
                                  <button type="button" className="row-action icon-action danger" title="Delete teacher" aria-label={`Delete ${teacher.name}`} onClick={() => deleteTeacher(teacher)}><ActionIcon name="delete" /></button>
                                </td>
                              </tr>
                              {expandedTeacherId === teacher.id && (
                                <tr className="teacher-roster-row">
                                  <td colSpan="5">
                                    <div className="teacher-roster">
                                      <div className="teacher-roster-heading"><b>{teacher.classLevel} students</b><span>{students.filter((student) => student.classLevel === teacher.classLevel).length} students</span></div>
                                      <StudentTable
                                        students={students.filter((student) => student.classLevel === teacher.classLevel)}
                                        onSelect={setSelected}
                                        onEdit={(student) => { setEditing(student); setSelected(null); }}
                                        onDownload={downloadStudentCsv}
                                        onStatus={updateStatus}
                                        onDelete={deleteStudent}
                                        compact
                                      />
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          ))}</tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {tab === 'Messages' && (
                <section className="data-card full-card contact-inbox-card">
                  <PanelHead title="Contact inbox" subtitle={`${contactMessages.length} ${contactMessages.length === 1 ? 'message' : 'messages'} received`} />
                  {contactNotice && <p className="teacher-message is-success" role="status">{contactNotice}</p>}
                  {contactLoading ? <div className="loading-card">Loading messages…</div> : contactError ? <div className="teacher-empty"><span>Contact inbox setup needed</span><p>{contactError}</p></div> : contactMessages.length === 0 ? <div className="teacher-empty"><span>Your inbox is clear</span><p>Messages sent through the Northstar contact page will appear here.</p></div> : (
                    <div className="table-scroll">
                      <table className="contact-inbox-table">
                        <thead><tr><th>FROM</th><th>TOPIC</th><th>MESSAGE</th><th>RECEIVED</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
                        <tbody>{contactMessages.map((item) => (
                          <Fragment key={item.id}>
                            <tr className={item.status === 'New' ? 'contact-row-new' : ''}>
                              <td><b className="contact-sender">{item.name}</b><small className="contact-sender-email">{item.email}</small></td>
                              <td><span className="teacher-class-badge">{item.topic}</span></td>
                              <td className="contact-message-preview">{item.message.slice(0, 115)}{item.message.length > 115 ? '…' : ''}</td>
                              <td>{dateLabel(item.created_at)}</td>
                              <td><span className={`status-pill ${item.status === 'New' ? 'inactive' : 'active'}`}>{item.status}</span></td>
                              <td className="row-actions">
                                <button type="button" className="row-action icon-action" title={expandedMessageId === item.id ? 'Hide message' : 'View full message'} aria-label={`${expandedMessageId === item.id ? 'Hide' : 'View'} message from ${item.name}`} aria-expanded={expandedMessageId === item.id} onClick={() => setExpandedMessageId((current) => current === item.id ? null : item.id)}><ActionIcon name="view" /></button>
                                <button type="button" className="row-action icon-action" title={item.status === 'New' ? 'Mark as read' : 'Mark as new'} aria-label={`${item.status === 'New' ? 'Mark as read' : 'Mark as new'} message from ${item.name}`} onClick={() => updateContactStatus(item)}><ActionIcon name={item.status === 'New' ? 'activate' : 'view'} /></button>
                                <button type="button" className="row-action icon-action danger" title="Delete message" aria-label={`Delete message from ${item.name}`} onClick={() => deleteContactMessage(item)}><ActionIcon name="delete" /></button>
                              </td>
                            </tr>
                            {expandedMessageId === item.id && (
                              <tr className="contact-expanded-row"><td colSpan="6"><div className="contact-expanded-message"><b>Full message</b><p>{item.message}</p><a className="text-button" href={`mailto:${item.email}?subject=${encodeURIComponent(`Northstar Academy: ${item.topic}`)}`}>Reply by email →</a></div></td></tr>
                            )}
                          </Fragment>
                        ))}</tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </section>
      </main>

      {selected && <StudentModal student={selected} onClose={() => setSelected(null)} onEdit={() => { setEditing(selected); setSelected(null); }} onStatus={() => updateStatus(selected)} />}
      {editing && <StudentEditModal student={editing} onClose={() => setEditing(null)} onSave={(values) => saveStudent(editing, values)} />}
      {resettingTeacher && <TeacherPasswordModal teacher={resettingTeacher} onClose={() => setResettingTeacher(null)} onSave={(password) => resetTeacherPassword(resettingTeacher, password)} />}
    </div>
  );
}

function toStudent(item) {
  return {
    id: item.id,
    studentId: item.student_id,
    name: item.name,
    surname: item.surname,
    address: item.address,
    phone: item.phone,
    guardianPhone: item.guardian_phone,
    gender: item.gender,
    classLevel: item.class_level,
    status: item.status,
    passportPath: item.passport_path,
    createdAt: item.created_at
  };
}

function toTeacher(item) {
  return { id: item.id, name: item.name, email: item.email, classLevel: item.class_level, createdAt: item.created_at };
}

function Metric({ label, value, icon, hint, tone }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><i className={tone}>{icon}</i></div><strong>{value}</strong><small>{hint}</small></article>;
}

function SectionPie({ total, junior, senior, juniorPercent }) {
  const chartStyle = {
    '--junior-share': `${juniorPercent}%`,
    background: total
      ? `conic-gradient(#397a65 0 ${juniorPercent}%, #e7a36e ${juniorPercent}% 100%)`
      : '#e9eeee'
  };
  return (
    <div className="section-pie-layout">
      <div className="section-pie" style={chartStyle} role="img" aria-label={`${junior} junior secondary and ${senior} senior secondary students`}>
        <span><b>{total}</b><small>STUDENTS</small></span>
      </div>
      <div className="section-legend">
        <div><i className="junior-dot"/><span><b>Junior secondary</b><small>JSS1–JSS3</small></span><strong>{junior}</strong></div>
        <div><i className="senior-dot"/><span><b>Senior secondary</b><small>SS1–SS3</small></span><strong>{senior}</strong></div>
      </div>
    </div>
  );
}

function PanelHead({ title, subtitle, action, onAction }) {
  return <div className="panel-head"><span><b>{title}</b><small>{subtitle}</small></span>{action && <button className="text-button" onClick={onAction}>{action}</button>}</div>;
}

function Avatar({ name = '', surname = '' }) {
  return <i className="table-avatar">{name[0]}{surname[0]}</i>;
}

function StudentTable({ students, onSelect, onEdit, onDownload, onStatus, onDelete, compact = false }) {
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>STUDENT</th><th>CLASS</th>{!compact && <th>GENDER</th>}<th>REGISTERED</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td className="student-cell"><Avatar name={student.name} surname={student.surname} /><span><b>{student.name} {student.surname}</b><small>{student.studentId}</small></span></td>
              <td>{student.classLevel}</td>
              {!compact && <td>{student.gender}</td>}
              <td>{dateLabel(student.createdAt)}</td>
              <td><span className={`status-pill ${student.status.toLowerCase()}`}>{student.status}</span></td>
              <td className="row-actions">
                <button className="row-action icon-action" title="View student" aria-label={`View ${student.name} ${student.surname}`} onClick={() => onSelect(student)}><ActionIcon name="view" /></button>
                <button className="row-action icon-action" title="Edit student" aria-label={`Edit ${student.name} ${student.surname}`} onClick={() => onEdit(student)}><ActionIcon name="edit" /></button>
                <button className="row-action icon-action" title="Download student file" aria-label={`Download file for ${student.name} ${student.surname}`} onClick={() => onDownload(student)}><ActionIcon name="download" /></button>
                <button className="row-action icon-action muted" title={student.status === 'Active' ? 'Deactivate student' : 'Activate student'} aria-label={`${student.status === 'Active' ? 'Deactivate' : 'Activate'} ${student.name} ${student.surname}`} onClick={() => onStatus(student)}><ActionIcon name={student.status === 'Active' ? 'deactivate' : 'activate'} /></button>
                <button className="row-action icon-action danger" title="Delete student" aria-label={`Delete ${student.name} ${student.surname}`} onClick={() => onDelete(student)}><ActionIcon name="delete" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {students.length === 0 && <Empty title="No students found" detail="Student registrations will appear here." />}
    </div>
  );
}

function ActionIcon({ name }) {
  const shared = { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    view: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    edit: <><path d="m15 5 4 4" /><path d="M4 20l4.4-.9L19 8.5a2.1 2.1 0 0 0-3-3L5.4 16.1 4 20Z" /></>,
    download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
    key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l2 2M13 10l2 2" /></>,
    deactivate: <><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></>,
    activate: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16.5 9" /></>,
    delete: <><path d="M4 7h16" /><path d="m6 7 1 13h10l1-13" /><path d="M9 7V4h6v3" /><path d="M10 11v5M14 11v5" /></>
  };
  return <svg {...shared}>{paths[name]}</svg>;
}

function Empty({ title, detail }) {
  return <div className="empty-state"><span>♙</span><b>{title}</b><small>{detail}</small></div>;
}

function StudentEditModal({ student, onClose, onSave }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const values = {
      name: String(form.get('name')).trim(),
      surname: String(form.get('surname')).trim(),
      address: String(form.get('address')).trim(),
      phone: String(form.get('phone')).trim(),
      guardian_phone: String(form.get('guardian_phone')).trim(),
      gender: form.get('gender'),
      class_level: form.get('class_level')
    };
    const validationError = validateStudentDetails(values);
    if (validationError) {
      setError(validationError);
      setSaving(false);
      return;
    }
    const saved = await onSave(values);
    if (!saved) setError('Could not save changes. Check the message on the admin page.');
    setSaving(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="student-modal" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-top"><div><span className="eyebrow dark-eyebrow"><i />EDIT STUDENT</span><h2>{student.name} {student.surname}</h2><p>{student.studentId}</p></div></div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Name" name="name" defaultValue={student.name} maxLength="80" />
            <Field label="Surname" name="surname" defaultValue={student.surname} maxLength="80" />
            <Field label="Address" name="address" defaultValue={student.address} maxLength="240" />
            <Field label="Phone number" name="phone" type="tel" defaultValue={student.phone} maxLength="30" />
            <Field label="Parent or guardian phone" name="guardian_phone" type="tel" defaultValue={student.guardianPhone || ''} maxLength="30" />
            <Field label="Gender" name="gender" defaultValue={student.gender}>
              <option>Female</option><option>Male</option><option>Prefer not to say</option>
            </Field>
            <Field label="Class" name="class_level" defaultValue={student.classLevel}>
              {['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'].map((item) => <option key={item}>{item}</option>)}
            </Field>
          </div>
          <Notice type="error">{error}</Notice>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StudentModal({ student, onClose, onEdit, onStatus }) {
  const [photo, setPhoto] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let url = '';
    if (student.passportPath) {
      supabase.storage.from(passportBucket).download(student.passportPath)
        .then(({ data, error }) => {
          if (error) throw error;
          if (data && active) { url = URL.createObjectURL(data); setPhoto(url); }
        })
        .catch(() => { if (active) setError('Passport photo could not be loaded.'); });
    }
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [student.passportPath]);

  const resetPassword = async () => {
    if (!window.confirm('Create a temporary password? The current password will stop working.')) return;
    const temporaryPassword = generateAccessCode();
    const { error } = await supabase.rpc('admin_reset_student_password', {
      p_student_uuid: student.id,
      p_new_password: temporaryPassword
    });
    if (error) setError(error.message);
    else setNewPassword(temporaryPassword);
  };

  const copyPassword = () => navigator.clipboard.writeText(newPassword)
    .catch(() => setError('Copy was blocked; select and copy the password instead.'));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="student-modal" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-top">
          <div className="passport-preview">{photo && <img src={photo} alt={`${student.name} ${student.surname} passport`} />}</div>
          <div><span className="eyebrow dark-eyebrow"><i />Student profile</span><h2>{student.name} {student.surname}</h2><p>{student.studentId} · {student.classLevel}</p></div>
        </div>
        <div className="profile-grid">
          <Detail label="Address" value={student.address} />
          <Detail label="Phone number" value={student.phone} />
          <Detail label="Parent/guardian phone" value={student.guardianPhone} />
          <Detail label="Gender" value={student.gender} />
          <Detail label="Registered" value={dateLabel(student.createdAt)} />
          <Detail label="Status" value={student.status} />
        </div>
        {newPassword && <div className="new-code"><small>TEMPORARY STUDENT PASSWORD</small><b>{newPassword}</b><button className="copy-button" onClick={copyPassword}>Copy password</button><p>The old password no longer works. Share this temporary password privately.</p></div>}
        <Notice type="error">{error}</Notice>
        <div className="modal-actions">
          <button className="button button-quiet" onClick={() => downloadStudentCsv(student)}>↓ Download student file</button>
          <button className="button button-quiet" onClick={onEdit}>Edit profile</button>
          <button className="button button-quiet" onClick={resetPassword}>Create temporary password</button>
          <button className="button button-quiet" onClick={onClose}>Close</button>
          <button className="button button-primary" onClick={onStatus}>{student.status === 'Active' ? 'Deactivate student' : 'Activate student'}</button>
        </div>
      </section>
    </div>
  );
}

function TeacherPasswordModal({ teacher, onClose, onSave }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8 || password.length > 100) {
      setError('Use a password between 8 and 100 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setSaving(true);
    const result = await onSave(password);
    setSaving(false);
    if (result?.ok) onClose();
    else setError(result?.message || 'Could not reset the teacher password.');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="student-modal teacher-password-modal" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose}>×</button>
        <div className="modal-top">
          <span className="teacher-icon">⌑</span>
          <div><span className="eyebrow dark-eyebrow"><i />TEACHER ACCOUNT</span><h2>Reset password</h2><p>{teacher.name} · {teacher.email}</p></div>
        </div>
        <form className="teacher-password-form" onSubmit={submit}>
          <Field label="New password" name="new_teacher_password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength="8" maxLength="100" autoComplete="new-password" placeholder="At least 8 characters" />
          <Field label="Confirm new password" name="confirm_teacher_password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength="8" maxLength="100" autoComplete="new-password" placeholder="Enter it again" />
          {error && <p className="teacher-message is-error" role="alert">{error}</p>}
          <p className="teacher-reset-note">The old password stops working as soon as this reset succeeds. Share the new password privately.</p>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button className="button button-primary" disabled={saving}>{saving ? 'Resetting…' : 'Reset password'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function Detail({ label, value }) {
  return <div><small>{label}</small><b>{value || '—'}</b></div>;
}
