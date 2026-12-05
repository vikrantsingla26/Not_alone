import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore, UserProfile } from '../../store/authStore.js';
import { api, ApiError } from '../../lib/api.js';
import { socket } from '../../lib/socket.js';
import { ZONES, Zone } from '../../constants/zones.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Select } from '../../components/ui/Select.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';
import { EventItem } from '../events/EventsDiscoveryPage.js';
import { EditProfileModal } from '../profile/EditProfileModal.js';
import {
  ShieldCheck,
  Calendar,
  Compass,
  CheckCircle2,
  ArrowRight,
  Users,
  PlusCircle,
  Clock,
  MapPin,
  MessageSquare,
  SlidersHorizontal,
  Megaphone,
} from 'lucide-react';

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  target: string;
  createdAt: string;
  createdBy: string;
}

export const DashboardPage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingZone, setSavingZone] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<
    'profile' | 'privacy' | 'danger'
  >('profile');

  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<EventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);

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

  const showLocation = user?.privacySettings?.showLocation ?? true;
  const currentZone = user?.location?.zone || '';
  const canCreateEvents = user?.role === 'admin' || user?.role === 'ambassador';

  const fetchDashboardData = useCallback(async () => {
    setLoadingEvents(true);
    setLoadingAnnouncements(true);
    try {
      const [mineRes, allRes, annRes] = await Promise.all([
        api.get<EventItem[]>('/events?mine=true&status=upcoming'),
        api.get<EventItem[]>('/events?status=upcoming'),
        api.get<AnnouncementItem[]>('/announcements'),
      ]);
      const mine = mineRes.data || [];
      const all = allRes.data || [];
      const mineIds = new Set(mine.map((e) => e.id));
      setMyEvents(mine);
      setRecommendedEvents(all.filter((e) => !mineIds.has(e.id)).slice(0, 4));
      setAnnouncements(annRes.data || []);
    } catch {
      // Fail gracefully in dashboard feed
    } finally {
      setLoadingEvents(false);
      setLoadingAnnouncements(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const handleNewAnnouncement = (ann: AnnouncementItem) => {
      setAnnouncements((prev) => {
        if (prev.some((a) => a.id === ann.id)) return prev;
        return [ann, ...prev];
      });
    };
    socket.on('announcement:new', handleNewAnnouncement);
    return () => {
      socket.off('announcement:new', handleNewAnnouncement);
    };
  }, []);

  const handleToggleShowLocation = async () => {
    if (savingPrivacy) return;
    const nextValue = !showLocation;
    setSavingPrivacy(true);
    try {
      const res = await api.patch<UserProfile>('/users/privacy', {
        showLocation: nextValue,
      });
      if (res.data) {
        setUser(res.data);
      }
      addToast(
        'success',
        nextValue
          ? 'You are now visible in your hostel Nearby list.'
          : 'You are now hidden from your hostel Nearby list.'
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update privacy setting.';
      addToast('error', msg);
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleZoneChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextZone = e.target.value as Zone;
    if (!nextZone || savingZone) return;
    setSavingZone(true);
    try {
      const res = await api.patch<UserProfile>('/users/me/location', {
        zone: nextZone,
      });
      if (res.data) {
        setUser(res.data);
      }
      addToast('success', `Hostel zone updated to ${nextZone}.`);
      fetchDashboardData();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update hostel zone.';
      addToast('error', msg);
    } finally {
      setSavingZone(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Welcome Hero Banner */}
      <div className="bg-forest text-cream rounded-3xl p-8 sm:p-10 shadow-soft relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-cream/15 text-cream text-xs font-medium border border-cream/20 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-sage" />
                <span>Verified TIET Student</span>
              </span>
              {currentZone && (
                <span className="px-3 py-1 rounded-full bg-cream/15 text-cream text-xs font-medium border border-cream/20 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sage" />
                  <span>{currentZone}</span>
                </span>
              )}
              <span className="text-xs text-sage-light/70">{user?.email}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif tracking-tight text-cream">
              Welcome back, <span className="italic">{user?.name?.split(' ')[0] || 'Friend'}</span>.
            </h1>
            <p className="text-xs sm:text-sm text-sage-light/90 max-w-xl leading-relaxed">
              Real college friendships happen offline in small, comfortable groups. Discover who is staying in your hostel, join a meetup, or start a gathering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/nearby">
              <Button size="md" variant="secondary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Find hostel peers
              </Button>
            </Link>
            {canCreateEvents && (
              <Link to="/events/create">
                <Button size="md" variant="outline" className="border-cream/30 text-cream hover:bg-cream/10" leftIcon={<PlusCircle className="w-4 h-4" />}>
                  Create gathering
                </Button>
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link to="/admin">
                <Button size="md" variant="terracotta">
                  Admin Portal
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 2. Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* People in your hostel card */}
          <Card padding="md" className="bg-cream/70 border-stone-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-forest text-cream flex items-center justify-center shrink-0 shadow-soft">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold font-serif text-stone-text">
                      People in your hostel
                    </h3>
                    {currentZone ? (
                      <Badge variant="forest" size="sm">{currentZone}</Badge>
                    ) : (
                      <Badge variant="terracotta" size="sm">Zone not set</Badge>
                    )}
                  </div>
                  <p className="text-xs text-stone-muted leading-relaxed">
                    {currentZone
                      ? `Meet verified TIET students staying in ${currentZone}, send connection requests, and chat once accepted.`
                      : 'Choose your TIET hostel or Day Scholar status to discover peers nearby without any GPS tracking.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link to="/messages">
                  <Button size="sm" variant="outline" leftIcon={<MessageSquare className="w-3.5 h-3.5" />}>
                    Messages
                  </Button>
                </Link>
                <Link to="/nearby">
                  <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                    {currentZone ? 'View Nearby' : 'Pick Hostel'}
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          {/* Campus Announcements List */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif text-stone-text flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-terracotta" />
                <span>Campus Announcements</span>
              </h3>
              <Badge variant="neutral" size="sm">
                {announcements.length} updates
              </Badge>
            </div>

            {loadingAnnouncements ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
              </div>
            ) : announcements.length === 0 ? (
              <p className="text-xs text-stone-muted">
                No announcements for campus or your hostel right now.
              </p>
            ) : (
              <div className="space-y-3">
                {announcements.slice(0, 4).map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-2xl bg-cream/60 border border-stone-border space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-stone-text">{ann.title}</h4>
                      <Badge variant="sage" size="sm">
                        {ann.target === 'all' ? 'All Campus' : ann.target}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-muted leading-relaxed">{ann.body}</p>
                    <span className="text-[10px] text-stone-muted block pt-0.5">
                      {new Date(ann.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Upcoming Registered Events */}
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-serif text-stone-text flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-forest" />
                  <span>My Registered Events</span>
                </h3>
                <p className="text-xs text-stone-muted">Activities you are scheduled to attend</p>
              </div>
              <Badge variant="sage" size="sm">
                {myEvents.length} Registered
              </Badge>
            </div>

            {loadingEvents ? (
              <Skeleton className="h-28 w-full" />
            ) : myEvents.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-stone-border bg-cream/50 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-stone-border flex items-center justify-center text-forest mx-auto shadow-soft">
                  <Compass className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-text">
                  No joined events yet
                </h4>
                <p className="text-xs text-stone-muted max-w-sm mx-auto leading-relaxed">
                  Join a small circle (6-10 students) for evening coffee at COS, quiet library study sprints, or weekend badminton.
                </p>
                <div className="pt-2">
                  <Link to="/events">
                    <Button size="sm" variant="outline">
                      Explore Campus Activities
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myEvents.map((evt) => (
                  <Link key={evt.id} to={`/events/${evt.id}`}>
                    <div className="p-4 rounded-2xl border border-stone-border bg-white hover:border-forest/40 transition-colors space-y-2 h-full">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="forest" size="sm">{evt.category}</Badge>
                        <span className="text-[11px] font-semibold text-forest">
                          {evt.registeredCount}/{evt.capacity}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-stone-text">{evt.title}</h4>
                      <p className="text-[11px] text-stone-muted truncate">{evt.venue}</p>
                      <span className="text-[11px] text-stone-muted flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(evt.startsAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Open Campus Gatherings */}
          <Card padding="md" className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold font-serif text-stone-text flex items-center gap-2">
                  <Users className="w-4 h-4 text-forest" />
                  <span>Open Campus Gatherings</span>
                </h3>
                <p className="text-xs text-stone-muted">Curated offline meetups capped at 6 to 10 peers</p>
              </div>
              <Link to="/events" className="text-xs font-semibold text-forest hover:underline">
                View all
              </Link>
            </div>

            {loadingEvents ? (
              <Skeleton className="h-32 w-full" />
            ) : recommendedEvents.length === 0 ? (
              <p className="text-xs text-stone-muted">
                No other upcoming gatherings right now. Check <Link to="/events" className="text-forest underline">Events</Link> later!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendedEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-5 rounded-2xl border border-stone-border hover:border-forest/40 transition-colors bg-white shadow-soft flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="sage" size="sm">{evt.category}</Badge>
                        <Badge variant="neutral" size="sm">
                          {evt.registeredCount}/{evt.capacity} Filled
                        </Badge>
                      </div>
                      <h4 className="text-sm font-bold text-stone-text">{evt.title}</h4>
                      <p className="text-xs text-stone-muted line-clamp-2 leading-relaxed">
                        {evt.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-stone-border/70 flex items-center justify-between text-[11px] text-stone-muted">
                      <span className="flex items-center gap-1 truncate">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {new Date(evt.startsAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <Link to={`/events/${evt.id}`} className="font-semibold text-forest hover:underline shrink-0">
                        View / Join
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Col */}
        <div className="space-y-6">
          <Card padding="md" className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar
                name={user?.name || 'Student'}
                src={user?.profileImage?.url}
                size="lg"
                isOnline={true}
              />
              <div className="overflow-hidden">
                <h3 className="text-base font-bold text-stone-text truncate">
                  {user?.name}
                </h3>
                <span className="text-xs text-forest font-semibold capitalize">
                  {user?.role}
                </span>
                <p className="text-[11px] text-stone-muted truncate">{user?.email}</p>
              </div>
            </div>

            {user?.bio && (
              <div className="text-xs text-stone-muted bg-cream p-3.5 rounded-xl border border-stone-border leading-relaxed">
                {user.bio}
              </div>
            )}

            {user?.interests && user.interests.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-stone-text">
                  My Interests
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {user.interests.map((tag) => (
                    <Badge key={tag} variant="forest" size="sm">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {user?.preferredActivities && user.preferredActivities.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-stone-text">
                  Preferred Activities
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {user.preferredActivities.map((act) => (
                    <Badge key={act} variant="sage" size="sm">
                      {act}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-stone-border space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-muted font-medium">Profile Readiness</span>
                <span className="text-forest font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-forest" /> 100%
                </span>
              </div>
              <div className="w-full h-1.5 bg-cream rounded-full overflow-hidden border border-stone-border">
                <div className="w-full h-full bg-forest rounded-full" />
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full mt-2"
                onClick={() => {
                  setSettingsSection('profile');
                  setSettingsModalOpen(true);
                }}
              >
                Edit Profile &amp; Photo
              </Button>
            </div>
          </Card>

          {/* Hostel & Privacy Settings Card */}
          <Card padding="md" className="space-y-5">
            <div className="flex items-center gap-2 border-b border-stone-border pb-3">
              <SlidersHorizontal className="w-4 h-4 text-forest" />
              <h3 className="text-base font-bold font-serif text-stone-text">
                Hostel &amp; Privacy Settings
              </h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <label
                    htmlFor="show-location-toggle"
                    className="text-xs font-semibold text-stone-text block cursor-pointer"
                  >
                    Show me in my hostel&apos;s Nearby list
                  </label>
                  <p className="text-[11px] text-stone-muted leading-snug">
                    Let verified peers in the same hostel discover and request to connect with you.
                  </p>
                </div>
                <button
                  id="show-location-toggle"
                  type="button"
                  role="switch"
                  aria-checked={showLocation}
                  disabled={savingPrivacy}
                  onClick={handleToggleShowLocation}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-forest/30 disabled:opacity-60 ${
                    showLocation ? 'bg-forest' : 'bg-stone-border'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                      showLocation ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-3 border-t border-stone-border/70">
                <Select
                  label="Hostel / Zone"
                  value={currentZone}
                  disabled={savingZone}
                  onChange={handleZoneChange}
                  options={[
                    { value: '', label: 'Select your hostel or Day Scholar...' },
                    ...ZONES.map((z) => ({ value: z, label: z })),
                  ]}
                  helperText={
                    savingZone
                      ? 'Saving zone...'
                      : 'Matched strictly by exact hostel name—never GPS.'
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-border/70">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSection('privacy');
                    setSettingsModalOpen(true);
                  }}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  All Privacy &amp; Alerts
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSection('danger');
                    setSettingsModalOpen(true);
                  }}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </Card>

          <Card padding="sm" className="bg-cream/60 border-stone-border">
            <div className="flex items-start gap-3 p-2">
              <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <h4 className="font-bold text-stone-text">TIET Public Space Notice</h4>
                <p className="text-stone-muted leading-relaxed">
                  All NotAlone activities take place at public campus locations. If you ever need support or notice disrespectful behavior, contact our ambassadors.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <EditProfileModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        initialSection={settingsSection}
        onUpdated={(msg) => addToast('success', msg)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default DashboardPage;
