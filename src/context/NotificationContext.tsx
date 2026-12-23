import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { notificationApi } from '../api/notificationApi';
import { AppNotification, NotificationCategory } from '../types/notification';
import { useAuth } from './AuthContext';

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  refreshNotifications: (params?: { isRead?: boolean; type?: NotificationCategory | 'ALL' }) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const notificationsRef = useRef<AppNotification[]>([]);
  notificationsRef.current = notifications;

  const refreshNotifications = useCallback(
    async (params?: { isRead?: boolean; type?: NotificationCategory | 'ALL' }) => {
      if (!isAuthenticated) {
        setNotifications([]);
        setServerUnreadCount(0);
        return;
      }

      setIsLoading(true);
      try {
        const [page, count] = await Promise.all([
          notificationApi.getNotifications({ ...params, page: 0, size: 40 }),
          notificationApi.getUnreadCount().catch(() => null),
        ]);
        setNotifications(page.items);
        if (count !== null) {
          setServerUnreadCount(count);
        } else {
          setServerUnreadCount(page.items.filter((i) => !i.isRead).length);
        }
      } catch {
        // Giữ state hiện tại nếu tạm lỗi mạng
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated],
  );

  useEffect(() => {
    if (isAuthenticated) {
      refreshNotifications();
    } else {
      setNotifications([]);
      setServerUnreadCount(0);
    }
  }, [isAuthenticated, refreshNotifications]);

  const unreadCount = useMemo(() => {
    if (serverUnreadCount !== null) return serverUnreadCount;
    return notifications.filter((item) => !item.isRead).length;
  }, [notifications, serverUnreadCount]);

  const markAsRead = useCallback(async (id: string) => {
    const wasUnread = notificationsRef.current.some((item) => item.id === id && !item.isRead);
    setNotifications((prev) =>
      prev.map((item) => (item.id === id && !item.isRead ? { ...item, isRead: true } : item)),
    );
    if (wasUnread) {
      setServerUnreadCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }
    try {
      await notificationApi.markAsRead(id);
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setServerUnreadCount(0);
    try {
      await notificationApi.markAllAsRead();
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  const dismissNotification = useCallback(async (id: string) => {
    const removedUnread = notificationsRef.current.some((item) => item.id === id && !item.isRead);
    setNotifications((prev) => prev.filter((item) => item.id !== id));
    if (removedUnread) {
      setServerUnreadCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }
    try {
      await notificationApi.deleteNotification(id);
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        dismissNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
