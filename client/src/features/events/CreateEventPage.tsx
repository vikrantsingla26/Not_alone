import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, MapPin, Calendar } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Badge } from '../../components/ui/Badge.js';

const CATEGORY_OPTIONS = [
  { value: 'coffee_conversations', label: 'Coffee & Conversations' },
  { value: 'study_groups', label: 'Study Groups' },
  { value: 'sports', label: 'Sports & Badminton' },
  { value: 'walking_groups', label: 'Walking Groups' },
  { value: 'gaming', label: 'Board Games & Gaming' },
  { value: 'cultural', label: 'Music & Cultural Jams' },
  { value: 'food_outings', label: 'Dhabas & Food Outings' },
];

const POPULAR_VENUES = [
  'Central Open Space (COS) Benches',
  'Central Library 2nd Floor Reading Hall',
  'Sports Complex Courts',
  'Nescafe Lawn Amphitheatre',
  'Main Gate Fountain Steps',
  'Student Activity Centre (SAC)',
];

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('coffee_conversations');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('8');
  const [description, setDescription] = useState('');
  const [agreedPublicVenue, setAgreedPublicVenue] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please provide an event title');
      return;
    }
    if (!date || !time) {
      setError('Please set the date and time');
      return;
    }
    if (!location.trim()) {
      setError('Please specify a public campus venue');
      return;
    }
    if (!agreedPublicVenue) {
      setError('You must confirm the event is held at a verified public campus location');
      return;
    }

    setIsSubmitting(true);
    // Simulate creation and navigate
    setTimeout(() => {
      setIsSubmitting(false);
      navigate('/events');
    }, 700);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold text-stone-muted hover:text-forest transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to events</span>
      </Link>

      <div className="border-b border-stone-border pb-6 space-y-2">
        <Badge variant="forest">Host a Gathering</Badge>
        <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
          Create an Offline Activity
        </h1>
        <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
          Plan a casual campus meetup. Gatherings are strictly capped between 6 and 10 students to ensure a cozy, inclusive environment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <Card padding="md" className="space-y-5 border-stone-border shadow-soft">
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <Input
              label="Activity Title"
              placeholder="e.g. COS Afternoon Tea & Code Chat"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              helperText="Keep it friendly and clear."
            />

            <Select
              label="Category"
              options={CATEGORY_OPTIONS}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <Input
                label="Start Time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div>
              <Input
                label="Public Campus Venue"
                placeholder="e.g. Central Open Space (COS) Benches"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                <span className="text-[11px] text-stone-muted">Suggestions:</span>
                {POPULAR_VENUES.slice(0, 3).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setLocation(v)}
                    className="text-[11px] text-forest underline hover:text-forest-700"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-wide text-stone-text mb-1.5">
                Participant Capacity (6 to 10 peers)
              </label>
              <input
                type="range"
                min="6"
                max="10"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full accent-forest cursor-pointer"
              />
              <div className="flex justify-between text-xs text-stone-muted pt-1">
                <span>6 (Intimate)</span>
                <span className="font-bold text-forest">{capacity} students</span>
                <span>10 (Maximum)</span>
              </div>
            </div>

            <Textarea
              label="Short Description & What to Expect"
              placeholder="Tell peers what you'll be doing, what to bring, and how to spot you at the venue."
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={280}
              currentLength={description.length}
            />

            {/* Public Venue Safety Check */}
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-stone-border bg-cream cursor-pointer hover:bg-stone-light/50 transition-colors">
              <input
                type="checkbox"
                checked={agreedPublicVenue}
                onChange={(e) => setAgreedPublicVenue(e.target.checked)}
                className="mt-0.5 rounded border-stone-border text-forest focus:ring-forest h-4 w-4"
              />
              <span className="text-xs text-stone-text font-medium leading-relaxed">
                I confirm this activity is at an open, public TIET campus venue and conforms to campus safety guidelines.
              </span>
            </label>

            <Button
              type="submit"
              size="md"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              rightIcon={<Sparkles className="w-4 h-4" />}
            >
              Publish Campus Activity
            </Button>
          </Card>
        </form>

        {/* Live Preview Column */}
        <div className="lg:col-span-5 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-muted">
            Live Card Preview
          </span>
          <Card padding="none" className="overflow-hidden border-stone-border shadow-soft bg-white">
            <div className="h-44 bg-forest-100 flex items-center justify-center p-6 text-center text-forest">
              <span className="font-serif text-lg font-bold">
                {title || 'Activity Title Preview'}
              </span>
            </div>
            <div className="p-6 space-y-3">
              <Badge variant="forest" size="sm">
                {CATEGORY_OPTIONS.find((c) => c.value === category)?.label || 'Category'}
              </Badge>
              <h4 className="text-base font-bold text-stone-text">
                {title || 'Title will appear here'}
              </h4>
              <p className="text-xs text-stone-muted line-clamp-2">
                {description || 'Event description will preview here.'}
              </p>
              <div className="pt-2 text-xs text-stone-muted space-y-1">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-forest" />
                  <span>{date || 'Selected Date'} • {time || 'Time'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-terracotta" />
                  <span className="truncate">{location || 'Campus venue'}</span>
                </div>
              </div>
              <div className="pt-3 border-t border-stone-border flex items-center justify-between text-xs">
                <span className="text-stone-muted">Cap: {capacity} students</span>
                <span className="font-bold text-forest">Hosted by you</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateEventPage;
