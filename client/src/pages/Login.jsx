import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { AsciiScanner } from '../components/effects/AsciiScanner';
import { VenomButton } from '../components/effects/VenomButton';
import { HeroBackground } from '../components/HeroBackground';
import { HeroVisual } from '../components/HeroVisual';
import { Chip, GlassCard, Highlight, ThemeToggle } from '../components/ui';
import { useAuthStore } from '../store/authStore';

const STATS_STRIP = [
  'AI CV score 1–100',
  'Pakistani software houses directory',
  'Send from your own Gmail',
];

export function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const oauthError = searchParams.get('error');

  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const errorMessage =
    error ||
    (oauthError === 'oauth_failed'
      ? 'Google sign-in was cancelled or failed. Please try again.'
      : null);

  function handleSignIn() {
    if (oauthError) {
      setSearchParams({}, { replace: true });
    }
    loginWithGoogle();
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col">
      <HeroBackground />
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-hover to-accent text-on-accent flex items-center justify-center cvp-primary-glow">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold font-display tracking-tight text-text">
            CV-Pulse
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <GlassCard className="lg:col-span-6 p-6 sm:p-8 space-y-6">
            <Chip variant="accent">Score your CV. Apply in one click.</Chip>
            <h1
              className="font-bold font-display leading-[1.1] text-text"
              style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)' }}
            >
              Sign in and <Highlight>pulse-check</Highlight> your CV.
            </h1>
            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-lg">
              Built for Pakistani freshers and experienced job seekers to
              evaluate CV readiness and apply cleanly from your own Gmail.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-danger/12 border border-danger/30 px-4 py-3 text-sm text-danger"
              >
                {errorMessage}
              </div>
            )}

            <div className="space-y-3 max-w-sm">
              <VenomButton
                size="lg"
                loading={isLoading}
                onClick={handleSignIn}
                className="w-full"
              >
                {isLoading ? 'Redirecting to Google...' : 'Continue with Google'}
              </VenomButton>
              <div className="flex items-start gap-2 text-xs text-muted leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-accent-text shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  We only request permission to send email you click Send on.
                </span>
              </div>
            </div>

            <AsciiScanner variant="strip" />

            <div className="flex flex-wrap gap-2 pt-2">
              {STATS_STRIP.map((label) => (
                <Chip key={label} variant="neutral">
                  {label}
                </Chip>
              ))}
            </div>
          </GlassCard>

          <div className="lg:col-span-6">
            <GlassCard className="p-2">
              <HeroVisual />
            </GlassCard>
          </div>
        </div>
      </main>
    </div>
  );
}
