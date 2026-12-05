import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Mail } from 'lucide-react';
import { SUPPORT_EMAIL } from '../../constants/support.js';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-stone-border bg-white py-14 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-10 border-b border-stone-border">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-forest text-cream flex items-center justify-center font-serif text-lg">
                N
              </div>
              <span className="text-xl font-bold font-serif text-stone-text tracking-tight">NotAlone</span>
            </div>
            <p className="text-xs text-stone-muted max-w-sm leading-relaxed">
              Real Connections. Real People. Never Alone. A quiet, human platform built for college life at Thapar Institute.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-cream border border-stone-border text-xs text-forest font-medium">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Exclusively for verified @thapar.edu students</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-stone-muted">
              <Mail className="w-3.5 h-3.5 text-terracotta shrink-0" />
              <span>Contact us:</span>
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SUPPORT_EMAIL)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-forest hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-7 text-xs font-medium text-stone-muted">
            <Link to="/discover" className="hover:text-forest transition-colors">
              Discover
            </Link>
            <Link to="/events" className="hover:text-forest transition-colors">
              Events
            </Link>
            <Link to="/communities" className="hover:text-forest transition-colors">
              Communities
            </Link>
            <Link to="/about" className="hover:text-forest transition-colors">
              About
            </Link>
            <Link to="/contact" className="hover:text-forest transition-colors">
              Contact Us
            </Link>
            <Link to="/privacy" className="hover:text-forest transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-forest transition-colors">
              Terms of Service
            </Link>
            <Link to="/community-guidelines" className="hover:text-forest transition-colors">
              Guidelines
            </Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-muted">
          <p>© {new Date().getFullYear()} NotAlone. Thapar Institute of Engineering and Technology, Patiala.</p>
          <p className="flex items-center gap-1.5 text-stone-muted/80">
            <span>Designed with care for human belonging</span>
            <Heart className="w-3.5 h-3.5 text-terracotta fill-terracotta" />
          </p>
        </div>
      </div>
    </footer>
  );
};
