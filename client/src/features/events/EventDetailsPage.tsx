import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Users,
  Share2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';
import { api, ApiError } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { EventItem } from './EventsDiscoveryPage.js';

interface EventAttendee {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  zone: string | null;
  avatarUrl: string;
  role: string;
}

export const EventDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [attendees, setAttendees] = useState<EventAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rsvpPending, setRsvpPending] = useState(false);

  const [toasts, setToasts] = useState<
    Array<{ id: string; type: ToastType; message: string }>
  >([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const toastId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id: toastId, type, message }]);
  }, []);

  const dismissToast = useCallback((toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  const fetchEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<EventItem>(`/events/${id}`);
      const loaded = res.data || null;
      setEvent(loaded);

      if (loaded?.canManage) {
        try {
          const attRes = await api.get<EventAttendee[]>(`/events/${id}/attendees`);
          setAttendees(attRes.data || []);
        } catch {
          setAttendees([]);
        }
      } else {
        setAttendees([]);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load event details.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const handleRsvp = async () => {
    if (!event || !id || rsvpPending) return;
    setRsvpPending(true);
    try {
      const res = event.isAttending
        ? await api.delete<EventItem>(`/events/${id}/rsvp`)
        : await api.post<EventItem>(`/events/${id}/rsvp`);
      if (res.data) {
        setEvent(res.data);
      }
      addToast(
        'success',
        event.isAttending
          ? 'You left this gathering.'
          : 'You are confirmed for this gathering!'
      );
      if (event.canManage) {
        fetchEvent();
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not update RSVP.';
      addToast('error', msg);
    } finally {
      setRsvpPending(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      addToast('info', 'Event link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-80 w-full rounded-4xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-56 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-xs font-semibold text-stone-muted hover:text-forest transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to campus events</span>
        </Link>
        <ErrorState
          title="Event unavailable"
          message={error || 'This gathering could not be found.'}
          onRetry={fetchEvent}
        />
      </div>
    );
  }

  const startsDate = new Date(event.startsAt);
  const dateStr = startsDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = startsDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const isFull = event.registeredCount >= event.capacity;
  const spotsLeft = Math.max(0, event.capacity - event.registeredCount);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold text-stone-muted hover:text-forest transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to campus events</span>
      </Link>

      {/* Hero Cover Card */}
      <div className="relative rounded-4xl overflow-hidden border border-stone-border bg-stone-light h-72 sm:h-96 shadow-soft">
        <img
          src={event.image}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-4 left-4 flex gap-2 flex-wrap">
          <Badge variant="forest" size="md">{event.category}</Badge>
          <Badge variant="sage" size="md">Verified Public Venue</Badge>
          {event.status === 'cancelled' && (
            <Badge variant="danger" size="md">Cancelled</Badge>
          )}
        </div>

        <button
          onClick={handleShare}
          aria-label="Share event"
          className="absolute top-4 right-4 p-2.5 rounded-full bg-white/95 text-stone-text hover:bg-white shadow-soft transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
              {event.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-stone-border flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-forest-50 text-forest">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-stone-muted block">Date &amp; Time</span>
                  <span className="text-xs font-bold text-stone-text">
                    {dateStr} • {timeStr}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-border flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-terracotta-light text-terracotta-dark">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] text-stone-muted block">Campus Venue</span>
                  <span className="text-xs font-bold text-stone-text truncate block">
                    {event.venue}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-bold font-serif text-stone-text">
              About This Gathering
            </h3>
            <p className="text-sm text-stone-muted leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          <Card padding="md" className="space-y-3 bg-cream/70 border-stone-border">
            <div className="flex items-center gap-2 text-stone-text font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Campus Safety Guidelines</span>
            </div>
            <ul className="space-y-2 text-xs text-stone-muted list-disc pl-5 leading-relaxed">
              <li>Meet only at {event.venue} in open campus hours.</li>
              <li>Groups remain small (6–10 peers) so everyone feels included.</li>
              <li>Zero ragging, harassment, or unsolicited solicitation.</li>
            </ul>
          </Card>

          <Card padding="md" className="space-y-4">
            <h3 className="text-sm font-bold text-stone-text uppercase tracking-wider">
              Gathering Host
            </h3>
            <div className="flex items-start gap-4">
              <Avatar
                name={event.organizer.name}
                src={event.organizer.avatarUrl}
                size="lg"
              />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-stone-text">
                  {event.organizer.name}
                </h4>
                <p className="text-xs text-forest font-medium">
                  {[event.organizer.department, event.organizer.year]
                    .filter(Boolean)
                    .join(' • ') || 'TIET Organizer'}
                </p>
                {event.organizer.bio && (
                  <p className="text-xs text-stone-muted leading-relaxed pt-1">
                    {event.organizer.bio}
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: RSVP & Attendees (for owner/admin) */}
        <div className="lg:col-span-4 space-y-6">
          <Card padding="md" className="space-y-5 border-stone-border shadow-soft">
            <div className="space-y-1">
              <span className="text-xs font-bold text-forest uppercase tracking-wider">
                Capacity Status
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-stone-text">
                  {event.registeredCount} / {event.capacity}
                </span>
                <span className="text-xs text-stone-muted">
                  {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} remaining
                </span>
              </div>
              <div className="w-full h-2 bg-cream rounded-full overflow-hidden border border-stone-border mt-2">
                <div
                  className="h-full bg-forest rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (event.registeredCount / event.capacity) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="pt-2">
              {!user ? (
                <Link to="/login">
                  <Button size="md" variant="primary" className="w-full">
                    Sign in to RSVP
                  </Button>
                </Link>
              ) : event.status !== 'upcoming' ? (
                <Button size="md" variant="outline" className="w-full" disabled>
                  Event {event.status}
                </Button>
              ) : event.isAttending ? (
                <div className="space-y-2">
                  <div className="p-3 bg-sage-light text-forest text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 border border-sage/60">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>You&apos;re attending this gathering!</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs text-red-600 hover:bg-red-50"
                    isLoading={rsvpPending}
                    onClick={handleRsvp}
                  >
                    Leave Gathering
                  </Button>
                </div>
              ) : (
                <Button
                  size="md"
                  variant="primary"
                  className="w-full"
                  disabled={isFull}
                  isLoading={rsvpPending}
                  onClick={handleRsvp}
                >
                  {isFull ? 'Gathering Full' : 'Join This Gathering'}
                </Button>
              )}
            </div>

            <p className="text-[11px] text-stone-muted text-center leading-relaxed">
              No pressure. Joining lets the host and group know to expect you at the venue.
            </p>
          </Card>

          {event.canManage && (
            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-stone-text uppercase tracking-wider">
                  Attendee Roster ({attendees.length})
                </h4>
                <Users className="w-3.5 h-3.5 text-stone-muted" />
              </div>

              {attendees.length === 0 ? (
                <p className="text-xs text-stone-muted">No attendees yet.</p>
              ) : (
                <div className="space-y-3">
                  {attendees.map((person) => (
                    <div
                      key={person.id}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={person.name}
                          src={person.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="font-medium text-stone-text block truncate">
                            {person.name}
                          </span>
                          <span className="text-[10px] text-stone-muted block truncate">
                            {person.zone || person.email}
                          </span>
                        </div>
                      </div>
                      <Badge
                        variant={person.id === event.organizer.id ? 'forest' : 'neutral'}
                        size="sm"
                      >
                        {person.id === event.organizer.id ? 'Host' : 'Peer'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default EventDetailsPage;
