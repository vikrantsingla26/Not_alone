import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  UserPlus,
  Check,
  Clock,
  MessageSquare,
  RefreshCw,
  Home,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { ZONES, Zone } from '../../constants/zones.js';
import { api, ApiError } from '../../lib/api.js';
import { socket } from '../../lib/socket.js';
import { useAuthStore, UserProfile } from '../../store/authStore.js';
import { Card } from '../../components/ui/Card.js';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { EmptyState } from '../../components/ui/EmptyState.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { Modal } from '../../components/ui/Modal.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';

type NearbyConnectionStatus =
  | 'none'
  | 'pending_sent'
  | 'pending_received'
  | 'accepted'
  | 'declined';

interface NearbyPeer {
  id: string;
  name: string;
  department: string;
  year: string;
  avatarUrl: string;
  bio: string;
  interests: string[];
  connectionStatus: NearbyConnectionStatus;
  connectionId?: string;
}

export const NearbyPage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const currentZone = user?.location?.zone ?? null;

  const [selectedZone, setSelectedZone] = useState<Zone | null>(currentZone);
  const [savingZone, setSavingZone] = useState(false);
  const [changeZoneOpen, setChangeZoneOpen] = useState(false);

  const [peers, setPeers] = useState<NearbyPeer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);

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

  const fetchNearby = useCallback(async () => {
    if (!currentZone) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<NearbyPeer[]>('/users/nearby');
      setPeers(res.data || []);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to load students in your hostel zone.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [currentZone]);

  useEffect(() => {
    if (currentZone) {
      setSelectedZone(currentZone);
      fetchNearby();
    }
  }, [currentZone, fetchNearby]);

  useEffect(() => {
    const handleSocketChange = () => {
      if (currentZone) {
        fetchNearby();
      }
    };
    socket.on('connection:request', handleSocketChange);
    socket.on('connection:update', handleSocketChange);
    return () => {
      socket.off('connection:request', handleSocketChange);
      socket.off('connection:update', handleSocketChange);
    };
  }, [currentZone, fetchNearby]);

  const handleSaveZone = async (zoneToSave: Zone | null) => {
    if (!zoneToSave) return;
    setSavingZone(true);
    try {
      const res = await api.patch<UserProfile>('/users/me/location', {
        zone: zoneToSave,
      });
      if (res.data) {
        setUser(res.data);
      }
      setChangeZoneOpen(false);
      addToast('success', `Hostel zone set to ${zoneToSave}`);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to save hostel zone.';
      addToast('error', msg);
    } finally {
      setSavingZone(false);
    }
  };

  const handleConnect = async (peerId: string) => {
    setConnectingId(peerId);
    try {
      const res = await api.post<{ id: string }>('/connections', { to: peerId });
      setPeers((prev) =>
        prev.map((p) =>
          p.id === peerId
            ? { ...p, connectionStatus: 'pending_sent', connectionId: res.data?.id }
            : p
        )
      );
      addToast('success', 'Connection request sent!');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not send connection request.';
      addToast('error', msg);
    } finally {
      setConnectingId(null);
    }
  };

  // Initial onboarding / Zone Picker View when user has no zone
  if (!currentZone) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-3 text-center max-w-xl mx-auto">
          <Badge variant="forest">Hostel Matching</Badge>
          <h1 className="text-4xl sm:text-5xl font-serif text-stone-text tracking-tight">
            Where do you stay?
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted leading-relaxed">
            Pick your TIET hostel or select Day Scholar to discover fellow students staying in the same zone. No live GPS or tracking—just exact hostel matching.
          </p>
        </div>

        <Card padding="lg" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {ZONES.map((zone) => {
              const isSelected = selectedZone === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setSelectedZone(zone)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-forest text-cream border-forest shadow-soft'
                      : 'bg-cream/50 text-stone-text border-stone-border hover:border-forest/50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isSelected
                          ? 'bg-cream/15 text-cream'
                          : 'bg-white border border-stone-border text-forest'
                      }`}
                    >
                      <Home className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-semibold">{zone}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-stone-border">
            <span className="text-xs text-stone-muted">
              You can change your zone or hide yourself anytime in privacy settings.
            </span>
            <Button
              variant="primary"
              size="md"
              disabled={!selectedZone}
              isLoading={savingZone}
              onClick={() => handleSaveZone(selectedZone)}
            >
              {selectedZone ? `Confirm ${selectedZone}` : 'Select a zone'}
            </Button>
          </div>
        </Card>

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-stone-border">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Badge variant="forest">
              <MapPin className="w-3 h-3 mr-1" />
              {currentZone}
            </Badge>
            {user?.privacySettings?.showLocation === false && (
              <Badge variant="terracotta">Hidden from Nearby</Badge>
            )}
          </div>
          <h1 className="text-4xl sm:text-5xl font-serif text-stone-text tracking-tight">
            People in your hostel
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
            Connect with verified TIET peers staying in <strong className="text-stone-text">{currentZone}</strong>. Once a request is accepted, you can chat in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            onClick={() => {
              setSelectedZone(currentZone);
              setChangeZoneOpen(true);
            }}
          >
            Change zone
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={fetchNearby}
            disabled={loading}
          >
            Refresh
          </Button>
          <Link to="/messages">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
            >
              Messages
            </Button>
          </Link>
        </div>
      </div>

      {/* Privacy visibility notice */}
      {user?.privacySettings?.showLocation === false && (
        <div className="p-4 rounded-2xl bg-terracotta-light/60 border border-terracotta/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-text">
          <span>
            Your profile is currently hidden from other students&apos; Nearby list. You can re-enable visibility on your Dashboard.
          </span>
          <Link to="/dashboard" className="font-semibold text-forest hover:underline shrink-0">
            Update privacy settings
          </Link>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton variant="circular" className="w-12 h-12" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-9 w-full" />
            </Card>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <ErrorState
          title="Could not load nearby students"
          message={error}
          onRetry={fetchNearby}
        />
      )}

      {/* Empty State */}
      {!loading && !error && peers.length === 0 && (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No one here yet."
          description={`No other visible students have selected ${currentZone} yet. Check back soon or try exploring campus events!`}
          actionLabel="Refresh list"
          onAction={fetchNearby}
        />
      )}

      {/* Nearby Peers Grid */}
      {!loading && !error && peers.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {peers.map((person) => {
            const deptYear = [person.department, person.year]
              .filter(Boolean)
              .join(' • ');

            return (
              <Card
                key={person.id}
                hoverable
                className="flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <Link to={`/profile/${person.id}`} className="shrink-0">
                      <Avatar
                        name={person.name}
                        src={person.avatarUrl}
                        size="lg"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/profile/${person.id}`}
                        className="text-base font-bold text-stone-text hover:text-forest transition-colors truncate block"
                      >
                        {person.name}
                      </Link>
                      <p className="text-xs text-stone-muted truncate mt-0.5">
                        {deptYear || 'TIET Student'}
                      </p>
                    </div>
                  </div>

                  {person.bio && (
                    <p className="text-xs text-stone-muted line-clamp-2 leading-relaxed">
                      {person.bio}
                    </p>
                  )}

                  {person.interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {person.interests.slice(0, 4).map((interest) => (
                        <Badge key={interest} variant="sage" size="sm">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-stone-border/80">
                  {person.connectionStatus === 'none' && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      leftIcon={<UserPlus className="w-4 h-4" />}
                      isLoading={connectingId === person.id}
                      onClick={() => handleConnect(person.id)}
                    >
                      Connect
                    </Button>
                  )}

                  {person.connectionStatus === 'pending_sent' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      disabled
                      leftIcon={<Clock className="w-4 h-4" />}
                    >
                      Requested
                    </Button>
                  )}

                  {person.connectionStatus === 'pending_received' && (
                    <Link to="/messages" className="block">
                      <Button variant="terracotta" size="sm" className="w-full">
                        Respond to Request
                      </Button>
                    </Link>
                  )}

                  {person.connectionStatus === 'accepted' && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        disabled
                        leftIcon={<Check className="w-4 h-4" />}
                      >
                        Connected
                      </Button>
                      <Link to={`/messages?user=${person.id}`}>
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                        >
                          Chat
                        </Button>
                      </Link>
                    </div>
                  )}

                  {person.connectionStatus === 'declined' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      disabled
                    >
                      Declined
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Change Zone Modal */}
      <Modal
        isOpen={changeZoneOpen}
        onClose={() => setChangeZoneOpen(false)}
        title="Change your hostel or zone"
        description="Select where you currently stay on campus."
        maxWidth="lg"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ZONES.map((zone) => {
              const isSelected = selectedZone === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setSelectedZone(zone)}
                  className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-forest text-cream border-forest'
                      : 'bg-cream/50 text-stone-text border-stone-border hover:border-forest/50'
                  }`}
                >
                  <span>{zone}</span>
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setChangeZoneOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedZone}
              isLoading={savingZone}
              onClick={() => handleSaveZone(selectedZone)}
            >
              Save Zone
            </Button>
          </div>
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default NearbyPage;
