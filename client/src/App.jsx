import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api/axios';
import { Layout } from './components/Layout';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute';
import { Skeleton } from './components/ui';

const Landing = lazy(() =>
  import('./pages/Landing').then((m) => ({ default: m.Landing }))
);
const Privacy = lazy(() =>
  import('./pages/Privacy').then((m) => ({ default: m.Privacy }))
);
const Admin = lazy(() =>
  import('./pages/Admin').then((m) => ({ default: m.Admin }))
);
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const Profile = lazy(() =>
  import('./pages/Profile').then((m) => ({ default: m.Profile }))
);
const MyCVs = lazy(() =>
  import('./pages/MyCVs').then((m) => ({ default: m.MyCVs }))
);
const Directory = lazy(() =>
  import('./pages/Directory').then((m) => ({ default: m.Directory }))
);
const Drafts = lazy(() =>
  import('./pages/Drafts').then((m) => ({ default: m.Drafts }))
);
const Sent = lazy(() =>
  import('./pages/Sent').then((m) => ({ default: m.Sent }))
);
const Settings = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.Settings }))
);
const NotFound = lazy(() =>
  import('./pages/NotFound').then((m) => ({ default: m.NotFound }))
);

function PageFallback() {
  return (
    <div className="max-w-6xl mx-auto p-6 space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <Skeleton className="h-44" />
        <Skeleton className="h-44 md:col-span-2" />
      </div>
    </div>
  );
}

function LoginRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/${search}`} replace />;
}

function PageviewTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    let isNewDailyVisitor = false;
    try {
      if (window.localStorage.getItem('cvp_visit_day') !== today) {
        window.localStorage.setItem('cvp_visit_day', today);
        isNewDailyVisitor = true;
      }
    } catch {
      // ignore storage errors
    }

    api.post('/analytics/pageview', { isNewDailyVisitor }).catch(() => {});
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <PageviewTracker />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/login" element={<LoginRedirect />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/cvs" element={<MyCVs />} />
              <Route path="/directory" element={<Directory />} />
              <Route path="/drafts" element={<Drafts />} />
              <Route path="/sent" element={<Sent />} />
              <Route path="/settings" element={<Settings />} />
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<Admin />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
//comment