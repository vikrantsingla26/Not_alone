import React, { useState } from 'react';
import { Calendar, MapPin, Sparkles } from 'lucide-react';
import {
  EVENT_CATEGORIES,
  EventCategory,
  VERIFIED_TIET_VENUES,
  VerifiedVenue,
} from '../../constants/venues.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Badge } from '../../components/ui/Badge.js';

export interface EventFormValues {
  title: string;
  description: string;
  category: EventCategory;
  venue: VerifiedVenue;
  startsAt: string;
  capacity: number;
  status?: 'upcoming' | 'cancelled' | 'completed';
}

interface EventFormProps {
  initialValues?: Partial<EventFormValues>;
  isEditing?: boolean;
  isSubmitting?: boolean;
  showPreview?: boolean;
  onSubmit: (values: EventFormValues) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel?: string;
}

const toLocalDateInput = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toLocalTimeInput = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const EventForm: React.FC<EventFormProps> = ({
  initialValues,
  isEditing = false,
  isSubmitting = false,
  showPreview = true,
  onSubmit,
  onCancel,
  submitLabel,
}) => {
  const [title, setTitle] = useState(initialValues?.title || '');
  const [category, setCategory] = useState<EventCategory>(
    initialValues?.category || EVENT_CATEGORIES[0]
  );
  const [venue, setVenue] = useState<VerifiedVenue>(
    initialValues?.venue || VERIFIED_TIET_VENUES[0]
  );
  const [date, setDate] = useState(toLocalDateInput(initialValues?.startsAt));
  const [time, setTime] = useState(toLocalTimeInput(initialValues?.startsAt));
  const [capacity, setCapacity] = useState(
    String(initialValues?.capacity ?? 8)
  );
  const [description, setDescription] = useState(
    initialValues?.description || ''
  );
  const [status, setStatus] = useState<'upcoming' | 'cancelled' | 'completed'>(
    initialValues?.status || 'upcoming'
  );
  const [agreedPublicVenue, setAgreedPublicVenue] = useState(isEditing);
  const [error, setError] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Please provide an event title (at least 3 characters).');
      return;
    }
    if (!date || !time) {
      setError('Please set both the date and start time.');
      return;
    }
    const startsAtDate = new Date(`${date}T${time}`);
    if (Number.isNaN(startsAtDate.getTime())) {
      setError('Please enter a valid date and time.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (!agreedPublicVenue) {
      setError(
        'Please confirm this activity takes place at one of the verified public TIET venues.'
      );
      return;
    }

    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      venue,
      startsAt: startsAtDate.toISOString(),
      capacity: Number(capacity),
      ...(isEditing ? { status } : {}),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleFormSubmit}
        className={showPreview ? 'lg:col-span-7 space-y-6' : 'lg:col-span-12 space-y-5'}
      >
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
            maxLength={120}
            helperText="Keep it friendly and clear."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
            />

            <Select
              label="Verified Public TIET Venue"
              options={VERIFIED_TIET_VENUES.map((v) => ({ value: v, label: v }))}
              value={venue}
              onChange={(e) => setVenue(e.target.value as VerifiedVenue)}
            />
          </div>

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

          {isEditing && (
            <Select
              label="Event Status"
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'completed', label: 'Completed' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'upcoming' | 'cancelled' | 'completed')
              }
            />
          )}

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
            maxLength={1000}
            currentLength={description.length}
          />

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-stone-border bg-cream cursor-pointer hover:bg-stone-light/50 transition-colors">
            <input
              type="checkbox"
              checked={agreedPublicVenue}
              onChange={(e) => setAgreedPublicVenue(e.target.checked)}
              className="mt-0.5 rounded border-stone-border text-forest focus:ring-forest h-4 w-4"
            />
            <span className="text-xs text-stone-text font-medium leading-relaxed">
              I confirm this activity is held at the selected public TIET campus venue and conforms to community guidelines.
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-1">
            {onCancel && (
              <Button type="button" variant="ghost" size="md" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              size="md"
              variant="primary"
              className={onCancel ? '' : 'w-full'}
              isLoading={isSubmitting}
              rightIcon={<Sparkles className="w-4 h-4" />}
            >
              {submitLabel || (isEditing ? 'Save Changes' : 'Publish Campus Activity')}
            </Button>
          </div>
        </Card>
      </form>

      {showPreview && (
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
                {category}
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
                  <span className="truncate">{venue}</span>
                </div>
              </div>
              <div className="pt-3 border-t border-stone-border flex items-center justify-between text-xs">
                <span className="text-stone-muted">Cap: {capacity} students</span>
                <span className="font-bold text-forest">Hosted by you</span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
