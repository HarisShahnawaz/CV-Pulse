import { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminOptOutContact,
  approveContact,
  approveContactsBulk,
  deleteAdminContact,
  dismissContactReports,
  listAdminContacts,
  rejectContact,
  updateAdminContact,
} from '../api/admin';
import { importContactsCsv } from '../api/contacts';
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
import { useUiStore } from '../store/uiStore';

const STATUS_VARIANT = {
  pending: 'warning',
  active: 'success',
  bounced: 'danger',
  opted_out: 'neutral',
};

const CHECK_VARIANT = {
  found: 'success',
  'not found': 'warning',
  'dead domain': 'danger',
};

function safeHttpUrl(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}

export function Admin() {
  const addToast = useUiStore((s) => s.addToast);

  const [tab, setTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    companyName: '',
    city: '',
    hrEmail: '',
    sourceUrl: '',
    website: '',
    careersUrl: '',
    roleTags: '',
    notes: '',
    status: 'active',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    listAdminContacts({ tab, q: search.trim() })
      .then((list) => {
        if (active) {
          setContacts(list);
          setSelectedIds([]);
        }
      })
      .catch((err) => {
        if (active) {
          addToast({
            type: 'error',
            message: err.friendlyMessage || 'Failed to load admin contacts.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, search, reloadTick, addToast]);

  function toggleSelected(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllPending() {
    if (selectedIds.length === contacts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(contacts.map((c) => c._id));
    }
  }

  async function handleBulkApprove() {
    if (selectedIds.length === 0) return;
    setBulkApproving(true);
    try {
      const res = await approveContactsBulk(selectedIds);
      addToast({
        type: 'success',
        message: `Approved ${res.approved} contact(s).`,
      });
      setSelectedIds([]);
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to bulk approve contacts.',
      });
    } finally {
      setBulkApproving(false);
    }
  }

  async function handleApprove(contact) {
    setBusyId(contact._id);
    try {
      await approveContact(contact._id);
      addToast({ type: 'success', message: `${contact.companyName} approved.` });
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to approve contact.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(contact) {
    setBusyId(contact._id);
    try {
      await rejectContact(contact._id);
      addToast({ type: 'success', message: `${contact.companyName} rejected.` });
      setContacts((prev) => prev.filter((c) => c._id !== contact._id));
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to reject contact.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleOptOut(contact) {
    setBusyId(contact._id);
    try {
      await adminOptOutContact(contact._id, 'Opted out by admin');
      addToast({
        type: 'success',
        message: `${contact.companyName} opted out for everyone.`,
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to opt out contact.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDismissReports(contact) {
    setBusyId(contact._id);
    try {
      await dismissContactReports(contact._id);
      addToast({
        type: 'success',
        message: `Reports dismissed for ${contact.companyName}.`,
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to dismiss reports.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(contact) {
    setBusyId(contact._id);
    try {
      await deleteAdminContact(contact._id);
      addToast({ type: 'success', message: `${contact.companyName} deleted.` });
      setContacts((prev) => prev.filter((c) => c._id !== contact._id));
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to delete contact.',
      });
    } finally {
      setBusyId(null);
    }
  }

  function openEditModal(contact) {
    setEditTarget(contact);
    setEditForm({
      companyName: contact.companyName || '',
      city: contact.city || '',
      hrEmail: contact.hrEmail || '',
      sourceUrl: contact.sourceUrl || '',
      website: contact.website || '',
      careersUrl: contact.careersUrl || '',
      roleTags: (contact.roleTags || []).join(', '),
      notes: contact.notes || '',
      status: contact.status || 'active',
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const roleTags = editForm.roleTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const updated = await updateAdminContact(editTarget._id, {
        ...editForm,
        roleTags,
      });
      setContacts((prev) =>
        prev.map((c) => (c._id === updated._id ? { ...c, ...updated } : c))
      );
      addToast({ type: 'success', message: 'Contact updated.' });
      setEditTarget(null);
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to update contact.',
      });
    } finally {
      setSavingEdit(false);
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
      setCsvOpen(false);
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-accent-text" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-text">Admin Moderation</h1>
          </div>
          <p className="text-sm text-muted mt-0.5">
            Review pending contacts, handle user reports, manage all contacts, and import CSVs.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={FileSpreadsheet}
          onClick={() => setCsvOpen(true)}
        >
          Import CSV
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'pending', label: 'Pending' },
            { id: 'reported', label: 'Reported' },
            { id: 'all', label: 'All Contacts' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-medium border transition cursor-pointer',
                tab === item.id
                  ? 'bg-accent-soft border-accent/40 text-accent-text'
                  : 'bg-surface border-border text-muted hover:text-text'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, city, email..."
            aria-label="Search admin contacts"
          />
        </div>
      </div>

      {tab === 'pending' && contacts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-text cursor-pointer">
            <input
              type="checkbox"
              checked={contacts.length > 0 && selectedIds.length === contacts.length}
              onChange={toggleSelectAllPending}
              className="w-4 h-4 rounded border-border accent-accent focus:ring-accent cursor-pointer"
            />
            Select all ({contacts.length})
          </label>
          <Button
            variant="primary"
            size="sm"
            loading={bulkApproving}
            disabled={selectedIds.length === 0}
            leftIcon={Check}
            onClick={handleBulkApprove}
          >
            Approve Selected ({selectedIds.length})
          </Button>
        </div>
      )}

      {loading ? (
        <Card className="divide-y divide-border">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={`No ${tab === 'all' ? '' : `${tab} `}contacts found`}
          description={
            tab === 'pending'
              ? 'All submitted contacts have been reviewed.'
              : tab === 'reported'
                ? 'No contacts currently have unresolved reports.'
                : 'Try adjusting your search or import contacts via CSV.'
          }
        />
      ) : (
        <div className="space-y-3">
          {contacts.map((contact) => {
            const sourceHref = safeHttpUrl(contact.sourceUrl);
            const isBusy = busyId === contact._id;

            return (
              <Card key={contact._id} className="p-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {tab === 'pending' && (
                      <div className="flex items-center justify-center min-w-8 min-h-8 pt-0.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(contact._id)}
                          onChange={() => toggleSelected(contact._id)}
                          aria-label={`Select ${contact.companyName}`}
                          className="w-4 h-4 rounded border-border accent-accent focus:ring-accent cursor-pointer"
                        />
                      </div>
                    )}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-text">
                          {contact.companyName}
                        </h2>
                        <Chip variant="neutral">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          {contact.city}
                        </Chip>
                        <Chip variant={STATUS_VARIANT[contact.status] || 'neutral'}>
                          {contact.status}
                        </Chip>
                        {contact.checkResult && (
                          <Chip variant={CHECK_VARIANT[contact.checkResult] || 'neutral'}>
                            {contact.checkResult}
                          </Chip>
                        )}
                        {contact.reports?.length > 0 && (
                          <Chip variant="warning">
                            <Flag className="w-3 h-3" aria-hidden="true" />
                            {contact.reports.length} report{contact.reports.length > 1 ? 's' : ''}
                          </Chip>
                        )}
                      </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span className="font-mono text-text">{contact.hrEmail}</span>
                      {sourceHref && (
                        <a
                          href={sourceHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent-text hover:underline"
                        >
                          Source <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      {contact.addedBy && (
                        <span>
                          Added by:{' '}
                          <strong className="text-text font-medium">
                            {contact.addedBy.name || contact.addedBy.email}
                          </strong>{' '}
                          ({contact.addedBy.email})
                        </span>
                      )}
                    </div>

                    {tab === 'reported' && contact.reports?.length > 0 && (
                      <ul className="mt-2 space-y-1 rounded-xl bg-surface-2 border border-border p-3 text-xs">
                        {contact.reports.map((rep, idx) => (
                          <li key={idx} className="text-muted">
                            <span className="text-text font-medium">
                              {rep.userId?.email || 'User'}:
                            </span>{' '}
                            {rep.reason || 'Reported from directory'}
                          </li>
                        ))}
                      </ul>
                    )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {tab === 'pending' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={isBusy}
                          leftIcon={Check}
                          onClick={() => handleApprove(contact)}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={isBusy}
                          leftIcon={X}
                          onClick={() => handleReject(contact)}
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {tab === 'reported' && (
                      <>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={isBusy}
                          leftIcon={Ban}
                          onClick={() => handleOptOut(contact)}
                        >
                          Opt out for everyone
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => handleDismissReports(contact)}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}

                    {tab === 'all' && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={Pencil}
                          onClick={() => openEditModal(contact)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={isBusy}
                          leftIcon={Trash2}
                          onClick={() => handleDelete(contact)}
                        >
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Contact Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Contact"
        size="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Company Name"
              required
              value={editForm.companyName}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, companyName: e.target.value }))
              }
            />
            <Input
              label="City"
              required
              value={editForm.city}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, city: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="HR Email"
              type="email"
              required
              value={editForm.hrEmail}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, hrEmail: e.target.value }))
              }
            />
            <Select
              label="Status"
              value={editForm.status}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, status: e.target.value }))
              }
            >
              <option value="pending">pending</option>
              <option value="active">active</option>
              <option value="bounced">bounced</option>
              <option value="opted_out">opted_out</option>
            </Select>
          </div>

          <Input
            label="Source URL"
            type="url"
            required
            value={editForm.sourceUrl}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, sourceUrl: e.target.value }))
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Website (optional)"
              type="url"
              value={editForm.website}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, website: e.target.value }))
              }
            />
            <Input
              label="Careers URL (optional)"
              type="url"
              value={editForm.careersUrl}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, careersUrl: e.target.value }))
              }
            />
          </div>

          <Input
            label="Role Tags (comma separated)"
            value={editForm.roleTags}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, roleTags: e.target.value }))
            }
          />

          <Textarea
            label="Notes"
            rows={2}
            value={editForm.notes}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, notes: e.target.value }))
            }
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Admin CSV Import"
        size="lg"
      >
        <form onSubmit={handleCsvSubmit} className="space-y-4">
          <p className="text-xs text-muted leading-relaxed">
            Required header columns:{' '}
            <code className="text-text font-mono">
              companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags
            </code>
            . Separate multiple role tags with <code>|</code> or <code>;</code>.
          </p>
          <Textarea
            label="CSV Content"
            required
            rows={8}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="companyName,city,hrEmail,website,careersUrl,sourceUrl,roleTags"
            className="font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCsvOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={importingCsv}
              leftIcon={FileSpreadsheet}
            >
              Import Contacts
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
