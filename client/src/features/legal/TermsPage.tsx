import React from 'react';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { FileText } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <Card className="p-8 sm:p-12 space-y-6 border-stone-border shadow-soft bg-white">
        <div className="border-b border-stone-border pb-6 space-y-2">
          <Badge variant="forest">Legal Agreement</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-text tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs text-stone-muted">
            Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-6 text-sm text-stone-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">1. Eligibility</h2>
            <p>
              NotAlone is strictly restricted to currently enrolled students, faculty, and authorized staff of Thapar Institute of Engineering and Technology (TIET), Patiala. Users must authenticate with their official institutional Google account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">2. Purpose and Conduct</h2>
            <p>
              NotAlone is created to help students form small offline social circles, study groups, and hobby activities. It is not a dating application, advertising network, or public social media feed. Users agree to treat fellow campus peers with respect, courtesy, and dignity at all times.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">3. Public Venues Only</h2>
            <p>
              All events created by campus ambassadors or organizers must be scheduled at authorized public or common campus venues (e.g. Central Library, COS cafeteria, sports ground, student activity centres). Private hostel rooms or off-grid locations are prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">4. Zero Tolerance for Harassment</h2>
            <p>
              Harassment, stalking, intimidation, ragging, hate speech, or unwanted solicitations will result in immediate permanent suspension of the user's account and report to the TIET Disciplinary Committee.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-stone-text font-serif">5. Moderation and Suspension</h2>
            <p>
              Campus ambassadors and administrators reserve the right to moderate events, review reports, and revoke access for any user violating these terms or TIET college regulations.
            </p>
          </section>
        </div>

        <div className="pt-6 border-t border-stone-border flex items-center gap-2 text-xs text-stone-muted">
          <FileText className="w-4 h-4 text-forest" />
          <span>Official institutional guidelines apply across all on-campus activities and communications.</span>
        </div>
      </Card>
    </div>
  );
};

export default TermsPage;
