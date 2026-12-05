import React, { useCallback, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { ToastContainer, ToastType } from '../../components/ui/Toast.js';
import { api, ApiError } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { EventForm, EventFormValues } from './EventForm.js';

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  const canCreate = user?.role === 'admin' || user?.role === 'ambassador';

  const handleSubmit = async (values: EventFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await api.post<{ id: string }>('/events', values);
      addToast('success', 'Campus gathering published!');
      if (res.data?.id) {
        navigate(`/events/${res.data.id}`);
      } else {
        navigate('/events');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to create event.';
      addToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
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
          Plan a casual campus meetup. Gatherings are strictly capped between 6 and 10 students and hosted at verified public TIET venues.
        </p>
      </div>

      {!canCreate ? (
        <Card padding="lg" className="space-y-4 border-stone-border bg-cream/60">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h2 className="text-base font-bold text-stone-text">
                Ambassador or Admin Role Required
              </h2>
              <p className="text-xs text-stone-muted leading-relaxed">
                To keep every official TIET meetup safe and moderated, only appointed Campus Ambassadors and Administrators can create new gatherings. Students can RSVP to any open event!
              </p>
              <div className="pt-2">
                <Link to="/events">
                  <Button size="sm" variant="primary">
                    Browse Open Events
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <EventForm
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          submitLabel="Publish Campus Activity"
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default CreateEventPage;
