import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  Calendar,
  AlertTriangle,
  Search,
  MessageSquare,
  UserCheck,
  Sparkles,
  Megaphone,
  Plus,
  Eye,
  Ban,
  CheckCircle2,
  Trash2,
  LifeBuoy,
  Mail,
} from 'lucide-react';
import { api, ApiError } from '../../lib/api.js';
import { ZONES } from '../../constants/zones.js';
import { useAuthStore } from '../../store/authStore.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Tabs } from '../../components/ui/Tabs.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Modal } from '../../components/ui/Modal.js';
import { Pagination } from '../../components/ui/Pagination.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';
import { EventItem } from '../events/EventsDiscoveryPage.js';
import { EventForm, EventFormValues } from '../events/EventForm.js';
import { EventCategory, VerifiedVenue } from '../../constants/venues.js';
import { CommunityItem } from '../communities/types.js';
import { CreateCommunityModal } from '../communities/CreateCommunityModal.js';
import { ContactStatus, SupportTicketItem } from '../contact/ContactPage.js';
import { SUPPORT_EMAIL } from '../../constants/support.js';

interface AdminStats {
  totalUsers: number;
  newUsers7d: number;
  onboardedCount: number;
  usersPerZone: Array<{ zone: string; count: number }>;
  activeEvents: number;
  pendingReports: number;
  messagesSent7d: number;
  openSupportMessages?: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  zone: string | null;
  role: 'student' | 'ambassador' | 'admin';
  canCreateCommunity: boolean;
  status: 'active' | 'suspended' | 'deleted';
  createdAt: string;
}

interface ReportContextMessage {
  id: string;
  sender: string;
  body: string;
  createdAt: string;
  isReported: boolean;
}

interface AdminReportRow {
  id: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  reason: string;
  resolutionNote: string;
  createdAt: string;
  reporter: { id: string; name: string; email: string; zone: string | null } | null;
  reportedUser: {
    id: string;
    name: string;
    email: string;
    role: string;
    isSuspended: boolean;
    zone: string | null;
  } | null;
  messageId: string | null;
  messageContext: ReportContextMessage[] | null;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  target: string;
  createdAt: string;
  createdBy: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  ip: string;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: string } | null;
}

