import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { AppRoutes } from './routes/AppRoutes.js';
import { useAuthStore, UserProfile } from './store/authStore.js';
import { useThemeStore } from './store/themeStore.js';
import { api } from './lib/api.js';
import { socket } from './lib/socket.js';
import { ToastContainer, ToastType } from './components/ui/Toast.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setUser, setLoading } = useAuthStore();
  const { isDark } = useThemeStore();
  const [toasts, setToasts] = useState<
    Array<{ id: string; type: ToastType; message: string }>
  >([]);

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

  // Listen for live admin announcements and show toast notifications
  useEffect(() => {
    const handleAnnouncement = (ann: { title: string; body: string }) => {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev,
        { id, type: 'info', message: `${ann.title}: ${ann.body}` },
      ]);
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    };

    socket.on('announcement:new', handleAnnouncement);
    return () => {
      socket.off('announcement:new', handleAnnouncement);
    };
  }, []);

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
