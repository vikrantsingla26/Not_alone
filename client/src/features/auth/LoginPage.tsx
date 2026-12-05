import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card.js';
import { SUPPORT_EMAIL } from '../../constants/support.js';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const errorParam = searchParams.get('error');

  const errorMessages: Record<string, { title: string; message: string }> = {
    domain: {
      title: 'College Email Required',
      message:
        'NotAlone is exclusively for Thapar Institute of Engineering & Technology. Please sign in with your official @thapar.edu Google account.',
    },
    suspended: {
      title: 'Account Suspended',
      message:
        'Your account has been suspended due to a safety or community guideline violation. Please contact campus administration.',
    },
    cancelled: {
      title: 'Sign-in Cancelled',
      message: 'The Google sign-in process was cancelled or timed out. Please try again.',
    },
  };

  const currentError = errorParam ? errorMessages[errorParam] : null;

  const handleGoogleLogin = () => {
    window.location.href = '/api/v1/auth/google';
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Card className="p-8 sm:p-10 shadow-elevated border-stone-border">
          {/* Brand header */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-forest text-cream flex items-center justify-center font-serif text-2xl mx-auto mb-4 shadow-soft">
              N
            </div>
            <h1 className="text-3xl font-bold font-serif tracking-tight text-stone-text">
              Welcome to NotAlone
            </h1>
            <p className="mt-2 text-xs text-stone-muted leading-relaxed">
              Real college connections. Zero follower counts.
            </p>
          </div>

          {/* Error Banner */}
          {currentError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl border border-red-200 bg-[#FCF6F5] text-left flex items-start gap-3"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-red-900">
                  {currentError.title}
                </h4>
                <p className="mt-0.5 text-xs text-red-800/90 leading-relaxed">
                  {currentError.message}
                </p>
              </div>
            </div>
          )}

          {/* Official Google Sign-In Button */}
          <div className="space-y-4">
            <button
              onClick={handleGoogleLogin}
              type="button"
              className="w-full flex items-center justify-center gap-3 px-4 py-3.5 bg-white border border-stone-border rounded-xl text-sm font-semibold text-stone-text hover:bg-cream hover:border-forest/40 shadow-soft transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 select-none active:scale-[0.99]"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-stone-muted">
              <ShieldCheck className="w-4 h-4 text-forest shrink-0" />
              <span>Requires official @thapar.edu credentials</span>
            </div>
          </div>

          {/* Footnote */}
          <div className="mt-8 pt-6 border-t border-stone-border/80 text-center space-y-2.5">
            <p className="text-[11px] text-stone-muted leading-relaxed">
              By signing in, you agree to our{' '}
              <a href="/terms" className="text-forest underline hover:text-forest-600">
                Terms of Service
              </a>
              ,{' '}
              <a href="/privacy" className="text-forest underline hover:text-forest-600">
                Privacy Policy
              </a>
              , and{' '}
              <a href="/community-guidelines" className="text-forest underline hover:text-forest-600">
                Community Guidelines
              </a>
              .
            </p>
            <p className="text-[11px] text-stone-muted">
              Login trouble or bug to report?{' '}
              <Link to="/contact" className="text-forest font-semibold underline">
                Message Admin
              </Link>{' '}
              or email{' '}
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SUPPORT_EMAIL)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-forest font-semibold underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
