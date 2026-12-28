import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Skeleton } from './ui';

function AuthLoadingSkeleton() {
  return (
    <div className="min-h-dvh flex flex-col">
      <div className="h-16 px-6 border-b border-border flex items-center justify-between">
        <Skeleton className="w-32 h-7" />
        <Skeleton className="w-9 h-9 rounded-full" />
      </div>
      <div className="flex flex-1">
        <div className="hidden lg:block w-64 border-r border-border p-4 space-y-3">
          <Skeleton className="w-full h-10" />
          <Skeleton className="w-full h-10" />
          <Skeleton className="w-full h-10" />
          <Skeleton className="w-full h-10" />
        </div>
        <div className="flex-1 max-w-6xl mx-auto p-6 space-y-4">
          <Skeleton className="w-56 h-8" />
          <Skeleton className="w-80 max-w-full h-4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <Skeleton className="h-44" />
            <Skeleton className="h-44 md:col-span-2" />
          </div>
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
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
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
    return <Navigate to="/" replace />;
  }

  if (!user.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
