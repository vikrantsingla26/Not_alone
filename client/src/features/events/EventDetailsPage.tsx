import React, { useState } from 'react';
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

export const EventDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [isJoined, setIsJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  // Mock sample event for details view
  const event = {
    id: id || 'evt-1',
    title: 'COS Evening Chai & Tech Philosophy',
    category: 'Coffee & Conversations',
    description:
      'A relaxed 1-hour offline gathering at the Central Open Space stone benches. We share tea, talk about software engineering, campus projects, favorite books, and unwind after long lectures. Freshers and seniors are all warmly welcomed.',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200&auto=format&fit=crop&q=80',
    date: 'Today, November 23',
    time: '5:30 PM - 6:30 PM',
    duration: '1 hour',
    location: 'Central Open Space (COS) Stone Benches (Near Nescafe)',
    capacity: 8,
    registeredCount: isJoined ? 7 : 6,
    organizer: {
      name: 'Aarav Sharma',
      email: 'asharma_be23@thapar.edu',
      branch: 'Computer Engineering (COE), 3rd Year',
      bio: 'Campus Ambassador. Passionate about distributed systems, badminton, and creating spaces where no one eats or sits alone.',
    },
    rules: [
      'Meet only at the designated public benches outside COS.',
      'Respectful, inclusive conversation — no gatekeeping or academic comparison.',
      'Feel free to bring a friend, but ensure they RSVP so we stay within the 8-person limit.',
      'Zero commercial promotions or society ragging.',
    ],
    participants: [
      { name: 'Aarav Sharma', role: 'Host', isOnline: true },
      { name: 'Meera Patel', role: 'Student', isOnline: true },
      { name: 'Kabir Verma', role: 'Student', isOnline: false },
      { name: 'Sahil Gulati', role: 'Student', isOnline: false },
      { name: 'Ananya Roy', role: 'Student', isOnline: true },
      { name: 'Rohan Sharma', role: 'Student', isOnline: false },
    ],
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back navigation */}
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
        <div className="absolute top-4 left-4 flex gap-2">
          <Badge variant="forest" size="md">{event.category}</Badge>
          <Badge variant="sage" size="md">Public Venue</Badge>
        </div>

        <button
          onClick={handleShare}
          aria-label="Share event"
          className="absolute top-4 right-4 p-2.5 rounded-full bg-white/95 text-stone-text hover:bg-white shadow-soft transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {copied && (
        <div className="p-3 bg-sage-light text-forest text-xs font-semibold rounded-xl text-center border border-sage">
          Link copied to clipboard!
        </div>
      )}

      {/* Grid: Details on Left, Action & Attendees on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Title & Metadata */}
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
                  <span className="text-[11px] text-stone-muted block">Date & Time</span>
                  <span className="text-xs font-bold text-stone-text">{event.date} • {event.time}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-border flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-terracotta-light text-terracotta-dark">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-stone-muted block">Campus Venue</span>
                  <span className="text-xs font-bold text-stone-text truncate">{event.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold font-serif text-stone-text">About This Gathering</h3>
            <p className="text-sm text-stone-muted leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {/* Guidelines */}
          <Card padding="md" className="space-y-3 bg-cream/70 border-stone-border">
            <div className="flex items-center gap-2 text-stone-text font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Campus Safety Guidelines</span>
            </div>
            <ul className="space-y-2 text-xs text-stone-muted list-disc pl-5 leading-relaxed">
              {event.rules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </Card>

          {/* Host Info */}
          <Card padding="md" className="space-y-4">
            <h3 className="text-sm font-bold text-stone-text uppercase tracking-wider">Gathering Host</h3>
            <div className="flex items-start gap-4">
              <Avatar name={event.organizer.name} size="lg" isOnline={true} />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-stone-text">{event.organizer.name}</h4>
                <p className="text-xs text-forest font-medium">{event.organizer.branch}</p>
                <p className="text-xs text-stone-muted leading-relaxed pt-1">{event.organizer.bio}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: RSVP Box & Participant List */}
        <div className="lg:col-span-4 space-y-6">
          <Card padding="md" className="space-y-5 border-stone-border shadow-soft">
            <div className="space-y-1">
              <span className="text-xs font-bold text-forest uppercase tracking-wider">Capacity Status</span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-stone-text">
                  {event.registeredCount} / {event.capacity}
                </span>
                <span className="text-xs text-stone-muted">
                  {event.capacity - event.registeredCount} spots remaining
                </span>
              </div>
              <div className="w-full h-2 bg-cream rounded-full overflow-hidden border border-stone-border mt-2">
                <div
                  className="h-full bg-forest rounded-full transition-all duration-300"
                  style={{ width: `${(event.registeredCount / event.capacity) * 100}%` }}
                />
              </div>
            </div>

            <div className="pt-2">
              {isJoined ? (
                <div className="space-y-2">
                  <div className="p-3 bg-sage-light text-forest text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 border border-sage/60">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>You're attending this gathering!</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs text-red-600 hover:bg-red-50"
                    onClick={() => setIsJoined(false)}
                  >
                    Leave Gathering
                  </Button>
                </div>
              ) : (
                <Button
                  size="md"
                  variant="primary"
                  className="w-full"
                  onClick={() => setIsJoined(true)}
                >
                  Join This Gathering
                </Button>
              )}
            </div>

            <p className="text-[11px] text-stone-muted text-center leading-relaxed">
              No pressure. Joining simply lets the host and attendees know to expect you at the venue.
            </p>
          </Card>

          {/* Attendees List */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-stone-text uppercase tracking-wider">
                Confirmed Peers ({event.participants.length})
              </h4>
              <Users className="w-3.5 h-3.5 text-stone-muted" />
            </div>

            <div className="space-y-3">
              {event.participants.map((person, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={person.name} size="sm" isOnline={person.isOnline} />
                    <span className="font-medium text-stone-text">{person.name}</span>
                  </div>
                  <Badge variant={person.role === 'Host' ? 'forest' : 'neutral'} size="sm">
                    {person.role}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EventDetailsPage;
