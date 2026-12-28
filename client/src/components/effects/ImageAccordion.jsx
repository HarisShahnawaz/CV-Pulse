import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useAuthStore } from '../../store/authStore';
import { Button, Chip } from '../ui';

const PANELS = [
  {
    num: '01',
    title: 'Score your CV',
    desc: 'Upload PDF or DOCX. Get a 1–100 breakdown across CGPA, role skills, FYP depth, and ATS clarity.',
    cta: 'Check your score',
    pos: 'left center',
  },
  {
    num: '02',
    title: 'Browse the HR directory',
    desc: 'Filter Pakistani software houses by city and role, or paste any job post to extract verified HR details.',
    cta: 'Explore directory',
    pos: 'center center',
  },
  {
    num: '03',
    title: 'AI cover letter',
    desc: 'Generate a concise 150–220 word email grounded strictly in facts from your CV — never invented claims.',
    cta: 'See how it drafts',
    pos: 'right center',
  },
  {
    num: '04',
    title: 'Send from your Gmail',
    desc: 'Review in the composer and click Send. Delivered from your own Gmail with your CV attached.',
    cta: 'Start applying',
    pos: 'center top',
  },
];

export function ImageAccordion() {
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);

  function handleCtaClick(e) {
    e.stopPropagation();
    if (user) {
      navigate('/dashboard');
    } else {
      loginWithGoogle();
    }
  }

  return (
    <section id="features" className="space-y-6">
      <div>
        <Chip variant="accent" className="mb-2">
          End-to-End Workflow
        </Chip>
        <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
          Four steps from CV to sent
        </h2>
        <p className="text-sm text-muted mt-1">
          Hover or tap a panel to inspect each stage of the CV-Pulse workflow.
        </p>
      </div>

      {/* Desktop horizontal expanding accordion */}
      <div className="hidden md:flex gap-3 h-[360px]">
        {PANELS.map((panel, idx) => {
          const isOpen = activeIndex === idx;
          return (
            <div
              key={panel.num}
              tabIndex={0}
              role="button"
              aria-expanded={isOpen}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              className={cn(
                'relative rounded-2xl border overflow-hidden cursor-pointer transition-[flex-grow,border-color] duration-600 ease-out flex flex-col justify-end p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                isOpen
                  ? 'flex-[3] border-accent/60'
                  : 'flex-[1] border-border hover:border-accent/30'
              )}
            >
              <img
                src="/images/bg-hero.webp"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                style={{ objectPosition: panel.pos }}
                className="absolute inset-0 w-full h-full object-cover opacity-50 dark:opacity-45"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-bg via-bg/80 to-bg/35"
              />
              {isOpen && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-accent/10"
                />
              )}

              <div className="relative z-10 space-y-2">
                <span className="text-xs font-mono font-bold text-accent-text">
                  {panel.num}
                </span>
                <h3 className="text-lg font-bold font-display text-text">
                  {panel.title}
                </h3>
                {isOpen && (
                  <div className="space-y-3 pt-1">
                    <p className="text-xs text-muted leading-relaxed max-w-sm">
                      {panel.desc}
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={ArrowRight}
                      onClick={handleCtaClick}
                    >
                      {user ? 'Go to Dashboard' : panel.cta}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile vertical accordion */}
      <div className="md:hidden space-y-2.5">
        {PANELS.map((panel, idx) => {
          const isOpen = activeIndex === idx;
          return (
            <div
              key={panel.num}
              className={cn(
                'rounded-2xl border overflow-hidden bg-surface transition-colors',
                isOpen ? 'border-accent/50' : 'border-border'
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setActiveIndex(idx)}
                className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-accent-text">
                    {panel.num}
                  </span>
                  <span className="text-sm font-semibold text-text">
                    {panel.title}
                  </span>
                </div>
                <Chip variant={isOpen ? 'accent' : 'neutral'}>
                  {isOpen ? 'Open' : 'View'}
                </Chip>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-border/70">
                  <p className="text-xs text-muted leading-relaxed">
                    {panel.desc}
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={ArrowRight}
                    onClick={handleCtaClick}
                  >
                    {user ? 'Go to Dashboard' : panel.cta}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ImageAccordion;
