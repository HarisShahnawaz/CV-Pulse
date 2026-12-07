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
import {
  Button,
  Card,
  Chip,
  EmptyState,
  SkeletonRow,
} from '../components/ui';
import { cn } from '../lib/cn';
import { useUiStore } from '../store/uiStore';

const STATUS_META = {
  sent: { label: 'Sent', variant: 'success', icon: CheckCircle2 },
  failed: { label: 'Failed', variant: 'danger', icon: AlertCircle },
  sending: { label: 'Sending', variant: 'warning', icon: Clock },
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text">Sent &amp; Tracker</h1>
          <p className="text-sm text-muted mt-0.5">
            Track applications sent from your Gmail and retry any failed sends.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {['all', 'sent', 'failed'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterStatus(tab)}
              className={cn(
                'px-3.5 min-h-[36px] rounded-full text-xs font-medium capitalize border transition cursor-pointer',
                filterStatus === tab
                  ? 'bg-teal-500/15 border-teal-500/40 text-accent-text'
                  : 'bg-surface border-border text-muted hover:text-text'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Card>
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No applications yet"
          description="No applications yet. Open the HR Directory to draft and send your first email."
          action={
            <Link to="/directory">
              <Button variant="primary" leftIcon={Building2}>
                Open HR Directory
              </Button>
            </Link>
          }
        />
      ) : (
        <Card>
          {filtered.map((app) => {
            const isSelected = selectedId === app._id;
            const meta = STATUS_META[app.status] || STATUS_META.sent;
            const StatusIcon = meta.icon;

            return (
              <EmailRow
                key={app._id}
                selected={isSelected}
                onSelect={() => setSelectedId(isSelected ? null : app._id)}
                title={app.contactId?.companyName || 'Company'}
                badges={
                  <>
                    <Chip variant="teal">{app.role}</Chip>
                    <Chip variant={meta.variant}>
                      <StatusIcon className="w-3 h-3" aria-hidden="true" />
                      {meta.label}
                    </Chip>
                  </>
                }
                subtitle={app.subject}
                meta={formatDateTime(app.sentAt || app.createdAt)}
                actions={
                  app.status === 'failed' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={RotateCcw}
                      onClick={() => openComposer(app)}
                    >
                      Retry
                    </Button>
                  )
                }
              >
                {isSelected && (
                  <div className="py-2 space-y-3 text-xs text-muted">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="text-text">To:</strong>{' '}
                        <span className="font-mono">
                          {app.contactId?.hrEmail}
                        </span>
                      </span>
                      {app.resumeId && (
                        <Chip variant="neutral">
                          <FileText className="w-3 h-3 text-accent-text" />
                          {app.resumeId.filename}
                        </Chip>
                      )}
                    </div>

                    {app.gmailMessageId && (
                      <p className="text-[11px]">
                        Gmail Message ID:{' '}
                        <code className="bg-surface px-1.5 py-0.5 rounded border border-border text-text">
                          {app.gmailMessageId}
                        </code>
                      </p>
                    )}

                    {app.error && (
                      <div className="p-3 rounded-xl bg-danger/12 border border-danger/30 text-danger">
                        <strong>Failure reason:</strong> {app.error}
                      </div>
                    )}

                    <pre className="whitespace-pre-wrap font-sans text-xs text-text bg-surface border border-border rounded-xl p-4 leading-relaxed">
                      {app.coverLetter}
                    </pre>
                  </div>
                )}
              </EmailRow>
            );
          })}
        </Card>
      )}
    </div>
  );
}
