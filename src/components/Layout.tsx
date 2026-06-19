/**
 * Layout.tsx — Navigation shell for authenticated routes
 */
import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, FileUp, LogOut, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ReadOnlyBanner from './ReadOnlyBanner';

const Layout: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <Sparkles size={16} color="white" />
          </span>
          Igniral
        </div>

        <div className="sidebar-section">Menu</div>

        <NavLink to="/demo" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <BookOpen size={18} />
          Demo records
        </NavLink>

        <NavLink to="/files" className={() => `nav-link${location.pathname.startsWith('/files') ? ' active' : ''}`}>
          <FileUp size={18} />
          Files
        </NavLink>

        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <Settings size={18} />
          Settings
        </NavLink>

        <div className="sidebar-footer">
          <button type="button" className="nav-link" onClick={handleLogout}>
            <LogOut size={18} />
            Sign out
          </button>
          <div className="sidebar-api-tag">
            <Sparkles size={11} />
            IgniralConsumeAPI
          </div>
        </div>
      </aside>

      <main className="main-content">
        <ReadOnlyBanner />
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
