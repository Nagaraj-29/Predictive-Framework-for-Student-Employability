import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setStoredToken } from '../services/api';
import type { AcademicData, AuthUser, UserRole } from '../types';

interface RegisterStudentParams {
  fullName: string;
  email: string;
  password: string;
  primaryTargetRole?: string;
  initialAcademic?: AcademicData | null;
  studentNote?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, expectedRole?: UserRole) => Promise<AuthUser>;
  registerStudent: (params: RegisterStudentParams) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .me()
      .then((res) => {
        setUser(res.data);
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = async (email: string, password: string, expectedRole?: UserRole) => {
    const res = await api.login({ email, password, expectedRole });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const registerStudent = async (params: RegisterStudentParams) => {
    const res = await api.register(params);
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore expired token errors during sign out
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, registerStudent, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
