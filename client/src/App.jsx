import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { roleConfig } from './roles.jsx';
import Login from './pages/Login.jsx';
import Landing from './pages/Landing.jsx';

function Layout({ nav, children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <strong className="brand">satcap-able</strong>
        <nav aria-label="Main">
          {nav.map((n) => <NavLink key={n.path} to={n.path}>{n.label}</NavLink>)}
        </nav>
        <span className="who">{user.name}<button className="link" onClick={logout}>Log out</button></span>
      </header>
      <main className="page">{children}</main>
    </>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <p className="page">Loading…</p>;
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }
  const cfg = roleConfig[user.role];
  if (!cfg) return <p className="page">Your role ({user.role}) has no screens yet. Add it in client/src/roles.jsx.</p>;
  return (
    <Layout nav={cfg.pages.filter((p) => p.nav)}>
      <Routes>
        <Route path="/" element={<Navigate to={cfg.home} replace />} />
        {cfg.pages.map((p) => <Route key={p.path} path={p.path} element={p.element} />)}
        <Route path="*" element={<Navigate to={cfg.home} replace />} />
      </Routes>
    </Layout>
  );
}
