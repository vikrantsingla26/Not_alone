import React, { useState } from 'react';
import {
  Search,
  Code2,
  Guitar,
  Dumbbell,
  BookOpen,
  Coffee,
  Sparkles,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card } from '../../components/ui/Card.js';
import { Input } from '../../components/ui/Input.js';

interface CommunityItem {
  id: string;
  name: string;
  domain: string;
  badgeVariant: 'forest' | 'sage' | 'terracotta' | 'neutral';
  membersCount: number;
  regularSpot: string;
  description: string;
  icon: React.ReactNode;
}

const ALL_COMMUNITIES: CommunityItem[] = [
  {
    id: 'comm-1',
    name: 'Acoustic Guitar & Songwriters Circle',
    domain: 'Music & Arts',
    badgeVariant: 'terracotta',
    membersCount: 24,
    regularSpot: 'Nescafe Lawn Amphitheatre',
    description: 'Casual outdoor acoustic jams, songwriting workshops, and swapping indie music playlists between classes.',
    icon: <Guitar className="w-5 h-5 text-terracotta" />,
  },
  {
    id: 'comm-2',
    name: 'Systems & Open Source Builders',
    domain: 'Tech & Code',
    badgeVariant: 'forest',
    membersCount: 48,
    regularSpot: 'Central Library Cafe',
    description: 'Hackathon team formation, Linux dev sessions, architecture discussions, and open source collaboration.',
    icon: <Code2 className="w-5 h-5 text-forest" />,
  },
  {
    id: 'comm-3',
    name: 'Weekend Campus Perimeter Walkers',
    domain: 'Wellness',
    badgeVariant: 'sage',
    membersCount: 31,
    regularSpot: 'Perimeter Trail & Gardens',
    description: 'Decompress from long computer lab sessions with evening walks around the campus lake and tranquil spots.',
    icon: <Coffee className="w-5 h-5 text-forest" />,
  },
  {
    id: 'comm-4',
    name: 'Badminton & Squash Club',
    domain: 'Sports',
    badgeVariant: 'terracotta',
    membersCount: 52,
    regularSpot: 'Sports Complex Courts',
    description: 'Low-pressure friendly rallies and doubles games for freshers, sophomores, and seniors alike.',
    icon: <Dumbbell className="w-5 h-5 text-terracotta" />,
  },
  {
    id: 'comm-5',
    name: 'Philosophy & Long Reads Society',
    domain: 'Academic Circles',
    badgeVariant: 'forest',
    membersCount: 19,
    regularSpot: 'COS Circular Garden',
    description: 'Discussing philosophy papers, science fiction, history, ethics, and world affairs over quiet tea.',
    icon: <BookOpen className="w-5 h-5 text-forest" />,
  },
  {
    id: 'comm-6',
    name: 'Dhaba Explorers & Patiala Foodies',
    domain: 'Life & Food',
    badgeVariant: 'sage',
    membersCount: 37,
    regularSpot: 'Patiala City Outings',
    description: 'Coordinating small weekend carpools to local dhabas, sweet shops, and street food stalls around Patiala.',
    icon: <Sparkles className="w-5 h-5 text-terracotta" />,
  },
];

const DOMAINS = ['All', 'Tech & Code', 'Music & Arts', 'Sports', 'Wellness', 'Academic Circles', 'Life & Food'];

export const CommunitiesPage: React.FC = () => {
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [joinedCommunities, setJoinedCommunities] = useState<string[]>(['comm-2']);

  const toggleJoin = (id: string) => {
    setJoinedCommunities((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filtered = ALL_COMMUNITIES.filter((item) => {
    const matchDomain = selectedDomain === 'All' || item.domain === selectedDomain;
    const matchQuery =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.regularSpot.toLowerCase().includes(searchQuery.toLowerCase());
    return matchDomain && matchQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-stone-border">
        <div className="space-y-3">
          <Badge variant="forest">Campus Circles</Badge>
          <h1 className="text-4xl sm:text-6xl font-serif text-stone-text tracking-tight">
            Interest Communities
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted max-w-xl leading-relaxed">
            Find small groups of students who share your specific curiosities. Join a circle to be notified of impromptu offline meetups.
          </p>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="space-y-4">
        <div className="max-w-md">
          <Input
            placeholder="Search by community name, interest or spot..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        {/* Domain Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {DOMAINS.map((domain) => {
            const active = selectedDomain === domain;
            return (
              <button
                key={domain}
                onClick={() => setSelectedDomain(domain)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 select-none ${
                  active
                    ? 'bg-forest text-white shadow-soft'
                    : 'bg-white text-stone-muted border border-stone-border hover:bg-cream hover:text-stone-text'
                }`}
              >
                {domain}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((comm) => {
          const isMember = joinedCommunities.includes(comm.id);
          return (
            <Card key={comm.id} hoverable className="p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-cream border border-stone-border flex items-center justify-center">
                    {comm.icon}
                  </div>
                  <Badge variant={comm.badgeVariant} size="sm">
                    {comm.domain}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-base font-bold text-stone-text tracking-tight">
                    {comm.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-forest pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-terracotta" />
                    <span className="font-medium truncate">{comm.regularSpot}</span>
                  </div>
                </div>

                <p className="text-xs text-stone-muted leading-relaxed">
                  {comm.description}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-border/80 flex items-center justify-between">
                <span className="text-xs text-stone-muted font-medium">
                  {comm.membersCount + (isMember ? 1 : 0)} students
                </span>

                <Button
                  size="sm"
                  variant={isMember ? 'outline' : 'primary'}
                  onClick={() => toggleJoin(comm.id)}
                  leftIcon={isMember ? <CheckCircle2 className="w-3.5 h-3.5 text-forest" /> : undefined}
                >
                  {isMember ? 'Joined Circle' : 'Join Circle'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default CommunitiesPage;
