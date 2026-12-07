import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { CustomerUser, NotificationItem } from '../types/index.ts';
import { api } from '../services/api.ts';

interface CustomerAuthContextType {
  customerToken: string | null;
  customerUser: CustomerUser | null;
  isCustomerLoggedIn: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalReason: string;
  openAuthModal: (reason?: string, onSuccess?: () => void) => void;
  closeAuthModal: () => void;
  loginCustomer: (identifier: string, password: string) => Promise<{ success: boolean; message?: string }>;
  registerCustomer: (payload: {
    fullName: string;
    phoneNumber: string;
    email: string;
    password: string;
    companyName?: string;
    taxCode?: string;
    address?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  logoutCustomer: () => Promise<void>;
  updateProfile: (payload: Partial<CustomerUser>) => Promise<{ success: boolean; message?: string }>;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

const TOKEN_KEY = 'namviet_customer_token';

export const CustomerAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customerToken, setCustomerToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('');
  const pendingCallbackRef = useRef<(() => void) | null>(null);

  const refreshNotifications = useCallback(async (overrideToken?: string) => {
    const activeToken = overrideToken || customerToken;
    if (!activeToken) {
      setNotifications([]);
      return;
    }
    try {
      const list = await api.getCustomerNotifications(activeToken);
      setNotifications(list);
    } catch {
      // ignore background fetch errors
    }
  }, [customerToken]);

  useEffect(() => {
    async function verifySession() {
      if (!customerToken) {
        setCustomerUser(null);
        setNotifications([]);
        setIsLoading(false);
        return;
      }

      try {
        const res = await api.getCustomerMe(customerToken);
        if (res.success && res.user) {
          setCustomerUser(res.user);
          await refreshNotifications(customerToken);
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setCustomerToken(null);
          setCustomerUser(null);
          setNotifications([]);
        }
      } catch {
        // leave current state if transient network issue
      } finally {
        setIsLoading(false);
      }
    }

    verifySession();
  }, [customerToken, refreshNotifications]);

  // Periodically check customer notifications when logged in
  useEffect(() => {
    if (!customerToken || !customerUser) return;
    const timer = setInterval(() => {
      refreshNotifications(customerToken);
    }, 25000);
    return () => clearInterval(timer);
  }, [customerToken, customerUser, refreshNotifications]);

  const openAuthModal = (reason?: string, onSuccess?: () => void) => {
    setAuthModalReason(reason || 'Vui lòng đăng nhập tài khoản khách hàng để tiếp tục mua hàng và theo dõi đơn.');
    pendingCallbackRef.current = onSuccess || null;
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalReason('');
    pendingCallbackRef.current = null;
  };

  const runPendingCallback = () => {
    const cb = pendingCallbackRef.current;
    pendingCallbackRef.current = null;
    setIsAuthModalOpen(false);
    setAuthModalReason('');
    if (cb) {
      setTimeout(() => cb(), 50);
    }
  };

  const loginCustomer = async (identifier: string, password: string) => {
    const res = await api.loginCustomer(identifier, password);
    if (res.success && res.token && res.user) {
      localStorage.setItem(TOKEN_KEY, res.token);
      setCustomerToken(res.token);
      setCustomerUser(res.user);
      await refreshNotifications(res.token);
      runPendingCallback();
      return { success: true };
    }
    return { success: false, message: res.message || 'Đăng nhập thất bại.' };
  };

  const registerCustomer = async (payload: {
    fullName: string;
    phoneNumber: string;
    email: string;
    password: string;
    companyName?: string;
    taxCode?: string;
    address?: string;
  }) => {
    const res = await api.registerCustomer(payload);
    if (res.success && res.token && res.user) {
      localStorage.setItem(TOKEN_KEY, res.token);
      setCustomerToken(res.token);
      setCustomerUser(res.user);
      await refreshNotifications(res.token);
      runPendingCallback();
      return { success: true };
    }
    return { success: false, message: res.message || 'Đăng ký thất bại.' };
  };

  const logoutCustomer = async () => {
    if (customerToken) {
      await api.logoutCustomer(customerToken);
    }
    localStorage.removeItem(TOKEN_KEY);
    setCustomerToken(null);
    setCustomerUser(null);
    setNotifications([]);
  };

  const updateProfile = async (payload: Partial<CustomerUser>) => {
    if (!customerToken) return { success: false, message: 'Chưa đăng nhập.' };
    const res = await api.updateCustomerProfile(customerToken, payload);
    if (res.success && res.user) {
      setCustomerUser(res.user);
      return { success: true, message: res.message };
    }
    return { success: false, message: res.message || 'Lỗi cập nhật thông tin.' };
  };

  const markNotificationRead = async (id: string) => {
    await api.markNotificationRead(id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    if (!customerToken) return;
    await api.markAllNotificationsRead('customer', customerToken);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  return (
    <CustomerAuthContext.Provider
      value={{
        customerToken,
        customerUser,
        isCustomerLoggedIn: !!customerToken && !!customerUser,
        isLoading,
        isAuthModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        updateProfile,
        notifications,
        unreadNotificationsCount,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return ctx;
};
