import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  ArrowLeft,
  UserPlus,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { useAuthStore } from '../../store/authStore.js';

export const UserProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuthStore();
  const [connectionRequested, setConnectionRequested] = useState(false);

  const isSelf = currentUser?._id === id;

  const profile = {
    name: isSelf ? currentUser?.name || 'My Profile' : 'Aarav Sharma',
    email: isSelf ? currentUser?.email || '' : 'asharma_be23@thapar.edu',
    role: isSelf ? currentUser?.role || 'student' : 'ambassador',
    departmentYear: '3rd Year, Computer Engineering (COE)',
    bio: isSelf
      ? currentUser?.bio || 'Campus student participating in small offline activities.'
      : 'Big fan of badminton, coding jams, and exploring Patiala dhabas! Let me know if you want to grab evening chai at COS.',
    interests: isSelf
      ? currentUser?.interests || ['Coding', 'Badminton']
      : ['Badminton', 'AI & Machine Learning', 'Specialty Coffee', 'Rock Climbing'],
    preferredActivities: isSelf
      ? currentUser?.preferredActivities || ['Coffee conversations', 'Sports']
      : ['Coffee conversations', 'Sports', 'Food outings'],
    eventsAttended: [
      {
        title: 'COS Evening Chai & Tech Philosophy',
        date: 'Nov 20, 2026',
        category: 'Coffee & Conversations',
      },
      {
        title: 'Hostel PG Badminton & Casual Doubles',
        date: 'Nov 18, 2026',
        category: 'Sports',
      },
    ],
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-xs font-semibold text-stone-muted hover:text-forest transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to dashboard</span>
      </Link>

      {/* Profile Header Card */}
      <Card padding="lg" className="border-stone-border shadow-soft bg-white space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-stone-border">
          <div className="flex items-start gap-5">
            <Avatar name={profile.name} size="xl" isOnline={true} className="ring-4 ring-sage-light" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold font-serif text-stone-text">
                  {profile.name}
                </h1>
                <Badge variant={profile.role === 'ambassador' ? 'terracotta' : 'forest'} size="sm">
                  {profile.role.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs font-medium text-forest">{profile.departmentYear}</p>
              <div className="flex items-center gap-1.5 text-xs text-stone-muted">
                <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                <span>Verified Thapar Institute Student</span>
              </div>
            </div>
          </div>

          {!isSelf && (
            <div>
              <Button
                size="sm"
                variant={connectionRequested ? 'outline' : 'primary'}
                leftIcon={connectionRequested ? <CheckCircle2 className="w-4 h-4 text-forest" /> : <UserPlus className="w-4 h-4" />}
                onClick={() => setConnectionRequested(!connectionRequested)}
              >
                {connectionRequested ? 'Request Sent' : 'Connect'}
              </Button>
            </div>
          )}
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-muted">About</h3>
          <p className="text-sm text-stone-text leading-relaxed whitespace-pre-line bg-cream p-4 rounded-2xl border border-stone-border">
            {profile.bio}
          </p>
        </div>

        {/* Interests & Preferred Activities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
              Interests & Topics
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {profile.interests.map((tag) => (
                <Badge key={tag} variant="forest" size="sm">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted">
              Preferred Meetups
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {profile.preferredActivities.map((act) => (
                <Badge key={act} variant="sage" size="sm">
                  {act}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Events Attended */}
        <div className="pt-6 border-t border-stone-border space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted flex items-center gap-2">
            <Calendar className="w-4 h-4 text-forest" />
            <span>Campus Activities Attended</span>
          </h4>

          <div className="space-y-2">
            {profile.eventsAttended.map((evt, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-xl bg-white border border-stone-border text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-stone-text block">{evt.title}</span>
                  <span className="text-[11px] text-stone-muted">{evt.category}</span>
                </div>
                <span className="text-[11px] font-medium text-forest">{evt.date}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UserProfilePage;