export const AdminDashboardPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab);
    setSearchParams(nextTab === 'overview' ? {} : { tab: nextTab });
  };

  const [toasts, setToasts] = useState<
    Array<{ id: string; type: ToastType; message: string }>
  >([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Overview stats
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await api.get<AdminStats>('/admin/stats');
      setStats(res.data || null);
    } catch (err) {
      setStatsError(err instanceof ApiError ? err.message : 'Failed to load stats');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Users tab state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userZoneFilter, setUserZoneFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [suspendTarget, setSuspendTarget] = useState<AdminUserRow | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [userActionBusy, setUserActionBusy] = useState(false);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams({ page: String(userPage) });
      if (userSearch.trim()) params.set('search', userSearch.trim());
      if (userZoneFilter) params.set('zone', userZoneFilter);
      if (userStatusFilter !== 'all') params.set('status', userStatusFilter);
      const res = await api.get<AdminUserRow[]>(`/admin/users?${params.toString()}`);
      setUsers(res.data || []);
      setUserTotalPages(res.meta?.totalPages || 1);
    } catch (err) {
      setUsersError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  }, [userPage, userSearch, userZoneFilter, userStatusFilter]);

  // Reports tab state
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [reportStatusFilter, setReportStatusFilter] = useState('all');
  const [reportPage, setReportPage] = useState(1);
  const [reportTotalPages, setReportTotalPages] = useState(1);
  const [selectedReport, setSelectedReport] = useState<AdminReportRow | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [reportActionBusy, setReportActionBusy] = useState(false);

  const fetchReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError(null);
    try {
      const params = new URLSearchParams({ page: String(reportPage) });
      if (reportStatusFilter !== 'all') params.set('status', reportStatusFilter);
      const res = await api.get<AdminReportRow[]>(`/admin/reports?${params.toString()}`);
      setReports(res.data || []);
      setReportTotalPages(res.meta?.totalPages || 1);
    } catch (err) {
      setReportsError(err instanceof ApiError ? err.message : 'Failed to load reports');
    } finally {
      setReportsLoading(false);
    }
  }, [reportPage, reportStatusFilter]);

  // Events tab state
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [attendeeModalEvent, setAttendeeModalEvent] = useState<EventItem | null>(null);
  const [eventAttendees, setEventAttendees] = useState<
    Array<{ id: string; name: string; email: string; zone: string | null; role: string }>
  >([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  const fetchEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError(null);
    try {
      const res = await api.get<EventItem[]>('/events?status=all');
      setEvents(res.data || []);
    } catch (err) {
      setEventsError(err instanceof ApiError ? err.message : 'Failed to load events');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  // Communities tab state
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(false);
  const [communitiesError, setCommunitiesError] = useState<string | null>(null);
  const [communityModalOpen, setCommunityModalOpen] = useState(false);
  const [deleteCommunityTarget, setDeleteCommunityTarget] =
    useState<CommunityItem | null>(null);
  const [deletingCommunity, setDeletingCommunity] = useState(false);

  const fetchCommunities = useCallback(async () => {
    setCommunitiesLoading(true);
    setCommunitiesError(null);
    try {
      const res = await api.get<CommunityItem[]>('/communities');
      setCommunities(res.data || []);
    } catch (err) {
      setCommunitiesError(
        err instanceof ApiError ? err.message : 'Failed to load communities'
      );
    } finally {
      setCommunitiesLoading(false);
    }
  }, []);

  // Announcements tab state
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [annLoading, setAnnLoading] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTarget, setAnnTarget] = useState('all');
  const [sendingAnn, setSendingAnn] = useState(false);

  const fetchAnnouncements = useCallback(async () => {
    setAnnLoading(true);
    try {
      const res = await api.get<AnnouncementRow[]>('/admin/announcements');
      setAnnouncements(res.data || []);
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Failed to load announcements');
    } finally {
      setAnnLoading(false);
    }
  }, [addToast]);

  // Audit tab state
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditActor, setAuditActor] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);

  const fetchAudit = useCallback(async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const params = new URLSearchParams({ page: String(auditPage) });
      if (auditActor.trim()) params.set('actor', auditActor.trim());
      if (auditAction.trim()) params.set('action', auditAction.trim());
      const res = await api.get<AuditLogRow[]>(`/admin/audit?${params.toString()}`);
      setAuditLogs(res.data || []);
      setAuditTotalPages(res.meta?.totalPages || 1);
    } catch (err) {
      setAuditError(err instanceof ApiError ? err.message : 'Failed to load audit logs');
    } finally {
      setAuditLoading(false);
    }
  }, [auditPage, auditActor, auditAction]);

  // Support / Bug messages tab state
  const [supportTickets, setSupportTickets] = useState<SupportTicketItem[]>([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState<string | null>(null);
  const [supportStatusFilter, setSupportStatusFilter] = useState('all');
  const [supportCategoryFilter, setSupportCategoryFilter] = useState('all');
  const [supportPage, setSupportPage] = useState(1);
  const [supportTotalPages, setSupportTotalPages] = useState(1);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [ticketReply, setTicketReply] = useState('');
  const [ticketStatus, setTicketStatus] = useState<ContactStatus>('resolved');
  const [savingTicket, setSavingTicket] = useState(false);

  const fetchSupportTickets = useCallback(async () => {
    setSupportLoading(true);
    setSupportError(null);
    try {
      const params = new URLSearchParams({ page: String(supportPage) });
      if (supportStatusFilter !== 'all') params.set('status', supportStatusFilter);
      if (supportCategoryFilter !== 'all') params.set('category', supportCategoryFilter);
      const res = await api.get<{ items: SupportTicketItem[]; openCount: number }>(
        `/admin/contact?${params.toString()}`
      );
      setSupportTickets(res.data?.items || []);
      setSupportTotalPages(res.meta?.totalPages || 1);
    } catch (err) {
      setSupportError(
        err instanceof ApiError ? err.message : 'Failed to load support messages'
      );
    } finally {
      setSupportLoading(false);
    }
  }, [supportPage, supportStatusFilter, supportCategoryFilter]);

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSavingTicket(true);
    try {
      await api.patch(`/admin/contact/${selectedTicket.id}`, {
        status: ticketStatus,
        adminReply: ticketReply.trim(),
      });
      addToast('success', 'Support message updated.');
      setSelectedTicket(null);
      setTicketReply('');
      fetchSupportTickets();
      fetchStats();
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to update message.'
      );
    } finally {
      setSavingTicket(false);
    }
  };

  // Initial & tab-driven fetches
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    else if (activeTab === 'reports') fetchReports();
    else if (activeTab === 'events') fetchEvents();
    else if (activeTab === 'communities') fetchCommunities();
    else if (activeTab === 'support') fetchSupportTickets();
    else if (activeTab === 'announcements') fetchAnnouncements();
    else if (activeTab === 'audit') fetchAudit();
  }, [
    activeTab,
    fetchUsers,
    fetchReports,
    fetchEvents,
    fetchCommunities,
    fetchSupportTickets,
    fetchAnnouncements,
    fetchAudit,
  ]);

  // User Actions
  const handleSuspendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget || suspendReason.trim().length < 3) {
      addToast('error', 'Please enter a reason (min 3 characters).');
      return;
    }
    setUserActionBusy(true);
    try {
      const actionPath =
        suspendTarget.status === 'suspended' ? 'unsuspend' : 'suspend';
      await api.patch(`/admin/users/${suspendTarget.id}/${actionPath}`, {
        reason: suspendReason.trim(),
      });
      addToast(
        'success',
        actionPath === 'suspend'
          ? `${suspendTarget.name} suspended and sessions revoked.`
          : `${suspendTarget.name} unsuspended.`
      );
      setSuspendTarget(null);
      setSuspendReason('');
      fetchUsers();
      fetchStats();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Action failed.');
    } finally {
      setUserActionBusy(false);
    }
  };

  const handleToggleAmbassador = async (u: AdminUserRow) => {
    const nextRole = u.role === 'ambassador' ? 'student' : 'ambassador';
    try {
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      addToast('success', `${u.name} is now ${nextRole}.`);
      fetchUsers();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Role update failed.');
    }
  };

  const handleToggleCommunityCreator = async (u: AdminUserRow) => {
    const nextAllowed = !u.canCreateCommunity;
    try {
      await api.patch(`/admin/users/${u.id}/community-role`, {
        canCreateCommunity: nextAllowed,
      });
      addToast(
        'success',
        nextAllowed
          ? `${u.name} can now create communities.`
          : `Revoked community creation permission from ${u.name}.`
      );
      fetchUsers();
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Community role update failed.'
      );
    }
  };

  const handleRemoveCommunity = async () => {
    if (!deleteCommunityTarget) return;
    setDeletingCommunity(true);
    try {
      await api.delete(`/communities/${deleteCommunityTarget.id}`);
      setCommunities((prev) =>
        prev.filter((c) => c.id !== deleteCommunityTarget.id)
      );
      addToast(
        'success',
        `Removed community "${deleteCommunityTarget.name}".`
      );
      setDeleteCommunityTarget(null);
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to remove community.'
      );
    } finally {
      setDeletingCommunity(false);
    }
  };

  // Report Actions
  const handleReportDecision = async (
    status: 'reviewing' | 'resolved' | 'dismissed',
    suspendReported = false
  ) => {
    if (!selectedReport) return;
    setReportActionBusy(true);
    try {
      await api.patch(`/admin/reports/${selectedReport.id}`, {
        status,
        resolutionNote: resolutionNote.trim(),
        ...(suspendReported ? { action: 'suspend_reported_user' } : {}),
      });
      addToast(
        'success',
        suspendReported
          ? 'Report resolved and reported user suspended.'
          : `Report marked as ${status}.`
      );
      setSelectedReport(null);
      setResolutionNote('');
      fetchReports();
      fetchStats();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Failed to update report.');
    } finally {
      setReportActionBusy(false);
    }
  };

  // Event Actions
  const handleSaveEvent = async (values: EventFormValues) => {
    setSavingEvent(true);
    try {
      if (editingEvent) {
        await api.patch(`/events/${editingEvent.id}`, values);
        addToast('success', 'Event updated.');
      } else {
        await api.post('/events', values);
        addToast('success', 'Event created.');
      }
      setEventModalOpen(false);
      setEditingEvent(null);
      fetchEvents();
      fetchStats();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Failed to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleCancelEvent = async (evt: EventItem) => {
    try {
      await api.patch(`/events/${evt.id}`, { status: 'cancelled' });
      addToast('success', `Cancelled "${evt.title}".`);
      fetchEvents();
      fetchStats();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Failed to cancel event.');
    }
  };

  const openAttendeeModal = async (evt: EventItem) => {
    setAttendeeModalEvent(evt);
    setLoadingAttendees(true);
    try {
      const res = await api.get<typeof eventAttendees>(`/events/${evt.id}/attendees`);
      setEventAttendees(res.data || []);
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Could not fetch attendees.');
    } finally {
      setLoadingAttendees(false);
    }
  };

  // Announcement Actions
  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (annTitle.trim().length < 3 || annBody.trim().length < 5) {
      addToast('error', 'Provide a title (3+ chars) and body (5+ chars).');
      return;
    }
    setSendingAnn(true);
    try {
      await api.post('/admin/announcements', {
        title: annTitle.trim(),
        body: annBody.trim(),
        target: annTarget,
      });
      addToast('success', 'Announcement sent to live students.');
      setAnnTitle('');
      setAnnBody('');
      fetchAnnouncements();
    } catch (err) {
      addToast('error', err instanceof ApiError ? err.message : 'Failed to broadcast.');
    } finally {
      setSendingAnn(false);
    }
  };

  const maxZoneCount = Math.max(
    1,
    ...(stats?.usersPerZone.map((z) => z.count) || [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-border">
        <div className="space-y-2">
          <Badge variant="forest">Campus Administration</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
            Admin Portal
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted">
            Manage TIET student accounts, moderation reports, campus events, live announcements, and security audit logs.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="overflow-x-auto pb-1">
        <Tabs
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'users', label: 'Users' },
            { id: 'reports', label: 'Reports', count: stats?.pendingReports },
            { id: 'events', label: 'Events' },
            { id: 'communities', label: 'Communities' },
            { id: 'support', label: 'Support & Bugs', count: stats?.openSupportMessages },
            { id: 'announcements', label: 'Announcements' },
            { id: 'audit', label: 'Audit Log' },
          ]}
          activeTab={activeTab}
          onChange={handleTabChange}
          className="w-fit"
        />
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {statsLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className="h-28 w-full" />
              ))}
            </div>
          )}

          {!statsLoading && statsError && (
            <ErrorState message={statsError} onRetry={fetchStats} />
          )}

          {!statsLoading && stats && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  { label: 'Total Verified Users', value: stats.totalUsers, icon: <Users className="w-5 h-5 text-forest" /> },
                  { label: 'New Users (7d)', value: stats.newUsers7d, icon: <Sparkles className="w-5 h-5 text-forest" /> },
                  { label: 'Onboarded Students', value: stats.onboardedCount, icon: <UserCheck className="w-5 h-5 text-forest" /> },
                  { label: 'Active Upcoming Events', value: stats.activeEvents, icon: <Calendar className="w-5 h-5 text-forest" /> },
                  { label: 'Open / Reviewing Reports', value: stats.pendingReports, icon: <AlertTriangle className="w-5 h-5 text-terracotta" /> },
                  { label: 'Messages Sent (7d)', value: stats.messagesSent7d, icon: <MessageSquare className="w-5 h-5 text-forest" /> },
                ].map((s) => (
                  <Card key={s.label} padding="md" className="space-y-2 border-stone-border bg-white shadow-soft">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-muted">{s.label}</span>
                      <div className="p-2 rounded-xl bg-cream border border-stone-border">
                        {s.icon}
                      </div>
                    </div>
                    <p className="text-3xl font-bold font-serif text-stone-text">{s.value}</p>
                  </Card>
                ))}
              </div>

              <Card padding="md" className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold font-serif text-stone-text">
                    Users per Hostel Zone
                  </h3>
                  <p className="text-xs text-stone-muted">
                    Distribution of registered students across TIET hostels and Day Scholars
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  {stats.usersPerZone.map((row) => (
                    <div key={row.zone} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-stone-text">{row.zone}</span>
                        <span className="font-bold text-forest">{row.count}</span>
                      </div>
                      <div className="w-full h-2.5 bg-cream rounded-full overflow-hidden border border-stone-border/60">
                        <div
                          className="h-full bg-forest rounded-full transition-all duration-300"
                          style={{ width: `${(row.count / maxZoneCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <Input
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <Select
              value={userZoneFilter}
              onChange={(e) => {
                setUserZoneFilter(e.target.value);
                setUserPage(1);
              }}
              options={[
                { value: '', label: 'All Zones' },
                ...ZONES.map((z) => ({ value: z, label: z })),
              ]}
            />
            <Select
              value={userStatusFilter}
              onChange={(e) => {
                setUserStatusFilter(e.target.value);
                setUserPage(1);
              }}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'suspended', label: 'Suspended' },
                { value: 'deleted', label: 'Deleted' },
              ]}
            />
          </div>

          {usersLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : usersError ? (
            <ErrorState message={usersError} onRetry={fetchUsers} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-border text-stone-muted font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Zone</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/60">
                  {users.map((u) => {
                    const isSelfOrAdmin = u.id === currentUser?._id || u.role === 'admin';
                    return (
                      <tr key={u.id} className="hover:bg-cream/40 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-stone-text">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={u.name} size="sm" />
                            <span>{u.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-stone-muted font-mono">{u.email}</td>
                        <td className="py-3.5 px-4 text-stone-muted">{u.zone || '—'}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                u.role === 'admin'
                                  ? 'forest'
                                  : u.role === 'ambassador'
                                  ? 'terracotta'
                                  : 'neutral'
                              }
                              size="sm"
                            >
                              {u.role}
                            </Badge>
                            {u.canCreateCommunity && u.role !== 'admin' && (
                              <Badge variant="sage" size="sm">
                                Community Creator
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={
                              u.status === 'active'
                                ? 'success'
                                : u.status === 'suspended'
                                ? 'danger'
                                : 'neutral'
                            }
                            size="sm"
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          {!isSelfOrAdmin && u.status !== 'deleted' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleToggleAmbassador(u)}
                              >
                                {u.role === 'ambassador' ? 'Demote' : 'Make Ambassador'}
                              </Button>
                              <Button
                                size="sm"
                                variant={u.canCreateCommunity ? 'secondary' : 'outline'}
                                onClick={() => handleToggleCommunityCreator(u)}
                              >
                                {u.canCreateCommunity
                                  ? 'Revoke Community Role'
                                  : 'Allow Create Community'}
                              </Button>
                              <Button
                                size="sm"
                                variant={u.status === 'suspended' ? 'secondary' : 'danger'}
                                onClick={() => {
                                  setSuspendTarget(u);
                                  setSuspendReason('');
                                }}
                              >
                                {u.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            currentPage={userPage}
            totalPages={userTotalPages}
            onPageChange={setUserPage}
          />
        </Card>
      )}

      {/* TAB 3: REPORTS */}
      {activeTab === 'reports' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-lg font-bold font-serif text-stone-text">
              Safety Reports Queue
            </h3>
            <div className="w-48">
              <Select
                value={reportStatusFilter}
                onChange={(e) => {
                  setReportStatusFilter(e.target.value);
                  setReportPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'open', label: 'Open' },
                  { value: 'reviewing', label: 'Reviewing' },
                  { value: 'resolved', label: 'Resolved' },
                  { value: 'dismissed', label: 'Dismissed' },
                ]}
              />
            </div>
          </div>

          {reportsLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : reportsError ? (
            <ErrorState message={reportsError} onRetry={fetchReports} />
          ) : reports.length === 0 ? (
            <p className="text-xs text-stone-muted py-6 text-center">
              No safety reports match the selected filter.
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl border border-stone-border bg-cream/40 flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          r.status === 'open'
                            ? 'danger'
                            : r.status === 'reviewing'
                            ? 'terracotta'
                            : r.status === 'resolved'
                            ? 'success'
                            : 'neutral'
                        }
                        size="sm"
                      >
                        {r.status}
                      </Badge>
                      <span className="text-xs font-bold text-stone-text">
                        Reported: {r.reportedUser?.name || 'Unknown'} ({r.reportedUser?.email})
                      </span>
                      {r.messageId && (
                        <Badge variant="sage" size="sm">Chat Context Attached</Badge>
                      )}
                    </div>
                    <p className="text-xs text-stone-muted">{r.reason}</p>
                    <span className="text-[11px] text-stone-muted block">
                      By {r.reporter?.name || 'User'} • {new Date(r.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setSelectedReport(r);
                      setResolutionNote(r.resolutionNote || '');
                    }}
                  >
                    Review
                  </Button>
                </div>
              ))}
            </div>
          )}

          <Pagination
            currentPage={reportPage}
            totalPages={reportTotalPages}
            onPageChange={setReportPage}
          />
        </Card>
      )}

      {/* TAB 4: EVENTS */}
      {activeTab === 'events' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold font-serif text-stone-text">
                Campus Events Management
              </h3>
              <p className="text-xs text-stone-muted">
                Create, edit, cancel, or inspect attendees for TIET gatherings
              </p>
            </div>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingEvent(null);
                setEventModalOpen(true);
              }}
            >
              New Event
            </Button>
          </div>

          {eventsLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : eventsError ? (
            <ErrorState message={eventsError} onRetry={fetchEvents} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-border text-stone-muted font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Starts</th>
                    <th className="py-3 px-4">Spots</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/60">
                  {events.map((evt) => (
                    <tr key={evt.id} className="hover:bg-cream/40 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-stone-text">
                        {evt.title}
                      </td>
                      <td className="py-3.5 px-4 text-stone-muted">{evt.venue}</td>
                      <td className="py-3.5 px-4 text-stone-muted">
                        {new Date(evt.startsAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-forest">
                        {evt.registeredCount}/{evt.capacity}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            evt.status === 'upcoming'
                              ? 'success'
                              : evt.status === 'cancelled'
                              ? 'danger'
                              : 'neutral'
                          }
                          size="sm"
                        >
                          {evt.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAttendeeModal(evt)}
                        >
                          Attendees
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingEvent(evt);
                            setEventModalOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        {evt.status === 'upcoming' && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleCancelEvent(evt)}
                          >
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 5: COMMUNITIES */}
      {activeTab === 'communities' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-serif text-stone-text">
                Campus Communities Management
              </h3>
              <p className="text-xs text-stone-muted">
                Create or remove campus interest circles, or grant community creator permission from the Users tab.
              </p>
            </div>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setCommunityModalOpen(true)}
            >
              New Community
            </Button>
          </div>

          {communitiesLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : communitiesError ? (
            <ErrorState message={communitiesError} onRetry={fetchCommunities} />
          ) : communities.length === 0 ? (
            <p className="text-xs text-stone-muted">No communities found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-border text-stone-muted font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Community</th>
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4">Regular Spot</th>
                    <th className="py-3 px-4">Members</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/60">
                  {communities.map((c) => (
                    <tr key={c.id} className="hover:bg-cream/40">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-stone-text">{c.name}</p>
                        <p className="text-[11px] text-stone-muted line-clamp-1">
                          {c.description}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={c.badgeVariant} size="sm">
                          {c.domain}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-stone-muted">
                        {c.regularSpot}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-stone-text">
                        {c.membersCount}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => setDeleteCommunityTarget(c)}
                        >
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 6: SUPPORT & BUGS */}
      {activeTab === 'support' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-forest" />
                <h3 className="text-lg font-bold font-serif text-stone-text">
                  User Messages &amp; Bug Reports
                </h3>
              </div>
              <p className="text-xs text-stone-muted">
                Direct inquiries from Contact Us ({SUPPORT_EMAIL}). Replies notify signed-in users live.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-40">
                <Select
                  value={supportCategoryFilter}
                  onChange={(e) => {
                    setSupportCategoryFilter(e.target.value);
                    setSupportPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Topics' },
                    { value: 'bug', label: 'Bug Report' },
                    { value: 'feature', label: 'Feature Request' },
                    { value: 'account', label: 'Account Issue' },
                    { value: 'safety', label: 'Safety' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
              </div>
              <div className="w-36">
                <Select
                  value={supportStatusFilter}
                  onChange={(e) => {
                    setSupportStatusFilter(e.target.value);
                    setSupportPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'open', label: 'Open' },
                    { value: 'reviewing', label: 'Reviewing' },
                    { value: 'resolved', label: 'Resolved' },
                  ]}
                />
              </div>
            </div>
          </div>

          {supportLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : supportError ? (
            <ErrorState message={supportError} onRetry={fetchSupportTickets} />
          ) : supportTickets.length === 0 ? (
            <p className="text-xs text-stone-muted py-4">
              No support messages or bug reports matched the selected filters.
            </p>
          ) : (
            <div className="space-y-3">
              {supportTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-stone-border bg-cream/35 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          t.status === 'resolved'
                            ? 'success'
                            : t.status === 'reviewing'
                            ? 'sage'
                            : 'terracotta'
                        }
                        size="sm"
                      >
                        {t.status}
                      </Badge>
                      <Badge variant="neutral" size="sm">
                        {t.category}
                      </Badge>
                      {t.pageUrl && (
                        <span className="text-[11px] font-mono text-stone-muted">
                          {t.pageUrl}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-stone-text">{t.subject}</p>
                    <p className="text-xs text-stone-muted leading-relaxed whitespace-pre-wrap">
                      {t.message}
                    </p>

                    {t.adminReply && (
                      <div className="mt-2 p-2.5 rounded-xl bg-sage-light/30 border border-forest/20 text-xs text-stone-text">
                        <span className="font-bold text-forest">Admin reply: </span>
                        {t.adminReply}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-muted pt-1">
                      <span>From: <strong>{t.senderName}</strong></span>
                      <a
                        href={`mailto:${t.senderEmail}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`}
                        className="inline-flex items-center gap-1 text-forest hover:underline font-mono"
                      >
                        <Mail className="w-3 h-3" />
                        {t.senderEmail}
                      </a>
                      <span>• {new Date(t.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTicket(t);
                        setTicketReply(t.adminReply || '');
                        setTicketStatus(t.status);
                      }}
                    >
                      Reply / Update
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Pagination
            currentPage={supportPage}
            totalPages={supportTotalPages}
            onPageChange={setSupportPage}
          />
        </Card>
      )}

      {/* TAB 7: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card padding="md" className="lg:col-span-5 space-y-4 border-stone-border bg-white">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-terracotta" />
              <h3 className="text-lg font-bold font-serif text-stone-text">
                Broadcast Announcement
              </h3>
            </div>
            <form onSubmit={handleSendAnnouncement} className="space-y-4">
              <Input
                label="Title"
                placeholder="e.g. Weekend COS Acoustic Jam"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                maxLength={140}
              />
              <Select
                label="Target Audience"
                value={annTarget}
                onChange={(e) => setAnnTarget(e.target.value)}
                options={[
                  { value: 'all', label: 'All Campus Students' },
                  ...ZONES.map((z) => ({ value: z, label: z })),
                ]}
              />
              <Textarea
                label="Message"
                placeholder="Write the announcement pushed live to students..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                maxLength={1000}
                rows={4}
              />
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                isLoading={sendingAnn}
              >
                Send Live Announcement
              </Button>
            </form>
          </Card>

          <Card padding="md" className="lg:col-span-7 space-y-4 border-stone-border bg-white">
            <h3 className="text-lg font-bold font-serif text-stone-text">
              Broadcast History
            </h3>
            {annLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : announcements.length === 0 ? (
              <p className="text-xs text-stone-muted">No announcements sent yet.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl border border-stone-border bg-cream/40 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-text">{a.title}</span>
                      <Badge variant="sage" size="sm">
                        {a.target === 'all' ? 'All Campus' : a.target}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-muted leading-relaxed">{a.body}</p>
                    <span className="text-[10px] text-stone-muted block">
                      By {a.createdBy} • {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 6: AUDIT LOG */}
      {activeTab === 'audit' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              placeholder="Filter by actor name, email, or ID..."
              value={auditActor}
              onChange={(e) => {
                setAuditActor(e.target.value);
                setAuditPage(1);
              }}
              leftIcon={<Search className="w-4 h-4" />}
            />
            <Input
              placeholder="Filter by action (e.g. ADMIN_, USER_LOGIN)..."
              value={auditAction}
              onChange={(e) => {
                setAuditAction(e.target.value);
                setAuditPage(1);
              }}
            />
          </div>

          {auditLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : auditError ? (
            <ErrorState message={auditError} onRetry={fetchAudit} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-border text-stone-muted font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border/60">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-cream/40 transition-colors">
                      <td className="py-3 px-4 text-stone-muted whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="neutral" size="sm">{log.action}</Badge>
                      </td>
                      <td className="py-3 px-4 text-stone-text">
                        {log.actor ? `${log.actor.name} (${log.actor.email})` : 'System'}
                      </td>
                      <td className="py-3 px-4 text-stone-muted font-mono">
                        {log.targetType ? `${log.targetType}:${log.targetId}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-stone-muted font-mono max-w-xs truncate">
                        {JSON.stringify(log.metadata)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            currentPage={auditPage}
            totalPages={auditTotalPages}
            onPageChange={setAuditPage}
          />
        </Card>
      )}

      {/* Suspend / Unsuspend Reason Modal */}
      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={
          suspendTarget?.status === 'suspended'
            ? `Unsuspend ${suspendTarget.name}`
            : `Suspend ${suspendTarget?.name}`
        }
        description={
          suspendTarget?.status === 'suspended'
            ? 'Restores account access.'
            : 'Immediately revokes refresh tokens and disconnects active Socket.IO sessions.'
        }
      >
        <form onSubmit={handleSuspendSubmit} className="space-y-4">
          <Textarea
            label="Audit Reason"
            placeholder="Enter reason for moderation action..."
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSuspendTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={suspendTarget?.status === 'suspended' ? 'primary' : 'danger'}
              size="sm"
              isLoading={userActionBusy}
            >
              Confirm
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Review Drawer / Modal */}
      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Review Safety Report"
        description="Inspect reported conduct and any bounded message context attached to this report."
        maxWidth="lg"
      >
        {selectedReport && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-cream/60 p-4 rounded-2xl border border-stone-border">
              <div>
                <span className="text-stone-muted block">Reporter</span>
                <span className="font-bold text-stone-text">
                  {selectedReport.reporter?.name} ({selectedReport.reporter?.email})
                </span>
              </div>
              <div>
                <span className="text-stone-muted block">Reported User</span>
                <span className="font-bold text-stone-text">
                  {selectedReport.reportedUser?.name} ({selectedReport.reportedUser?.email})
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-stone-muted block">Reason</span>
                <p className="text-stone-text font-medium mt-0.5">{selectedReport.reason}</p>
              </div>
            </div>

            {selectedReport.messageContext && (
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-forest">
                  Attached Message &amp; Surrounding Context
                </span>
                <div className="max-h-56 overflow-y-auto space-y-2 p-3 rounded-2xl bg-cream/40 border border-stone-border">
                  {selectedReport.messageContext.map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-xl text-xs ${
                        m.isReported
                          ? 'bg-red-50 border border-red-200 text-red-950 font-medium'
                          : 'bg-white border border-stone-border text-stone-text'
                      }`}
                    >
                      <div className="flex justify-between text-[10px] text-stone-muted mb-0.5">
                        <span>
                          Sender: {m.sender === selectedReport.reportedUser?.id ? selectedReport.reportedUser.name : selectedReport.reporter?.name}
                          {m.isReported ? ' (Reported Message)' : ''}
                        </span>
                        <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p>{m.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Textarea
              label="Resolution Note"
              placeholder="Document review findings or action taken..."
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              rows={3}
            />

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                disabled={reportActionBusy}
                onClick={() => handleReportDecision('dismissed')}
              >
                Dismiss
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={reportActionBusy}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={() => handleReportDecision('resolved')}
              >
                Mark Resolved
              </Button>
              {selectedReport.reportedUser && !selectedReport.reportedUser.isSuspended && (
                <Button
                  size="sm"
                  variant="danger"
                  disabled={reportActionBusy}
                  leftIcon={<Ban className="w-3.5 h-3.5" />}
                  onClick={() => handleReportDecision('resolved', true)}
                >
                  Resolve &amp; Suspend User
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Event Create / Edit Modal */}
      <Modal
        isOpen={eventModalOpen}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        title={editingEvent ? `Edit: ${editingEvent.title}` : 'Create Campus Event'}
        maxWidth="lg"
      >
        <EventForm
          initialValues={
            editingEvent
              ? {
                  title: editingEvent.title,
                  description: editingEvent.description,
                  category: editingEvent.category as EventCategory,
                  venue: editingEvent.venue as VerifiedVenue,
                  startsAt: editingEvent.startsAt,
                  capacity: editingEvent.capacity,
                  status: editingEvent.status,
                }
              : undefined
          }
          isEditing={Boolean(editingEvent)}
          isSubmitting={savingEvent}
          showPreview={false}
          onSubmit={handleSaveEvent}
          onCancel={() => {
            setEventModalOpen(false);
            setEditingEvent(null);
          }}
        />
      </Modal>

      {/* Event Attendees Modal */}
      <Modal
        isOpen={Boolean(attendeeModalEvent)}
        onClose={() => setAttendeeModalEvent(null)}
        title={`Attendees: ${attendeeModalEvent?.title || ''}`}
        description={`${attendeeModalEvent?.registeredCount || 0} / ${attendeeModalEvent?.capacity || 0} spots filled`}
      >
        {loadingAttendees ? (
          <Skeleton className="h-32 w-full" />
        ) : eventAttendees.length === 0 ? (
          <p className="text-xs text-stone-muted">No attendees registered yet.</p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {eventAttendees.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-cream/50 border border-stone-border text-xs"
              >
                <div>
                  <p className="font-bold text-stone-text">{a.name}</p>
                  <p className="text-[11px] text-stone-muted">{a.email}</p>
                </div>
                <Badge variant="sage" size="sm">{a.zone || a.role}</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Community Create & Remove Modals */}
      <CreateCommunityModal
        isOpen={communityModalOpen}
        onClose={() => setCommunityModalOpen(false)}
        onCreated={(created) => {
          setCommunities((prev) => [created, ...prev]);
          addToast('success', `Created community "${created.name}".`);
        }}
      />

      <Modal
        isOpen={Boolean(deleteCommunityTarget)}
        onClose={() => setDeleteCommunityTarget(null)}
        title={`Remove "${deleteCommunityTarget?.name || ''}"?`}
        description="This permanently removes the community from campus discovery and logs the admin action."
      >
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDeleteCommunityTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deletingCommunity}
            onClick={handleRemoveCommunity}
          >
            Remove Community
          </Button>
        </div>
      </Modal>

      {/* Support Message Reply Modal */}
      <Modal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={`Respond: ${selectedTicket?.subject || ''}`}
        description={`Submitted by ${selectedTicket?.senderName || ''} (${selectedTicket?.senderEmail || ''})`}
      >
        {selectedTicket && (
          <form onSubmit={handleSaveTicket} className="space-y-4">
            <div className="p-3 rounded-xl bg-cream/60 border border-stone-border text-xs text-stone-text whitespace-pre-wrap">
              {selectedTicket.message}
            </div>

            <Select
              label="Status"
              value={ticketStatus}
              onChange={(e) => setTicketStatus(e.target.value as ContactStatus)}
              options={[
                { value: 'open', label: 'Open' },
                { value: 'reviewing', label: 'Reviewing' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />

            <Textarea
              label="Admin Reply (sent live to signed-in users)"
              placeholder="Write an update or resolution note..."
              value={ticketReply}
              onChange={(e) => setTicketReply(e.target.value)}
              maxLength={1500}
              rows={4}
            />

            <div className="flex items-center justify-between gap-2 pt-2">
              <a
                href={`mailto:${selectedTicket.senderEmail}?subject=${encodeURIComponent(`Re: ${selectedTicket.subject}`)}`}
                className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                Reply via Email
              </a>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedTicket(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={savingTicket}>
                  Save Response
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default AdminDashboardPage;
