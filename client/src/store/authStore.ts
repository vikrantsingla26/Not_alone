import { create } from 'zustand';
import { Zone } from '../constants/zones.js';
import { connectSocket, disconnectSocket } from '../lib/socket.js';
import { useNotificationStore } from './notificationStore.js';

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  department?: string;
  year?: string;
  profileImage?: { url: string; publicId?: string };
  bio?: string;
  interests: string[];
  preferredActivities: string[];
  location?: { zone: Zone | null };
  role: 'student' | 'ambassador' | 'admin';
  canCreateCommunity?: boolean;
  isSuspended: boolean;
  onboardingCompleted: boolean;
  acceptedGuidelinesAt?: string | null;
  privacySettings?: {
    showInParticipantLists: boolean;
    allowConnectionRequests: 'everyone' | 'people_from_my_events';
    showInterests: boolean;
    showLocation?: boolean;
  };
  notificationPrefs?: {
    eventReminders: boolean;
    eventUpdates: boolean;
    connectionRequests: boolean;
    chatMessages: boolean;
  };
}

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: UserProfile | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
      setUser: (user) => {
    set({ user, isLoading: false, error: null });
    if (user) {
      connectSocket();
    } else {
      disconnectSocket();
      useNotificationStore.getState().reset();
    }
  },
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  logout: () => {
    disconnectSocket();
    useNotificationStore.getState().reset();
    set({ user: null, isLoading: false, error: null });
  },
}));
