import { useMemo, useState } from 'react';
import StudentCard from './components/StudentCard.jsx';

const students = [
  { id: 'S-001', name: 'Abiola Murshid', course: 'Web foundations', level: 'Beginner', initials: 'AM', color: 'mint' },
  { id: 'S-002', name: 'Amara Okafor', course: 'Python basics', level: 'Beginner', initials: 'AO', color: 'blue' },
  { id: 'S-003', name: 'Chinedu Eze', course: 'React components', level: 'Practising', initials: 'CE', color: 'peach' },
  { id: 'S-004', name: 'Zainab Bello', course: 'JavaScript essentials', level: 'Practising', initials: 'ZB', color: 'lilac' },
  { id: 'S-005', name: 'Tunde Adeyemi', course: 'HTML & CSS', level: 'Beginner', initials: 'TA', color: 'yellow' },
  { id: 'S-006', name: 'Fatima Musa', course: 'Building with Django', level: 'Practising', initials: 'FM', color: 'mint' },
];

export default function App() {
  const [query, setQuery] = useState('');
  const [activeCourse, setActiveCourse] = useState('All learners');
  const courses = ['All learners', 'Web foundations', 'Python basics', 'React components'];
  const visible = useMemo(() => students.filter((student) => {
    const matchesQuery = `${student.name} ${student.course} ${student.id}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCourse = activeCourse === 'All learners' || student.course === activeCourse;
    return matchesQuery && matchesCourse;
  }), [query, activeCourse]);

  return <div className="site-shell">
    <header className="topbar"><a className="brand" href="#home" aria-label="Student list home"><span className="brand-mark">SL</span><span>STUDENT LIST <small>COMPONENTS</small></span></a><nav aria-label="Main navigation"><a href="#learners">Learners</a><a href="#about">About this project</a><a className="top-link" href="../../index.html">My portfolio ↗</a></nav></header>
    <main id="home">
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="pulse"></span> REACT · CLASS PRACTICE</div><h1>Every learner,<br /><span>one component.</span></h1><p>A simple student directory built with React. Search the sample list and see reusable cards render from data.</p><a className="button" href="#learners">Explore the list <span>↓</span></a></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="art-card art-back"><i>↗</i><span>REUSABLE</span></div><div className="art-card art-front"><span className="art-avatar">SL</span><strong>StudentCard</strong><small>one component · many learners</small><div className="art-bars"><i></i><i></i><i></i></div></div><span className="spark spark-one">✳</span><span className="spark spark-two">✦</span></div></section>
      <section className="directory" id="learners"><div className="section-heading"><div><div className="eyebrow muted">THE DIRECTORY</div><h2>Meet the learners<span>.</span></h2><p>Sample profiles, rendered from a JavaScript array.</p></div><div className="total"><strong>{students.length.toString().padStart(2, '0')}</strong><span>SAMPLE<br />PROFILES</span></div></div>
        <div className="toolbar"><label className="search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, course or ID" aria-label="Search learners" /></label><div className="filters" role="group" aria-label="Filter by course">{courses.map((course) => <button key={course} className={activeCourse === course ? 'filter active' : 'filter'} onClick={() => setActiveCourse(course)} aria-pressed={activeCourse === course}>{course}</button>)}</div></div>
        <div className="cards" aria-live="polite">{visible.map((student) => <StudentCard key={student.id} student={student} />)}</div>
        {visible.length === 0 && <div className="empty"><span>⌕</span><strong>No learners found</strong><p>Try another name or choose a different course filter.</p><button className="reset" onClick={() => { setQuery(''); setActiveCourse('All learners'); }}>Clear filters</button></div>}
      </section>
      <section className="about" id="about"><div className="about-number">01</div><div><div className="eyebrow muted">WHAT I’M PRACTISING</div><h2>Small components.<br />Useful building blocks.</h2></div><p>This class project practises turning one student card into a reusable React component, then rendering it for each item in a list. The names and records shown here are fictional examples.</p></section>
    </main>
    <footer><a className="brand" href="#home"><span className="brand-mark">SL</span><span>STUDENT LIST <small>COMPONENTS</small></span></a><span>Made for React class practice · Fictional sample data</span><a className="back-top" href="#home">BACK TO TOP ↑</a></footer>
  </div>;
}
