import { create } from 'zustand';
import { api } from '../lib/api.js';

export type LiveNotificationType =
  | 'connection_request'
  | 'connection_accepted'
  | 'new_message'
  | 'announcement'
  | 'event_update'
  | 'support_message'
  | 'support_reply';

export interface NotificationItem {
  id: string;
  type: LiveNotificationType;
  title: string;
  body: string;
  link: string;
  meta: {
    fromUserId?: string;
    eventId?: string;
    connectionId?: string;
    announcementId?: string;
  };
  readAt: string | null;
  createdAt: string;
}

interface NotificationsPayload {
  items: NotificationItem[];
  unreadCount: number;
}

interface UnreadMessagesPayload {
  unreadCount: number;
  byPeer: Record<string, number>;
}

interface NotificationState {
  notifications: NotificationItem[];
  unreadNotifications: number;
  unreadMessages: number;
  unreadByPeer: Record<string, number>;
  activeChatPeerId: string | null;
  loading: boolean;

  setActiveChatPeerId: (peerId: string | null) => void;
  fetchNotifications: () => Promise<void>;
  fetchUnreadMessages: () => Promise<void>;
  pushLiveNotification: (item: NotificationItem) => void;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  incrementUnreadMessage: (fromUserId: string) => void;
  markPeerMessagesRead: (peerId: string) => Promise<void>;
  clearPeerUnreadLocal: (peerId: string) => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadNotifications: 0,
  unreadMessages: 0,
  unreadByPeer: {},
  activeChatPeerId: null,
  loading: false,

  setActiveChatPeerId: (peerId) => set({ activeChatPeerId: peerId }),

  fetchNotifications: async () => {
    set({ loading: true });
    try {
      const res = await api.get<NotificationsPayload>('/notifications');
      if (res.data) {
        set({
          notifications: res.data.items || [],
          unreadNotifications: res.data.unreadCount || 0,
        });
      }
    } catch {
      // Ignore unauthenticated errors
    } finally {
      set({ loading: false });
    }
  },

  fetchUnreadMessages: async () => {
    try {
      const res = await api.get<UnreadMessagesPayload>('/messages/unread-count');
      if (res.data) {
        set({
          unreadMessages: res.data.unreadCount || 0,
          unreadByPeer: res.data.byPeer || {},
        });
      }
    } catch {
      // Ignore unauthenticated errors
    }
  },

  pushLiveNotification: (item) => {
    set((state) => {
      if (state.notifications.some((n) => n.id === item.id)) {
        return state;
      }
      return {
        notifications: [item, ...state.notifications].slice(0, 50),
        unreadNotifications: item.readAt
          ? state.unreadNotifications
          : state.unreadNotifications + 1,
      };
    });
  },

  markNotificationRead: async (id) => {
    const existing = get().notifications.find((n) => n.id === id);
    if (existing?.readAt) return;

    const nowIso = new Date().toISOString();
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, readAt: nowIso } : n
      ),
      unreadNotifications: Math.max(0, state.unreadNotifications - 1),
    }));

    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      get().fetchNotifications();
    }
  },

  markAllNotificationsRead: async () => {
    const nowIso = new Date().toISOString();
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.readAt ? n : { ...n, readAt: nowIso }
      ),
      unreadNotifications: 0,
    }));

    try {
      await api.post('/notifications/read-all');
    } catch {
      get().fetchNotifications();
    }
  },

  incrementUnreadMessage: (fromUserId) => {
    set((state) => {
      const nextByPeer = {
        ...state.unreadByPeer,
        [fromUserId]: (state.unreadByPeer[fromUserId] || 0) + 1,
      };
      const total = Object.values(nextByPeer).reduce((sum, n) => sum + n, 0);
      return {
        unreadByPeer: nextByPeer,
        unreadMessages: total,
      };
    });
  },

  clearPeerUnreadLocal: (peerId) => {
    const nowIso = new Date().toISOString();
    set((state) => {
      const nextByPeer = { ...state.unreadByPeer };
      delete nextByPeer[peerId];
      const total = Object.values(nextByPeer).reduce((sum, n) => sum + n, 0);

      let clearedNotifs = 0;
      const nextNotifs = state.notifications.map((n) => {
        if (
          !n.readAt &&
          n.type === 'new_message' &&
          n.meta?.fromUserId === peerId
        ) {
          clearedNotifs += 1;
          return { ...n, readAt: nowIso };
        }
        return n;
      });

      return {
        unreadByPeer: nextByPeer,
        unreadMessages: total,
        notifications: nextNotifs,
        unreadNotifications: Math.max(0, state.unreadNotifications - clearedNotifs),
      };
    });
  },

  markPeerMessagesRead: async (peerId) => {
    get().clearPeerUnreadLocal(peerId);
    try {
      await api.patch(`/messages/${peerId}/read`);
    } catch {
      get().fetchUnreadMessages();
    }
  },

  reset: () =>
    set({
      notifications: [],
      unreadNotifications: 0,
      unreadMessages: 0,
      unreadByPeer: {},
      activeChatPeerId: null,
      loading: false,
    }),
}));
