import Brand from '../components/Brand.jsx';

const schoolValues = [
  {
    icon: '✦',
    number: '01',
    title: 'Stay curious',
    text: 'Questions open doors. We encourage students to explore ideas, keep learning, and find joy in discovery.'
  },
  {
    icon: '↗',
    number: '02',
    title: 'Grow with courage',
    text: 'Every new skill begins with a first try. Progress matters, and every small step forward deserves encouragement.'
  },
  {
    icon: '♡',
    number: '03',
    title: 'Learn with kindness',
    text: 'A caring community helps everyone feel welcome, respected, and ready to do their best.'
  }
];

const portalLinks = [
  {
    number: '01 / STUDENTS & FAMILIES',
    icon: '↗',
    title: 'Student registration',
    description: 'Start a student profile and submit the details needed for enrollment.',
    action: 'Begin registration',
    href: '/student/register'
  },
  {
    number: '02 / STUDENT ACCESS',
    icon: '♙',
    title: 'Student portal',
    description: 'Sign in to see your class and registered student details.',
    action: 'Open student portal',
    href: '/student/login'
  },
  {
    number: '03 / TEACHER ACCESS',
    icon: '♟',
    title: 'Teacher portal',
    description: 'View the student roster for your assigned class.',
    action: 'Teacher sign in',
    href: '/teacher/login'
  },
  {
    number: '04 / SCHOOL ADMIN',
    icon: '▦',
    title: 'Admin workspace',
    description: 'View all students and manage student and teacher records.',
    action: 'Admin sign in',
    href: '/admin/login'
  }
];

export default function Home() {
  return (
    <div className="public-page home-page">
      <header className="public-nav">
        <a href="/" aria-label="Northstar Academy home"><Brand /></a>
        <nav>
          <a href="#welcome">Our school</a>
          <a href="#portals">Student portal</a>
          <a href="/teacher/login">Teacher portal</a>
          <a href="/contact">Contact</a>
          <a className="nav-admin" href="/admin/login">Admin sign in</a>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-media">
            <img src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=88" alt="" />
            <video autoPlay muted loop playsInline poster="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=88" aria-hidden="true">
              <source src="https://videos.pexels.com/video-files/7969418/7969418-hd_1080_1920_30fps.mp4" type="video/mp4" />
            </video>
            <div className="hero-wash" />
          </div>
          <div className="hero-copy">
            <span className="eyebrow"><i />NORTHSTAR ACADEMY · LEARNING WITH HEART</span>
            <h1>Your future has room to <em>shine.</em></h1>
            <p>Every great journey begins with a question, a kind word, or the courage to try. At Northstar, we encourage every student to keep learning and grow one confident step at a time.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="/student/register">Begin student registration <b>→</b></a>
              <a className="button button-glass" href="/student/login">Visit student portal</a>
            </div>
            <small className="hero-note">✦ &nbsp; Curious minds. Kind hearts. Bright possibilities.</small>
          </div>
          <div className="hero-card">
            <span className="hero-card-icon">✦</span>
            <span><b>There’s room to grow</b><small>One question. One try. One bright next step.</small></span>
            <strong>01</strong>
          </div>
        </section>

        <section className="welcome-band" id="welcome">
          <div>
            <span className="eyebrow dark-eyebrow"><i />WELCOME TO NORTHSTAR</span>
            <h2>A place to belong.<br />A journey to become.</h2>
          </div>
          <div className="welcome-copy">
            <p>At Northstar Academy, we believe every learner deserves to be encouraged, challenged, and treated with care. We want students to feel proud of who they are today and excited about who they can become.</p>
            <p className="welcome-note">Learning is more than reaching an answer. It’s asking questions, practising with confidence, helping one another, and discovering new strengths along the way.</p>
          </div>
        </section>

        <section className="northstar-values" aria-labelledby="values-title">
          <div className="home-section-heading">
            <div>
              <span className="eyebrow dark-eyebrow"><i />THE NORTHSTAR WAY</span>
              <h2 id="values-title">Little steps can lead<br />to big possibilities.</h2>
            </div>
            <p>We want each student to find the confidence to try, the support to keep going, and the kindness to help others along the way.</p>
          </div>
          <div className="values-grid">
            {schoolValues.map((value) => (
              <article className="value-card" key={value.number}>
                <div className="value-card-top"><span>{value.icon}</span><small>{value.number}</small></div>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="portal-section" id="portals">
          <div className="home-section-heading portal-heading">
            <div>
              <span className="eyebrow dark-eyebrow"><i />YOUR NEXT STEP</span>
              <h2>Find your place at Northstar.</h2>
            </div>
            <p>Choose the portal that fits you. Students, families, teachers, and school administrators each have a place to begin.</p>
          </div>
          <div className="portal-cards">
            {portalLinks.map((portal) => (
              <a className="portal-card" href={portal.href} key={portal.number}>
                <small>{portal.number}</small>
                <span aria-hidden="true">{portal.icon}</span>
                <b>{portal.title}</b>
                <p>{portal.description}</p>
                <strong>{portal.action} →</strong>
              </a>
            ))}
          </div>
        </section>

        <section className="home-callout">
          <span className="home-callout-spark" aria-hidden="true">✦</span>
          <div>
            <span className="eyebrow"><i />A NEW CHAPTER STARTS WITH A FIRST STEP</span>
            <h2>Keep believing in what you can become.</h2>
            <p>We’re glad you’re here. Explore the portals, or begin a student registration with your family.</p>
          </div>
          <a className="button button-primary" href="/student/register">Start here <b>→</b></a>
        </section>
      </main>

      <footer className="public-footer">
        <Brand light />
        <span>Learning · Community · Possibility</span>
        <a className="home-footer-contact" href="/contact">Contact Northstar</a>
        <small>© {new Date().getFullYear()} Northstar Academy</small>
      </footer>
    </div>
  );
}
