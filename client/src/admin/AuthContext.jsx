import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/me');
      setAdmin(data.admin || null);
      return data.admin || null;
    } catch {
      setAdmin(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();

    // Prevent stale authenticated views on browser back/forward (bfcache) after logout
    const handlePageShow = (event) => {
      if (event.persisted) {
        setLoading(true);
        checkSession();
      }
    };
    const handlePopState = () => {
      if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
        checkSession();
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [checkSession]);

  const login = async (email, password, rememberMe) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password, rememberMe }
    });
    setAdmin(data.admin);
    return data.admin;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setAdmin(null);
    }
  };

  return (
    <AuthContext.Provider value={{ admin, loading, checkSession, login, logout, setAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
