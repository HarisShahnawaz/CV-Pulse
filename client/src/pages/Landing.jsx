import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileCheck2,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { HeroBackground } from '../components/HeroBackground';
import { HeroVisual } from '../components/HeroVisual';
import { Button, Card, Chip, Highlight, ThemeToggle } from '../components/ui';

const STEPS = [
  {
    icon: FileCheck2,
    title: '1. Score Your CV (1–100)',
    description:
      'Upload your PDF or DOCX resume. Get an explainable breakdown across CGPA, role skills, FYP/projects, ATS clarity, and links.',
  },
  {
    icon: Building2,
    title: '2. Pick Verified HR Contacts',
    description:
      'Browse Pakistani software houses by city and role, or paste any job post to extract requirements and HR details with a source URL.',
  },
  {
    icon: Mail,
    title: '3. Send From Your Own Gmail',
    description:
      'Review an AI-drafted cover letter grounded strictly in your CV facts, attach your CV, and click Send — replies land in your inbox.',
  },
];

const STATS_STRIP = [
  { label: 'Scoring', value: 'AI CV score 1–100' },
  { label: 'Directory', value: 'Pakistani software houses directory' },
  { label: 'Delivery', value: 'Send from your own Gmail' },
];

export function Landing() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col text-text">
      <HeroBackground />
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-[#042321] flex items-center justify-center shadow-[0_0_20px_rgba(20,184,166,0.25)]">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold font-display tracking-tight">
            CV-Pulse
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Button as={Link} to="/login" variant="primary" size="sm">
            Sign in
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Chip variant="teal">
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
              <Button as={Link} to="/login" variant="primary" size="lg" rightIcon={ArrowRight}>
                Get Started with Google
              </Button>
            </div>
            <p className="text-xs text-muted">
              We only request permission to send email you explicitly click Send on.
            </p>
          </div>

          <div className="lg:col-span-5">
            <HeroVisual />
          </div>
        </section>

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

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} hoverable spotlight className="p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/12 border border-teal-500/25 text-accent-text flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-text">{step.title}</h2>
                <p className="text-sm text-muted leading-relaxed">
                  {step.description}
                </p>
              </Card>
            );
          })}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.35 }}
        >
          <Card className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-success/15 border border-success/30 text-success flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm text-muted leading-relaxed">
              <strong className="text-text">Anti-spam &amp; privacy first:</strong>{' '}
              Every email requires an explicit Send click, respects a 15/day cap
              and 30-day HR cooldown, uses <code>gmail.send</code> scope only,
              and encrypts tokens with AES-256-GCM.
            </p>
          </Card>
        </motion.section>
      </main>
    </div>
  );
}
