import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  MapPin,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { createDraft } from '../api/applications';
import {
  createContact,
  extractJobPost,
  importContactsCsv,
  listContacts,
  reportContact,
} from '../api/contacts';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Modal,
  Select,
  SkeletonRow,
  Textarea,
} from '../components/ui';
import { cn } from '../lib/cn';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

const PAGE_SIZE = 15;

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return email;
  return `${local.slice(0, 2)}***@${domain}`;
}

function safeHttpUrl(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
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
  const [pageState, setPageState] = useState({ key: '', page: 1 });
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [copiedId, setCopiedId] = useState(null);
  const [checkedIds, setCheckedIds] = useState([]);
  const [applyingId, setApplyingId] = useState(null);
  const [bulkApplying, setBulkApplying] = useState(false);

  const [modalMode, setModalMode] = useState(null); // 'add' | 'paste' | 'csv'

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

  const [jobText, setJobText] = useState('');
  const [extractingJob, setExtractingJob] = useState(false);
  const [jobPreview, setJobPreview] = useState(null);
  const [jobSourceUrl, setJobSourceUrl] = useState('');
  const [savingJobDraft, setSavingJobDraft] = useState(false);

  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const effectiveSearch = (localSearch || searchQuery).trim();
  const filterKey = `${cityFilter}|${roleFilter}|${effectiveSearch}`;
  const page = pageState.key === filterKey ? pageState.page : 1;

  useEffect(() => {
    let active = true;
    const params = { page, limit: PAGE_SIZE };
    if (cityFilter) params.city = cityFilter;
    if (roleFilter) params.roleTag = roleFilter;
    if (effectiveSearch) params.q = effectiveSearch;

    listContacts(params)
      .then((data) => {
        if (!active) return;
        setContacts(data.contacts || []);
        setFilterOptions(data.filters || { cities: [], roleTags: [] });
        setPagination({
          total: data.total ?? (data.contacts || []).length,
          totalPages: data.totalPages ?? 1,
        });
        if (!cityFilter && !roleFilter && !effectiveSearch) {
          setCounts({ directory: data.total ?? (data.contacts || []).length });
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
  }, [cityFilter, roleFilter, effectiveSearch, page, reloadTick, addToast, setCounts]);

  const activeRole = useMemo(
    () => user?.targetRole?.trim() || 'Software Engineer (Fresher)',
    [user?.targetRole]
  );

  function toggleCheck(id) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleCopyEmail(contact) {
    try {
      await navigator.clipboard.writeText(contact.hrEmail);
      setCopiedId(contact._id);
      addToast({ type: 'success', message: `Copied ${contact.hrEmail}` });
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      addToast({ type: 'error', message: 'Could not copy email.' });
    }
  }

  async function handleApplyOne(contact) {
    const roleToUse =
      user?.targetRole?.trim() || contact.roleTags?.[0] || activeRole;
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
      const roleToUse =
        user?.targetRole?.trim() || contact.roleTags?.[0] || activeRole;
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
        message: `Ready to review ${queue.length} draft(s)${skipped ? ` (${skipped} skipped)` : ''
          }.`,
      });
    } else {
      addToast({
        type: 'info',
        message:
          'No drafts created (ensure you have an uploaded CV and non-duplicate roles).',
      });
    }
  }

  async function handleOptOut(contact) {
    try {
      await reportContact(contact._id, 'Reported from directory');
      setContacts((prev) => prev.filter((c) => c._id !== contact._id));
      addToast({
        type: 'success',
        message: `${contact.companyName} hidden from your directory and reported to admin.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to report contact.',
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
      const created = await createContact({ ...addForm, roleTags });
      addToast({
        type: 'success',
        message:
          created?.status === 'pending'
            ? 'Contact submitted for admin approval.'
            : 'Contact added to directory.',
      });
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
          message:
            'The email in this job post has opted out and cannot be contacted.',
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
        if (created.status === 'pending') {
          addToast({
            type: 'info',
            message: 'Contact submitted for admin approval before emailing.',
          });
          setModalMode(null);
          setJobText('');
          setJobPreview(null);
          setJobSourceUrl('');
          setReloadTick((t) => t + 1);
          return;
        }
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

  const visibleContacts = contacts;

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text">HR Directory</h1>
          <p className="text-sm text-muted mt-0.5">
            Search verified HR contacts with public source URLs, or paste a job
            post to start a draft.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={ClipboardPaste}
            onClick={() => setModalMode('paste')}
          >
            Paste Job Post
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={Plus}
            onClick={() => setModalMode('add')}
          >
            Add Contact
          </Button>
          {user?.isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={FileSpreadsheet}
              onClick={() => setModalMode('csv')}
            >
              Import CSV
            </Button>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <Input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter by company, city, or keyword..."
              aria-label="Filter contacts"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            >
              <option value="">All cities</option>
              {filterOptions.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by role tag"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">All roles</option>
              {filterOptions.roleTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {filterOptions.cities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCityFilter('')}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer',
                cityFilter === ''
                  ? 'bg-accent-soft border-accent/40 text-accent-text'
                  : 'bg-surface-2 border-border text-muted hover:text-text'
              )}
            >
              All
            </button>
            {filterOptions.cities.slice(0, 6).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(cityFilter === c ? '' : c)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer',
                  cityFilter === c
                    ? 'bg-accent-soft border-accent/40 text-accent-text'
                    : 'bg-surface-2 border-border text-muted hover:text-text'
                )}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {checkedIds.length > 0 && (
          <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
            <span className="text-xs text-muted">
              {checkedIds.length} contact(s) selected
            </span>
            <Button
              variant="primary"
              size="sm"
              loading={bulkApplying}
              leftIcon={Send}
              onClick={handleBulkDrafts}
            >
              Create Drafts ({checkedIds.length})
            </Button>
          </div>
        )}
      </Card>

      {loading ? (
        <Card>
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No HR contacts found"
          description="Try clearing your filters, add a company contact with its public source URL, or paste a job post to extract HR details."
        />
      ) : (
        <div className="space-y-3">
          {visibleContacts.map((contact) => {
            const isChecked = checkedIds.includes(contact._id);
            const sourceHref = safeHttpUrl(contact.sourceUrl);
            const isCopied = copiedId === contact._id;

            return (
              <Card key={contact._id} hoverable className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex items-center justify-center min-w-8 min-h-8 pt-0.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={contact.status !== 'active'}
                        onChange={() => toggleCheck(contact._id)}
                        aria-label={`Select ${contact.companyName}`}
                        className="w-4 h-4 rounded border-border accent-accent focus:ring-accent cursor-pointer disabled:opacity-40"
                      />
                    </div>

                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-text">
                          {contact.companyName}
                        </h2>
                        <Chip variant="neutral">
                          <MapPin className="w-3 h-3" />
                          {contact.city}
                        </Chip>
                        {contact.status === 'pending' && (
                          <Chip variant="warning">Pending</Chip>
                        )}
                        {contact.status === 'bounced' && (
                          <Chip variant="danger">Bounced</Chip>
                        )}
                      </div>

                      {contact.roleTags?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {contact.roleTags.slice(0, 3).map((tag) => (
                            <Chip key={tag} variant="accent">
                              {tag}
                            </Chip>
                          ))}
                          {contact.roleTags.length > 3 && (
                            <span className="text-xs text-muted self-center">
                              +{contact.roleTags.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(contact)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 border border-border font-mono text-xs text-text hover:border-accent/40 cursor-pointer max-w-full"
                          title={`Click to copy ${contact.hrEmail}`}
                        >
                          <span className="truncate">{maskEmail(contact.hrEmail)}</span>
                          {isCopied ? (
                            <Check className="w-3 h-3 text-success" />
                          ) : (
                            <Copy className="w-3 h-3 text-muted" />
                          )}
                        </button>

                        {sourceHref && (
                          <a
                            href={sourceHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-accent-text hover:underline"
                          >
                            Source <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOptOut(contact)}
                      title="Report & hide contact"
                      aria-label={`Report ${contact.companyName}`}
                      className="text-muted hover:text-danger"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={applyingId === contact._id}
                      disabled={contact.status !== 'active'}
                      leftIcon={Send}
                      onClick={() => handleApplyOne(contact)}
                    >
                      {contact.status === 'pending' ? 'Pending' : 'Apply'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-muted">
                Page {page} of {pagination.totalPages} ({pagination.total} contacts)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() =>
                    setPageState({ key: filterKey, page: Math.max(1, page - 1) })
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPageState({
                      key: filterKey,
                      page: Math.min(pagination.totalPages, page + 1),
                    })
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalMode === 'add'}
        onClose={() => setModalMode(null)}
        title="Add HR Contact"
      >
        <form onSubmit={handleAddContactSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Company Name *"
              required
              value={addForm.companyName}
              onChange={(e) =>
                setAddForm({ ...addForm, companyName: e.target.value })
              }
              placeholder="e.g. Systems Limited"
            />
            <Input
              label="City *"
              required
              value={addForm.city}
              onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
              placeholder="e.g. Lahore"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="HR Email *"
              required
              type="email"
              value={addForm.hrEmail}
              onChange={(e) =>
                setAddForm({ ...addForm, hrEmail: e.target.value })
              }
              placeholder="careers@company.com"
            />
            <Input
              label="Source URL *"
              required
              type="url"
              value={addForm.sourceUrl}
              onChange={(e) =>
                setAddForm({ ...addForm, sourceUrl: e.target.value })
              }
              placeholder="https://company.com/careers"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Website"
              type="url"
              value={addForm.website}
              onChange={(e) =>
                setAddForm({ ...addForm, website: e.target.value })
              }
              placeholder="https://company.com"
            />
            <Input
              label="Careers Page URL"
              type="url"
              value={addForm.careersUrl}
              onChange={(e) =>
                setAddForm({ ...addForm, careersUrl: e.target.value })
              }
              placeholder="https://company.com/jobs"
            />
          </div>
          <Input
            label="Role Tags (comma-separated)"
            value={addForm.roleTags}
            onChange={(e) =>
              setAddForm({ ...addForm, roleTags: e.target.value })
            }
            placeholder="MERN Stack Developer, QA Engineer"
          />
          <Input
            label="Notes"
            value={addForm.notes}
            onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
            placeholder="Optional context about this contact"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingContact}>
              Save Contact
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'paste'}
        onClose={() => setModalMode(null)}
        title="Paste a Job Post"
      >
        <div className="space-y-4">
          <p className="text-xs text-muted leading-relaxed">
            Paste a LinkedIn, Rozee, or company job post. AI extracts the
            company, role, requirements, and any HR email written in the post
            (never guessed).
          </p>
          <Textarea
            rows={5}
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder="Paste full job post text here..."
          />
          <Button
            variant="secondary"
            loading={extractingJob}
            leftIcon={Sparkles}
            onClick={handleExtractJob}
          >
            {extractingJob ? 'Extracting...' : 'Extract Details'}
          </Button>

          {jobPreview && (
            <form
              onSubmit={handleCreateFromJobPost}
              className="pt-4 border-t border-border space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Company Name *"
                  required
                  value={jobPreview.companyName}
                  onChange={(e) =>
                    setJobPreview({ ...jobPreview, companyName: e.target.value })
                  }
                />
                <Input
                  label="Role *"
                  required
                  value={jobPreview.role}
                  onChange={(e) =>
                    setJobPreview({ ...jobPreview, role: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="HR Email *"
                  required
                  type="email"
                  value={jobPreview.hrEmail}
                  onChange={(e) =>
                    setJobPreview({ ...jobPreview, hrEmail: e.target.value })
                  }
                  placeholder="Enter if not listed in post"
                />
                <Input
                  label="City *"
                  required
                  value={jobPreview.city}
                  onChange={(e) =>
                    setJobPreview({ ...jobPreview, city: e.target.value })
                  }
                />
              </div>
              {!jobPreview.existingContactId && (
                <Input
                  label="Source URL * (link to the job post)"
                  required
                  type="url"
                  value={jobSourceUrl}
                  onChange={(e) => setJobSourceUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/jobs/..."
                />
              )}
              {jobPreview.requirements?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {jobPreview.requirements.map((req) => (
                    <Chip key={req} variant="accent">
                      {req}
                    </Chip>
                  ))}
                </div>
              )}
              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={savingJobDraft}>
                  Save Contact &amp; Start Draft
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      <Modal
        open={modalMode === 'csv'}
        onClose={() => setModalMode(null)}
        title="Import Contacts (CSV)"
      >
        <form onSubmit={handleCsvSubmit} className="space-y-4">
          <p className="text-xs text-muted">
            Required columns:{' '}
            <code className="bg-surface-2 px-1.5 py-0.5 rounded">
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
            className="block w-full text-xs text-muted"
          />
          <Textarea
            rows={5}
            required
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags"
            className="font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={importingCsv}>
              Import CSV
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
