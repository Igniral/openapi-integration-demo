/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Layout.tsx — Shell de navegación para rutas autenticadas
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Layout con React Router Outlet
 *
 * Este componente envuelve todas las páginas privadas (/corpus, /settings).
 * `<Outlet />` renderiza la ruta hija activa según la URL.
 *
 * El logout aquí solo limpia localStorage — no llama a Igniral server-side.
 * Tras logout, navigate('/login') lleva al usuario de vuelta al formulario.
 */
import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, Settings, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Layout: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  /** Cierra sesión local y redirige al login */
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">Igniral Demo</div>

        <NavLink to="/corpus" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <BookOpen size={18} />
          Corpus
        </NavLink>

        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <Settings size={18} />
          Configuración
        </NavLink>

        <div style={{ flex: 1 }} />

        <button type="button" className="nav-link" onClick={handleLogout}>
          <LogOut size={18} />
          Cerrar sesión
        </button>

        <div className="text-muted" style={{ fontSize: '0.75rem', padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Zap size={12} />
          storyhub-v2 API
        </div>
      </aside>

      {/* Aquí se renderiza CorpusList, CorpusDetail, Settings, etc. */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
