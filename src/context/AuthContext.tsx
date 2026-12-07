import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminUser } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AuthContextType {
  token: string | null;
  adminUser: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('namviet_admin_token'));
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    try {
      const saved = localStorage.getItem('namviet_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function verifySession() {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await api.getMe(token);
        if (res.success && res.user) {
          setAdminUser(res.user);
          localStorage.setItem('namviet_admin_user', JSON.stringify(res.user));
        } else {
          // Token expired
          setToken(null);
          setAdminUser(null);
          localStorage.removeItem('namviet_admin_token');
          localStorage.removeItem('namviet_admin_user');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    verifySession();
  }, [token]);

  const login = async (email: string, pass: string) => {
    try {
      const res = await api.login(email, pass);
      if (res.success && res.token && res.user) {
        setToken(res.token);
        setAdminUser(res.user);
        localStorage.setItem('namviet_admin_token', res.token);
        localStorage.setItem('namviet_admin_user', JSON.stringify(res.user));
        return { success: true };
      }
      return { success: false, message: res.message || 'Đăng nhập không thành công' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.' };
    }
  };

  const logout = () => {
    if (token) {
      api.logout(token);
    }
    setToken(null);
    setAdminUser(null);
    localStorage.removeItem('namviet_admin_token');
    localStorage.removeItem('namviet_admin_user');
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        adminUser,
        isAuthenticated: !!token && !!adminUser,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
