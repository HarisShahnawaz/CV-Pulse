import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  Shield,
  Trash2,
  Unlink,
} from 'lucide-react';
import { getApplicationStats } from '../api/applications';
import { fetchCurrentUser } from '../api/auth';
import { disconnectGmail, getGmailConnectUrl } from '../api/gmail';
import { deleteMyAccount } from '../api/users';
import {
  Button,
  Card,
  Chip,
  Input,
  ThemeToggle,
} from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

function getInitialFooterDefault() {
  try {
    const val = window.localStorage.getItem('cvp_footer_default');
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const addToast = useUiStore((s) => s.addToast);

  const [quota, setQuota] = useState(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [footerDefault, setFooterDefault] = useState(getInitialFooterDefault);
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

  function handleFooterDefaultToggle(checked) {
    setFooterDefault(checked);
    try {
      window.localStorage.setItem('cvp_footer_default', String(checked));
    } catch {
      // Ignore storage error
    }
  }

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
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-border pb-5">
        <h1 className="text-2xl font-bold text-text">Settings &amp; Privacy</h1>
        <p className="text-sm text-muted mt-0.5">
          Manage your Gmail sending permission, daily quota, preferences, and
          account data.
        </p>
      </div>

      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/12 border border-teal-500/25 text-accent-text flex items-center justify-center shrink-0">
              {gmailConnected ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Mail className="w-5 h-5 text-muted" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text">
                  Gmail Sending Permission
                </h2>
                <Chip variant={gmailConnected ? 'teal' : 'neutral'}>
                  {gmailConnected ? 'Connected' : 'Not connected'}
                </Chip>
              </div>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {gmailConnected
                  ? `Connected as ${user?.email}. Only the gmail.send scope is used so replies come straight to your inbox.`
                  : 'Connect your Gmail account with send-only permission (gmail.send). CV-Pulse never reads your inbox.'}
              </p>
            </div>
          </div>

          {gmailConnected ? (
            <Button
              variant="danger"
              size="sm"
              loading={disconnecting}
              leftIcon={Unlink}
              onClick={handleDisconnect}
              className="shrink-0"
            >
              Disconnect Gmail
            </Button>
          ) : (
            <Button
              as="a"
              href={getGmailConnectUrl()}
              variant="primary"
              size="sm"
              leftIcon={Mail}
              className="shrink-0"
            >
              Connect Gmail
            </Button>
          )}
        </div>

        {quota && (
          <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
            <span>Daily send quota (anti-spam protection)</span>
            <span className="font-semibold text-text tabular-nums">
              {quota.used} / {quota.limit} used today ({quota.remaining}{' '}
              remaining)
            </span>
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-text">Preferences</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-text">Appearance</p>
            <p className="text-xs text-muted">
              Switch between dark and light theme.
            </p>
          </div>
          <ThemeToggle />
        </div>
        <div className="pt-3 border-t border-border flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-text">
              Default &ldquo;Sent via CV-Pulse.&rdquo; footer
            </p>
            <p className="text-xs text-muted">
              Pre-checked in the composer when sending applications.
            </p>
          </div>
          <input
            type="checkbox"
            checked={footerDefault}
            onChange={(e) => handleFooterDefaultToggle(e.target.checked)}
            aria-label="Default Sent via CV-Pulse footer"
            className="w-4 h-4 rounded border-border text-teal-500 focus:ring-teal-400 cursor-pointer"
          />
        </div>
      </Card>

      <Card className="p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-accent-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text">
            Privacy &amp; Data Handling
          </h2>
        </div>
        <ul className="space-y-2 text-xs text-muted leading-relaxed list-disc list-inside">
          <li>
            <strong className="text-text">What we store:</strong> Your Google
            profile, career profile, uploaded CV files, parsed sections, score
            reports, and application records.
          </li>
          <li>
            <strong className="text-text">Gmail token security:</strong> Only
            the <code>gmail.send</code> scope is requested. Your refresh token
            is encrypted at rest with AES-256-GCM and revoked on disconnect.
          </li>
          <li>
            <strong className="text-text">AI processing:</strong> Text extracted
            from your CV and pasted job posts are sent to the configured AI
            provider (Gemini or Groq) for parsing, scoring, and cover letters.
          </li>
          <li>
            <strong className="text-text">Explicit send control:</strong> Every
            email requires your explicit Send click.
          </li>
        </ul>
      </Card>

      <Card className="p-5 sm:p-6 border-danger/35 space-y-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle
            className="w-5 h-5 text-danger shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-base font-semibold text-danger">
              Delete Account &amp; All Data
            </h2>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Permanently removes your account, uploaded CV files, score
              reports, drafts, sent history, and revokes any connected Gmail
              token.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleDeleteAccount}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="w-full sm:w-56">
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              aria-label="Type DELETE to confirm account deletion"
            />
          </div>
          <Button
            type="submit"
            variant="danger"
            loading={deleting}
            disabled={confirmText !== 'DELETE'}
            leftIcon={Trash2}
          >
            Delete my account and data
          </Button>
        </form>
      </Card>
    </div>
  );
}
