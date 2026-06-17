/**
 * ═══════════════════════════════════════════════════════════════════════════
 * AuthContext.tsx — Gestión de sesión JWT en el cliente
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: ¿Cómo manejar la sesión con Igniral?
 *
 * Igniral emite un JWT tras login exitoso. Este demo lo guarda en localStorage
 * bajo la clave `igniral_token`. Todas las llamadas CRUD lo envían como:
 *   Authorization: Bearer <igniral_token>
 *
 * Patrón React Context:
 *   - AuthProvider envuelve toda la app (ver App.tsx)
 *   - useAuth() da acceso a login/logout/isAuthenticated desde cualquier componente
 *
 * ALTERNATIVAS en producción:
 *   - httpOnly cookies (más seguro contra XSS)
 *   - Refresh token automático (Igniral puede devolver refresh_token en OAuth)
 *
 * Este demo NO renueva tokens automáticamente; un 401 redirige a /login.
 */
import React, { createContext, useContext, useState } from 'react';
import { clearSession } from '../api/config';

/** Contrato del contexto de autenticación expuesto a toda la aplicación */
interface AuthContextType {
  /** JWT actual o null si no hay sesión */
  token: string | null;
  /** Guarda token en estado React + localStorage (persiste al recargar página) */
  login: (token: string) => void;
  /** Limpia sesión local (no invalida token en servidor Igniral) */
  logout: () => void;
  /** true si existe token — usado por ProtectedRoute para bloquear rutas privadas */
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Provider de autenticación — montar UNA vez en la raíz de la app.
 *
 * Inicializa el token leyendo localStorage para mantener sesión tras F5.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('igniral_token'));

  /**
   * Establece sesión activa tras login email, OAuth callback o verify 2FA.
   * @param newToken - JWT recibido de Igniral (idToken o accessToken)
   */
  const login = (newToken: string) => {
    setToken(newToken);
    localStorage.setItem('igniral_token', newToken);
  };

  /**
   * Cierra sesión en el cliente.
   * Nota: Igniral no expone logout server-side en este demo;
   * el token sigue válido hasta expirar si alguien lo tiene copiado.
   */
  const logout = () => {
    setToken(null);
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ token, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook para consumir el contexto de auth desde componentes hijos.
 * @throws Error si se usa fuera de <AuthProvider>
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
