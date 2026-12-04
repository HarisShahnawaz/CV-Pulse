import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ClipboardPaste,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  Loader2,
  MapPin,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { createDraft } from '../api/applications';
import {
  createContact,
  extractJobPost,
  importContactsCsv,
  listContacts,
  optOutContact,
} from '../api/contacts';
import { EmailRow } from '../components/EmailRow';
import { EmptyState } from '../components/EmptyState';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function safeHttpUrl(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Directory() {
  const user = useAuthStore((s) => s.user);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const addToast = useUiStore((s) => s.addToast);
  const setCounts = useUiStore((s) => s.setCounts);
  const openComposer = useUiStore((s) => s.openComposer);
  const currentDraftCount = useUiStore((s) => s.counts.drafts);

  const [contacts, setContacts] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ cities: [], roleTags: [] });
  const [cityFilter, setCityFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [localSearch, setLocalSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedId, setSelectedId] = useState(null);
  const [checkedIds, setCheckedIds] = useState([]);
  const [applyingId, setApplyingId] = useState(null);
  const [bulkApplying, setBulkApplying] = useState(false);

  const [modalMode, setModalMode] = useState(null); // 'add' | 'paste' | 'csv'

  // Add Contact form state
  const [addForm, setAddForm] = useState({
    companyName: '',
    city: '',
    hrEmail: '',
    sourceUrl: '',
    website: '',
    careersUrl: '',
    roleTags: '',
    notes: '',
  });
  const [savingContact, setSavingContact] = useState(false);

  // Paste Job Post state
  const [jobText, setJobText] = useState('');
  const [extractingJob, setExtractingJob] = useState(false);
  const [jobPreview, setJobPreview] = useState(null);
  const [jobSourceUrl, setJobSourceUrl] = useState('');
  const [savingJobDraft, setSavingJobDraft] = useState(false);

  // CSV Import state
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const effectiveSearch = (localSearch || searchQuery).trim();

  useEffect(() => {
    let active = true;
    const params = {};
    if (cityFilter) params.city = cityFilter;
    if (roleFilter) params.roleTag = roleFilter;
    if (effectiveSearch) params.q = effectiveSearch;

    listContacts(params)
      .then((data) => {
        if (!active) return;
        setContacts(data.contacts || []);
        setFilterOptions(data.filters || { cities: [], roleTags: [] });
        if (!cityFilter && !roleFilter && !effectiveSearch) {
          setCounts({ directory: (data.contacts || []).length });
        }
      })
      .catch((err) => {
        if (!active) return;
        addToast({
          type: 'error',
          message: err.friendlyMessage || 'Failed to load HR directory.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cityFilter, roleFilter, effectiveSearch, reloadTick, addToast, setCounts]);

  const activeRole = useMemo(
    () => user?.targetRole?.trim() || 'Software Engineer (Fresher)',
    [user?.targetRole]
  );

  function toggleCheck(id) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleApplyOne(contact) {
    const roleToUse = user?.targetRole?.trim() || contact.roleTags?.[0] || activeRole;
    setApplyingId(contact._id);
    try {
      const { application, existing } = await createDraft({
        contactId: contact._id,
        role: roleToUse,
      });
      if (!existing) {
        setCounts({ drafts: currentDraftCount + 1 });
      }
      openComposer(application);
      addToast({
        type: 'success',
        message: existing
          ? `Opened existing draft for ${contact.companyName}.`
          : `AI cover letter drafted for ${contact.companyName}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Could not start application draft.',
      });
    } finally {
      setApplyingId(null);
    }
  }

  async function handleBulkDrafts() {
    if (checkedIds.length === 0) return;
    setBulkApplying(true);
    let created = 0;
    let skipped = 0;
    const queue = [];

    for (const id of checkedIds) {
      const contact = contacts.find((c) => c._id === id);
      if (!contact) continue;
      const roleToUse = user?.targetRole?.trim() || contact.roleTags?.[0] || activeRole;
      try {
        const { application, existing } = await createDraft({
          contactId: id,
          role: roleToUse,
        });
        queue.push(application);
        if (!existing) created += 1;
        else skipped += 1;
      } catch {
        skipped += 1;
      }
    }

    setBulkApplying(false);
    setCheckedIds([]);
    if (queue.length > 0) {
      if (created > 0) {
        setCounts({ drafts: currentDraftCount + created });
      }
      openComposer(queue);
      addToast({
        type: 'success',
        message: `Ready to review ${queue.length} draft(s)${
          skipped ? ` (${skipped} skipped)` : ''
        }.`,
      });
    } else {
      addToast({
        type: 'info',
        message: 'No drafts created (ensure you have an uploaded CV and non-duplicate roles).',
      });
    }
  }

  async function handleOptOut(contact) {
    try {
      await optOutContact(contact._id, 'Marked opt-out from directory');
      setContacts((prev) => prev.filter((c) => c._id !== contact._id));
      if (selectedId === contact._id) setSelectedId(null);
      addToast({
        type: 'success',
        message: `${contact.companyName} opted out and removed from future emails.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to opt out contact.',
      });
    }
  }

  async function handleAddContactSubmit(e) {
    e.preventDefault();
    setSavingContact(true);
    try {
      const roleTags = addForm.roleTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await createContact({
        ...addForm,
        roleTags,
      });
      addToast({ type: 'success', message: 'Contact added to directory.' });
      setModalMode(null);
      setAddForm({
        companyName: '',
        city: '',
        hrEmail: '',
        sourceUrl: '',
        website: '',
        careersUrl: '',
        roleTags: '',
        notes: '',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to add contact.',
      });
    } finally {
      setSavingContact(false);
    }
  }

  async function handleExtractJob() {
    if (jobText.trim().length < 30) {
      addToast({
        type: 'error',
        message: 'Paste at least 30 characters of the job post.',
      });
      return;
    }
    setExtractingJob(true);
    try {
      const data = await extractJobPost(jobText);
      if (data.optedOut) {
        addToast({
          type: 'error',
          message: 'The email in this job post has opted out and cannot be contacted.',
        });
        return;
      }
      setJobPreview({
        ...data.extracted,
        existingContactId: data.existingContact?._id || null,
      });
      if (data.existingContact?.sourceUrl && !jobSourceUrl) {
        setJobSourceUrl(data.existingContact.sourceUrl);
      }
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to extract job details.',
      });
    } finally {
      setExtractingJob(false);
    }
  }

  async function handleCreateFromJobPost(e) {
    e.preventDefault();
    if (!jobPreview) return;
    setSavingJobDraft(true);
    try {
      let contactId = jobPreview.existingContactId;
      if (!contactId) {
        const created = await createContact({
          companyName: jobPreview.companyName,
          city: jobPreview.city || 'Pakistan',
          hrEmail: jobPreview.hrEmail,
          website: jobPreview.website || '',
          careersUrl: '',
          sourceUrl: jobSourceUrl,
          roleTags: jobPreview.role ? [jobPreview.role] : [],
          notes: jobPreview.summary || 'Extracted from pasted job post',
        });
        contactId = created._id;
      }

      const { application, existing } = await createDraft({
        contactId,
        role: jobPreview.role || activeRole,
      });
      if (!existing) {
        setCounts({ drafts: currentDraftCount + 1 });
      }
      openComposer(application);
      addToast({
        type: 'success',
        message: 'Contact saved and AI cover letter drafted.',
      });
      setModalMode(null);
      setJobText('');
      setJobPreview(null);
      setJobSourceUrl('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Could not save contact and start draft.',
      });
    } finally {
      setSavingJobDraft(false);
    }
  }

  async function handleCsvSubmit(e) {
    e.preventDefault();
    setImportingCsv(true);
    try {
      const res = await importContactsCsv(csvText);
      addToast({
        type: 'success',
        message: `Imported ${res.imported} contact(s), skipped ${res.skipped}.`,
      });
      setModalMode(null);
      setCsvText('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'CSV import failed.',
      });
    } finally {
      setImportingCsv(false);
    }
  }

  return (
    <div className="p-6 sm:p-8 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">HR Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search verified HR contacts with public source URLs, or paste a job
            post to start a draft.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalMode('paste')}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-xs cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste Job Post
          </button>
          <button
            type="button"
            onClick={() => setModalMode('add')}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Contact
          </button>
          <button
            type="button"
            onClick={() => setModalMode('csv')}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Filter by company, city, or keyword..."
          className="flex-1 min-w-[200px] h-9 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />

        <select
          aria-label="Filter by city"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        >
          <option value="">All cities</option>
          {filterOptions.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by role tag"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        >
          <option value="">All roles</option>
          {filterOptions.roleTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>

        {checkedIds.length > 0 && (
          <button
            type="button"
            disabled={bulkApplying}
            onClick={handleBulkDrafts}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#C2E7FF] hover:bg-[#b2dcfa] text-[#001D35] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {bulkApplying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            Create Drafts ({checkedIds.length})
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No HR contacts found"
          description="Try clearing your filters, add a company contact with its public source URL, or paste a job post to extract HR details."
        />
      ) : (
        <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
          {contacts.map((contact) => {
            const isSelected = selectedId === contact._id;
            const isChecked = checkedIds.includes(contact._id);
            const sourceHref = safeHttpUrl(contact.sourceUrl);
            const websiteHref = safeHttpUrl(contact.website);
            const careersHref = safeHttpUrl(contact.careersUrl);

            return (
              <EmailRow
                key={contact._id}
                selected={isSelected}
                checked={isChecked}
                onToggleCheck={() => toggleCheck(contact._id)}
                onSelect={() => setSelectedId(isSelected ? null : contact._id)}
                title={contact.companyName}
                badges={
                  <>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                      <MapPin className="w-3 h-3" />
                      {contact.city}
                    </span>
                    {contact.roleTags?.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700"
                      >
                        {tag}
                      </span>
                    ))}
                    {contact.roleTags?.length > 2 && (
                      <span className="text-[11px] text-slate-400">
                        +{contact.roleTags.length - 2}
                      </span>
                    )}
                    {contact.status === 'bounced' && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700">
                        Bounced
                      </span>
                    )}
                  </>
                }
                meta={
                  isSelected ? contact.hrEmail : maskEmail(contact.hrEmail)
                }
                actions={
                  <button
                    type="button"
                    disabled={
                      applyingId === contact._id || contact.status === 'bounced'
                    }
                    onClick={() => handleApplyOne(contact)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    {applyingId === contact._id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Send className="w-3 h-3" />
                    )}
                    Apply
                  </button>
                }
              >
                {isSelected && (
                  <div className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
                    <div className="space-y-1">
                      <p>
                        <span className="font-semibold text-slate-800">
                          HR Email:
                        </span>{' '}
                        <span className="font-mono">{contact.hrEmail}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        {sourceHref && (
                          <a
                            href={sourceHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                          >
                            Source URL <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {websiteHref && (
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:underline"
                          >
                            Website <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {careersHref && (
                          <a
                            href={careersHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:underline"
                          >
                            Careers Page <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {contact.notes && (
                        <p className="text-slate-500">{contact.notes}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOptOut(contact)}
                      className="inline-flex items-center gap-1 self-start px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                      Opt-out / Report
                    </button>
                  </div>
                )}
              </EmailRow>
            );
          })}
        </div>
      )}

      {modalMode === 'add' && (
        <ModalShell
          title="Add HR Contact"
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleAddContactSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company Name *
                </label>
                <input
                  required
                  value={addForm.companyName}
                  onChange={(e) =>
                    setAddForm({ ...addForm, companyName: e.target.value })
                  }
                  placeholder="e.g. Systems Limited"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  City *
                </label>
                <input
                  required
                  value={addForm.city}
                  onChange={(e) =>
                    setAddForm({ ...addForm, city: e.target.value })
                  }
                  placeholder="e.g. Lahore"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  HR Email *
                </label>
                <input
                  required
                  type="email"
                  value={addForm.hrEmail}
                  onChange={(e) =>
                    setAddForm({ ...addForm, hrEmail: e.target.value })
                  }
                  placeholder="careers@company.com"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Source URL * (where email was found)
                </label>
                <input
                  required
                  type="url"
                  value={addForm.sourceUrl}
                  onChange={(e) =>
                    setAddForm({ ...addForm, sourceUrl: e.target.value })
                  }
                  placeholder="https://company.com/careers"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Website
                </label>
                <input
                  type="url"
                  value={addForm.website}
                  onChange={(e) =>
                    setAddForm({ ...addForm, website: e.target.value })
                  }
                  placeholder="https://company.com"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Careers Page URL
                </label>
                <input
                  type="url"
                  value={addForm.careersUrl}
                  onChange={(e) =>
                    setAddForm({ ...addForm, careersUrl: e.target.value })
                  }
                  placeholder="https://company.com/jobs"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role Tags (comma-separated)
              </label>
              <input
                value={addForm.roleTags}
                onChange={(e) =>
                  setAddForm({ ...addForm, roleTags: e.target.value })
                }
                placeholder="MERN Stack Developer, QA Engineer"
                className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes
              </label>
              <input
                value={addForm.notes}
                onChange={(e) =>
                  setAddForm({ ...addForm, notes: e.target.value })
                }
                placeholder="Optional context about this contact"
                className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 h-9 rounded-full border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingContact}
                className="px-5 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                {savingContact ? 'Saving...' : 'Save Contact'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {modalMode === 'paste' && (
        <ModalShell
          title="Paste a Job Post"
          onClose={() => setModalMode(null)}
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Paste a LinkedIn, Rozee, or company job post. AI extracts the
              company, role, requirements, and any HR email written in the post
              (never guessed).
            </p>
            <textarea
              rows={6}
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Paste full job post text here..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="button"
              disabled={extractingJob}
              onClick={handleExtractJob}
              className="inline-flex items-center gap-2 px-4 h-9 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              {extractingJob ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {extractingJob ? 'Extracting...' : 'Extract Details'}
            </button>

            {jobPreview && (
              <form
                onSubmit={handleCreateFromJobPost}
                className="pt-4 border-t border-slate-200 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Company Name *
                    </label>
                    <input
                      required
                      value={jobPreview.companyName}
                      onChange={(e) =>
                        setJobPreview({
                          ...jobPreview,
                          companyName: e.target.value,
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Role *
                    </label>
                    <input
                      required
                      value={jobPreview.role}
                      onChange={(e) =>
                        setJobPreview({ ...jobPreview, role: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      HR Email *
                    </label>
                    <input
                      required
                      type="email"
                      value={jobPreview.hrEmail}
                      onChange={(e) =>
                        setJobPreview({
                          ...jobPreview,
                          hrEmail: e.target.value,
                        })
                      }
                      placeholder="Not found in post — enter if listed"
                      className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      City *
                    </label>
                    <input
                      required
                      value={jobPreview.city}
                      onChange={(e) =>
                        setJobPreview({ ...jobPreview, city: e.target.value })
                      }
                      placeholder="e.g. Lahore"
                      className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                {!jobPreview.existingContactId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Source URL * (link to the job post)
                    </label>
                    <input
                      required
                      type="url"
                      value={jobSourceUrl}
                      onChange={(e) => setJobSourceUrl(e.target.value)}
                      placeholder="https://www.linkedin.com/jobs/..."
                      className="w-full h-9 px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                )}

                {jobPreview.requirements?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">
                      Extracted Requirements
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {jobPreview.requirements.map((req) => (
                        <span
                          key={req}
                          className="px-2 py-0.5 rounded-full text-[11px] bg-blue-50 text-blue-700"
                        >
                          {req}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingJobDraft}
                    className="px-5 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    {savingJobDraft
                      ? 'Creating Draft...'
                      : 'Save Contact & Start Draft'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </ModalShell>
      )}

      {modalMode === 'csv' && (
        <ModalShell
          title="Import Contacts (CSV)"
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleCsvSubmit} className="space-y-4">
            <p className="text-xs text-slate-500">
              Required columns:{' '}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags
              </code>{' '}
              (separate multiple <code>roleTags</code> with <code>;</code>).
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then(setCsvText);
              }}
              className="block w-full text-xs text-slate-600"
            />
            <textarea
              rows={6}
              required
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags"
              className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 h-9 rounded-full border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={importingCsv}
                className="px-5 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                {importingCsv ? 'Importing...' : 'Import CSV'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
