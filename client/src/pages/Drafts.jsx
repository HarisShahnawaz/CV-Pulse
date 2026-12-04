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
import { EmptyState } from '../components/EmptyState';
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
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Drafts</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review and edit your AI-drafted cover letters, or open them in the
            composer to send from your Gmail.
          </p>
        </div>
        <Link
          to="/directory"
          className="inline-flex items-center gap-2 px-4 h-9 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 self-start"
        >
          <Building2 className="w-3.5 h-3.5" />
          Browse HR Directory
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={FileEdit}
          title="No drafts yet"
          description="Pick a company in the HR Directory and click Apply (or paste a job post) to start your first application draft."
          action={
            <Link
              to="/directory"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
            >
              <Building2 className="w-4 h-4" />
              Go to HR Directory
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
            {drafts.map((draft) => (
              <EmailRow
                key={draft._id}
                selected={draft._id === selectedId}
                onSelect={() => handleSelect(draft)}
                title={draft.contactId?.companyName || 'Company'}
                badges={
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700">
                    {draft.role}
                  </span>
                }
                subtitle={draft.subject}
                meta={formatDate(draft.createdAt)}
                actions={
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openComposer(draft)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Compose
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(draft._id)}
                      className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="Delete draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>

          {selectedDraft && (
            <form
              onSubmit={handleSave}
              className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-200/70 pb-3">
                <div>
                  <span className="font-semibold text-slate-800">To:</span>{' '}
                  {selectedDraft.contactId?.hrEmail} (
                  {selectedDraft.contactId?.companyName})
                </div>
                {selectedDraft.resumeId && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 font-medium">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    {selectedDraft.resumeId.filename}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subject
                </label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Body
                </label>
                <textarea
                  rows={8}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm leading-relaxed"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
