import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Calendar, PlusCircle, Filter } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';
import { CardSkeleton } from '../../components/ui/Skeleton.js';
import { ErrorState } from '../../components/ui/ErrorState.js';
import { EVENT_CATEGORIES } from '../../constants/venues.js';
import { api, ApiError } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';

export interface EventItem {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  startsAt: string;
  venue: string;
  capacity: number;
  registeredCount: number;
  status: 'upcoming' | 'cancelled' | 'completed';
  organizer: {
    id: string;
    name: string;
    department: string;
    year: string;
    avatarUrl?: string;
    bio?: string;
  };
  isAttending: boolean;
  canManage: boolean;
}

const CATEGORIES = ['All', ...EVENT_CATEGORIES];

export const EventsDiscoveryPage: React.FC = () => {
  const { user } = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canCreate = user?.role === 'admin' || user?.role === 'ambassador';

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'All') params.set('category', selectedCategory);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      const qs = params.toString();
      const res = await api.get<EventItem[]>(`/events${qs ? `?${qs}` : ''}`);
      setEvents(res.data || []);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load campus events.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-stone-border">
        <div className="space-y-3">
          <Badge variant="forest">Campus Activities</Badge>
          <h1 className="text-4xl sm:text-6xl font-serif text-stone-text tracking-tight">
            Campus Events
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
            All meetups are capped at 6 to 10 peers and held at verified, public TIET campus locations.
          </p>
        </div>

        {canCreate && (
          <Link to="/events/create">
            <Button size="md" variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
              Create Gathering
            </Button>
          </Link>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search by venue (e.g. COS, Library, Sports Complex) or topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <Filter className="w-3.5 h-3.5 text-stone-muted shrink-0 mr-1" />
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 select-none ${
                  isActive
                    ? 'bg-forest text-white shadow-soft'
                    : 'bg-white text-stone-muted border border-stone-border hover:bg-cream hover:text-stone-text'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3].map((n) => (
            <CardSkeleton key={n} />
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <ErrorState
          title="Could not load events"
          message={error}
          onRetry={fetchEvents}
        />
      )}

      {/* Empty State */}
      {!loading && !error && events.length === 0 && (
        <div className="p-12 text-center rounded-3xl border border-dashed border-stone-border bg-cream/50 space-y-3">
          <h3 className="text-base font-bold text-stone-text">No upcoming events found</h3>
          <p className="text-xs text-stone-muted max-w-md mx-auto">
            {searchQuery || selectedCategory !== 'All'
              ? 'Try adjusting your search query or selecting a different category pill.'
              : 'New campus gatherings organized by ambassadors and admins will appear here.'}
          </p>
          {(searchQuery || selectedCategory !== 'All') && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>
      )}

      {/* Events Grid */}
      {!loading && !error && events.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {events.map((evt) => {
            const isFull = evt.registeredCount >= evt.capacity;
            const startsDate = new Date(evt.startsAt);
            const dateLabel = startsDate.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const timeLabel = startsDate.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <Card
                key={evt.id}
                hoverable
                padding="none"
                className="overflow-hidden flex flex-col justify-between"
              >
                <div className="relative h-48 w-full overflow-hidden bg-stone-light">
                  <img
                    src={evt.image}
                    alt={evt.title}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white/95 text-forest border border-stone-border shadow-soft">
                      {evt.category}
                    </span>
                  </div>
                  {evt.isAttending && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="forest" size="sm">Attending</Badge>
                    </div>
                  )}
                  {!evt.isAttending && isFull && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="terracotta" size="sm">Full</Badge>
                    </div>
                  )}
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <h3 className="text-base font-bold text-stone-text leading-snug tracking-tight">
                      {evt.title}
                    </h3>
                    <p className="text-xs text-stone-muted line-clamp-2 leading-relaxed">
                      {evt.description}
                    </p>

                    <div className="space-y-1.5 text-xs text-stone-muted pt-2 border-t border-stone-border/60">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-forest shrink-0" />
                        <span>{dateLabel} • {timeLabel}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
                        <span className="truncate">{evt.venue}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-stone-border/80 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-stone-muted block">Capacity</span>
                      <span className="text-xs font-bold text-forest">
                        {evt.registeredCount} / {evt.capacity} students
                      </span>
                    </div>

                    <Link to={`/events/${evt.id}`}>
                      <Button
                        size="sm"
                        variant={evt.isAttending || isFull ? 'outline' : 'primary'}
                      >
                        {evt.isAttending
                          ? 'View RSVP'
                          : isFull
                          ? 'View Details'
                          : 'Join Event'}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventsDiscoveryPage;
