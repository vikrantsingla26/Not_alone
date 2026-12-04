import React from 'react';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <Card className="p-8 sm:p-12 space-y-6 border-stone-border shadow-soft bg-white">
        <div className="border-b border-stone-border pb-6 space-y-2">
          <Badge variant="forest">Legal & DPDP Compliance</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-text tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-stone-muted">
            Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-6 text-sm text-stone-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">1. Introduction</h2>
            <p>
              NotAlone ("we", "us", or "our") operates an offline student connection platform exclusively for students of Thapar Institute of Engineering and Technology (TIET), Patiala. We respect your privacy and are committed to protecting your personal data in accordance with India's Digital Personal Data Protection (DPDP) Act.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-muted">
              <li>
                <strong className="text-stone-text">Google Account Data:</strong> Name, verified college email address (@thapar.edu), Google profile photo, and unique identifier (sub).
              </li>
              <li>
                <strong className="text-stone-text">Profile Information:</strong> Bio, academic interests, preferred activities, and optional uploaded profile picture.
              </li>
              <li>
                <strong className="text-stone-text">Activity & Event Data:</strong> Events registered for, attendance status, and mutual peer connections.
              </li>
              <li>
                <strong className="text-stone-text">Technical Logs:</strong> IP address and session audit logs for security, abuse prevention, and rate-limiting.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">3. How We Use Your Data</h2>
            <p>
              We use your information exclusively to facilitate small offline campus group activities and direct messaging between connected students. We do not sell your personal data, run advertising networks, or monetize user data in any way.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">4. User Location Privacy</h2>
            <p>
              NotAlone never tracks, records, or stores user GPS coordinates. Any event discovery based on location uses designated campus event venue coordinates only. Optional "near me" filters use coordinates per request and are never persisted.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">5. Account Deletion and Anonymization</h2>
            <p>
              In compliance with the DPDP Act, students may delete their accounts at any time via Settings. Deleting your account immediately wipes all personal identifiers (name, email, avatar, bio, interests), revokes all authentication sessions, and anonymizes historical records.
            </p>
          </section>
        </div>

        <div className="pt-6 border-t border-stone-border flex items-center gap-2 text-xs text-stone-muted">
          <ShieldCheck className="w-4 h-4 text-forest" />
          <span>Questions regarding privacy? Contact campus admin at privacy@notalone.local</span>
        </div>
      </Card>
    </div>
  );
};

export default PrivacyPage;
