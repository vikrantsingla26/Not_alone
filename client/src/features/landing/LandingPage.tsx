import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Compass,
  Users,
  HeartHandshake,
  ArrowRight,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  Coffee,
  BookOpen,
  Code2,
  Guitar,
  Dumbbell,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { ConnectionSculpture } from './ConnectionSculpture.js';

export const LandingPage: React.FC = () => {
  // 3-step process from spec
  const steps = [
    {
      number: '01',
      title: 'Discover people & communities',
      description:
        'Browse campus micro-circles formed around genuine interests — from badminton at the sports complex to quiet reading sessions at the library.',
      icon: <Compass className="w-5 h-5 text-forest" />,
    },
    {
      number: '02',
      title: 'Join small group activities',
      description:
        'Meet in intimate groups of 6 to 10 students. Never get overwhelmed in massive crowd halls; every gathering is small enough for everyone to be heard.',
      icon: <Users className="w-5 h-5 text-forest" />,
    },
    {
      number: '03',
      title: 'Build genuine friendships',
      description:
        'Turn casual campus encounters into trusted friends. Message peers you met offline, share notes, and create your real-world college circle.',
      icon: <HeartHandshake className="w-5 h-5 text-forest" />,
    },
  ];

  // Authentic Campus Events (Realistic TIET campus spots)
  const sampleEvents = [
    {
      id: 'evt-1',
      title: 'COS Evening Chai & Tech Philosophy',
      category: 'Coffee & Conversations',
      image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80',
      date: 'Today, 5:30 PM',
      duration: '1 hr',
      location: 'Central Open Space (COS) Benches',
      participants: '6 / 8 students',
      organizer: 'Aarav (COE, 3rd Yr)',
    },
    {
      id: 'evt-2',
      title: 'Central Library 2nd Floor Silent Study Sprint',
      category: 'Study Groups',
      image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&auto=format&fit=crop&q=80',
      date: 'Tomorrow, 4:00 PM',
      duration: '2 hrs',
      location: 'Central Library Reading Hall',
      participants: '4 / 6 students',
      organizer: 'Meera (ENC, 2nd Yr)',
    },
    {
      id: 'evt-3',
      title: 'Hostel PG Badminton & Casual Rally',
      category: 'Sports & Wellness',
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
      date: 'Wed, 6:00 PM',
      duration: '1.5 hrs',
      location: 'Sports Complex Courts',
      participants: '5 / 8 students',
      organizer: 'Kabir (COE, 1st Yr)',
    },
  ];

  // Interest-based communities
  const communities = [
    {
      name: 'Acoustic Coffee & Songwriters',
      members: 'Organized at Nescafe lawns',
      description: 'Casual guitar jams, indie music exchanges, and song draft listening.',
      icon: <Guitar className="w-5 h-5 text-terracotta" />,
      badge: 'Music',
    },
    {
      name: 'Systems & Open Source Builders',
      members: 'Meets at Library Cafe',
      description: 'Hands-on project discussions, Linux ricing, and hackathon teammates.',
      icon: <Code2 className="w-5 h-5 text-forest" />,
      badge: 'Tech',
    },
    {
      name: 'Weekend Campus Walkers',
      members: 'Perimeter trail & gardens',
      description: 'Sunset strolls around the campus lake and quiet evening conversations.',
      icon: <Coffee className="w-5 h-5 text-forest" />,
      badge: 'Wellness',
    },
    {
      name: 'Badminton & Squash Club',
      members: 'Sports Complex courts',
      description: 'Low-pressure friendly rallies for freshers, sophomores, and seniors alike.',
      icon: <Dumbbell className="w-5 h-5 text-terracotta" />,
      badge: 'Sports',
    },
    {
      name: 'Philosophy & Long Reads',
      members: 'COS circular garden',
      description: 'Discussing essays, speculative fiction, ethics, and life beyond exams.',
      icon: <BookOpen className="w-5 h-5 text-forest" />,
      badge: 'Books',
    },
    {
      name: 'Dhaba Explorers & Foodies',
      members: 'Patiala city outings',
      description: 'Small weekend group dinners trying local Punjabi food and desserts.',
      icon: <Sparkles className="w-5 h-5 text-terracotta" />,
      badge: 'Food',
    },
  ];

  return (
    <div className="flex flex-col gap-28 sm:gap-36 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative pt-6 sm:pt-12 lg:pt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Text Column */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cream border border-stone-border text-xs font-medium text-forest">
              <span className="w-2 h-2 rounded-full bg-forest animate-pulse" />
              <span>For students at Thapar Institute of Engineering & Technology</span>
            </div>

            <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl text-stone-text tracking-tight leading-[1.02]">
              You belong <br />
              <span className="italic font-normal text-forest">somewhere.</span>
            </h1>

            <p className="text-base sm:text-lg text-stone-muted max-w-xl font-normal leading-relaxed">
              Find your people, discover shared interests, and turn everyday campus moments into meaningful connections.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <Link to="/communities">
                <Button size="lg" variant="primary" className="w-full sm:w-auto px-7" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Explore communities
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button size="lg" variant="outline" className="w-full sm:w-auto px-7">
                  How it works
                </Button>
              </a>
            </div>

            <div className="flex items-center gap-6 pt-4 text-xs text-stone-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-forest" />
                Verified @thapar.edu only
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-forest" />
                Small circles (6-10 people)
              </span>
            </div>
          </motion.div>

          {/* Right Column: Three.js Interactive Sculpture */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="lg:col-span-5 relative flex items-center justify-center"
          >
            <div className="w-full max-w-[480px] bg-white rounded-4xl border border-stone-border shadow-card p-4 overflow-hidden">
              <ConnectionSculpture />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. SOCIAL PROOF & AUTHENTIC CAMPUS PRESENCE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl border border-stone-border p-8 sm:p-12 shadow-soft">
          <div className="max-w-3xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Campus Reality
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif text-stone-text tracking-tight">
              A university of thousands, yet finding real friends can feel remarkably quiet.
            </h2>
            <p className="text-sm sm:text-base text-stone-muted leading-relaxed">
              Between lecture halls, crowded messes, and infinite social feeds, real-world connection gets lost. NotAlone creates calm, organized spaces where students meet naturally in public campus locations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 pt-8 border-t border-stone-border/80">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-forest">Public campus venues</span>
              <p className="text-xs text-stone-muted leading-relaxed">
                Central Library, COS benches, sports courts, and hostel gardens. Open and comfortable spaces.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-forest">Small group safety</span>
              <p className="text-xs text-stone-muted leading-relaxed">
                Strict limits of 6 to 10 peers keep conversations manageable and ensure everyone is heard.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-forest">Zero vanity metrics</span>
              <p className="text-xs text-stone-muted leading-relaxed">
                No follower counts, no likes, no social comparison. Pure offline human gatherings.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="space-y-3">
            <Badge variant="sage">How It Works</Badge>
            <h2 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
              Three simple steps to your circle
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-muted max-w-md">
            Built to be gentle, intuitive, and transparent. No algorithms deciding who you can meet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <Card key={step.number} hoverable className="flex flex-col justify-between h-full p-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-3xl font-normal text-stone-muted/50">
                    {step.number}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-sage-light flex items-center justify-center">
                    {step.icon}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-stone-text tracking-tight">
                  {step.title}
                </h3>
                <p className="text-xs text-stone-muted leading-relaxed">
                  {step.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. DISCOVER EVENTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-3">
            <Badge variant="forest">Upcoming Gatherings</Badge>
            <h2 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
              Happening around campus
            </h2>
          </div>
          <Link to="/events">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              View all campus events
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sampleEvents.map((evt) => (
            <Card key={evt.id} hoverable padding="none" className="overflow-hidden flex flex-col justify-between">
              {/* Event Cover Photography */}
              <div className="relative h-48 w-full overflow-hidden bg-stone-light">
                <img
                  src={evt.image}
                  alt={evt.title}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white/95 text-forest border border-stone-border shadow-soft">
                    {evt.category}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-stone-text leading-snug tracking-tight">
                    {evt.title}
                  </h3>
                  <div className="space-y-1.5 text-xs text-stone-muted pt-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-forest" />
                      <span>{evt.date}</span>
                      <span className="text-stone-border">•</span>
                      <Clock className="w-3.5 h-3.5 text-stone-muted" />
                      <span>{evt.duration}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-terracotta" />
                      <span className="truncate">{evt.location}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-border/80 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[11px] text-stone-muted">Spots filled</span>
                    <span className="text-xs font-bold text-forest">{evt.participants}</span>
                  </div>
                  <Link to="/login">
                    <Button size="sm" variant="primary">
                      Join activity
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 5. COMMUNITIES GRID */}
      <section id="communities" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-3">
            <Badge variant="terracotta">Interest Circles</Badge>
            <h2 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
              Explore campus communities
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-muted max-w-sm">
            Find peers who already care about what you care about.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {communities.map((comm) => (
            <Card key={comm.name} hoverable className="p-7 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-cream border border-stone-border flex items-center justify-center">
                    {comm.icon}
                  </div>
                  <Badge variant="neutral" size="sm">{comm.badge}</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-text tracking-tight">
                    {comm.name}
                  </h3>
                  <span className="text-[11px] text-forest font-medium">{comm.members}</span>
                </div>
                <p className="text-xs text-stone-muted leading-relaxed">
                  {comm.description}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-border/80">
                <Link to="/login" className="text-xs font-semibold text-forest hover:underline flex items-center gap-1.5">
                  Explore circle <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 6. ABOUT SECTION */}
      <section id="about" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="bg-cream rounded-4xl border border-stone-border p-8 sm:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">
              OUR STORY · NOTALONE
            </p>
            <h2 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight leading-[1.1]">
              College is supposed to be one of the best times of your life.{' '}
              <span className="italic text-forest font-normal">
                You shouldn&apos;t have to experience it alone.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-stone-muted leading-relaxed">
              Between lectures, assignments and everyday routines, it&apos;s possible to be surrounded by thousands of people and still feel disconnected. NotAlone exists to create calm, real-world opportunities to find your people—not through endless scrolling, but through shared interests and small-group campus activities.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link to="/about">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Read our story
                </Button>
              </Link>
              <Link to="/discover">
                <Button variant="outline" size="md">
                  Discover campus life
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-stone-border lg:pl-10 space-y-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">
                OUR PHILOSOPHY
              </p>
              <p className="font-serif text-2xl text-stone-text leading-snug">
                Less scrolling. More living. More connecting.
              </p>
              <p className="text-xs text-stone-muted">
                Real people. Shared interests. Meaningful experiences.
              </p>
            </div>
            <div className="pt-5 border-t border-stone-border/80 space-y-2 text-xs text-stone-muted">
              <p className="font-serif text-lg text-stone-text italic">
                &ldquo;You don&apos;t need to know everyone. You just need to find your people.&rdquo;
              </p>
              <p className="font-semibold text-stone-text">— Team NotAlone</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="bg-forest text-cream rounded-4xl p-10 sm:p-16 relative overflow-hidden shadow-card">
          <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-sage">
              Join TIET Students
            </span>
            <h2 className="text-4xl sm:text-6xl font-serif text-cream tracking-tight leading-tight">
              Your next connection <br />
              <span className="italic">starts here.</span>
            </h2>
            <p className="text-xs sm:text-sm text-sage-light/90 leading-relaxed max-w-lg mx-auto">
              Meet a badminton partner, form a study sprint, or simply share tea between lectures. Sign in with your verified college Google account.
            </p>
            <div className="pt-3">
              <Link to="/login">
                <Button size="lg" variant="secondary" className="px-8 font-semibold bg-cream text-forest hover:bg-white">
                  Join the campus community
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
