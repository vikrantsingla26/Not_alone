import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { AppRoutes } from './routes/AppRoutes.js';
import { useAuthStore, UserProfile } from './store/authStore.js';
import { useThemeStore } from './store/themeStore.js';
import {
  NotificationItem,
  useNotificationStore,
} from './store/notificationStore.js';
import { api } from './lib/api.js';
import { socket } from './lib/socket.js';
import { ToastContainer, ToastItem } from './components/ui/Toast.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const { user, setUser, setLoading } = useAuthStore();
  const { isDark } = useThemeStore();
  const {
    fetchNotifications,
    fetchUnreadMessages,
    pushLiveNotification,
    incrementUnreadMessage,
    markPeerMessagesRead,
  } = useNotificationStore();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Synchronize dark theme class on document element at mount
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Hydrate authenticated user via TanStack Query
  const { data, isLoading, isError } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      try {
        const response = await api.get<UserProfile>('/users/me');
        return response.data || null;
      } catch {
        return null;
      }
    },
  });

  useEffect(() => {
    if (isLoading) {
      setLoading(true);
    } else {
      setUser(data || null);
    }
  }, [data, isLoading, isError, setUser, setLoading]);

  // Hydrate live notifications and unread message counts after login
  useEffect(() => {
    if (user?._id) {
      fetchNotifications();
      fetchUnreadMessages();
    }
  }, [user?._id, fetchNotifications, fetchUnreadMessages]);

  // Global Socket.IO listeners for real-time notifications, messages, and announcements
  useEffect(() => {
    const handleNotification = (notif: NotificationItem) => {
      pushLiveNotification(notif);

      const { activeChatPeerId } = useNotificationStore.getState();
      const onMessagesRoute = window.location.pathname.startsWith('/messages');
      const isActiveThreadMessage =
        notif.type === 'new_message' &&
        onMessagesRoute &&
        Boolean(notif.meta?.fromUserId && activeChatPeerId === notif.meta.fromUserId);

      if (isActiveThreadMessage) {
        return;
      }

      const id = `notif-${notif.id}-${Date.now()}`;
      const safeLink =
        notif.link && notif.link.startsWith('/') && !notif.link.startsWith('//')
          ? notif.link
          : undefined;

      setToasts((prev) => [
        ...prev,
        {
          id,
          type: 'info',
          title: notif.title,
          message: notif.body,
          actionLabel: safeLink
            ? notif.type === 'new_message'
              ? 'Open Chat'
              : 'View'
            : undefined,
          onAction: safeLink ? () => navigate(safeLink) : undefined,
        },
      ]);
    };

    const handleLiveMessage = (msg: { sender: string; to: string }) => {
      if (!user?._id || msg.sender === user._id) return;

      const { activeChatPeerId } = useNotificationStore.getState();
      const onMessagesRoute = window.location.pathname.startsWith('/messages');
      if (onMessagesRoute && activeChatPeerId === msg.sender) {
        markPeerMessagesRead(msg.sender);
      } else {
        incrementUnreadMessage(msg.sender);
      }
    };

    const handleAnnouncement = () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    };

    socket.on('notification:new', handleNotification);
    socket.on('message:new', handleLiveMessage);
    socket.on('announcement:new', handleAnnouncement);
    return () => {
      socket.off('notification:new', handleNotification);
      socket.off('message:new', handleLiveMessage);
      socket.off('announcement:new', handleAnnouncement);
    };
  }, [
    user?._id,
    navigate,
    pushLiveNotification,
    incrementUnreadMessage,
    markPeerMessagesRead,
  ]);

  return (
    <>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthInitializer>
          <AppRoutes />
        </AuthInitializer>
      </BrowserRouter>
    </QueryClientProvider>
  );
};
export default App;
