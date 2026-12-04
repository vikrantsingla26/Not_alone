import React from 'react';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { AlertTriangle, ShieldCheck, Users, EyeOff, Flag } from 'lucide-react';

export const CommunityGuidelinesPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <Card className="p-8 sm:p-12 space-y-6 border-stone-border shadow-soft bg-white">
        {/* Legal Review Alert Banner */}
        <div className="p-4 rounded-xl border border-terracotta/30 bg-terracotta/5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-stone-text uppercase tracking-wide">
              [DRAFT DOCUMENT — FLAGGED FOR INSTITUTIONAL LEGAL REVIEW]
            </h4>
            <p className="mt-0.5 text-xs text-stone-muted leading-relaxed">
              This is a working draft prepared for the TIET student community. Final legal language is subject to review by the Thapar Institute Student Welfare & Legal Cell before official campus launch.
            </p>
          </div>
        </div>

        <div className="border-b border-stone-border pb-6 space-y-2">
          <Badge variant="forest">Campus Safety Standards</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-text tracking-tight">
            Community Guidelines
          </h1>
          <p className="text-xs text-stone-muted">
            Rules and expectations for every NotAlone student meetup
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="p-5 rounded-2xl bg-[#F7F5EF]/60 border border-stone-border space-y-3">
            <div className="w-9 h-9 rounded-xl bg-forest text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-stone-text font-serif text-base">1. Public Venues Only</h3>
            <p className="text-xs text-stone-muted leading-relaxed">
              Every activity must take place at an open, well-lit campus venue (COS, Library, sports ground, student centre). Never invite students to private hostel rooms or secluded spots.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F5EF]/60 border border-stone-border space-y-3">
            <div className="w-9 h-9 rounded-xl bg-forest text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-stone-text font-serif text-base">2. Micro-Groups (6-10 People)</h3>
            <p className="text-xs text-stone-muted leading-relaxed">
              Groups are strictly kept small so that everyone has space to share, listen, and feel included. Organizers must adhere to event capacity caps.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F5EF]/60 border border-stone-border space-y-3">
            <div className="w-9 h-9 rounded-xl bg-forest text-white flex items-center justify-center">
              <EyeOff className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-stone-text font-serif text-base">3. Not a Dating App</h3>
            <p className="text-xs text-stone-muted leading-relaxed">
              NotAlone is built for friendships, shared hobbies, and study circles. Creepy behavior, unsolicited romantic advances, or persistent badgering will lead to an immediate ban.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F5EF]/60 border border-stone-border space-y-3">
            <div className="w-9 h-9 rounded-xl bg-forest text-white flex items-center justify-center">
              <Flag className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-stone-text font-serif text-base">4. Fast Incident Reporting</h3>
            <p className="text-xs text-stone-muted leading-relaxed">
              If anyone makes you or another student feel uncomfortable or unsafe, report them immediately. Campus ambassadors and administrators review all reports confidentially.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-stone-border text-xs text-stone-muted leading-relaxed">
          By completing onboarding and joining events on NotAlone, you make a commitment to uphold these standards and foster a kind, welcoming campus atmosphere for every peer.
        </div>
      </Card>
    </div>
  );
};

export default CommunityGuidelinesPage;
