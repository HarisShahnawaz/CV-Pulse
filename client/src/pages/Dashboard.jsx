import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  FileEdit,
  FileText,
  FileUp,
  Info,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getApplicationStats } from '../api/applications';
import { getLatestScore, scoreResume } from '../api/scores';
import { AsciiScanner } from '../components/effects/AsciiScanner';
import { DitherBurst } from '../components/effects/DitherBurst';
import { EffectBoundary } from '../components/effects/EffectBoundary';
import { VenomButton } from '../components/effects/VenomButton';
import { FixCvModal } from '../components/FixCvModal';
import { HeroVisual } from '../components/HeroVisual';
import { ScoreBreakdown } from '../components/ScoreBreakdown';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  GlassCard,
  Highlight,
  ScoreRing,
  Skeleton,
} from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Skeleton className="h-72" />
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-40" />
        </div>
      </div>
    </div>
  );
}

const fixContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const fixItem = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0, transition: { duration: 0.24 } },
};

export function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const addToast = useUiStore((s) => s.addToast);

  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [revealBurst, setRevealBurst] = useState(false);
  const [fixOpen, setFixOpen] = useState(false);
  const [resume, setResume] = useState(null);
  const [report, setReport] = useState(null);
  const [stats, setStats] = useState({
    sentThisWeek: 0,
    quota: { used: 0, limit: 15, remaining: 15 },
  });

  const firstName = user?.name?.split(' ')[0] || 'there';
  const activeRole = user?.targetRole?.trim() || 'Software Engineer (Fresher)';
  const gmailConnected = Boolean(user?.gmail?.connected);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getLatestScore(), getApplicationStats()])
      .then(([scoreRes, statsRes]) => {
        if (!active) return;
        if (scoreRes.status === 'fulfilled') {
          setResume(scoreRes.value.resume || null);
          setReport(scoreRes.value.report || null);
        } else {
          addToast({
            type: 'error',
            message:
              scoreRes.reason?.friendlyMessage ||
              'Failed to load dashboard score.',
          });
        }
        if (statsRes.status === 'fulfilled') {
          setStats({
            sentThisWeek: statsRes.value.sentThisWeek || 0,
            quota: statsRes.value.quota || { used: 0, limit: 15, remaining: 15 },
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  async function handleRunScore() {
    if (!resume?._id) return;
    setScoring(true);
    setRevealBurst(false);
    try {
      const { report: nextReport, cached } = await scoreResume(
        resume._id,
        activeRole
      );
      setReport(nextReport);
      setRevealBurst(true);
      addToast({
        type: cached ? 'info' : 'success',
        message: cached
          ? 'Score is up to date (cached for this CV and profile).'
          : 'CV scored successfully.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to score CV.',
      });
    } finally {
      setScoring(false);
    }
  }

  if (loading) {
    return <DashboardSkeleton />;
  }

  const topFixes = [...(report?.fixes || [])]
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
    })
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text">
            Welcome, {firstName} — CV <Highlight>Pulse</Highlight>
          </h1>
          <p className="text-sm text-muted mt-1">
            Target role: <span className="font-medium text-text">{activeRole}</span>
            {resume && (
              <>
                {' '}• Primary CV:{' '}
                <span className="font-medium text-text">{resume.filename}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!user?.targetRole && (
            <Button as={Link} to="/profile" variant="secondary" size="sm" leftIcon={User}>
              Set Target Role
            </Button>
          )}
          {resume && (
            <VenomButton
              size="md"
              loading={scoring}
              onClick={handleRunScore}
              leftIcon={report ? RefreshCw : Sparkles}
            >
              {scoring ? 'Scoring CV...' : report ? 'Re-score' : 'Score My CV'}
            </VenomButton>
          )}
        </div>
      </div>

      {/* Quick actions row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button as={Link} to="/cvs" variant="secondary" size="sm" leftIcon={FileUp}>
          Upload CV
        </Button>
        <Button as={Link} to="/directory" variant="secondary" size="sm" leftIcon={Building2}>
          Browse HR Directory
        </Button>
        <Button as={Link} to="/drafts" variant="secondary" size="sm" leftIcon={FileEdit}>
          Open Drafts
        </Button>
      </div>

      {scoring && (
        <EffectBoundary>
          <AsciiScanner label="Reading your CV…" variant="card" />
        </EffectBoundary>
      )}

      {!resume ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <EmptyState
              icon={FileUp}
              title="Upload your CV to get scored"
              description="Complete your profile with your target role and marks, then upload a PDF or DOCX CV to receive an explainable 1 to 100 readiness breakdown."
              action={
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button as={Link} to="/profile" variant="secondary" leftIcon={User}>
                    Complete Profile
                  </Button>
                  <Button as={Link} to="/cvs" variant="primary" leftIcon={FileUp}>
                    Upload CV
                  </Button>
                </div>
              }
            />
          </div>
          <div className="lg:col-span-5">
            <HeroVisual compact />
          </div>
        </div>
      ) : !report ? (
        <EmptyState
          icon={Sparkles}
          title="Ready to score your primary CV"
          description={`We will evaluate "${resume.filename}" for "${activeRole}" using deterministic education/skill checks plus AI feedback on projects, ATS clarity, and links.`}
          action={
            <VenomButton
              size="lg"
              loading={scoring}
              onClick={handleRunScore}
              leftIcon={Sparkles}
            >
              {scoring ? 'Scoring CV...' : 'Score My CV'}
            </VenomButton>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <GlassCard
              spotlight
              hoverable
              className="relative overflow-hidden p-6 flex flex-col items-center justify-between"
            >
              <EffectBoundary>
                <DitherBurst
                  active={revealBurst}
                  mode="implode"
                  duration={820}
                  onComplete={() => setRevealBurst(false)}
                />
              </EffectBoundary>
              <ScoreRing score={report.overall} />
              <div className="mt-5 pt-4 border-t border-border w-full text-center space-y-2.5">
                <p className="text-xs text-muted">
                  Scored for{' '}
                  <span className="font-medium text-text">
                    {report.targetRole}
                  </span>
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Wrench}
                  onClick={() => setFixOpen(true)}
                  className="w-full"
                >
                  Fix My CV
                </Button>
              </div>
            </GlassCard>

            <div className="lg:col-span-2 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card hoverable className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted">
                      Applications this week
                    </p>
                    <p className="text-2xl font-bold font-display text-text mt-1 tabular-nums">
                      {stats.sentThisWeek}
                    </p>
                    <Link
                      to="/sent"
                      className="text-xs text-accent-text hover:underline mt-0.5 inline-block"
                    >
                      View Sent
                    </Link>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </div>
                </Card>

                <Card hoverable className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted">
                      Sends left today
                    </p>
                    <p className="text-2xl font-bold font-display text-text mt-1 tabular-nums">
                      {stats.quota.remaining}
                      <span className="text-sm font-normal text-muted">
                        /{stats.quota.limit}
                      </span>
                    </p>
                    <span className="text-xs text-muted mt-0.5 inline-block">
                      Daily anti-spam cap
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-surface-2 text-muted flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                  </div>
                </Card>

                <Card hoverable className="p-4 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-muted">Gmail Status</p>
                    <div className="mt-1.5">
                      <Chip variant={gmailConnected ? 'success' : 'neutral'}>
                        {gmailConnected ? 'Connected' : 'Not connected'}
                      </Chip>
                    </div>
                    <Link
                      to="/settings"
                      className="text-xs text-accent-text hover:underline mt-1.5 inline-block"
                    >
                      {gmailConnected ? 'Manage' : 'Connect'}
                    </Link>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-surface-2 text-accent-text flex items-center justify-center shrink-0">
                    {gmailConnected ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Mail className="w-4 h-4 text-muted" aria-hidden="true" />
                    )}
                  </div>
                </Card>
              </div>

              <Card className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Wrench className="w-4 h-4 text-accent-text" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-text">
                    Top 3 Fixes
                  </h2>
                </div>
                {topFixes.length > 0 ? (
                  <motion.ol
                    variants={fixContainer}
                    initial="hidden"
                    animate="show"
                    className="space-y-2.5"
                  >
                    {topFixes.map((fix, idx) => (
                      <motion.li
                        key={idx}
                        variants={fixItem}
                        className="flex items-start gap-3 p-3 rounded-xl bg-surface-2/70 border border-border text-sm text-text leading-relaxed"
                      >
                        <span className="w-6 h-6 rounded-full bg-accent-soft border border-accent/30 text-accent-text text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{fix.text}</span>
                      </motion.li>
                    ))}
                  </motion.ol>
                ) : (
                  <p className="text-sm text-muted">No fixes suggested.</p>
                )}
              </Card>
            </div>
          </div>

          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-accent-soft border border-accent/20 text-xs text-muted">
            <Info className="w-4 h-4 text-accent-text shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              This score measures how clear and well-matched your CV is for the
              chosen role. It helps you spot gaps before applying, and never
              promises or guarantees getting hired.
            </p>
          </div>

          <ScoreBreakdown report={report} />
        </div>
      )}
      <FixCvModal
        open={fixOpen}
        onClose={() => setFixOpen(false)}
        resume={resume}
        targetRole={activeRole}
      />
    </div>
  );
}
