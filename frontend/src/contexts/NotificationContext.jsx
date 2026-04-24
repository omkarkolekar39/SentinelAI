import { createContext, useEffect, useEffectEvent, useState } from 'react';

import { deleteAllNotifications, getNotifications, markAllNotificationsRead } from '../api/profileEndpoints';
import { useAuth } from '../hooks/useAuth';

export const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  refreshNotifications: async () => {},
  markAllAsRead: async () => {},
  clearAllNotifications: async () => {},
});

export function NotificationProvider({ children }) {
  const { token, user, refreshProfile } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const syncProfile = useEffectEvent(refreshProfile);

  async function refreshNotifications() {
    if (!token) {
      setNotifications([]);
      return;
    }

    try {
      const items = await getNotifications();
      setNotifications(items);
    } catch {
      setNotifications([]);
    }
  }

  async function markAllAsRead() {
    if (!token) {
      return;
    }
    await markAllNotificationsRead();
    await refreshNotifications();
  }

  async function clearAllNotifications() {
    if (!token) {
      return;
    }
    await deleteAllNotifications();
    setNotifications([]);
  }

  useEffect(() => {
    async function loadNotifications() {
      if (!token) {
        setNotifications([]);
        return;
      }

      await syncProfile();
      try {
        const items = await getNotifications();
        setNotifications(items);
      } catch {
        setNotifications([]);
      }
    }

    loadNotifications();
    if (!token) {
      return undefined;
    }

    const interval = setInterval(() => {
      loadNotifications();
    }, 20000);
    return () => clearInterval(interval);
  }, [token, user?.username]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount: notifications.filter((item) => !item.is_read).length,
        refreshNotifications,
        markAllAsRead,
        clearAllNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
