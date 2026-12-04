import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

function AuthLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-slate-950 flex flex-col">
      <div className="h-16 px-5 flex items-center justify-between">
        <div className="w-32 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="flex flex-1 px-4 pb-4 gap-4">
        <div className="hidden lg:block w-56 space-y-3 pt-2">
          <div className="w-32 h-11 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="w-full h-9 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="w-full h-9 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="w-full h-9 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-4">
          <div className="w-48 h-6 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="w-96 max-w-full h-4 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="w-72 max-w-full h-4 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  if (!isInitialized) {
    return <AuthLoadingSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  if (!isInitialized) {
    return <AuthLoadingSkeleton />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
