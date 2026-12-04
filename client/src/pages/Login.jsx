import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const oauthError = searchParams.get('error');

  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const errorMessage =
    error ||
    (oauthError === 'oauth_failed'
      ? 'Google sign-in was cancelled or failed. Please try again.'
      : null);

  function handleSignIn() {
    if (oauthError) {
      setSearchParams({}, { replace: true });
    }
    loginWithGoogle();
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              CV-Pulse
            </h1>
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Score your CV. Apply in one click.
            </p>
          </div>
        </div>

        <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
          Sign in to your workspace
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-7 leading-relaxed">
          Built for Pakistani freshers and experienced job seekers to evaluate
          CV readiness and apply cleanly from your own Gmail.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleSignIn}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 h-12 px-5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 font-medium text-sm shadow-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{isLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-7 pt-5 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            Sign-in only requests your basic Google profile and email. Gmail
            send permission is requested separately only when you choose to
            connect Gmail.
          </p>
        </div>
      </div>
    </div>
  );
}
