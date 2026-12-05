import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Send,
  Check,
  X,
  ShieldAlert,
  Flag,
  MessageSquare,
  UserCheck,
  ArrowLeft,
  ChevronUp,
} from 'lucide-react';
import { api, ApiError } from '../../lib/api.js';
import { socket } from '../../lib/socket.js';
import { useAuthStore } from '../../store/authStore.js';
import { useNotificationStore } from '../../store/notificationStore.js';
import { Card } from '../../components/ui/Card.js';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { EmptyState } from '../../components/ui/EmptyState.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { Modal } from '../../components/ui/Modal.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';

interface ConnectionPeer {
  id: string;
  name: string;
  department: string;
  year: string;
  avatarUrl: string;
  zone: string | null;
  bio: string;
}

interface ConnectionItem {
  id: string;
  status: 'pending' | 'accepted' | 'declined' | 'blocked';
  direction: 'incoming' | 'outgoing';
  unreadCount?: number;
  user: ConnectionPeer;
  createdAt: string;
  updatedAt: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  to: string;
  body: string;
  createdAt: string;
}

interface MessageSendAck {
  ok: boolean;
  error?: string;
  message?: ChatMessage;
}

export const MessagesPage: React.FC = () => {
  const { user } = useAuthStore();
  const {
    unreadMessages,
    unreadByPeer,
    setActiveChatPeerId,
    clearPeerUnreadLocal,
    fetchUnreadMessages,
  } = useNotificationStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedUserId = searchParams.get('user');

  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const [activePeerId, setActivePeerId] = useState<string | null>(requestedUserId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const [toasts, setToasts] = useState<
    Array<{ id: string; type: ToastType; message: string }>
  >([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchConnections = useCallback(async () => {
    setLoadingConnections(true);
    setConnectionsError(null);
    try {
      const res = await api.get<ConnectionItem[]>('/connections');
      setConnections(res.data || []);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load connections.';
      setConnectionsError(msg);
    } finally {
      setLoadingConnections(false);
    }
  }, []);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const incomingRequests = useMemo(
    () =>
      connections.filter(
        (c) => c.status === 'pending' && c.direction === 'incoming'
      ),
    [connections]
  );

  const acceptedChats = useMemo(
    () => connections.filter((c) => c.status === 'accepted'),
    [connections]
  );

  const activeConnection = useMemo(
    () => acceptedChats.find((c) => c.user.id === activePeerId) || null,
    [acceptedChats, activePeerId]
  );

  useEffect(() => {
    if (requestedUserId && acceptedChats.some((c) => c.user.id === requestedUserId)) {
      setActivePeerId(requestedUserId);
    } else if (!activePeerId && acceptedChats.length > 0 && !requestedUserId) {
      // Auto-select first accepted chat on desktop
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setActivePeerId(acceptedChats[0].user.id);
      }
    }
  }, [acceptedChats, activePeerId, requestedUserId]);

  const fetchMessages = useCallback(async (peerId: string) => {
    setLoadingMessages(true);
    setMessagesError(null);
    clearPeerUnreadLocal(peerId);
    try {
      const res = await api.get<ChatMessage[]>(`/messages/${peerId}`);
      const list = res.data || [];
      setMessages(list);
      setHasMoreMessages(list.length === 50);
      fetchUnreadMessages();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load message history.';
      setMessagesError(msg);
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, [clearPeerUnreadLocal, fetchUnreadMessages]);

  useEffect(() => {
    setActiveChatPeerId(activePeerId);
    return () => setActiveChatPeerId(null);
  }, [activePeerId, setActiveChatPeerId]);

  useEffect(() => {
    if (activePeerId && activeConnection) {
      fetchMessages(activePeerId);
    } else {
      setMessages([]);
    }
  }, [activePeerId, activeConnection, fetchMessages]);

  // Auto-scroll when messages load or new message arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activePeerId]);

  // Socket event listeners for live messages and connection updates
  useEffect(() => {
    const myId = user?._id;

    const handleNewMessage = (incoming: ChatMessage) => {
      if (!activePeerId || !myId) return;
      const belongsToActive =
        (incoming.sender === activePeerId && incoming.to === myId) ||
        (incoming.sender === myId && incoming.to === activePeerId);

      if (belongsToActive) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
      }
    };

    const handleConnectionEvent = () => {
      fetchConnections();
    };

    socket.on('message:new', handleNewMessage);
    socket.on('connection:request', handleConnectionEvent);
    socket.on('connection:update', handleConnectionEvent);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('connection:request', handleConnectionEvent);
      socket.off('connection:update', handleConnectionEvent);
    };
  }, [activePeerId, user?._id, fetchConnections]);

  const handleLoadOlder = async () => {
    if (!activePeerId || messages.length === 0 || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0].createdAt;
      const res = await api.get<ChatMessage[]>(
        `/messages/${activePeerId}?before=${encodeURIComponent(oldest)}`
      );
      const older = res.data || [];
      setHasMoreMessages(older.length === 50);
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !seen.has(m.id));
        return [...uniqueOlder, ...prev];
      });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not load older messages.';
      addToast('error', msg);
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleRespond = async (
    connectionId: string,
    action: 'accept' | 'decline' | 'block'
  ) => {
    setRespondingId(connectionId);
    try {
      await api.patch(`/connections/${connectionId}`, { action });
      await fetchConnections();
      const label =
        action === 'accept'
          ? 'Connection accepted! You can now chat.'
          : action === 'decline'
          ? 'Connection request declined.'
          : 'User blocked.';
      addToast('success', label);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update connection.';
      addToast('error', msg);
    } finally {
      setRespondingId(null);
    }
  };

  const handleSendMessage = () => {
    if (!activePeerId || sending) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed.length > 1000) {
      addToast('error', 'Message cannot exceed 1000 characters.');
      return;
    }

    if (!socket.connected) {
      socket.connect();
    }

    setSending(true);
    socket.emit(
      'message:send',
      { to: activePeerId, body: trimmed },
      (ack?: MessageSendAck) => {
        setSending(false);
        if (!ack?.ok) {
          addToast('error', ack?.error || 'Could not deliver message.');
          return;
        }
        setDraft('');
        if (ack.message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === ack.message!.id)) return prev;
            return [...prev, ack.message!];
          });
        }
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerId) return;
    const trimmedReason = reportReason.trim();
    if (trimmedReason.length < 3) {
      addToast('error', 'Please describe the reason (at least 3 characters).');
      return;
    }

    setSubmittingReport(true);
    try {
      await api.post('/reports', {
        reportedUserId: activePeerId,
        reason: trimmedReason,
      });
      setReportOpen(false);
      setReportReason('');
      addToast('success', 'Safety report submitted to TIET administrators.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not submit report.';
      addToast('error', msg);
    } finally {
      setSubmittingReport(false);
    }
  };

  const selectChat = (peerId: string) => {
    setActivePeerId(peerId);
    setSearchParams({ user: peerId });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[72vh]">
        {/* Left Sidebar: Incoming Requests + Accepted Chats */}
        <div
          className={`md:col-span-4 space-y-6 ${
            activeConnection ? 'hidden md:block' : 'block'
          }`}
        >
          <Card padding="md" className="space-y-6 h-full">
            <div className="flex items-center justify-between border-b border-stone-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-serif text-stone-text">Messages</h1>
                  {unreadMessages > 0 && (
                    <Badge variant="terracotta" size="sm">
                      {unreadMessages} unread
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-stone-muted">
                  Real connections &amp; requests
                </p>
              </div>
              <Link to="/nearby">
                <Button variant="outline" size="sm">
                  Nearby
                </Button>
              </Link>
            </div>

            {loadingConnections && (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <Skeleton variant="circular" className="w-10 h-10" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingConnections && connectionsError && (
              <ErrorState
                message={connectionsError}
                onRetry={fetchConnections}
              />
            )}

            {!loadingConnections && !connectionsError && (
              <div className="space-y-6">
                {/* Incoming Requests */}
                {incomingRequests.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-terracotta">
                        Incoming Requests ({incomingRequests.length})
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-cream/70 border border-stone-border space-y-3"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar
                              name={req.user.name}
                              src={req.user.avatarUrl}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-stone-text truncate">
                                {req.user.name}
                              </p>
                              <p className="text-[11px] text-stone-muted truncate">
                                {[req.user.department, req.user.year, req.user.zone]
                                  .filter(Boolean)
                                  .join(' • ') || 'TIET Peer'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              className="flex-1 text-xs py-1.5"
                              disabled={respondingId === req.id}
                              leftIcon={<Check className="w-3.5 h-3.5" />}
                              onClick={() => handleRespond(req.id, 'accept')}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="px-2.5 py-1.5"
                              disabled={respondingId === req.id}
                              onClick={() => handleRespond(req.id, 'decline')}
                              aria-label="Decline request"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="px-2.5 py-1.5 text-red-600 hover:bg-red-50"
                              disabled={respondingId === req.id}
                              onClick={() => handleRespond(req.id, 'block')}
                              aria-label="Block user"
                              title="Block user"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Accepted Chats */}
                <div className="space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-forest block">
                    Accepted Chats ({acceptedChats.length})
                  </span>

                  {acceptedChats.length === 0 ? (
                    <div className="p-6 text-center rounded-2xl border border-dashed border-stone-border bg-cream/40 space-y-2">
                      <UserCheck className="w-5 h-5 text-forest mx-auto" />
                      <p className="text-xs font-semibold text-stone-text">
                        No active chats yet
                      </p>
                      <p className="text-[11px] text-stone-muted">
                        Connect with peers in Nearby to start chatting.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {acceptedChats.map((chat) => {
                        const isActive = chat.user.id === activePeerId;
                        const threadUnread =
                          unreadByPeer[chat.user.id] ?? chat.unreadCount ?? 0;
                        return (
                          <button
                            key={chat.id}
                            type="button"
                            onClick={() => selectChat(chat.user.id)}
                            className={`w-full p-3 rounded-2xl text-left transition-all flex items-center gap-3 border ${
                              isActive
                                ? 'bg-forest text-cream border-forest shadow-soft'
                                : 'bg-white text-stone-text border-stone-border/70 hover:bg-cream/60'
                            }`}
                          >
                            <Avatar
                              name={chat.user.name}
                              src={chat.user.avatarUrl}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-bold truncate">
                                  {chat.user.name}
                                </p>
                                {!isActive && threadUnread > 0 && (
                                  <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-terracotta text-white text-[10px] font-bold leading-none shrink-0">
                                    {threadUnread > 99 ? '99+' : threadUnread}
                                  </span>
                                )}
                              </div>
                              <p
                                className={`text-[11px] truncate ${
                                  isActive ? 'text-sage-light' : 'text-stone-muted'
                                }`}
                              >
                                {[chat.user.zone, chat.user.department]
                                  .filter(Boolean)
                                  .join(' • ') || 'Connected peer'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Pane: Active Chat */}
        <div
          className={`md:col-span-8 ${
            activeConnection ? 'block' : 'hidden md:block'
          }`}
        >
          {!activeConnection ? (
            <Card className="h-full min-h-[60vh] flex items-center justify-center">
              <EmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="Select a conversation"
                description="Choose an accepted peer from the sidebar or accept an incoming request to start chatting."
                className="border-0 bg-transparent"
              />
            </Card>
          ) : (
            <Card
              padding="none"
              className="flex flex-col h-[72vh] overflow-hidden"
            >
              {/* Chat Header */}
              <div className="px-5 py-4 border-b border-stone-border bg-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePeerId(null);
                      setSearchParams({});
                    }}
                    className="md:hidden p-1.5 rounded-xl text-stone-muted hover:bg-cream"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <Avatar
                    name={activeConnection.user.name}
                    src={activeConnection.user.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-stone-text truncate">
                        {activeConnection.user.name}
                      </h2>
                      {activeConnection.user.zone && (
                        <Badge variant="sage" size="sm">
                          {activeConnection.user.zone}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-muted truncate">
                      {[activeConnection.user.department, activeConnection.user.year]
                        .filter(Boolean)
                        .join(' • ') || 'Verified TIET Student'}
                    </p>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-stone-muted hover:text-red-600 hover:bg-red-50 shrink-0"
                  leftIcon={<Flag className="w-3.5 h-3.5" />}
                  onClick={() => setReportOpen(true)}
                >
                  Report
                </Button>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-cream/40">
                {hasMoreMessages && (
                  <div className="text-center pb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={loadingOlder}
                      leftIcon={<ChevronUp className="w-3.5 h-3.5" />}
                      onClick={handleLoadOlder}
                    >
                      Load older messages
                    </Button>
                  </div>
                )}

                {loadingMessages && (
                  <div className="space-y-3 py-4">
                    <Skeleton className="h-10 w-2/3" />
                    <Skeleton className="h-10 w-1/2 ml-auto" />
                    <Skeleton className="h-10 w-3/5" />
                  </div>
                )}

                {!loadingMessages && messagesError && (
                  <ErrorState
                    message={messagesError}
                    onRetry={() => fetchMessages(activeConnection.user.id)}
                  />
                )}

                {!loadingMessages && !messagesError && messages.length === 0 && (
                  <div className="py-12 text-center text-xs text-stone-muted">
                    Say hello to {activeConnection.user.name.split(' ')[0]}! Messages are private between accepted connections.
                  </div>
                )}

                {!loadingMessages &&
                  !messagesError &&
                  messages.map((msg) => {
                    const isMine = msg.sender === user?._id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-soft ${
                            isMine
                              ? 'bg-forest text-cream rounded-br-sm'
                              : 'bg-white text-stone-text border border-stone-border rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.body}
                          </p>
                          <span
                            className={`block text-[10px] mt-1 ${
                              isMine ? 'text-sage-light/80 text-right' : 'text-stone-muted'
                            }`}
                          >
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <div className="p-4 border-t border-stone-border bg-white space-y-2">
                <div className="flex items-end gap-2.5">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value.slice(0, 1000))}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a message... (Press Enter to send)"
                    rows={1}
                    maxLength={1000}
                    className="flex-1 resize-none rounded-xl border border-stone-border bg-cream/40 px-4 py-2.5 text-sm text-stone-text placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest"
                  />
                  <Button
                    variant="primary"
                    size="md"
                    disabled={!draft.trim() || sending}
                    isLoading={sending}
                    onClick={handleSendMessage}
                    aria-label="Send message"
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Send
                  </Button>
                </div>
                <div className="flex items-center justify-between text-[11px] text-stone-muted px-1">
                  <span>Keep conversations respectful and safe.</span>
                  <span>{draft.length} / 1000</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Report User Modal */}
      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report safety concern"
        description={`Submit a confidential safety report regarding ${activeConnection?.user.name || 'this student'} to TIET administrators.`}
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <Textarea
            label="Reason for report"
            placeholder="Describe what happened..."
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            maxLength={500}
            rows={4}
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setReportOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              isLoading={submittingReport}
            >
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default MessagesPage;
