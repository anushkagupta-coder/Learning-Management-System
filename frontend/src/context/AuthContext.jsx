import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, getStoredToken, setStoredToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const hydrate = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setInitializing(false);
      return;
    }
    try {
      const { data } = await apiClient.get('/auth/me');
      setUser(data);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const loginStudent = async (credentials) => {
    const { data } = await apiClient.post('/auth/student/login', credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const registerStudent = async (payload) => {
    const { data } = await apiClient.post('/auth/student/register', payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const loginAdmin = async (credentials) => {
    const { data } = await apiClient.post('/auth/admin/login', credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const loginFaculty = async (credentials) => {
    const { data } = await apiClient.post('/auth/faculty/login', credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const isAdmin = Boolean(user?.roles?.includes('ROLE_ADMIN'));
  const isFaculty = Boolean(user?.roles?.includes('ROLE_FACULTY'));
  const isStudent = Boolean(user?.roles?.includes('ROLE_STUDENT'));

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        isAuthenticated: Boolean(user),
        isAdmin,
        isFaculty,
        isStudent,
        loginStudent,
        registerStudent,
        loginFaculty,
        loginAdmin,
        refreshUser: hydrate,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
