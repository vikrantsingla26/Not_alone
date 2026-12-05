import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, MapPin, Calendar, MessageSquare, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { useNotificationStore } from '../../store/notificationStore.js';

export const BottomNav: React.FC = () => {
  const { user } = useAuthStore();
  const { unreadMessages } = useNotificationStore();

  if (!user) return null;

  const navItems = [
    { label: 'Home', path: '/dashboard', icon: <Home className="w-5 h-5" /> },
    { label: 'Nearby', path: '/nearby', icon: <MapPin className="w-5 h-5" /> },
    { label: 'Events', path: '/events', icon: <Calendar className="w-5 h-5" /> },
    {
      label: 'Messages',
      path: '/messages',
      icon: (
        <span className="relative">
          <MessageSquare className="w-5 h-5" />
          {unreadMessages > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-terracotta text-white text-[9px] font-bold flex items-center justify-center leading-none">
              {unreadMessages > 99 ? '99+' : unreadMessages}
            </span>
          )}
        </span>
      ),
    },
    { label: 'Profile', path: `/profile/${user._id}`, icon: <User className="w-5 h-5" /> },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-border px-3 py-1.5 flex items-center justify-around shadow-card">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `flex flex-col items-center py-1.5 px-3 rounded-xl text-[10px] font-medium transition-colors ${
              isActive
                ? 'text-forest font-semibold'
                : 'text-stone-muted hover:text-stone-text'
            }`
          }
        >
          {item.icon}
          <span className="mt-0.5">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};
