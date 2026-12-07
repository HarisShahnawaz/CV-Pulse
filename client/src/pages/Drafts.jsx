import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  FileEdit,
  FileText,
  Pencil,
  Save,
  Trash2,
} from 'lucide-react';
import {
  deleteApplication,
  listApplications,
  updateApplication,
} from '../api/applications';
import { EmailRow } from '../components/EmailRow';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  SkeletonRow,
  Textarea,
} from '../components/ui';
import { useUiStore } from '../store/uiStore';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
  });
}

export function Drafts() {
  const addToast = useUiStore((s) => s.addToast);
  const setCounts = useUiStore((s) => s.setCounts);
  const openComposer = useUiStore((s) => s.openComposer);

  const [drafts, setDrafts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [subject, setSubject] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    listApplications('draft')
      .then((list) => {
        if (!active) return;
        setDrafts(list);
        setCounts({ drafts: list.length });
        if (list[0]) {
          setSelectedId(list[0]._id);
          setSubject(list[0].subject || '');
          setCoverLetter(list[0].coverLetter || '');
        }
      })
      .catch((err) => {
        if (!active) return;
        addToast({
          type: 'error',
          message: err.friendlyMessage || 'Failed to load drafts.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast, setCounts]);

  function handleSelect(draft) {
    setSelectedId(draft._id);
    setSubject(draft.subject || '');
    setCoverLetter(draft.coverLetter || '');
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    try {
      const updated = await updateApplication(selectedId, {
        subject,
        coverLetter,
      });
      setDrafts((prev) =>
        prev.map((d) => (d._id === selectedId ? updated : d))
      );
      addToast({ type: 'success', message: 'Draft saved.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to save draft.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteApplication(id);
      const remaining = drafts.filter((d) => d._id !== id);
      setDrafts(remaining);
      setCounts({ drafts: remaining.length });
      if (selectedId === id) {
        const next = remaining[0] || null;
        setSelectedId(next?._id || null);
        setSubject(next?.subject || '');
        setCoverLetter(next?.coverLetter || '');
      }
      addToast({ type: 'success', message: 'Draft deleted.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to delete draft.',
      });
    }
  }

  const selectedDraft = drafts.find((d) => d._id === selectedId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text">Drafts</h1>
          <p className="text-sm text-muted mt-0.5">
            Review and edit your AI-drafted cover letters, or open them in the
            composer to send from your Gmail.
          </p>
        </div>
        <Link to="/directory">
          <Button variant="secondary" size="sm" leftIcon={Building2}>
            Browse HR Directory
          </Button>
        </Link>
      </div>

      {loading ? (
        <Card>
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={FileEdit}
          title="No drafts yet"
          description="Pick a company in the HR Directory and click Apply (or paste a job post) to start your first application draft."
          action={
            <Link to="/directory">
              <Button variant="primary" leftIcon={Building2}>
                Go to HR Directory
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <Card>
            {drafts.map((draft) => (
              <EmailRow
                key={draft._id}
                selected={draft._id === selectedId}
                onSelect={() => handleSelect(draft)}
                title={draft.contactId?.companyName || 'Company'}
                badges={
                  <>
                    <Chip variant="neutral">Draft</Chip>
                    <Chip variant="teal">{draft.role}</Chip>
                  </>
                }
                subtitle={draft.subject}
                meta={formatDate(draft.createdAt)}
                actions={
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={Pencil}
                      onClick={() => openComposer(draft)}
                    >
                      Open
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(draft._id)}
                      aria-label="Delete draft"
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                }
              />
            ))}
          </Card>

          {selectedDraft && (
            <Card className="p-5 sm:p-6">
              <form onSubmit={handleSave} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted border-b border-border pb-3">
                  <div>
                    <span className="font-semibold text-text">To:</span>{' '}
                    <span className="font-mono">
                      {selectedDraft.contactId?.hrEmail}
                    </span>{' '}
                    ({selectedDraft.contactId?.companyName})
                  </div>
                  {selectedDraft.resumeId && (
                    <Chip variant="neutral">
                      <FileText className="w-3.5 h-3.5 text-accent-text" />
                      {selectedDraft.resumeId.filename}
                    </Chip>
                  )}
                </div>

                <Input
                  label="Subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />

                <Textarea
                  label="Email Body"
                  rows={8}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                />

                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    leftIcon={Pencil}
                    onClick={() => openComposer(selectedDraft)}
                  >
                    Open in Composer
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={saving}
                    leftIcon={Save}
                  >
                    {saving ? 'Saving...' : 'Save Draft'}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
