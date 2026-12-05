import React, { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  ExternalLink,
  Bug,
  Send,
  Copy,
  Check,
  MessageSquare,
  LifeBuoy,
  Sparkles,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { useNotificationStore } from '../../store/notificationStore.js';
import { SUPPORT_EMAIL } from '../../constants/support.js';
import { api, ApiError } from '../../lib/api.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { ToastContainer, ToastItem } from '../../components/ui/Toast.js';

export type ContactCategory = 'bug' | 'feature' | 'safety' | 'account' | 'other';
export type ContactStatus = 'open' | 'reviewing' | 'resolved';

export interface SupportTicketItem {
  id: string;
  submittedBy: string | null;
  senderName: string;
  senderEmail: string;
  category: ContactCategory;
  subject: string;
  message: string;
  pageUrl: string;
  status: ContactStatus;
  adminReply: string;
  repliedAt: string | null;
  createdAt: string;
}

const CATEGORY_OPTIONS = [
  { value: 'bug', label: 'Bug Report / Glitch' },
  { value: 'feature', label: 'Feature Request / Suggestion' },
  { value: 'account', label: 'Login / Account Issue' },
  { value: 'safety', label: 'Campus Safety Concern' },
  { value: 'other', label: 'General Question / Other' },
];

const STATUS_BADGE: Record<ContactStatus, 'terracotta' | 'sage' | 'success'> = {
  open: 'terracotta',
  reviewing: 'sage',
  resolved: 'success',
};

export const ContactPage: React.FC = () => {
  const { user } = useAuthStore();
  const notifications = useNotificationStore((s) => s.notifications);

  const [senderName, setSenderName] = useState(user?.name || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');
  const [category, setCategory] = useState<ContactCategory>('bug');
  const [subject, setSubject] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [myTickets, setMyTickets] = useState<SupportTicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const addToast = useCallback((type: ToastItem['type'], msg: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message: msg }]);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (user) {
      setSenderName(user.name);
      setSenderEmail(user.email);
    }
  }, [user]);

  const fetchMyTickets = useCallback(async () => {
    if (!user) {
      setMyTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const res = await api.get<SupportTicketItem[]>('/contact/mine');
      setMyTickets(res.data || []);
    } catch {
      // Ignore if session expired
    } finally {
      setLoadingTickets(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMyTickets();
  }, [fetchMyTickets]);

  // Re-fetch user tickets whenever a live support_reply notification arrives
  const latestSupportReplyId = notifications.find(
    (n) => n.type === 'support_reply'
  )?.id;
  useEffect(() => {
    if (latestSupportReplyId && user) {
      fetchMyTickets();
    }
  }, [latestSupportReplyId, user, fetchMyTickets]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      addToast('success', `Copied ${SUPPORT_EMAIL} to clipboard.`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = SUPPORT_EMAIL;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        addToast('success', `Copied ${SUPPORT_EMAIL} to clipboard.`);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        addToast('info', `Email us directly at ${SUPPORT_EMAIL}`);
      }
    }
  };

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    SUPPORT_EMAIL
  )}&su=${encodeURIComponent('NotAlone Support / Bug Report')}`;
  const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    'NotAlone Support / Bug Report'
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (senderName.trim().length < 2) {
      addToast('error', 'Please enter your name (at least 2 characters).');
      return;
    }
    if (!senderEmail.includes('@')) {
      addToast('error', 'Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      addToast('error', 'Please enter a short subject (min 3 characters).');
      return;
    }
    if (message.trim().length < 10) {
      addToast('error', 'Please describe the issue or feedback (min 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<SupportTicketItem>('/contact', {
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        category,
        subject: subject.trim(),
        pageUrl: pageUrl.trim(),
        message: message.trim(),
      });
      if (res.data && user) {
        setMyTickets((prev) => [res.data!, ...prev]);
      }
      setSubject('');
      setPageUrl('');
      setMessage('');
      addToast(
        'success',
        'Message sent to the admin team! Thank you for helping improve NotAlone.'
      );
    } catch (err) {
      addToast(
        'error',
        err instanceof ApiError ? err.message : 'Failed to send message.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="space-y-3 pb-6 border-b border-stone-border">
        <Badge variant="sage">Contact &amp; Support</Badge>
        <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
          Contact Us &amp; Report Bugs
        </h1>
        <p className="text-xs sm:text-sm text-stone-muted max-w-2xl leading-relaxed">
          Spotted a bug, have an idea for TIET campus communities, or need help signing in?
          Every visitor and student can message the admin directly below or write to us by email.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Direct Email & Quick Info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-forest text-white p-7 sm:p-8 space-y-5 shadow-card">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Mail className="w-5 h-5 text-white" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-sage-light">
                Official Contact Email
              </p>
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lg sm:text-xl font-bold font-serif text-white hover:underline break-all block"
              >
                {SUPPORT_EMAIL}
              </a>
              <p className="text-xs text-cream/90 leading-relaxed">
                Reach the NotAlone admin team directly by email for bug reports, login questions,
                feedback, or collaboration ideas.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a href={gmailComposeUrl} target="_blank" rel="noopener noreferrer">
                <Button
                  type="button"
                  variant="terracotta"
                  size="sm"
                  leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  Open in Gmail
                </Button>
              </a>
              <a href={mailtoUrl}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-transparent border-white/40 text-white hover:bg-white/15 hover:border-white"
                  leftIcon={<Mail className="w-3.5 h-3.5" />}
                >
                  Mail App
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyEmail}
                className="bg-white/15 border-white/30 text-white hover:bg-white/25"
                leftIcon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? 'Copied!' : 'Copy Email'}
              </Button>
            </div>
          </div>

          <Card padding="md" className="space-y-4 bg-white border-stone-border">
            <h2 className="text-base font-bold font-serif text-stone-text">
              What you can send here
            </h2>
            <div className="space-y-3 text-xs text-stone-muted">
              <div className="flex items-start gap-2.5">
                <Bug className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                <p>
                  <strong className="text-stone-text">Bug Reports:</strong> broken buttons, mobile layout issues, socket disconnections, or errors.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <p>
                  <strong className="text-stone-text">Suggestions &amp; Ideas:</strong> new TIET hostel circles, verified campus spots, or community features.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                <p>
                  <strong className="text-stone-text">Account &amp; Safety Help:</strong> login problems, moderation appeals, or urgent campus safety notices.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Message Admin Form */}
        <Card padding="lg" className="lg:col-span-7 space-y-5 bg-white border-stone-border shadow-soft">
          <div className="flex items-center gap-2.5 border-b border-stone-border pb-4">
            <div className="p-2 rounded-xl bg-cream border border-stone-border">
              <MessageSquare className="w-5 h-5 text-forest" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-serif text-stone-text">
                Message the Admin
              </h2>
              <p className="text-xs text-stone-muted">
                Sent straight to the admin portal inbox with live alerts.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                placeholder="e.g. Aarav Sharma"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                disabled={Boolean(user)}
                maxLength={100}
                required
              />
              <Input
                label="Your Email"
                type="email"
                placeholder="you@thapar.edu or personal email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                disabled={Boolean(user)}
                maxLength={160}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Topic / Category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ContactCategory)}
                options={CATEGORY_OPTIONS}
              />
              <Input
                label="Affected Page (Optional)"
                placeholder="e.g. /messages or /nearby"
                value={pageUrl}
                onChange={(e) => setPageUrl(e.target.value)}
                maxLength={200}
              />
            </div>

            <Input
              label="Subject"
              placeholder="Brief summary of the bug or request"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={140}
              required
            />

            <Textarea
              label="Details"
              placeholder="Explain what happened, steps to reproduce a bug, or share your ideas..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              maxLength={2000}
              required
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-stone-muted">
                {message.length}/2000 characters
              </span>
              <Button
                type="submit"
                variant="primary"
                isLoading={submitting}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Send Message to Admin
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Signed-in User's Ticket History */}
      {user && (
        <Card padding="md" className="space-y-4 bg-white border-stone-border">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-forest" />
            <h2 className="text-lg font-bold font-serif text-stone-text">
              Your Messages to Admin
            </h2>
          </div>

          {loadingTickets ? (
            <Skeleton className="h-28 w-full" />
          ) : myTickets.length === 0 ? (
            <p className="text-xs text-stone-muted py-2">
              You haven&apos;t submitted any bug reports or support messages yet.
            </p>
          ) : (
            <div className="space-y-3">
              {myTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-stone-border bg-cream/40 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral" size="sm">
                        {t.category}
                      </Badge>
                      <span className="text-sm font-bold text-stone-text">
                        {t.subject}
                      </span>
                    </div>
                    <Badge variant={STATUS_BADGE[t.status]} size="sm">
                      {t.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-stone-muted leading-relaxed whitespace-pre-wrap">
                    {t.message}
                  </p>

                  {t.adminReply && (
                    <div className="p-3 rounded-xl bg-sage-light/30 border border-forest/20 space-y-1">
                      <p className="text-[11px] font-bold text-forest">
                        Admin Reply
                      </p>
                      <p className="text-xs text-stone-text leading-relaxed whitespace-pre-wrap">
                        {t.adminReply}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-[10px] text-stone-muted pt-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(t.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default ContactPage;
