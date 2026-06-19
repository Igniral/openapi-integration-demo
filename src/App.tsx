/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App.tsx — Routing and route protection
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * PUBLIC ROUTES (no token):
 *   /login              → email/password + Google
 *   /auth/callback      → OAuth return (?token=)
 *   /forgot-password    → request reset
 *   /reset-password     → new password with ?oobCode=
 *
 * PROTECTED ROUTES (require JWT in localStorage):
 *   /demo               → CRUD list
 *   /demo/new           → create
 *   /demo/:id           → view/edit
 *   /files              → file list
 *   /files/upload       → upload file
 *   /settings           → 2FA
 */
import React, { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ReadOnlyProvider } from './context/ReadOnlyContext';
import Layout from './components/Layout';

const Login = React.lazy(() => import('./pages/Login'));
const AuthCallback = React.lazy(() => import('./pages/AuthCallback'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const DemoList = React.lazy(() => import('./pages/DemoList'));
const DemoNew = React.lazy(() => import('./pages/DemoNew'));
const DemoDetail = React.lazy(() => import('./pages/DemoDetail'));
const FilesList = React.lazy(() => import('./pages/FilesList'));
const FilesUpload = React.lazy(() => import('./pages/FilesUpload'));
const FilesDetail = React.lazy(() => import('./pages/FilesDetail'));
const Settings = React.lazy(() => import('./pages/Settings'));

const PageLoader = () => (
  <div className="login-wrapper">
    <p className="text-muted">Loading...</p>
  </div>
);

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

const App: React.FC = () => (
  <AuthProvider>
    <ReadOnlyProvider>
      <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/demo" replace />} />
            <Route path="demo" element={<DemoList />} />
            <Route path="demo/new" element={<DemoNew />} />
            <Route path="demo/:id" element={<DemoDetail />} />
            <Route path="files" element={<FilesList />} />
            <Route path="files/upload" element={<FilesUpload />} />
            <Route path="files/:id" element={<FilesDetail />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      </BrowserRouter>
    </ReadOnlyProvider>
  </AuthProvider>
);

export default App;
