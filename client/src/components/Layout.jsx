import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { listApplications } from '../api/applications';
import { listContacts } from '../api/contacts';
import { listResumes } from '../api/resumes';
import { useUiStore } from '../store/uiStore';
import { ComposeModal } from './ComposeModal';
import { Sidebar } from './Sidebar';
import { ToastContainer } from './Toast';
import { Topbar } from './Topbar';

export function Layout() {
  const setCounts = useUiStore((s) => s.setCounts);

  useEffect(() => {
    Promise.allSettled([
      listResumes(),
      listContacts(),
      listApplications(),
    ]).then(([resumesRes, contactsRes, appsRes]) => {
      const next = {};
      if (resumesRes.status === 'fulfilled') next.cvs = resumesRes.value.length;
      if (contactsRes.status === 'fulfilled') {
        next.directory = (contactsRes.value.contacts || []).length;
      }
      if (appsRes.status === 'fulfilled') {
        const apps = appsRes.value || [];
        next.drafts = apps.filter((a) => a.status === 'draft').length;
        next.sent = apps.filter((a) => a.status === 'sent').length;
      }
      setCounts(next);
    });
  }, [setCounts]);

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <Topbar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0 pr-0 sm:pr-4 pb-4">
          <div className="h-full bg-white dark:bg-slate-900 sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <ComposeModal />
      <ToastContainer />
    </div>
  );
}
