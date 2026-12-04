import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { api } from '../../lib/api.js';
import { Card } from '../../components/ui/Card.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { ProgressSteps } from '../../components/ui/ProgressSteps.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Badge } from '../../components/ui/Badge.js';
import {
  Upload,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

const ONBOARDING_STEPS = [
  { id: 1, label: 'Personal Info' },
  { id: 2, label: 'Interests' },
  { id: 3, label: 'Activities' },
  { id: 4, label: 'Photo' },
  { id: 5, label: 'Bio' },
  { id: 6, label: 'Guidelines' },
];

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

export const OnboardingPage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State prefilled from user
  const [name, setName] = useState(user?.name || '');
  const [departmentYear, setDepartmentYear] = useState('');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [preferredActivities, setPreferredActivities] = useState<string[]>(
    user?.preferredActivities || []
  );
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.profileImage?.url || null
  );
  const [acceptedGuidelines, setAcceptedGuidelines] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const toggleActivity = (item: string) => {
    setPreferredActivities((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be smaller than 2 MB');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are allowed');
      return;
    }

    setError(null);
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleNext = () => {
    setError(null);
    if (currentStep === 1) {
      if (!name.trim()) {
        setError('Please enter your name');
        return;
      }
    } else if (currentStep === 2) {
      if (interests.length === 0) {
        setError('Please select at least one interest');
        return;
      }
    } else if (currentStep === 3) {
      if (preferredActivities.length === 0) {
        setError('Please select at least one preferred activity');
        return;
      }
    }
    setCurrentStep((prev) => Math.min(prev + 1, 6));
  };

  const handleBack = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleFinish = async () => {
    if (!acceptedGuidelines) {
      setError('You must accept the community guidelines to finish setup');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        await api.post('/users/me/avatar', formData);
      }

      const combinedBio = departmentYear
        ? `${departmentYear.trim()} | ${bio.trim()}`
        : bio.trim();

      const response = await api.post<any>('/users/me/onboarding', {
        name: name.trim(),
        bio: combinedBio,
        interests,
        preferredActivities,
        acceptGuidelines: true,
      });

      if (response.data) {
        setUser(response.data);
      }

      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Failed to complete onboarding. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <Card className="p-8 sm:p-10 shadow-elevated border-stone-border">
        {/* Progress Bar */}
        <div className="mb-8">
          <ProgressSteps steps={ONBOARDING_STEPS} currentStep={currentStep} />
        </div>

        {/* Error notification */}
        {error && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-xl border border-red-200 bg-[#FCF6F5] flex items-center gap-2.5 text-xs text-red-800 font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Personal Info */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <Badge variant="forest" size="sm">
                Step 1 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                Let's set up your campus profile
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                This is how other Thapar students will know you at offline events.
              </p>
            </div>

            <div className="space-y-4">
              <Input
                label="Full Name or Preferred Name"
                placeholder="e.g. Rohan Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                helperText="Prefilled from your verified Google account"
              />

              <Input
                label="Department & Year (Optional)"
                placeholder="e.g. 3rd Year, Computer Engineering (COE)"
                value={departmentYear}
                onChange={(e) => setDepartmentYear(e.target.value)}
                helperText="Helps students in your branch connect with you"
              />
            </div>
          </div>
        )}

        {/* Step 2: Interests */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <Badge variant="sage" size="sm">
                Step 2 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                What are you into?
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                Pick tags you care about to match with compatible peers.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {INTEREST_OPTIONS.map((item) => {
                const selected = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 select-none ${
                      selected
                        ? 'bg-forest text-white shadow-sm ring-2 ring-forest/20'
                        : 'bg-cream text-stone-text border border-stone-border hover:bg-stone-light/60'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Preferred Activities */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <Badge variant="terracotta" size="sm">
                Step 3 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                Preferred small group activities
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                Which offline micro-gatherings (6-10 people) would you like to join?
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {ACTIVITY_OPTIONS.map((activity) => {
                const selected = preferredActivities.includes(activity);
                return (
                  <button
                    key={activity}
                    type="button"
                    onClick={() => toggleActivity(activity)}
                    className={`p-3.5 rounded-xl text-left border transition-all duration-150 flex items-center justify-between ${
                      selected
                        ? 'border-forest bg-forest-50 text-forest font-semibold'
                        : 'border-stone-border bg-white text-stone-text hover:bg-cream'
                    }`}
                  >
                    <span className="text-xs">{activity}</span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 4: Profile Photo */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <Badge variant="forest" size="sm">
                Step 4 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                Choose your profile photo
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                Your default photo from Google is shown below. You can keep it or upload a new one.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-4 py-4">
              <Avatar
                name={name || 'Student'}
                src={avatarPreview || undefined}
                size="xl"
                className="ring-4 ring-sage-light"
              />

              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarSelect}
                />
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-stone-text hover:bg-cream border border-stone-border shadow-soft transition-colors">
                  <Upload className="w-3.5 h-3.5 text-forest" />
                  <span>Upload Custom Photo</span>
                </div>
              </label>
              <span className="text-[11px] text-stone-muted">JPEG, PNG, or WebP (max 2 MB)</span>
            </div>
          </div>
        )}

        {/* Step 5: Short Intro */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div>
              <Badge variant="sage" size="sm">
                Step 5 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                Write a short introduction
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                A simple 1-2 sentence icebreaker so peers know what to talk with you about!
              </p>
            </div>

            <div className="pt-2">
              <Textarea
                label="Bio & Icebreaker"
                placeholder="e.g. Always down for late-night tea at COS or weekend badminton at the sports complex. Looking for study buddies for Data Structures!"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={280}
                currentLength={bio.length}
                rows={4}
              />
            </div>
          </div>
        )}

        {/* Step 6: Accept Community Guidelines */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div>
              <Badge variant="terracotta" size="sm">
                Step 6 of 6
              </Badge>
              <h2 className="text-2xl font-bold font-serif text-stone-text mt-1.5">
                Campus Safety Commitment
              </h2>
              <p className="text-xs text-stone-muted mt-1 leading-relaxed">
                Before you join events, please review and accept our community agreement.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-stone-border bg-cream space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-text">
                <ShieldCheck className="w-4 h-4 text-forest" />
                <span>Our Core Principles</span>
              </div>
              <ul className="text-xs text-stone-muted space-y-1.5 list-disc pl-5 leading-relaxed">
                <li>All meetups happen in public, open campus spaces (COS, Library, Grounds).</li>
                <li>Respect every peer regardless of branch, hostel, or background.</li>
                <li>NotAlone is strictly not a dating app or solicitation platform.</li>
                <li>Any harassment will result in immediate permanent expulsion.</li>
              </ul>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-stone-border bg-white cursor-pointer hover:bg-cream transition-colors">
              <input
                type="checkbox"
                checked={acceptedGuidelines}
                onChange={(e) => setAcceptedGuidelines(e.target.checked)}
                className="mt-0.5 rounded border-stone-border text-forest focus:ring-forest h-4 w-4"
              />
              <span className="text-xs text-stone-text font-medium leading-relaxed">
                I agree to the Community Guidelines, commit to respectful conduct, and understand that my verified account will be held accountable.
              </span>
            </label>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 pt-6 border-t border-stone-border flex items-center justify-between">
          {currentStep > 1 ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
              onClick={handleBack}
            >
              Back
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 6 ? (
            <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />} onClick={handleNext}>
              Next Step
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              isLoading={isSubmitting}
              rightIcon={<Sparkles className="w-4 h-4" />}
              onClick={handleFinish}
            >
              Finish & Go to Dashboard
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default OnboardingPage;
