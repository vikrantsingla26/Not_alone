import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Shield, Bell, Trash2, Check, User as UserIcon } from 'lucide-react';
import { api, ApiError } from '../../lib/api.js';
import { useAuthStore, UserProfile } from '../../store/authStore.js';
import { Modal } from '../../components/ui/Modal.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Avatar } from '../../components/ui/Avatar.js';

const INTEREST_OPTIONS = [
  'Coding & Web3',
  'AI & Machine Learning',
  'Badminton',
  'Cricket',
  'Football',
  'Acoustic Guitar',
  'Singing & Music',
  'Photography',
  'Graphic Design',
  'Chess & Board Games',
  'Esports & Gaming',
  'Fitness & Gym',
  'Fiction & Reading',
  'Philosophy',
  'Entrepreneurship',
  'Specialty Coffee',
  'Dhaba Food Crawls',
  'Debating & MUNs',
];

const ACTIVITY_OPTIONS = [
  'Coffee conversations',
  'Study groups',
  'Sports',
  'Walking groups',
  'Food outings',
  'Gaming',
  'Movies',
  'Cultural',
];

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: 'profile' | 'privacy' | 'danger';
  onUpdated?: (message: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  initialSection = 'profile',
  onUpdated,
}) => {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [section, setSection] = useState<'profile' | 'privacy' | 'danger'>(
    initialSection
  );

  // Profile fields
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [preferredActivities, setPreferredActivities] = useState<string[]>([]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Privacy & Notification Prefs
  const [showLocation, setShowLocation] = useState(true);
  const [showInterests, setShowInterests] = useState(true);
  const [showInParticipantLists, setShowInParticipantLists] = useState(true);
  const [allowConnectionRequests, setAllowConnectionRequests] = useState<
    'everyone' | 'people_from_my_events'
  >('everyone');
  const [chatMessages, setChatMessages] = useState(true);
  const [connectionRequests, setConnectionRequests] = useState(true);
  const [eventUpdates, setEventUpdates] = useState(true);
  const [eventReminders, setEventReminders] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // DPDP Delete confirmation
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;
    setSection(initialSection);
    setErrorMsg(null);
    setDeleteConfirmText('');

    setName(user.name || '');
    setDepartment(user.department || '');
    setYear(user.year || '');
    setBio(user.bio || '');
    setInterests(user.interests || []);
    setPreferredActivities(user.preferredActivities || []);

    setShowLocation(user.privacySettings?.showLocation ?? true);
    setShowInterests(user.privacySettings?.showInterests ?? true);
    setShowInParticipantLists(user.privacySettings?.showInParticipantLists ?? true);
    setAllowConnectionRequests(
      user.privacySettings?.allowConnectionRequests || 'everyone'
    );

    setChatMessages(user.notificationPrefs?.chatMessages ?? true);
    setConnectionRequests(user.notificationPrefs?.connectionRequests ?? true);
    setEventUpdates(user.notificationPrefs?.eventUpdates ?? true);
    setEventReminders(user.notificationPrefs?.eventReminders ?? true);
  }, [isOpen, initialSection, user]);

  const toggleItem = (
    value: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (list.includes(value)) {
      setter(list.filter((i) => i !== value));
    } else if (list.length < 20) {
      setter([...list, value]);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Avatar image must be 2 MB or smaller.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await api.post<UserProfile>('/users/me/avatar', formData);
      if (res.data) {
        setUser(res.data);
      }
      onUpdated?.('Profile picture updated!');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to upload avatar.'
      );
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (name.trim().length < 2) {
      setErrorMsg('Name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.patch<UserProfile>('/users/me', {
        name: name.trim(),
        department: department.trim(),
        year: year.trim(),
        bio: bio.trim(),
        interests,
        preferredActivities,
      });
      if (res.data) {
        setUser(res.data);
      }
      onUpdated?.('Profile updated successfully.');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to save profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrivacyAndNotifs = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavingSettings(true);
    try {
      await api.patch<UserProfile>('/users/privacy', {
        showLocation,
        showInterests,
        showInParticipantLists,
        allowConnectionRequests,
      });
      const notifRes = await api.patch<UserProfile>('/users/me/notifications', {
        chatMessages,
        connectionRequests,
        eventUpdates,
        eventReminders,
      });
      if (notifRes.data) {
        setUser(notifRes.data);
      }
      onUpdated?.('Privacy & notification preferences saved.');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to update settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'DELETE') {
      setErrorMsg('Please type DELETE in all caps to confirm.');
      return;
    }

    setDeletingAccount(true);
    setErrorMsg(null);
    try {
      await api.delete('/users/me');
      logout();
      onClose();
      navigate('/login');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to delete account.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!user) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Account & Profile Settings"
      description="Manage your public campus profile, privacy visibility, live notification preferences, or account data."
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-stone-border pb-3">
          <button
            type="button"
            onClick={() => {
              setSection('profile');
              setErrorMsg(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'profile'
                ? 'bg-forest text-white'
                : 'bg-cream text-stone-muted hover:text-stone-text'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            Profile &amp; Photo
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('privacy');
              setErrorMsg(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'privacy'
                ? 'bg-forest text-white'
                : 'bg-cream text-stone-muted hover:text-stone-text'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Privacy &amp; Alerts
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('danger');
              setErrorMsg(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'danger'
                ? 'bg-red-600 text-white'
                : 'bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: PROFILE */}
        {section === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            {/* Avatar Upload */}
            <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-cream/60 border border-stone-border">
              <Avatar name={user.name} src={user.profileImage?.url} size="lg" />
              <div className="space-y-1.5 flex-1">
                <p className="text-xs font-bold text-stone-text">Profile Photo</p>
                <p className="text-[11px] text-stone-muted">
                  JPEG, PNG, or WebP up to 2 MB. Checked server-side.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={uploadingAvatar}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
                </Button>
              </div>
            </div>

            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Department / Branch"
                placeholder="e.g. COE, ECE, MECH"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={80}
              />
              <Select
                label="Year of Study"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                options={[
                  { value: '', label: 'Select year...' },
                  { value: '1st Year', label: '1st Year' },
                  { value: '2nd Year', label: '2nd Year' },
                  { value: '3rd Year', label: '3rd Year' },
                  { value: '4th Year', label: '4th Year' },
                  { value: 'Postgraduate', label: 'Postgraduate' },
                ]}
              />
            </div>

            <Textarea
              label="Short Bio"
              placeholder="Share what you enjoy on campus..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={280}
            />

            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-text block">
                Interests ({interests.length}/20)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {INTEREST_OPTIONS.map((tag) => {
                  const selected = interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleItem(tag, interests, setInterests)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors inline-flex items-center gap-1 ${
                        selected
                          ? 'bg-forest text-white border-forest'
                          : 'bg-white text-stone-muted border-stone-border hover:bg-cream'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-text block">
                Preferred Meetups
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_OPTIONS.map((act) => {
                  const selected = preferredActivities.includes(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() =>
                        toggleItem(act, preferredActivities, setPreferredActivities)
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors inline-flex items-center gap-1 ${
                        selected
                          ? 'bg-terracotta text-white border-terracotta'
                          : 'bg-white text-stone-muted border-stone-border hover:bg-cream'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {act}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-border">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={savingProfile}>
                Save Profile
              </Button>
            </div>
          </form>
        )}

        {/* TAB 2: PRIVACY & LIVE NOTIFICATIONS */}
        {section === 'privacy' && (
          <form onSubmit={handleSavePrivacyAndNotifs} className="space-y-5">
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-forest" />
                Visibility &amp; Safety Controls
              </h4>

              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-border bg-cream/40 cursor-pointer">
                <span className="text-xs font-semibold text-stone-text">
                  Show me in Nearby Hostel Peer discovery
                </span>
                <input
                  type="checkbox"
                  checked={showLocation}
                  onChange={(e) => setShowLocation(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-border bg-cream/40 cursor-pointer">
                <span className="text-xs font-semibold text-stone-text">
                  Show my interests &amp; activities on my profile
                </span>
                <input
                  type="checkbox"
                  checked={showInterests}
                  onChange={(e) => setShowInterests(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-border bg-cream/40 cursor-pointer">
                <span className="text-xs font-semibold text-stone-text">
                  Show events I attend on my profile &amp; participant lists
                </span>
                <input
                  type="checkbox"
                  checked={showInParticipantLists}
                  onChange={(e) => setShowInParticipantLists(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>

              <Select
                label="Who can send me connection requests"
                value={allowConnectionRequests}
                onChange={(e) =>
                  setAllowConnectionRequests(
                    e.target.value as 'everyone' | 'people_from_my_events'
                  )
                }
                options={[
                  { value: 'everyone', label: 'Any verified @thapar.edu peer' },
                  {
                    value: 'people_from_my_events',
                    label: 'Only people from shared events (blocks cold Nearby requests)',
                  },
                ]}
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-stone-border">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-muted flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-forest" />
                Live Notification Alerts
              </h4>

              {[
                {
                  label: 'New chat message alerts',
                  val: chatMessages,
                  set: setChatMessages,
                },
                {
                  label: 'Connection request & acceptance alerts',
                  val: connectionRequests,
                  set: setConnectionRequests,
                },
                {
                  label: 'Event schedule updates & cancellations',
                  val: eventUpdates,
                  set: setEventUpdates,
                },
                {
                  label: 'Upcoming event reminders',
                  val: eventReminders,
                  set: setEventReminders,
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-stone-border/70 bg-white cursor-pointer"
                >
                  <span className="text-xs font-medium text-stone-text">
                    {item.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={item.val}
                    onChange={(e) => item.set(e.target.checked)}
                    className="h-4 w-4 accent-forest"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-border">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={savingSettings}>
                Save Preferences
              </Button>
            </div>
          </form>
        )}

        {/* TAB 3: DPDP ACCOUNT DELETION */}
        {section === 'danger' && (
          <form onSubmit={handleDeleteAccount} className="space-y-4">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2 text-xs text-red-900">
              <p className="font-bold">Permanent DPDP Account Deletion &amp; Erasure</p>
              <p className="leading-relaxed">
                This immediately anonymizes your profile, deletes your uploaded avatar,
                connections, messages, notifications, and sessions across all devices.
                This action cannot be undone.
              </p>
            </div>

            <Input
              label="Type DELETE to confirm"
              placeholder="DELETE"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={deleteConfirmText.trim() !== 'DELETE'}
                isLoading={deletingAccount}
              >
                Permanently Delete My Account
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
