import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  ArrowLeft,
  UserPlus,
  CheckCircle2,
  MapPin,
  MessageSquare,
  SlidersHorizontal,
  Flag,
  Clock,
} from 'lucide-react';
import { api, ApiError } from '../../lib/api.js';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { Modal } from '../../components/ui/Modal.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { ToastContainer, ToastItem } from '../../components/ui/Toast.js';
import { useAuthStore } from '../../store/authStore.js';
import { EditProfileModal } from './EditProfileModal.js';

interface PublicUserProfile {
  _id: string;
  name: string;
  department?: string;
  year?: string;
  profileImage: { url: string };
  bio?: string;
  zone: string | null;
  interests: string[];
  preferredActivities: string[];
  role: string;
  connectionStatus:
    | 'self'
    | 'none'
    | 'pending_sent'
    | 'pending_received'
    | 'accepted'
    | 'declined';
  connectionId?: string;
  eventsAttended: Array<{
    id: string;
    title: string;
    category: string;
    startsAt: string;
  }>;
  createdAt: string;
}

export const UserProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuthStore();

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editSection, setEditSection] = useState<'profile' | 'privacy' | 'danger'>(
    'profile'
  );
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const addToast = useCallback((type: ToastItem['type'], message: string) => {
    const toastId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id: toastId, type, message }]);
  }, []);
  const dismissToast = useCallback((toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  const isSelf = currentUser?._id === id;

  const fetchProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PublicUserProfile>(`/users/${id}`);
      setProfile(res.data || null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load student profile.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleConnect = async () => {
    if (!id || !profile || connecting) return;
    setConnecting(true);
    try {
      await api.post('/connections', { to: id });
      setProfile((prev) =>
        prev ? { ...prev, connectionStatus: 'pending_sent' } : prev
      );
      addToast('success', `Connection request sent to ${profile.name}.`);
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to send request.'
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || reportReason.trim().length < 3) {
      addToast('error', 'Please enter a reason (min 3 characters).');
      return;
    }
    setSubmittingReport(true);
    try {
      await api.post('/reports', {
        reportedUserId: id,
        reason: reportReason.trim(),
      });
      setReportOpen(false);
      setReportReason('');
      addToast('success', 'Safety report submitted to administrators.');
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Could not submit report.'
      );
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-xs font-semibold text-stone-muted hover:text-forest transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to dashboard</span>
      </Link>

      {loading ? (
        <Card padding="lg" className="space-y-6">
          <div className="flex items-center gap-5">
            <Skeleton variant="circular" className="w-20 h-20" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
        </Card>
      ) : error || !profile ? (
        <ErrorState
          message={error || 'Profile not found.'}
          onRetry={fetchProfile}
        />
      ) : (
        <Card
          padding="lg"
          className="border-stone-border shadow-soft bg-white space-y-6"
        >
          {/* Profile Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-stone-border">
            <div className="flex items-start gap-5">
              <Avatar
                name={isSelf ? currentUser?.name || profile.name : profile.name}
                src={
                  isSelf
                    ? currentUser?.profileImage?.url || profile.profileImage?.url
                    : profile.profileImage?.url
                }
                size="xl"
                isOnline={isSelf}
                className="ring-4 ring-sage-light"
              />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-bold font-serif text-stone-text">
                    {isSelf ? currentUser?.name || profile.name : profile.name}
                  </h1>
                  <Badge
                    variant={profile.role === 'ambassador' ? 'terracotta' : 'forest'}
                    size="sm"
                  >
                    {profile.role}
                  </Badge>
                </div>

                {(profile.department || profile.year) && (
                  <p className="text-xs font-medium text-forest">
                    {[profile.year, profile.department].filter(Boolean).join(' • ')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-stone-muted">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                    Verified Thapar Student
                  </span>
                  {profile.zone && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-terracotta" />
                      {profile.zone}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSelf ? (
                <Button
                  size="sm"
                  variant="primary"
                  leftIcon={<SlidersHorizontal className="w-4 h-4" />}
                  onClick={() => {
                    setEditSection('profile');
                    setEditOpen(true);
                  }}
                >
                  Edit Profile &amp; Settings
                </Button>
              ) : (
                <>
                  {profile.connectionStatus === 'accepted' ? (
                    <Link to={`/messages?user=${profile._id}`}>
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<MessageSquare className="w-4 h-4" />}
                      >
                        Message
                      </Button>
                    </Link>
                  ) : profile.connectionStatus === 'pending_received' ? (
                    <Link to="/messages">
                      <Button size="sm" variant="primary">
                        Respond in Messages
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      variant={
                        profile.connectionStatus === 'pending_sent'
                          ? 'outline'
                          : 'primary'
                      }
                      disabled={
                        profile.connectionStatus !== 'none' || connecting
                      }
                      isLoading={connecting}
                      leftIcon={
                        profile.connectionStatus === 'pending_sent' ? (
                          <CheckCircle2 className="w-4 h-4 text-forest" />
                        ) : (
                          <UserPlus className="w-4 h-4" />
                        )
                      }
                      onClick={handleConnect}
                    >
                      {profile.connectionStatus === 'pending_sent'
                        ? 'Request Sent'
                        : profile.connectionStatus === 'declined'
                        ? 'Declined'
                        : 'Connect'}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    leftIcon={<Flag className="w-3.5 h-3.5" />}
                    onClick={() => setReportOpen(true)}
                  >
                    Report
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
              About
            </h3>
            <p className="text-sm text-stone-text leading-relaxed whitespace-pre-line bg-cream p-4 rounded-2xl border border-stone-border">
              {(isSelf ? currentUser?.bio : profile.bio) ||
                'No bio shared yet.'}
            </p>
          </div>

          {/* Interests & Preferred Activities */}
          {(profile.interests.length > 0 ||
            profile.preferredActivities.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {profile.interests.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
                    Interests &amp; Topics
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.interests.map((tag) => (
                      <Badge key={tag} variant="forest" size="sm">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {profile.preferredActivities.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
                    Preferred Meetups
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.preferredActivities.map((act) => (
                      <Badge key={act} variant="sage" size="sm">
                        {act}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Real Events Attended */}
          <div className="pt-6 border-t border-stone-border space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted flex items-center gap-2">
              <Calendar className="w-4 h-4 text-forest" />
              <span>Campus Activities Attended</span>
            </h4>

            {profile.eventsAttended.length === 0 ? (
              <p className="text-xs text-stone-muted">
                No public campus gatherings listed yet.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.eventsAttended.map((evt) => (
                  <Link
                    key={evt.id}
                    to={`/events/${evt.id}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-white border border-stone-border hover:border-forest/40 transition-colors text-xs"
                  >
                    <div className="space-y-0.5">
                      <span className="font-bold text-stone-text block">
                        {evt.title}
                      </span>
                      <span className="text-[11px] text-stone-muted">
                        {evt.category}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-forest flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(evt.startsAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      <EditProfileModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialSection={editSection}
        onUpdated={(msg) => {
          addToast('success', msg);
          fetchProfile();
        }}
      />

      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`Report ${profile?.name || 'User'}`}
        description="Your report is private and reviewed by campus administrators."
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
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReportOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={submittingReport}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default UserProfilePage;
