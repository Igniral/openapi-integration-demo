/**
 * ═══════════════════════════════════════════════════════════════════════════
 * AuthContext.tsx — JWT session management on the client
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Igniral issues a JWT after successful login. This demo stores it in localStorage
 * under `igniral_token`. All CRUD calls send it as:
 *   Authorization: Bearer <igniral_token>
 *
 * This demo does NOT auto-renew tokens; a 401 redirects to /login.
 */
import React, { createContext, useContext, useState } from 'react';
import { clearSession } from '../api/config';

interface AuthContextType {
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('igniral_token'));

  const login = (newToken: string) => {
    setToken(newToken);
    localStorage.setItem('igniral_token', newToken);
  };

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

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
