import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  FileUp,
  Info,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { getApplicationStats } from '../api/applications';
import { getLatestScore, scoreResume } from '../api/scores';
import { EmptyState } from '../components/EmptyState';
import { ScoreBreakdown } from '../components/ScoreBreakdown';
import { ScoreRing } from '../components/ScoreRing';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

function DashboardSkeleton() {
  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="h-8 w-56 rounded-lg bg-slate-200 animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="lg:col-span-2 h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
}

export function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const addToast = useUiStore((s) => s.addToast);

  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [resume, setResume] = useState(null);
  const [report, setReport] = useState(null);
  const [sentThisWeek, setSentThisWeek] = useState(0);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const activeRole = user?.targetRole?.trim() || 'Software Engineer (Fresher)';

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
          setSentThisWeek(statsRes.value.sentThisWeek || 0);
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
    try {
      const { report: nextReport, cached } = await scoreResume(
        resume._id,
        activeRole
      );
      setReport(nextReport);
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
    <div className="p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-100 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Welcome, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Target role: <span className="font-medium text-slate-700">{activeRole}</span>
            {resume && (
              <>
                {' '}• Primary CV:{' '}
                <span className="font-medium text-slate-700">
                  {resume.filename}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!user?.targetRole && (
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
            >
              <User className="w-3.5 h-3.5" />
              Set Target Role
            </Link>
          )}
          {resume && (
            <button
              type="button"
              onClick={handleRunScore}
              disabled={scoring}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {scoring ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : report ? (
                <RefreshCw className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {scoring
                  ? 'Scoring CV...'
                  : report
                    ? 'Re-score'
                    : 'Score My CV'}
              </span>
            </button>
          )}
        </div>
      </div>

      {!resume ? (
        <EmptyState
          icon={FileUp}
          title="Upload your CV to get scored"
          description="Complete your profile with your target role and marks, then upload a PDF or DOCX CV to receive an explainable 1 to 100 readiness breakdown."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-5 h-10 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition"
              >
                <User className="w-4 h-4" />
                Complete Profile
              </Link>
              <Link
                to="/cvs"
                className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-sm font-medium text-white shadow-xs transition"
              >
                <FileUp className="w-4 h-4" />
                Upload CV
              </Link>
            </div>
          }
        />
      ) : !report ? (
        <EmptyState
          icon={Sparkles}
          title="Ready to score your primary CV"
          description={`We will evaluate "${resume.filename}" for "${activeRole}" using deterministic education/skill checks plus AI feedback on projects, ATS clarity, and links.`}
          action={
            <button
              type="button"
              onClick={handleRunScore}
              disabled={scoring}
              className="inline-flex items-center gap-2 px-6 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {scoring ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{scoring ? 'Scoring CV...' : 'Score My CV'}</span>
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 flex flex-col items-center justify-between">
              <ScoreRing score={report.overall} />
              <div className="mt-5 pt-4 border-t border-slate-200/70 w-full text-center space-y-1">
                <p className="text-xs text-slate-500">
                  Scored for <span className="font-medium text-slate-700">{report.targetRole}</span>
                </p>
                {report.modelUsed && (
                  <p className="text-[11px] text-slate-400">
                    Model: {report.modelUsed}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Applications this week
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {sentThisWeek}
                    </p>
                    <Link
                      to="/sent"
                      className="text-xs text-blue-600 hover:underline mt-0.5 inline-block"
                    >
                      View Sent Tracker
                    </Link>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Send className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-slate-500">
                      Primary CV
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                      {resume.filename}
                    </p>
                    <Link
                      to="/cvs"
                      className="text-xs text-blue-600 hover:underline mt-0.5 inline-block"
                    >
                      Manage CVs
                    </Link>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Top 3 Fixes
                  </h2>
                </div>
                {topFixes.length > 0 ? (
                  <ol className="space-y-2">
                    {topFixes.map((fix, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-slate-700 flex items-start gap-2.5 leading-relaxed"
                      >
                        <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{fix.text}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-slate-500">No fixes suggested.</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-600">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              This score measures how clear and well-matched your CV is for the
              chosen role. It helps you spot gaps before applying, and never
              promises or guarantees getting hired.
            </p>
          </div>

          <ScoreBreakdown report={report} />
        </div>
      )}
    </div>
  );
}
