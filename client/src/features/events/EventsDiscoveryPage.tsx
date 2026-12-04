import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Calendar, Clock, PlusCircle, Filter } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';

export interface EventItem {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  registeredCount: number;
  organizer: {
    name: string;
    branch: string;
    avatar?: string;
  };
}

const SAMPLE_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    title: 'COS Evening Chai & Tech Philosophy',
    category: 'Coffee & Conversations',
    description: 'Casual meetup at Central Open Space benches to discuss open source projects, campus life, and startup ideas.',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80',
    date: 'Today',
    time: '5:30 PM - 6:30 PM',
    location: 'Central Open Space (COS) Stone Benches',
    capacity: 8,
    registeredCount: 6,
    organizer: {
      name: 'Aarav Sharma',
      branch: 'COE, 3rd Yr',
    },
  },
  {
    id: 'evt-2',
    title: 'Central Library Silent Study Sprint',
    category: 'Study Groups',
    description: 'Deep focus study session for Data Structures & Algorithms and mid-term exam preparation.',
    image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&auto=format&fit=crop&q=80',
    date: 'Tomorrow',
    time: '4:00 PM - 6:00 PM',
    location: 'Central Library 2nd Floor Silent Hall',
    capacity: 6,
    registeredCount: 4,
    organizer: {
      name: 'Meera Patel',
      branch: 'ENC, 2nd Yr',
    },
  },
  {
    id: 'evt-3',
    title: 'Hostel PG Badminton & Casual Doubles',
    category: 'Sports',
    description: 'Relaxed doubles matches for freshers and sophomores. Rackets and shuttles provided.',
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
    date: 'Wed, Nov 26',
    time: '6:00 PM - 7:30 PM',
    location: 'Sports Complex Indoor Court 2',
    capacity: 8,
    registeredCount: 5,
    organizer: {
      name: 'Kabir Verma',
      branch: 'COE, 1st Yr',
    },
  },
  {
    id: 'evt-4',
    title: 'Acoustic Sunset Guitar & Indie Jams',
    category: 'Cultural',
    description: 'Bring your acoustic guitar, cajon, or just come sit and listen to unplugged indie songs.',
    image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
    date: 'Thu, Nov 27',
    time: '5:00 PM - 6:30 PM',
    location: 'Nescafe Lawn Amphitheatre',
    capacity: 10,
    registeredCount: 7,
    organizer: {
      name: 'Ananya Roy',
      branch: 'Biotech, 3rd Yr',
    },
  },
  {
    id: 'evt-5',
    title: 'Campus Perimeter Evening Walk & Reflection',
    category: 'Walking Groups',
    description: 'A quiet 45-minute stroll around the campus perimeter trail to decompress after lab sessions.',
    image: 'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?w=800&auto=format&fit=crop&q=80',
    date: 'Fri, Nov 28',
    time: '6:30 PM - 7:15 PM',
    location: 'Starts outside Main Gate Fountain',
    capacity: 8,
    registeredCount: 3,
    organizer: {
      name: 'Rohan Sharma',
      branch: 'COE, 2nd Yr',
    },
  },
  {
    id: 'evt-6',
    title: 'Catan & Chess Board Game Night',
    category: 'Gaming',
    description: 'Settlers of Catan, Chess blitz rounds, and cooperative board games in a relaxed common room.',
    image: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=800&auto=format&fit=crop&q=80',
    date: 'Saturday',
    time: '7:00 PM - 9:00 PM',
    location: 'Student Activity Centre (SAC) Room 102',
    capacity: 8,
    registeredCount: 8,
    organizer: {
      name: 'Sahil Gulati',
      branch: 'Mechanical, 4th Yr',
    },
  },
];

const CATEGORIES = [
  'All',
  'Coffee & Conversations',
  'Study Groups',
  'Sports',
  'Walking Groups',
  'Cultural',
  'Gaming',
];

export const EventsDiscoveryPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEvents = SAMPLE_EVENTS.filter((evt) => {
    const matchesCategory =
      selectedCategory === 'All' || evt.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesQuery =
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header with Editorial Typography */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-stone-border">
        <div className="space-y-3">
          <Badge variant="forest">Campus Activities</Badge>
          <h1 className="text-4xl sm:text-6xl font-serif text-stone-text tracking-tight">
            Discover Gatherings
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
            All meetups are capped at 6 to 10 peers and held at verified, public TIET campus locations.
          </p>
        </div>

        <Link to="/events/create">
          <Button size="md" variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
            Create Gathering
          </Button>
        </Link>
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

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-stone-border bg-cream/50 space-y-3">
          <h3 className="text-base font-bold text-stone-text">No events found</h3>
          <p className="text-xs text-stone-muted max-w-md mx-auto">
            Try adjusting your search query or selecting a different category pill.
          </p>
          <Button size="sm" variant="outline" onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}>
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredEvents.map((evt) => {
            const isFull = evt.registeredCount >= evt.capacity;
            return (
              <Card
                key={evt.id}
                hoverable
                padding="none"
                className="overflow-hidden flex flex-col justify-between"
              >
                {/* Event Cover Photography */}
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
                  {isFull && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="terracotta" size="sm">Full</Badge>
                    </div>
                  )}
                </div>

                {/* Card Content */}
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
                        <span>{evt.date}</span>
                        <span className="text-stone-border">•</span>
                        <Clock className="w-3.5 h-3.5 text-stone-muted shrink-0" />
                        <span>{evt.time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
                        <span className="truncate">{evt.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-4 border-t border-stone-border/80 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-stone-muted block">Capacity</span>
                      <span className="text-xs font-bold text-forest">
                        {evt.registeredCount} / {evt.capacity} students
                      </span>
                    </div>

                    <Link to={`/events/${evt.id}`}>
                      <Button size="sm" variant={isFull ? 'outline' : 'primary'}>
                        {isFull ? 'View Details' : 'Join Event'}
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
