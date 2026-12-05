import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Bug,
  Calendar,
  CheckCheck,
  LifeBuoy,
  Megaphone,
  MessageSquare,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  LiveNotificationType,
  NotificationItem,
  useNotificationStore,
} from '../../store/notificationStore.js';

const TYPE_ICON: Record<LiveNotificationType, React.ReactNode> = {
  connection_request: <UserPlus className="w-4 h-4 text-terracotta shrink-0" />,
  connection_accepted: <UserCheck className="w-4 h-4 text-forest shrink-0" />,
  new_message: <MessageSquare className="w-4 h-4 text-forest shrink-0" />,
  announcement: <Megaphone className="w-4 h-4 text-terracotta shrink-0" />,
  event_update: <Calendar className="w-4 h-4 text-forest shrink-0" />,
  support_message: <Bug className="w-4 h-4 text-terracotta shrink-0" />,
  support_reply: <LifeBuoy className="w-4 h-4 text-forest shrink-0" />,
};

const formatRelativeTime = (iso: string): string => {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const {
    notifications,
    unreadNotifications,
    loading,
    markNotificationRead,
    markAllNotificationsRead,
  } = useNotificationStore();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleOpenNotification = async (item: NotificationItem) => {
    setOpen(false);
    if (!item.readAt) {
      await markNotificationRead(item.id);
    }
    if (item.link && item.link.startsWith('/') && !item.link.startsWith('//')) {
      navigate(item.link);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Live notifications"
        className="relative p-2 rounded-full text-stone-muted hover:text-forest hover:bg-cream transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-sm">
            {unreadNotifications > 99 ? '99+' : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-card border border-stone-border overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-stone-border/70 flex items-center justify-between bg-cream/40">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-text">
                Live Notifications
              </span>
              {unreadNotifications > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta text-[10px] font-bold">
                  {unreadNotifications} new
                </span>
              )}
            </div>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-stone-border/50">
            {loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-muted">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <Bell className="w-5 h-5 text-stone-muted mx-auto" />
                <p className="text-xs font-semibold text-stone-text">
                  You&apos;re all caught up
                </p>
                <p className="text-[11px] text-stone-muted">
                  Messages, connection requests, and announcements appear here live.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !item.readAt;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenNotification(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                      isUnread
                        ? 'bg-sage-light/25 hover:bg-sage-light/40'
                        : 'bg-white hover:bg-cream/60'
                    }`}
                  >
                    <div className="mt-0.5 p-1.5 rounded-xl bg-cream border border-stone-border/70">
                      {TYPE_ICON[item.type]}
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-stone-text truncate">
                          {item.title}
                        </p>
                        <span className="text-[10px] text-stone-muted shrink-0">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-muted line-clamp-2 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-terracotta shrink-0 mt-1.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
