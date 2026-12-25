import { Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Spinner } from '../ui/Primitives';

export const NAV = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/interview', label: 'Interview Q&A', icon: '🎯' },
  { to: '/live-map', label: 'Live RFID Map', icon: '📡' },
  { to: '/devices', label: 'Device Console', icon: '🖥️' },
  { to: '/portfolio', label: 'Portfolio (10k rows)', icon: '📈' },
  { to: '/onboarding', label: 'Onboarding Wizard', icon: '📝' },
  { to: '/auction', label: 'Live Auction', icon: '🔨' },
  { to: '/concepts', label: 'React Concepts Lab', icon: '🧪' },
  { to: '/coding', label: 'Machine Coding', icon: '💻' },
];

export function Layout() {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="brand">
          ⚛️ React Prep <small>6+ yrs · Senior</small>
        </div>
        <nav aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.to === '/'}>
                  <span aria-hidden="true">{n.icon}</span> {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="btn btn-ghost" onClick={toggleTheme}>
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
          {user && (
            <div className="user-box">
              <span title={user.email}>👤 {user.name}</span>
              <button type="button" className="btn btn-ghost" onClick={logout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>
      <main id="main" className="content">
        {/* key resets the boundary on navigation so one crashed page doesn't break others */}
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<Spinner label="Loading page chunk…" />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}
