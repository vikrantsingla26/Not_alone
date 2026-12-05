import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Users,
  Code2,
  Music,
  Trophy,
  Sparkles,
  BookOpen,
  Coffee,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { api, ApiError } from '../../lib/api.js';
import {
  COMMUNITY_DOMAINS,
  CommunityDomain,
} from '../../constants/communities.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Modal } from '../../components/ui/Modal.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';
import { EmptyState } from '../../components/ui/EmptyState.js';
import { CommunityDetail, CommunityItem } from './types.js';
import { CreateCommunityModal } from './CreateCommunityModal.js';

const DOMAIN_FILTERS = ['All', ...COMMUNITY_DOMAINS] as const;

const DOMAIN_ICONS: Record<CommunityDomain, React.ReactNode> = {
  'Tech & Code': <Code2 className="w-5 h-5 text-forest" />,
  'Music & Arts': <Music className="w-5 h-5 text-terracotta" />,
  Sports: <Trophy className="w-5 h-5 text-forest" />,
  Wellness: <Sparkles className="w-5 h-5 text-sage" />,
  'Academic Circles': <BookOpen className="w-5 h-5 text-forest" />,
  'Life & Food': <Coffee className="w-5 h-5 text-terracotta" />,
};

export const CommunitiesPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = searchParams.get('id');

  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDomain, setSelectedDomain] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommunityItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [detailCommunity, setDetailCommunity] = useState<CommunityDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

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

  const canCreate = Boolean(
    user && (user.role === 'admin' || user.canCreateCommunity)
  );
  const isAdmin = user?.role === 'admin';

  const fetchCommunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<CommunityItem[]>('/communities');
      setCommunities(res.data || []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load communities.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCommunities();
  }, [fetchCommunities]);

  const openCommunityDetail = useCallback(
    async (communityId: string) => {
      setLoadingDetail(true);
      setSearchParams({ id: communityId });
      try {
        const res = await api.get<CommunityDetail>(`/communities/${communityId}`);
        setDetailCommunity(res.data || null);
      } catch {
        setDetailCommunity(null);
        addToast('error', 'Could not load community details.');
      } finally {
        setLoadingDetail(false);
      }
    },
    [addToast, setSearchParams]
  );

  useEffect(() => {
    if (requestedId && !detailCommunity && !loadingDetail) {
      openCommunityDetail(requestedId);
    }
  }, [requestedId, detailCommunity, loadingDetail, openCommunityDetail]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return communities.filter((c) => {
      const matchesDomain =
        selectedDomain === 'All' || c.domain === selectedDomain;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.regularSpot.toLowerCase().includes(q);
      return matchesDomain && matchesSearch;
    });
  }, [communities, selectedDomain, searchQuery]);

  const handleToggleMembership = async (community: CommunityItem) => {
    if (!user) {
      addToast('error', 'Please log in to join a community.');
      return;
    }
    setBusyId(community.id);
    try {
      const res = community.isMember
        ? await api.delete<CommunityItem>(`/communities/${community.id}/join`)
        : await api.post<CommunityItem>(`/communities/${community.id}/join`);

      if (res.data) {
        setCommunities((prev) =>
          prev.map((c) => (c.id === community.id ? res.data! : c))
        );
        if (detailCommunity?.id === community.id) {
          openCommunityDetail(community.id);
        }
        addToast(
          'success',
          res.data.isMember
            ? `Joined ${community.name}.`
            : `Left ${community.name}.`
        );
      }
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to update membership.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/communities/${deleteTarget.id}`);
      setCommunities((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      addToast('success', `Removed community "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to remove community.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-border">
        <div className="space-y-2">
          <Badge variant="sage">Campus Circles</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
            TIET Communities
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
            Student-led interest hubs across Patiala campus. Join circles that
            match your rhythm and discover verified micro-gatherings.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="w-full sm:w-72">
            <Input
              placeholder="Search communities or campus spots..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          {canCreate && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create Community
            </Button>
          )}
        </div>
      </div>

      {/* Domain Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {DOMAIN_FILTERS.map((domain) => (
          <button
            key={domain}
            onClick={() => setSelectedDomain(domain)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
              selectedDomain === domain
                ? 'bg-forest text-white border-forest shadow-soft'
                : 'bg-white text-stone-muted border-stone-border hover:bg-cream hover:text-stone-text'
            }`}
          >
            {domain}
          </button>
        ))}
      </div>

      {/* Communities Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-64 w-full" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCommunities} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-forest" />}
          title="No matching communities"
          description="No campus circles matched that filter. Try switching domains or clearing your search."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((community) => (
            <Card
              key={community.id}
              hoverable
              padding="md"
              className="flex flex-col justify-between space-y-5 bg-white border-stone-border"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-cream border border-stone-border flex items-center justify-center">
                    {DOMAIN_ICONS[community.domain]}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={community.badgeVariant} size="sm">
                      {community.domain}
                    </Badge>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(community)}
                        title={`Remove ${community.name}`}
                        aria-label={`Remove ${community.name}`}
                        className="p-1.5 rounded-lg text-stone-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => openCommunityDetail(community.id)}
                    className="text-left group"
                  >
                    <h3 className="text-lg font-bold font-serif text-stone-text group-hover:text-forest transition-colors">
                      {community.name}
                    </h3>
                  </button>
                  <p className="text-xs text-stone-muted leading-relaxed mt-1.5">
                    {community.description}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-3 border-t border-stone-border/60">
                <div className="flex items-center justify-between text-xs text-stone-muted">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
                    <span className="truncate max-w-[170px]">
                      {community.regularSpot}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 font-medium text-stone-text">
                    <Users className="w-3.5 h-3.5 text-forest" />
                    {community.membersCount}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={community.isMember ? 'secondary' : 'outline'}
                    className="flex-1"
                    isLoading={busyId === community.id}
                    onClick={() => handleToggleMembership(community)}
                    leftIcon={
                      community.isMember ? (
                        <Check className="w-3.5 h-3.5 text-forest" />
                      ) : undefined
                    }
                  >
                    {community.isMember ? 'Joined' : 'Join Circle'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openCommunityDetail(community.id)}
                  >
                    Members
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Community Modal */}
      <CreateCommunityModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCommunities((prev) => [created, ...prev]);
          addToast('success', `Created community "${created.name}".`);
        }}
      />

      {/* Community Detail & Members Modal */}
      <Modal
        isOpen={Boolean(detailCommunity) || loadingDetail}
        onClose={() => {
          setDetailCommunity(null);
          setSearchParams({});
        }}
        title={detailCommunity?.name || 'Loading community...'}
        description={
          detailCommunity
            ? `${detailCommunity.domain} • Regular spot: ${detailCommunity.regularSpot}`
            : ''
        }
        maxWidth="md"
      >
        {loadingDetail && !detailCommunity ? (
          <Skeleton className="h-40 w-full" />
        ) : detailCommunity ? (
          <div className="space-y-5">
            <p className="text-xs text-stone-muted leading-relaxed">
              {detailCommunity.description}
            </p>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
                  Members ({detailCommunity.membersCount})
                </h4>
              </div>

              {!user ? (
                <p className="text-xs text-stone-muted p-3 rounded-xl bg-cream border border-stone-border">
                  Sign in with your @thapar.edu account to view member profiles and join circles.
                </p>
              ) : detailCommunity.members.length === 0 ? (
                <p className="text-xs text-stone-muted">
                  No members yet—be the first to join!
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {detailCommunity.members.map((m) => (
                    <Link
                      key={m.id}
                      to={`/profile/${m.id}`}
                      onClick={() => {
                        setDetailCommunity(null);
                        setSearchParams({});
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-stone-border bg-cream/40 hover:border-forest/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={m.name} src={m.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-text truncate">
                            {m.name}
                          </p>
                          <p className="text-[11px] text-stone-muted truncate">
                            {[m.department, m.year].filter(Boolean).join(' • ') ||
                              'TIET Student'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-forest shrink-0">
                        View Profile
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDetailCommunity(null);
                  setSearchParams({});
                }}
              >
                Close
              </Button>
              <Button
                type="button"
                variant={detailCommunity.isMember ? 'secondary' : 'primary'}
                isLoading={busyId === detailCommunity.id}
                onClick={() => handleToggleMembership(detailCommunity)}
              >
                {detailCommunity.isMember ? 'Leave Circle' : 'Join Circle'}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Admin Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Remove "${deleteTarget?.name || ''}"?`}
        description="This permanently removes the community and its membership list. All admins can restore by creating a new circle."
      >
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deleting}
            onClick={handleConfirmDelete}
          >
            Remove Community
          </Button>
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default CommunitiesPage;
