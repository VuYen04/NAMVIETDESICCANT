import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SalesStaff } from '../types/index.ts';
import { api } from '../services/api.ts';

interface StaffAuthContextType {
  staffToken: string | null;
  staffUser: SalesStaff | null;
  isStaffAuthenticated: boolean;
  isLoading: boolean;
  loginStaff: (identifier: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logoutStaff: () => void;
  refreshStaffProfile: () => Promise<void>;
}

const StaffAuthContext = createContext<StaffAuthContextType | undefined>(undefined);

export const StaffAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staffToken, setStaffToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('namviet_staff_token');
    } catch {
      return null;
    }
  });
  const [staffUser, setStaffUser] = useState<SalesStaff | null>(() => {
    try {
      const saved = localStorage.getItem('namviet_staff_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const verifySession = useCallback(async (tok: string | null) => {
    if (!tok) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.getStaffMe(tok);
      if (res.success && res.staff) {
        setStaffUser(res.staff);
        localStorage.setItem('namviet_staff_user', JSON.stringify(res.staff));
      } else {
        setStaffToken(null);
        setStaffUser(null);
        localStorage.removeItem('namviet_staff_token');
        localStorage.removeItem('namviet_staff_user');
      }
    } catch (err) {
      console.error('Staff session verify error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession(staffToken);
  }, [staffToken, verifySession]);

  const loginStaff = async (identifier: string, password: string) => {
    try {
      const res = await api.loginStaff(identifier, password);
      if (res.success && res.token && res.staff) {
        setStaffToken(res.token);
        setStaffUser(res.staff);
        localStorage.setItem('namviet_staff_token', res.token);
        localStorage.setItem('namviet_staff_user', JSON.stringify(res.staff));
        return { success: true };
      }
      return { success: false, message: res.message || 'Số điện thoại hoặc mật khẩu không chính xác.' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.' };
    }
  };

  const logoutStaff = () => {
    if (staffToken) {
      api.logoutStaff(staffToken);
    }
    setStaffToken(null);
    setStaffUser(null);
    localStorage.removeItem('namviet_staff_token');
    localStorage.removeItem('namviet_staff_user');
  };

  const refreshStaffProfile = async () => {
    await verifySession(staffToken);
  };

  return (
    <StaffAuthContext.Provider
      value={{
        staffToken,
        staffUser,
        isStaffAuthenticated: !!staffToken && !!staffUser,
        isLoading,
        loginStaff,
        logoutStaff,
        refreshStaffProfile,
      }}
    >
      {children}
    </StaffAuthContext.Provider>
  );
};

export const useStaffAuth = () => {
  const ctx = useContext(StaffAuthContext);
  if (!ctx) throw new Error('useStaffAuth must be used within a StaffAuthProvider');
  return ctx;
};
