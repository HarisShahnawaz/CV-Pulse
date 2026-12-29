import { useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { listApplications } from '../api/applications';
import { listContacts } from '../api/contacts';
import { listResumes } from '../api/resumes';
import { useUiStore } from '../store/uiStore';
import { ComposeModal } from './ComposeModal';
import { FeedbackButton } from './FeedbackModal';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function Layout() {
  const setCounts = useUiStore((s) => s.setCounts);
  const { pathname } = useLocation();
  const outlet = useOutlet();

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
    <div className="min-h-dvh flex flex-col text-text">
      <Topbar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0">
          <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pb-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
      <MobileNav />
      <FeedbackButton />
      <ComposeModal />
    </div>
  );
}
