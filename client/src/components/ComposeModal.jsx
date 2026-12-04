import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  Minimize2,
  Maximize2,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import {
  getApplicationStats,
  regenerateDraft,
  sendApplication,
  updateApplication,
} from '../api/applications';
import { getGmailConnectUrl } from '../api/gmail';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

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
  const [includeFooter, setIncludeFooter] = useState(true);
  const [minimized, setMinimized] = useState(false);

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [sending, setSending] = useState(false);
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
      return updated;
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to save draft.',
      });
      return null;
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
      addToast({
        type: 'success',
        message: `Email sent to ${draft.contactId?.hrEmail}!`,
      });
      removeComposeDraft(draft._id);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to send email.',
      });
    } finally {
      setSending(false);
    }
  }

  const sourceHref =
    draft.contactId?.sourceUrl &&
    /^https?:\/\//i.test(draft.contactId.sourceUrl)
      ? draft.contactId.sourceUrl
      : null;

  return (
    <div className="fixed bottom-0 right-0 sm:right-6 z-50 w-full sm:w-[540px] max-w-full bg-white dark:bg-slate-900 rounded-t-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
      <div className="bg-[#F2F6FC] dark:bg-slate-800 px-4 py-3 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-700">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {draft.contactId?.companyName || 'New Application'}
          </span>
          {totalCount > 1 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-800 shrink-0">
              Draft {currentIndex + 1} of {totalCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            className="p-1.5 rounded-full text-slate-500 hover:bg-slate-200/70 cursor-pointer"
            aria-label={minimized ? 'Expand compose window' : 'Minimize compose window'}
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
            className="p-1.5 rounded-full text-slate-500 hover:bg-slate-200/70 cursor-pointer"
            aria-label="Close compose window"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-slate-400 font-medium">To</span>
              <span className="font-medium text-slate-800 truncate">
                {draft.contactId?.hrEmail}
              </span>
              {sourceHref && (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-blue-600 hover:underline shrink-0"
                  title="Verified source URL"
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {quota && (
              <span className="text-[11px] font-medium text-slate-500">
                {quota.remaining} / {quota.limit} sends left today
              </span>
            )}
          </div>

          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="flex-1 text-sm text-slate-900 focus:outline-none"
              placeholder="Email subject"
            />
          </div>

          <div className="p-4 space-y-3 max-h-[55vh] overflow-y-auto">
            {!gmailConnected && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Connect your Gmail account (send permission only) to deliver
                    this email from your inbox.
                  </span>
                </div>
                <a
                  href={getGmailConnectUrl()}
                  className="px-3 py-1.5 rounded-full bg-amber-700 hover:bg-amber-800 text-white font-medium shrink-0"
                >
                  Connect Gmail
                </a>
              </div>
            )}

            <textarea
              rows={9}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              className="w-full text-sm text-slate-800 leading-relaxed focus:outline-none resize-y min-h-[180px]"
              placeholder="Write or regenerate your cover letter..."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {draft.resumeId && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  {draft.resumeId.filename}
                </span>
              )}

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFooter}
                  onChange={(e) => setIncludeFooter(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Include &ldquo;Sent via CV-Pulse.&rdquo; footer
              </label>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={sending || !gmailConnected || quota?.remaining === 0}
                onClick={handleSend}
                className="inline-flex items-center gap-1.5 px-5 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{sending ? 'Sending...' : 'Send'}</span>
              </button>

              {isDirty && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-3 h-9 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              )}

              <div className="flex items-center border border-slate-200 rounded-full bg-white overflow-hidden">
                <select
                  aria-label="Cover letter tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="h-9 pl-3 pr-1 text-xs text-slate-700 bg-transparent focus:outline-none"
                >
                  <option value="professional">Professional</option>
                  <option value="concise">Concise</option>
                  <option value="enthusiastic">Enthusiastic</option>
                </select>
                <button
                  type="button"
                  disabled={regenerating}
                  onClick={handleRegenerate}
                  className="inline-flex items-center gap-1 px-3 h-9 border-l border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
                  title="Regenerate cover letter with AI"
                >
                  {regenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  Regenerate
                </button>
              </div>
            </div>

            {totalCount > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={onPrev}
                  className="p-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous draft"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= totalCount - 1}
                  onClick={onNext}
                  className="inline-flex items-center gap-1 px-3 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Next draft
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ComposeModal() {
  const isComposeOpen = useUiStore((s) => s.isComposeOpen);
  const composeQueue = useUiStore((s) => s.composeQueue);
  const composeIndex = useUiStore((s) => s.composeIndex);
  const setComposeIndex = useUiStore((s) => s.setComposeIndex);
  const closeComposer = useUiStore((s) => s.closeComposer);

  if (!isComposeOpen || composeQueue.length === 0) return null;
  const activeDraft = composeQueue[composeIndex] || composeQueue[0];

  return (
    <ComposeEditor
      key={activeDraft._id}
      draft={activeDraft}
      totalCount={composeQueue.length}
      currentIndex={composeIndex}
      onPrev={() => setComposeIndex(composeIndex - 1)}
      onNext={() => setComposeIndex(composeIndex + 1)}
      onClose={closeComposer}
    />
  );
}
