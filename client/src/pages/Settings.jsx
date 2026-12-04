import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  Shield,
  Trash2,
  Unlink,
} from 'lucide-react';
import { getApplicationStats } from '../api/applications';
import { fetchCurrentUser } from '../api/auth';
import { disconnectGmail, getGmailConnectUrl } from '../api/gmail';
import { deleteMyAccount } from '../api/users';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

export function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const addToast = useUiStore((s) => s.addToast);

  const [quota, setQuota] = useState(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getApplicationStats()
      .then((res) => {
        if (active) setQuota(res.quota);
      })
      .catch(() => {});

    const gmailStatus = searchParams.get('gmail');
    if (gmailStatus) {
      if (gmailStatus === 'connected') {
        fetchCurrentUser()
          .then((u) => {
            if (active) setUser(u);
          })
          .catch(() => {});
        addToast({
          type: 'success',
          message: 'Gmail connected for sending applications.',
        });
      } else if (gmailStatus === 'no_refresh_token') {
        addToast({
          type: 'error',
          message:
            'Google did not issue a refresh token. Please revoke CV-Pulse in your Google Account permissions and reconnect.',
        });
      } else {
        addToast({
          type: 'error',
          message: 'Gmail connection was cancelled or failed.',
        });
      }
      setSearchParams({}, { replace: true });
    }

    return () => {
      active = false;
    };
  }, [searchParams, setSearchParams, setUser, addToast]);

  async function handleDisconnect() {
    setDisconnecting(true);
    try {
      const updated = await disconnectGmail();
      setUser(updated);
      addToast({
        type: 'success',
        message: 'Gmail disconnected and stored token deleted.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to disconnect Gmail.',
      });
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    if (confirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteMyAccount();
      await logout();
      addToast({
        type: 'success',
        message: 'Account and all associated data deleted.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to delete account.',
      });
      setDeleting(false);
    }
  }

  const gmailConnected = Boolean(user?.gmail?.connected);

  return (
    <div className="p-6 sm:p-8 max-w-3xl space-y-6">
      <div className="border-b border-slate-100 pb-5">
        <h1 className="text-xl font-semibold text-slate-900">
          Settings &amp; Privacy
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your Gmail sending permission, daily quota, privacy details,
          and account data.
        </p>
      </div>

      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                gmailConnected
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {gmailConnected ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Mail className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Gmail Sending Permission
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {gmailConnected
                  ? `Connected as ${user?.email}. Only the gmail.send scope is used so replies come straight to your inbox.`
                  : 'Connect your Gmail account with send-only permission (gmail.send). CV-Pulse never reads your inbox or emails.'}
              </p>
            </div>
          </div>

          {gmailConnected ? (
            <button
              type="button"
              disabled={disconnecting}
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium shrink-0 cursor-pointer disabled:opacity-60"
            >
              {disconnecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Unlink className="w-3.5 h-3.5" />
              )}
              Disconnect Gmail
            </button>
          ) : (
            <a
              href={getGmailConnectUrl()}
              className="inline-flex items-center gap-1.5 px-5 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-xs shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              Connect Gmail
            </a>
          )}
        </div>

        {quota && (
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Daily send quota (anti-spam protection)</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {quota.used} / {quota.limit} used today ({quota.remaining}{' '}
              remaining)
            </span>
          </div>
        )}
      </section>

      <section className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Privacy &amp; Data Handling
          </h2>
        </div>
        <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
          <li>
            <strong>What we store:</strong> Your Google profile (name, email,
            avatar), career profile, uploaded CV files, parsed sections, score
            reports, and application draft/sent records.
          </li>
          <li>
            <strong>Gmail token security:</strong> If you connect Gmail, only
            the <code>gmail.send</code> scope is requested. Your refresh token is
            encrypted at rest using AES-256-GCM and revoked when you disconnect.
          </li>
          <li>
            <strong>AI processing:</strong> Text extracted from your uploaded CV
            and job posts you paste are sent to the configured AI provider
            (Gemini or Groq) to parse your CV, compute scores, and draft cover
            letters.
          </li>
          <li>
            <strong>Explicit send control:</strong> CV-Pulse never sends emails
            automatically or in the background; every email requires your
            explicit Send click.
          </li>
        </ul>
      </section>

      <section className="bg-white border border-rose-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-rose-900">
              Delete Account &amp; All Data
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Permanently removes your account, uploaded CV files, score
              reports, drafts, sent history, and revokes any connected Gmail
              token.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleDeleteAccount}
          className="flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder='Type "DELETE" to confirm'
            className="h-9 px-3 rounded-xl border border-rose-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30"
          />
          <button
            type="submit"
            disabled={confirmText !== 'DELETE' || deleting}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {deleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Delete my account and data
          </button>
        </form>
      </section>
    </div>
  );
}
