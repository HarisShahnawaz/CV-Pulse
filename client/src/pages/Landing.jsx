import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileCheck2,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useUiStore } from '../store/uiStore';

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

export function Landing() {
  const darkMode = useUiStore((s) => s.darkMode);
  const toggleDarkMode = useUiStore((s) => s.toggleDarkMode);

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-5 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">CV-Pulse</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link
            to="/login"
            className="px-4 h-9 inline-flex items-center rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-12 sm:py-20 space-y-16">
        <section className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
            Built for Pakistani freshers &amp; tech job seekers
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            Score your CV.{' '}
            <span className="text-blue-600 dark:text-blue-400">
              Apply in one click.
            </span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Stop guessing why your CV gets ignored. Get a transparent 1 to 100
            readiness score tailored to your target role, draft truthful cover
            letters from your CV, and send applications straight from your own
            Gmail.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
            >
              Get Started with Google
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-semibold">{step.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">
              Anti-spam &amp; privacy first:
            </strong>{' '}
            Every email requires an explicit Send click, respects a 15/day cap
            and 30-day HR cooldown, uses <code>gmail.send</code> scope only, and
            encrypts tokens with AES-256-GCM.
          </div>
        </section>
      </main>
    </div>
  );
}
