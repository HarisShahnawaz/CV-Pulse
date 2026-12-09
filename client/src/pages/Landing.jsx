import { lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Lock,
  MailCheck,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AsciiScanner } from '../components/effects/AsciiScanner';
import { LazyEffect } from '../components/effects/EffectBoundary';
import { VenomButton } from '../components/effects/VenomButton';
import { HeroBackground } from '../components/HeroBackground';
import { HeroVisual } from '../components/HeroVisual';
import {
  Button,
  Card,
  Chip,
  Highlight,
  Skeleton,
  ThemeToggle,
} from '../components/ui';

const BeforeAfterSlider = lazy(() =>
  import('../components/effects/BeforeAfterSlider').then((m) => ({
    default: m.BeforeAfterSlider,
  }))
);
const ExplodedScoreView = lazy(() =>
  import('../components/effects/ExplodedScoreView').then((m) => ({
    default: m.ExplodedScoreView,
  }))
);
const ImageAccordion = lazy(() =>
  import('../components/effects/ImageAccordion').then((m) => ({
    default: m.ImageAccordion,
  }))
);
const SpiralGallery = lazy(() =>
  import('../components/effects/SpiralGallery').then((m) => ({
    default: m.SpiralGallery,
  }))
);

const STATS_STRIP = [
  { label: 'Scoring', value: 'AI CV score 1–100' },
  { label: 'Directory', value: 'Pakistani software houses directory' },
  { label: 'Delivery', value: 'Send from your own Gmail' },
];

const SAFEGUARDS = [
  {
    icon: MousePointerClick,
    title: 'Explicit Send click only',
    desc: 'Zero background blasts or scheduled auto-sends. You review every subject, body, and attached CV before clicking Send.',
  },
  {
    icon: Lock,
    title: '15/day cap & 30-day cooldown',
    desc: 'Protects your Gmail reputation with a 15-email daily cap, MX validation, and a 30-day block on re-emailing the same HR address.',
  },
  {
    icon: MailCheck,
    title: 'No scraping. Source URLs required.',
    desc: 'Every HR contact in the directory carries a public source URL, and opted-out addresses can never be emailed again.',
  },
];

function SectionFallback() {
  return <Skeleton className="h-64 w-full" />;
}

export function Landing() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col text-text">
      <HeroBackground />

      <header className="sticky top-0 z-30 cvp-glass border-x-0 border-t-0 rounded-none">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-hover to-accent text-on-accent flex items-center justify-center cvp-primary-glow">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold font-display tracking-tight">
              CV-Pulse
            </span>
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-muted"
          >
            <a href="#comparison" className="hover:text-text transition-colors">
              Before / After
            </a>
            <a href="#rubric" className="hover:text-text transition-colors">
              Rubric
            </a>
            <a href="#features" className="hover:text-text transition-colors">
              Workflow
            </a>
            <a href="#roles" className="hover:text-text transition-colors">
              Roles
            </a>
            <a href="#safety" className="hover:text-text transition-colors">
              Safety
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <Button as={Link} to="/login" variant="primary" size="sm">
              Sign in
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-20">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Chip variant="accent">
              Built for Pakistani freshers &amp; tech job seekers
            </Chip>
            <h1
              className="font-bold font-display leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)' }}
            >
              Score your CV. Apply in{' '}
              <Highlight>one click</Highlight>.
            </h1>
            <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl">
              Stop guessing why your CV gets ignored. Get a transparent 1 to 100
              readiness score tailored to your target role, draft truthful cover
              letters from your CV, and send applications straight from your own
              Gmail.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <VenomButton
                as={Link}
                to="/login"
                size="lg"
                rightIcon={ArrowRight}
              >
                Get Started with Google
              </VenomButton>
            </div>
            <p className="text-xs text-muted">
              We only request permission to send email you explicitly click Send on.
            </p>
            <AsciiScanner variant="strip" className="max-w-md" />
          </div>

          <div className="lg:col-span-5">
            <HeroVisual />
          </div>
        </section>

        {/* Stats strip */}
        <section
          aria-label="Key capabilities"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {STATS_STRIP.map((item) => (
            <Card key={item.label} className="px-4 py-3.5">
              <p className="text-[11px] uppercase tracking-wider text-muted font-medium">
                {item.label}
              </p>
              <p className="text-sm font-semibold text-text mt-0.5">
                {item.value}
              </p>
            </Card>
          ))}
        </section>

        {/* Below-the-fold lazy-rendered signature sections */}
        <LazyEffect fallback={<SectionFallback />}>
          <BeforeAfterSlider />
        </LazyEffect>

        <LazyEffect fallback={<SectionFallback />}>
          <ExplodedScoreView />
        </LazyEffect>

        <LazyEffect fallback={<SectionFallback />}>
          <ImageAccordion />
        </LazyEffect>

        <LazyEffect fallback={<SectionFallback />}>
          <SpiralGallery />
        </LazyEffect>

        {/* Safety section */}
        <section id="safety" className="space-y-6">
          <div>
            <Chip variant="success" className="mb-2">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Built-in Safeguards
            </Chip>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
              You click Send. Always.
            </h2>
            <p className="text-sm text-muted mt-1 max-w-2xl">
              CV-Pulse is built to help candidates stand out respectfully —
              never to spam HR inboxes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAFEGUARDS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} hoverable className="p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-accent-soft border border-accent/25 text-accent-text flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-text">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section>
          <Card variant="glass" className="p-8 sm:p-10 text-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
              Ready to <Highlight>pulse-check</Highlight> your CV?
            </h2>
            <p className="text-sm text-muted max-w-lg mx-auto leading-relaxed">
              Sign in with Google, upload your PDF or DOCX resume, and get your
              1–100 breakdown in seconds.
            </p>
            <div className="flex justify-center">
              <VenomButton
                as={Link}
                to="/login"
                size="lg"
                rightIcon={ArrowRight}
              >
                Continue with Google
              </VenomButton>
            </div>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
          <div className="space-y-1">
            <p className="font-semibold text-text">
              CV-Pulse — Score your CV. Apply in one click.
            </p>
            <p>
              HR contacts are user-submitted with public source URLs or seeded
              with reserved <code>example.com</code> addresses in development.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/login" className="hover:text-text">
              Privacy &amp; Data
            </Link>
            <a href="#safety" className="hover:text-text">
              Send Safeguards
            </a>
            <Link to="/login" className="hover:text-text">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
