import Home from './pages/Home.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import TeacherLogin from './pages/TeacherLogin.jsx';
import TeacherDashboard from './pages/TeacherDashboard.jsx';
import Contact from './pages/Contact.jsx';
import StudentRegister from './pages/StudentRegister.jsx';
import StudentLogin from './pages/StudentLogin.jsx';
import NotFound from './pages/NotFound.jsx';
import './styles.css';

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return <Home/>;
  if (path === '/student/register') return <StudentRegister/>;
  if (path === '/student/login') return <StudentLogin/>;
  if (path === '/admin/login') return <AdminLogin/>;
  if (path === '/admin') return <AdminDashboard/>;
  if (path === '/teacher/login') return <TeacherLogin/>;
  if (path === '/teacher') return <TeacherDashboard/>;
  if (path === '/contact') return <Contact/>;
  return <NotFound/>;
}
