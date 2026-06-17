/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App.tsx — Enrutamiento y protección de rutas
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Estructura de rutas recomendada para apps Igniral
 *
 * RUTAS PÚBLICAS (sin token):
 *   /login              → email/password + Google
 *   /auth/callback      → retorno OAuth (Google redirige aquí con ?token=)
 *   /forgot-password    → solicitar reset
 *   /reset-password     → nueva contraseña con ?token=
 *
 * RUTAS PROTEGIDAS (requieren JWT en localStorage):
 *   /corpus             → listado CRUD demo
 *   /corpus/new         → crear
 *   /corpus/:id         → ver/editar
 *   /settings           → 2FA
 *
 * Lazy loading: cada página se carga bajo demanda (code splitting).
 */
import React, { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

const Login = React.lazy(() => import('./pages/Login'));
const AuthCallback = React.lazy(() => import('./pages/AuthCallback'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const CorpusList = React.lazy(() => import('./pages/CorpusList'));
const CorpusNew = React.lazy(() => import('./pages/CorpusNew'));
const CorpusDetail = React.lazy(() => import('./pages/CorpusDetail'));
const Settings = React.lazy(() => import('./pages/Settings'));

/** Fallback mientras carga un chunk lazy de React Router */
const PageLoader = () => (
  <div className="login-wrapper">
    <p className="text-muted">Cargando...</p>
  </div>
);

/**
 * Wrapper que bloquea acceso a rutas privadas si no hay sesión Igniral.
 *
 * Caso especial OAuth: a veces Igniral redirige a `/` con ?token= en lugar de
 * `/auth/callback`. Este guard reenvía automáticamente al handler correcto.
 */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const searchParams = new URLSearchParams(window.location.search);

  if (searchParams.has('token')) {
    return <Navigate to={`/auth/callback${window.location.search}`} replace />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

/** Componente raíz: provee auth + router + definición de todas las rutas */
const App: React.FC = () => (
  <AuthProvider>
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ── Rutas públicas de autenticación ── */}
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* ── Shell autenticado con sidebar (Layout) ── */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/corpus" replace />} />
            <Route path="corpus" element={<CorpusList />} />
            <Route path="corpus/new" element={<CorpusNew />} />
            <Route path="corpus/:id" element={<CorpusDetail />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
