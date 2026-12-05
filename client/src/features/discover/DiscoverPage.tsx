import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Users,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Search,
  Sparkles,
  HeartHandshake,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { EventItem } from '../events/EventsDiscoveryPage.js';
import { CommunityItem } from '../communities/types.js';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';
import { Skeleton } from '../../components/ui/Skeleton.js';

interface CampusSpot {
  name: string;
  tag: string;
  vibe: string;
  activities: string;
}

const CAMPUS_SPOTS: CampusSpot[] = [
  {
    name: 'Central Open Space (COS)',
    tag: 'Social Hub',
    vibe: 'Lively evening breeze, stone benches, chai stalls nearby',
    activities: 'Tech philosophy chats, casual introductions, photography walks',
  },
  {
    name: 'Central Library (2nd Floor)',
    tag: 'Quiet Focus',
    vibe: 'Calm, structured reading halls and collaborative tables',
    activities: '2-hour silent study sprints, DSA prep circles, book swaps',
  },
  {
    name: 'Nescafe Lawn Amphitheatre',
    tag: 'Creative Corner',
    vibe: 'Open grass lawn, golden hour sunlight, relaxed seating',
    activities: 'Unplugged acoustic jams, poetry circles, sketching meetups',
  },
  {
    name: 'Sports Complex Courts',
    tag: 'Active & Outdoors',
    vibe: 'Indoor badminton courts, jogging perimeter, friendly rallies',
    activities: 'Doubles badminton, squash basics, evening walking groups',
  },
  {
    name: 'Student Activity Centre (SAC)',
    tag: 'Indoor Gatherings',
    vibe: 'Dedicated student common rooms and indoor game tables',
    activities: 'Board game afternoons, chess meetups, indie game dev talks',
  },
  {
    name: 'Main Gate & Lake Trail',
    tag: 'Evening Strolls',
    vibe: 'Tree-lined campus path away from classroom bustle',
    activities: 'Slow evening walks, mental reset sessions, freshman mixers',
  },
];

