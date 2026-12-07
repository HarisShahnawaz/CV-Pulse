import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Mail,
  Maximize2,
  Minimize2,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getApplicationStats,
  regenerateDraft,
  sendApplication,
  updateApplication,
} from '../api/applications';
import { getGmailConnectUrl } from '../api/gmail';
import { Button, Chip, Skeleton } from './ui';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

function getDefaultFooterSetting() {
  try {
    const val = window.localStorage.getItem('cvp_footer_default');
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

function ComposeEditor({
  draft,
  totalCount,
  currentIndex,
  onPrev,
  onNext,
  onClose,
}) {
  const user = useAuthStore((s) => s.user);
  const addToast = useUiStore((s) => s.addToast);
  const updateComposeDraft = useUiStore((s) => s.updateComposeDraft);
  const removeComposeDraft = useUiStore((s) => s.removeComposeDraft);
  const counts = useUiStore((s) => s.counts);
  const setCounts = useUiStore((s) => s.setCounts);

  const [subject, setSubject] = useState(draft.subject || '');
  const [coverLetter, setCoverLetter] = useState(draft.coverLetter || '');
  const [tone, setTone] = useState('professional');
  const [includeFooter, setIncludeFooter] = useState(getDefaultFooterSetting);
  const [minimized, setMinimized] = useState(false);

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [quota, setQuota] = useState(null);

  useEffect(() => {
    let active = true;
    getApplicationStats()
      .then((res) => {
        if (active) setQuota(res.quota);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const gmailConnected = Boolean(user?.gmail?.connected);
  const isDirty =
    subject !== (draft.subject || '') ||
    coverLetter !== (draft.coverLetter || '');

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await updateApplication(draft._id, {
        subject,
        coverLetter,
      });
      updateComposeDraft(updated);
      addToast({ type: 'success', message: 'Draft saved.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to save draft.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate() {
    setRegenerating(true);
    try {
      const updated = await regenerateDraft(draft._id, tone);
      setSubject(updated.subject || '');
      setCoverLetter(updated.coverLetter || '');
      updateComposeDraft(updated);
      addToast({ type: 'success', message: 'Cover letter regenerated.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to regenerate cover letter.',
      });
    } finally {
      setRegenerating(false);
    }
  }

  async function handleSend() {
    if (!gmailConnected) {
      addToast({
        type: 'error',
        message: 'Connect your Gmail account first to send emails.',
      });
      return;
    }

    setSending(true);
    try {
      if (isDirty) {
        const saved = await updateApplication(draft._id, {
          subject,
          coverLetter,
        });
        updateComposeDraft(saved);
      }

      const res = await sendApplication(draft._id, includeFooter);
      if (res.quota) setQuota(res.quota);
      setCounts({
        drafts: Math.max(0, counts.drafts - 1),
        sent: counts.sent + 1,
      });
      setSentSuccess(true);
      addToast({
        type: 'success',
        message: `Email sent to ${draft.contactId?.hrEmail}!`,
      });
      setTimeout(() => {
        removeComposeDraft(draft._id);
      }, 850);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to send email.',
      });
      setSending(false);
    }
  }

  const sourceHref =
    draft.contactId?.sourceUrl &&
    /^https?:\/\//i.test(draft.contactId.sourceUrl)
      ? draft.contactId.sourceUrl
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.97 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed inset-0 sm:inset-auto sm:bottom-0 sm:right-6 z-50 w-full h-[100dvh] sm:h-auto sm:w-[560px] bg-surface sm:rounded-t-2xl border border-border shadow-2xl flex flex-col overflow-hidden"
      role="dialog"
      aria-label="Compose application"
    >
      {/* Header */}
      <div className="bg-surface-2 px-4 py-3 flex items-center justify-between border-b border-border shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-text truncate">
            {draft.contactId?.companyName || 'New Application'}
          </span>
          {totalCount > 1 && (
            <Chip variant="teal">
              Draft {currentIndex + 1} of {totalCount}
            </Chip>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface cursor-pointer"
            aria-label={
              minimized ? 'Expand compose window' : 'Minimize compose window'
            }
          >
            {minimized ? (
              <Maximize2 className="w-4 h-4" />
            ) : (
              <Minimize2 className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-lg text-muted hover:text-text hover:bg-surface cursor-pointer"
            aria-label="Close compose window"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {sentSuccess ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3 min-h-[280px]">
              <div className="w-14 h-14 rounded-full bg-teal-500/15 border border-teal-500/40 flex items-center justify-center text-accent-text">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                  />
                </svg>
              </div>
              <p className="text-base font-semibold text-text">
                Application Sent
              </p>
              <p className="text-xs text-muted">
                Delivered via your Gmail to {draft.contactId?.hrEmail}
              </p>
            </div>
          ) : (
            <>
              <div className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-muted font-medium">To</span>
                  <span className="font-mono text-text truncate">
                    {draft.contactId?.hrEmail}
                  </span>
                  {sourceHref && (
                    <a
                      href={sourceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-accent-text hover:underline shrink-0"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {quota && (
                  <span className="text-[11px] font-medium text-muted tabular-nums">
                    {quota.remaining} / {quota.limit} sends left today
                  </span>
                )}
              </div>

              <div className="px-4 py-2.5 border-b border-border flex items-center gap-2 shrink-0">
                <span className="text-xs text-muted font-medium">Subject</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  aria-label="Email subject"
                  className="flex-1 bg-transparent text-base sm:text-sm text-text focus:outline-none"
                  placeholder="Email subject"
                />
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto sm:max-h-[50dvh]">
                {!gmailConnected && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-text">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-warning shrink-0" />
                      <span>
                        Connect your Gmail account (send permission only) to
                        send from your inbox.
                      </span>
                    </div>
                    <a href={getGmailConnectUrl()}>
                      <Button variant="primary" size="sm">
                        Connect Gmail
                      </Button>
                    </a>
                  </div>
                )}

                {regenerating ? (
                  <div
                    aria-live="polite"
                    className="space-y-3 py-2 min-h-[190px]"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-accent-text animate-pulse">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Writing your cover letter…</span>
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-11/12" />
                    <Skeleton className="h-4 w-10/12" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ) : (
                  <motion.textarea
                    initial={{ opacity: 0.6 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    rows={9}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    aria-label="Cover letter body"
                    className="w-full bg-transparent text-base sm:text-sm text-text leading-relaxed focus:outline-none resize-y min-h-[190px]"
                    placeholder="Write or regenerate your cover letter..."
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                  {draft.resumeId && (
                    <Chip variant="neutral">
                      <FileText className="w-3.5 h-3.5 text-accent-text" />
                      {draft.resumeId.filename}
                    </Chip>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeFooter}
                      onChange={(e) => setIncludeFooter(e.target.checked)}
                      className="rounded border-border text-teal-500 focus:ring-teal-400"
                    />
                    Include &ldquo;Sent via CV-Pulse.&rdquo; footer
                  </label>
                </div>
              </div>

              <div className="px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-surface-2 border-t border-border flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={sending}
                    disabled={!gmailConnected || quota?.remaining === 0 || regenerating}
                    leftIcon={sending ? undefined : Send}
                    onClick={handleSend}
                  >
                    {sending ? 'Sending...' : 'Send'}
                  </Button>

                  {isDirty && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={saving}
                      leftIcon={Check}
                      onClick={handleSave}
                    >
                      Save
                    </Button>
                  )}

                  <div className="flex items-center rounded-xl border border-border bg-surface overflow-hidden">
                    <select
                      aria-label="Cover letter tone"
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="min-h-[44px] sm:min-h-[34px] pl-3 pr-1 text-xs text-text bg-transparent focus:outline-none"
                    >
                      <option value="professional">Professional</option>
                      <option value="concise">Concise</option>
                      <option value="enthusiastic">Enthusiastic</option>
                    </select>
                    <button
                      type="button"
                      disabled={regenerating}
                      onClick={handleRegenerate}
                      className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 border-l border-border hover:bg-surface-2 text-xs font-medium text-text cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`}
                      />
                      Regenerate
                    </button>
                  </div>
                </div>

                {totalCount > 1 && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentIndex === 0}
                      onClick={onPrev}
                      aria-label="Previous draft"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentIndex >= totalCount - 1}
                      onClick={onNext}
                      rightIcon={ChevronRight}
                    >
                      Next draft
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </motion.div>
  );
}

export function ComposeModal() {
  const isComposeOpen = useUiStore((s) => s.isComposeOpen);
  const composeQueue = useUiStore((s) => s.composeQueue);
  const composeIndex = useUiStore((s) => s.composeIndex);
  const setComposeIndex = useUiStore((s) => s.setComposeIndex);
  const closeComposer = useUiStore((s) => s.closeComposer);

  const activeDraft = composeQueue[composeIndex] || composeQueue[0];

  return (
    <AnimatePresence>
      {isComposeOpen && activeDraft && (
        <ComposeEditor
          key={activeDraft._id}
          draft={activeDraft}
          totalCount={composeQueue.length}
          currentIndex={composeIndex}
          onPrev={() => setComposeIndex(composeIndex - 1)}
          onNext={() => setComposeIndex(composeIndex + 1)}
          onClose={closeComposer}
        />
      )}
    </AnimatePresence>
  );
}
