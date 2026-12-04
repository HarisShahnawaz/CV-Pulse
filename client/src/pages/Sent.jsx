import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  RotateCcw,
  Send,
} from 'lucide-react';
import { listApplications } from '../api/applications';
import { EmailRow } from '../components/EmailRow';
import { EmptyState } from '../components/EmptyState';
import { useUiStore } from '../store/uiStore';

const STATUS_BADGE = {
  sent: {
    label: 'Sent',
    style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Failed',
    style: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: AlertCircle,
  },
  sending: {
    label: 'Sending',
    style: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
};

function formatDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function Sent() {
  const addToast = useUiStore((s) => s.addToast);
  const openComposer = useUiStore((s) => s.openComposer);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setCounts = useUiStore((s) => s.setCounts);

  const [items, setItems] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listApplications()
      .then((list) => {
        if (!active) return;
        const tracked = list.filter((a) => a.status !== 'draft');
        setItems(tracked);
        setCounts({
          sent: tracked.filter((a) => a.status === 'sent').length,
        });
      })
      .catch((err) => {
        if (!active) return;
        addToast({
          type: 'error',
          message: err.friendlyMessage || 'Failed to load sent applications.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast, setCounts]);

  const query = searchQuery.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (filterStatus !== 'all' && item.status !== filterStatus) return false;
    if (!query) return true;
    return (
      item.contactId?.companyName?.toLowerCase().includes(query) ||
      item.role?.toLowerCase().includes(query) ||
      item.contactId?.hrEmail?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Sent &amp; Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track applications sent from your Gmail and retry any failed sends.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {['all', 'sent', 'failed'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterStatus(tab)}
              className={`px-3.5 h-8 rounded-full text-xs font-medium capitalize transition cursor-pointer ${
                filterStatus === tab
                  ? 'bg-[#D3E3FD] text-[#041E49]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No sent applications yet"
          description="Pick a company in the HR Directory, review the AI cover letter in the composer, and click Send from your Gmail."
          action={
            <Link
              to="/directory"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
            >
              <Building2 className="w-4 h-4" />
              Browse HR Directory
            </Link>
          }
        />
      ) : (
        <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
          {filtered.map((app) => {
            const isSelected = selectedId === app._id;
            const badge = STATUS_BADGE[app.status] || STATUS_BADGE.sent;
            const BadgeIcon = badge.icon;

            return (
              <EmailRow
                key={app._id}
                selected={isSelected}
                onSelect={() => setSelectedId(isSelected ? null : app._id)}
                title={app.contactId?.companyName || 'Company'}
                badges={
                  <>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700">
                      {app.role}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.style}`}
                    >
                      <BadgeIcon className="w-3 h-3" />
                      {badge.label}
                    </span>
                  </>
                }
                subtitle={app.subject}
                meta={formatDateTime(app.sentAt || app.createdAt)}
                actions={
                  app.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => openComposer(app)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Retry
                    </button>
                  )
                }
              >
                {isSelected && (
                  <div className="py-2 space-y-2.5 text-xs text-slate-600">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="text-slate-800">To:</strong>{' '}
                        {app.contactId?.hrEmail}
                      </span>
                      {app.resumeId && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                          <FileText className="w-3 h-3 text-blue-600" />
                          {app.resumeId.filename}
                        </span>
                      )}
                    </div>

                    {app.gmailMessageId && (
                      <p className="text-[11px] text-slate-500">
                        Gmail Message ID:{' '}
                        <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                          {app.gmailMessageId}
                        </code>
                      </p>
                    )}

                    {app.error && (
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                        <strong>Failure reason:</strong> {app.error}
                      </div>
                    )}

                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-white border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
                      {app.coverLetter}
                    </pre>
                  </div>
                )}
              </EmailRow>
            );
          })}
        </div>
      )}
    </div>
  );
}