export const DiscoverPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [loadingHighlights, setLoadingHighlights] = useState(true);

  useEffect(() => {
    let active = true;
    const loadHighlights = async () => {
      try {
        const [evRes, comRes] = await Promise.all([
          api.get<EventItem[]>('/events?status=upcoming'),
          api.get<CommunityItem[]>('/communities'),
        ]);
        if (!active) return;
        setEvents(evRes.data || []);
        setCommunities(comRes.data || []);
      } catch {
        // Keep discover page resilient even if backend unavailable
      } finally {
        if (active) setLoadingHighlights(false);
      }
    };
    loadHighlights();
    return () => {
      active = false;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSpots = CAMPUS_SPOTS.filter(
    (spot) =>
      !normalizedQuery ||
      spot.name.toLowerCase().includes(normalizedQuery) ||
      spot.activities.toLowerCase().includes(normalizedQuery) ||
      spot.tag.toLowerCase().includes(normalizedQuery)
  );

  const liveHighlights = useMemo(() => {
    const eventCards = events.slice(0, 4).map((evt) => ({
      key: `evt-${evt.id}`,
      type: 'Event' as const,
      title: evt.title,
      subtitle: `${new Date(evt.startsAt).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      })} • ${evt.venue}`,
      spots: `${evt.registeredCount} / ${evt.capacity} spots`,
      to: `/events/${evt.id}`,
      icon: <Calendar className="w-4 h-4 text-forest" />,
    }));

    const communityCards = communities.slice(0, 4).map((c) => ({
      key: `com-${c.id}`,
      type: 'Community' as const,
      title: c.name,
      subtitle: `${c.regularSpot} • ${c.domain}`,
      spots: `${c.membersCount} ${c.membersCount === 1 ? 'member' : 'members'}`,
      to: `/communities?id=${c.id}`,
      icon: <Users className="w-4 h-4 text-terracotta" />,
    }));

    return [...eventCards, ...communityCards].slice(0, 6);
  }, [events, communities]);

  const filteredHighlights = liveHighlights.filter(
    (item) =>
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.subtitle.toLowerCase().includes(normalizedQuery) ||
      item.type.toLowerCase().includes(normalizedQuery)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-20">
      {/* Header & Cross-Platform Search */}
      <section className="space-y-6">
        <div className="max-w-3xl space-y-3">
          <Badge variant="sage">Discover NotAlone</Badge>
          <h1 className="text-4xl sm:text-6xl font-serif text-stone-text tracking-tight leading-[1.08]">
            Everything happening across <span className="italic text-forest">campus.</span>
          </h1>
          <p className="text-sm sm:text-base text-stone-muted leading-relaxed">
            New to NotAlone or looking for your corner of Thapar? Explore how our small-group model works, discover active interest circles, find public campus meetup spots, and browse upcoming gatherings—all in one place.
          </p>
        </div>

        <div className="max-w-xl">
          <Input
            placeholder="Search campus spots, hobbies, communities, or events..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
      </section>

      {/* Quick Pathways: What's Inside NotAlone */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/events" className="group">
          <Card hoverable className="p-7 h-full flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-forest/10 text-forest flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold font-serif text-stone-text group-hover:text-forest transition-colors">
                Upcoming Events
              </h2>
              <p className="text-xs text-stone-muted leading-relaxed">
                Small offline gatherings (6–10 people) hosted around campus—coffee chats, study sprints, badminton rallies, and board games.
              </p>
            </div>
            <span className="text-xs font-semibold text-forest flex items-center gap-1.5 pt-2">
              Browse all events <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Card>
        </Link>

        <Link to="/communities" className="group">
          <Card hoverable className="p-7 h-full flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold font-serif text-stone-text group-hover:text-forest transition-colors">
                Interest Communities
              </h2>
              <p className="text-xs text-stone-muted leading-relaxed">
                Ongoing campus circles centered on shared passions—open source, music, long reads, dhaba outings, and campus walks.
              </p>
            </div>
            <span className="text-xs font-semibold text-forest flex items-center gap-1.5 pt-2">
              Explore communities <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Card>
        </Link>

        <Link to="/about" className="group">
          <Card hoverable className="p-7 h-full flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-sage-light text-forest flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold font-serif text-stone-text group-hover:text-forest transition-colors">
                Why NotAlone Exists
              </h2>
              <p className="text-xs text-stone-muted leading-relaxed">
                Read our story, philosophy, and why we intentionally designed NotAlone with zero public feeds, zero likes, and small human groups.
              </p>
            </div>
            <span className="text-xs font-semibold text-forest flex items-center gap-1.5 pt-2">
              Read our story <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Card>
        </Link>
      </section>

      {/* Featured Snapshot Across Events & Circles */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Right Now at TIET
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif text-stone-text tracking-tight">
              Highlights across events & circles
            </h2>
          </div>
          <div className="flex gap-2">
            <Link to="/events">
              <Button variant="outline" size="sm">All Events</Button>
            </Link>
            <Link to="/communities">
              <Button variant="outline" size="sm">All Communities</Button>
            </Link>
          </div>
        </div>

        {loadingHighlights ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-24 w-full" />
            ))}
          </div>
        ) : filteredHighlights.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHighlights.map((item) => (
              <Link key={item.key} to={item.to} className="group">
                <Card hoverable className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-cream border border-stone-border flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={item.type === 'Event' ? 'forest' : 'terracotta'} size="sm">
                          {item.type}
                        </Badge>
                        <span className="text-[11px] font-medium text-stone-muted">{item.spots}</span>
                      </div>
                      <h3 className="text-sm font-bold text-stone-text group-hover:text-forest transition-colors truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-stone-muted truncate mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-stone-muted group-hover:text-forest group-hover:translate-x-0.5 transition-all shrink-0" />
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center text-xs text-stone-muted">
            No highlights matched "{query}". Try searching for COS, library, badminton, or music.
          </Card>
        )}
      </section>

      {/* How NotAlone Works & Safety Principles */}
      <section className="bg-white rounded-3xl border border-stone-border p-8 sm:p-12 shadow-soft space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-border pb-6">
          <div className="space-y-2 max-w-2xl">
            <Badge variant="forest">How the Platform Works</Badge>
            <h2 className="text-2xl sm:text-4xl font-serif text-stone-text tracking-tight">
              Designed for real-world comfort, not screen time
            </h2>
            <p className="text-xs sm:text-sm text-stone-muted leading-relaxed">
              Every part of NotAlone is structured to reduce social friction and keep campus meetups safe, small, and approachable.
            </p>
          </div>
          <Link to="/community-guidelines">
            <Button variant="outline" size="sm" leftIcon={<ShieldCheck className="w-4 h-4 text-forest" />}>
              Community Guidelines
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-forest">
              <CheckCircle2 className="w-4 h-4" />
              <span>1. Verified @thapar.edu only</span>
            </div>
            <p className="text-xs text-stone-muted leading-relaxed">
              Students sign in exclusively with their official TIET Google account—no anonymous profiles or outsiders.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-forest">
              <CheckCircle2 className="w-4 h-4" />
              <span>2. Micro-groups (6–10 people)</span>
            </div>
            <p className="text-xs text-stone-muted leading-relaxed">
              Gatherings stay intentionally small so nobody gets lost in a crowd or stuck in an awkward 1-on-1 setup.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-forest">
              <CheckCircle2 className="w-4 h-4" />
              <span>3. Public campus venues</span>
            </div>
            <p className="text-xs text-stone-muted leading-relaxed">
              Activities take place only in open, recognizable campus locations like COS, the Central Library, and SAC.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-forest">
              <CheckCircle2 className="w-4 h-4" />
              <span>4. Zero social feed pressure</span>
            </div>
            <p className="text-xs text-stone-muted leading-relaxed">
              No likes, no follower counts, no public posts—just real activities and direct connections with peers you meet.
            </p>
          </div>
        </div>
      </section>

      {/* Where We Meet: Campus Spots Guide */}
      <section className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-forest">
            <Compass className="w-4 h-4" />
            <span>Where Gatherings Happen</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif text-stone-text tracking-tight">
            Trusted public spots around Thapar
          </h2>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl">
            Every meetup uses familiar, well-lit, open campus locations so you always know exactly where you're going.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSpots.map((spot) => (
            <Card key={spot.name} className="p-6 space-y-3 bg-white border-stone-border">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-terracotta shrink-0" />
                  <h3 className="text-sm font-bold text-stone-text">{spot.name}</h3>
                </div>
                <Badge variant="neutral" size="sm">{spot.tag}</Badge>
              </div>
              <p className="text-xs text-stone-muted leading-relaxed">{spot.vibe}</p>
              <div className="pt-2 border-t border-stone-border/60 text-[11px] text-forest font-medium">
                Common meetups: {spot.activities}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-forest text-cream rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-card">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-sage">
            <Sparkles className="w-4 h-4" />
            <span>Ready to step out?</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif text-cream tracking-tight">
            Find an activity that feels right for you.
          </h2>
          <p className="text-xs sm:text-sm text-sage-light/90">
            Browse this week's small-group campus meetups or host your own gathering at a public campus spot.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link to="/events">
            <Button variant="secondary" className="bg-cream text-forest hover:bg-white">
              Browse Events
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" className="bg-transparent border-sage/50 text-cream hover:bg-forest-light hover:border-cream">
              Join Community
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default DiscoverPage;
