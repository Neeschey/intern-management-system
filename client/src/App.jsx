import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Interns from './pages/Interns.jsx';
import InternDetail from './pages/InternDetail.jsx';
import Tasks from './pages/Tasks.jsx';
import MyTasks from './pages/MyTasks.jsx';

// Sends you to login if you're not logged in, or to your own home page if you're the wrong role.
function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-slate-500">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/intern'} replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  const { user } = useAuth();
  const home = !user ? '/login' : user.role === 'admin' ? '/admin' : '/intern';
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={home} replace /> : <Login />} />
      <Route path="/admin" element={<Protected role="admin"><Dashboard /></Protected>} />
      <Route path="/admin/interns" element={<Protected role="admin"><Interns /></Protected>} />
      <Route path="/admin/interns/:id" element={<Protected role="admin"><InternDetail /></Protected>} />
      <Route path="/admin/tasks" element={<Protected role="admin"><Tasks /></Protected>} />
      <Route path="/intern" element={<Protected role="intern"><MyTasks /></Protected>} />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
