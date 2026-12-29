import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button, Card, Chip, ThemeToggle } from '../components/ui';

export function Privacy() {
  return (
    <div className="min-h-dvh flex flex-col text-text">
      <header className="sticky top-0 z-30 cvp-glass border-x-0 border-t-0 rounded-none">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-lg font-bold font-display tracking-tight">
            CV-Pulse
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button as={Link} to="/" variant="secondary" size="sm" leftIcon={ArrowLeft}>
              Home
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2 border-b border-border pb-5">
          <Chip variant="accent">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Privacy Policy
          </Chip>
          <h1 className="text-3xl font-bold font-display text-text">
            How CV-Pulse handles your data
          </h1>
          <p className="text-sm text-muted">
            What we collect, why we collect it, and how you stay in control.
          </p>
        </div>

        <Card className="p-6 space-y-4 text-sm text-muted leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-text">
              1. Account &amp; Profile Information
            </h2>
            <p>
              When you sign in with Google, we store your name, email address,
              Google account ID, and profile photo, plus any target role,
              cities, education/CGPA, experience, and skills you enter. This is
              used solely to authenticate your session (via an httpOnly cookie)
              and personalize your CV score and cover letters.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-text">
              2. Uploaded CVs &amp; AI Processing
            </h2>
            <p>
              Uploaded PDF/DOCX CVs are stored privately so we can parse them,
              score them, and attach your chosen CV when you click Send. CV text
              and profile details are sent to our configured AI provider (Gemini
              or Groq) to extract structured sections, compute scores, and draft
              cover letters.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-text">
              3. Gmail Send Permission
            </h2>
            <p>
              If you connect Gmail in Settings, we request only the{' '}
              <code className="text-text font-mono">gmail.send</code> scope.
              Your refresh token is encrypted at rest with AES-256-GCM. We
              never read your inbox and never send an email unless you
              explicitly click Send.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-text">
              4. Activity Logs &amp; Anonymous Traffic
            </h2>
            <p>
              We log operational and security events (logins, failed logins, CV
              uploads, scores, emails sent/failed, and admin actions) for up to
              90 days, after which they are automatically deleted. Logs never
              contain CV text, cover letters, tokens, or passwords. For
              security events only (logins, failed logins, account suspensions,
              and email sends), we also record your IP address and coarse device
              information (device type, operating system, and browser — never
              the full User-Agent string or browser fingerprinting); IP
              addresses and device details on security logs are visible only to
              super admins and are automatically deleted after 30 days. Traffic
              analytics use anonymous daily counts (including aggregate device
              type, OS, and browser totals not linked to individual users) and
              never store IP addresses.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-text">
              5. Deleting Your Data
            </h2>
            <p>
              You can disconnect Gmail or permanently delete your account,
              uploaded CV files, score reports, application history, and
              personal log references anytime from{' '}
              <Link to="/settings" className="text-accent-text hover:underline">
                Settings
              </Link>
              .
            </p>
          </section>
        </Card>
      </main>
    </div>
  );
}
