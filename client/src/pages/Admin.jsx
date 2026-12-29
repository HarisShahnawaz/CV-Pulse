import { useEffect, useState } from 'react';
import {
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  History,
  MapPin,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  adminOptOutContact,
  approveContact,
  approveContactsBulk,
  deleteAdminContact,
  dismissContactReports,
  getAdminTraffic,
  listAdminContacts,
  listAdminFeedback,
  listAdminHistory,
  listAdminUsers,
  rejectContact,
  resolveAdminFeedback,
  updateAdminContact,
  updateAdminUserRole,
  updateAdminUserStatus,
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
import { useAuthStore } from '../store/authStore';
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

function formatShortDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function Admin() {
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = Boolean(currentUser?.isSuperAdmin);
  const addToast = useUiStore((s) => s.addToast);

  const [tab, setTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [usersPageState, setUsersPageState] = useState({ q: '', page: 1 });
  const [usersPagination, setUsersPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [historyLogs, setHistoryLogs] = useState([]);
  const [historyType, setHistoryType] = useState('');
  const [historyFrom, setHistoryFrom] = useState('');
  const [historyTo, setHistoryTo] = useState('');
  const [historyPageState, setHistoryPageState] = useState({ key: '', page: 1 });
  const [historyPagination, setHistoryPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [trafficDays, setTrafficDays] = useState(7);
  const [trafficData, setTrafficData] = useState({ totals: {}, series: [] });
  const [feedbackList, setFeedbackList] = useState([]);
  const [feedbackStatus, setFeedbackStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const usersPage =
    usersPageState.q === search.trim() ? usersPageState.page : 1;
  const historyKey = `${search.trim()}|${historyType}|${historyFrom}|${historyTo}`;
  const historyPage =
    historyPageState.key === historyKey ? historyPageState.page : 1;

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

    if (tab === 'users') {
      if (!isSuperAdmin) {
        queueMicrotask(() => {
          if (active) setLoading(false);
        });
        return undefined;
      }
      listAdminUsers({ q: search.trim(), page: usersPage, limit: 15 })
        .then((data) => {
          if (!active) return;
          setUsersList(data.users || []);
          setUsersPagination({
            total: data.total || 0,
            totalPages: data.totalPages || 1,
          });
        })
        .catch((err) => {
          if (active) {
            addToast({
              type: 'error',
              message: err.friendlyMessage || 'Failed to load users.',
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }

    if (tab === 'history') {
      if (!isSuperAdmin) {
        queueMicrotask(() => {
          if (active) setLoading(false);
        });
        return undefined;
      }
      listAdminHistory({
        user: search.trim(),
        type: historyType,
        from: historyFrom,
        to: historyTo,
        page: historyPage,
        limit: 25,
      })
        .then((data) => {
          if (!active) return;
          setHistoryLogs(data.logs || []);
          setHistoryPagination({
            total: data.total || 0,
            totalPages: data.totalPages || 1,
          });
        })
        .catch((err) => {
          if (active) {
            addToast({
              type: 'error',
              message: err.friendlyMessage || 'Failed to load history logs.',
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }

    if (tab === 'traffic') {
      if (!isSuperAdmin) {
        queueMicrotask(() => {
          if (active) setLoading(false);
        });
        return undefined;
      }
      getAdminTraffic(trafficDays)
        .then((data) => {
          if (active) setTrafficData(data);
        })
        .catch((err) => {
          if (active) {
            addToast({
              type: 'error',
              message: err.friendlyMessage || 'Failed to load traffic analytics.',
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }

    if (tab === 'feedback') {
      listAdminFeedback({ status: feedbackStatus, q: search.trim() })
        .then((items) => {
          if (active) setFeedbackList(items || []);
        })
        .catch((err) => {
          if (active) {
            addToast({
              type: 'error',
              message: err.friendlyMessage || 'Failed to load feedback.',
            });
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }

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
  }, [
    tab,
    search,
    usersPage,
    historyType,
    historyFrom,
    historyTo,
    historyPage,
    trafficDays,
    feedbackStatus,
    isSuperAdmin,
    reloadTick,
    addToast,
  ]);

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

  async function handleResolveFeedback(item) {
    setBusyId(item._id);
    try {
      const updated = await resolveAdminFeedback(item._id);
      setFeedbackList((prev) =>
        prev.map((f) => (f._id === updated._id ? { ...f, ...updated } : f))
      );
      addToast({ type: 'success', message: 'Feedback marked as resolved.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to resolve feedback.',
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

  async function handleRoleChange(targetUser, nextRole) {
    setBusyId(targetUser._id);
    try {
      const updated = await updateAdminUserRole(targetUser._id, nextRole);
      setUsersList((prev) =>
        prev.map((u) => (u._id === updated._id ? updated : u))
      );
      addToast({
        type: 'success',
        message: `Updated ${targetUser.name}'s role to ${nextRole}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to update user role.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusToggle(targetUser) {
    const nextStatus =
      targetUser.status === 'suspended' ? 'active' : 'suspended';
    setBusyId(targetUser._id);
    try {
      const updated = await updateAdminUserStatus(targetUser._id, nextStatus);
      setUsersList((prev) =>
        prev.map((u) => (u._id === updated._id ? updated : u))
      );
      addToast({
        type: 'success',
        message:
          nextStatus === 'suspended'
            ? `${targetUser.name} suspended.`
            : `${targetUser.name} restored.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to update user status.',
      });
    } finally {
      setBusyId(null);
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
            { id: 'feedback', label: 'Feedback' },
            ...(isSuperAdmin
              ? [
                  { id: 'users', label: 'Users' },
                  { id: 'history', label: 'History' },
                  { id: 'traffic', label: 'Traffic' },
                ]
              : []),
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
            placeholder={
              tab === 'users'
                ? 'Search user name or email...'
                : tab === 'history'
                  ? 'Filter by user email...'
                  : 'Search company, city, email...'
            }
            aria-label={
              tab === 'users'
                ? 'Search admin users'
                : tab === 'history'
                  ? 'Filter history by user email'
                  : 'Search admin contacts'
            }
          />
        </div>
      </div>

      {tab === 'history' && isSuperAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Event Type"
            value={historyType}
            onChange={(e) => setHistoryType(e.target.value)}
          >
            <option value="">All events</option>
            <option value="login">login</option>
            <option value="login_failed">login_failed</option>
            <option value="cv_upload">cv_upload</option>
            <option value="cv_score">cv_score</option>
            <option value="email_sent">email_sent</option>
            <option value="email_failed">email_failed</option>
            <option value="admin_approve">admin_approve</option>
            <option value="admin_reject">admin_reject</option>
            <option value="admin_opt_out">admin_opt_out</option>
            <option value="admin_role_change">admin_role_change</option>
            <option value="admin_suspend_user">admin_suspend_user</option>
          </Select>
          <Input
            label="From Date"
            type="date"
            value={historyFrom}
            onChange={(e) => setHistoryFrom(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            value={historyTo}
            onChange={(e) => setHistoryTo(e.target.value)}
          />
        </div>
      )}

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
      ) : tab === 'users' ? (
        usersList.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description="Try adjusting your search query."
          />
        ) : (
          <div className="space-y-3">
            {usersList.map((u) => {
              const isSelf = u._id === currentUser?._id;
              const isBusy = busyId === u._id;
              const isSuspended = u.status === 'suspended';

              return (
                <Card key={u._id} className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-text">
                          {u.name}
                        </h2>
                        <Chip variant={isSuspended ? 'danger' : 'success'}>
                          {u.status || 'active'}
                        </Chip>
                        <Chip
                          variant={
                            u.role === 'super_admin'
                              ? 'accent'
                              : u.role === 'moderator'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {u.role}
                        </Chip>
                      </div>
                      <p className="text-xs font-mono text-muted truncate">
                        {u.email}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span>Signed up: {formatShortDate(u.createdAt)}</span>
                        <span>
                          Last active: {formatShortDate(u.lastActiveAt)}
                        </span>
                        {u.lastLoginDevice?.deviceType && (
                          <span>
                            Recent login: {u.lastLoginDevice.deviceType} •{' '}
                            {u.lastLoginDevice.os} • {u.lastLoginDevice.browser}
                            {u.lastLoginDevice.at
                              ? ` (${new Date(u.lastLoginDevice.at).toLocaleString('en-PK')})`
                              : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        disabled={isSelf || u.isEnvSuperAdmin || isBusy}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="w-36"
                      >
                        <option value="user">user</option>
                        <option value="moderator">moderator</option>
                        <option value="super_admin">super_admin</option>
                      </Select>

                      <Button
                        variant={isSuspended ? 'secondary' : 'danger'}
                        size="sm"
                        loading={isBusy}
                        disabled={isSelf || u.isEnvSuperAdmin}
                        leftIcon={isSuspended ? UserCheck : UserX}
                        onClick={() => handleStatusToggle(u)}
                      >
                        {isSuspended ? 'Restore' : 'Suspend'}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}

            {usersPagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-muted">
                  Page {usersPage} of {usersPagination.totalPages} (
                  {usersPagination.total} users)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={usersPage <= 1}
                    onClick={() =>
                      setUsersPageState({
                        q: search.trim(),
                        page: Math.max(1, usersPage - 1),
                      })
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={usersPage >= usersPagination.totalPages}
                    onClick={() =>
                      setUsersPageState({
                        q: search.trim(),
                        page: Math.min(usersPagination.totalPages, usersPage + 1),
                      })
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      ) : tab === 'traffic' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-accent-text" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-text">
                Anonymous Daily Traffic (No IP addresses stored)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {[7, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTrafficDays(d)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer',
                    trafficDays === d
                      ? 'bg-accent-soft border-accent/40 text-accent-text'
                      : 'bg-surface border-border text-muted hover:text-text'
                  )}
                >
                  Last {d} days
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Page Views', val: trafficData.totals?.pageViews || 0 },
              { label: 'Visitors', val: trafficData.totals?.visitors || 0 },
              { label: 'Signups', val: trafficData.totals?.signups || 0 },
              { label: 'Active Users', val: trafficData.totals?.activeUsers || 0 },
              { label: 'Emails Sent', val: trafficData.totals?.emailsSent || 0 },
            ].map((stat) => (
              <Card key={stat.label} className="p-4">
                <p className="text-xs text-muted">{stat.label}</p>
                <p className="text-2xl font-bold font-display text-text tabular-nums mt-1">
                  {stat.val}
                </p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              { key: 'pageViews', title: 'Page Views / Day' },
              { key: 'visitors', title: 'Unique Visitors / Day' },
              { key: 'signups', title: 'Signups / Day' },
              { key: 'emailsSent', title: 'Emails Sent / Day' },
            ].map((chart) => {
              const series = trafficData.series || [];
              const maxVal = Math.max(1, ...series.map((s) => s[chart.key] || 0));
              return (
                <Card key={chart.key} className="p-4 space-y-3">
                  <p className="text-xs font-semibold text-text">{chart.title}</p>
                  <div className="h-32 flex items-end gap-1">
                    {series.map((pt) => {
                      const pct = Math.round(((pt[chart.key] || 0) / maxVal) * 100);
                      return (
                        <div
                          key={pt.date}
                          className="flex-1 flex flex-col items-center justify-end h-full group"
                          title={`${pt.date}: ${pt[chart.key] || 0}`}
                        >
                          <div
                            className="w-full rounded-t bg-accent/80 group-hover:bg-accent transition-all min-h-[2px]"
                            style={{ height: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] text-muted">
                    <span>{series[0]?.date || ''}</span>
                    <span>{series[series.length - 1]?.date || ''}</span>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: 'Device Types', items: trafficData.deviceBreakdown || [] },
              { title: 'Operating Systems', items: trafficData.osBreakdown || [] },
              { title: 'Browsers', items: trafficData.browserBreakdown || [] },
            ].map((group) => {
              const totalCount = group.items.reduce((s, it) => s + it.count, 0) || 1;
              return (
                <Card key={group.title} className="p-4 space-y-3">
                  <p className="text-xs font-semibold text-text">{group.title}</p>
                  {group.items.length === 0 ? (
                    <p className="text-xs text-muted">No data yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {group.items.map((item) => {
                        const pct = Math.round((item.count / totalCount) * 100);
                        return (
                          <div key={item.name} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-text capitalize">{item.name}</span>
                              <span className="text-muted tabular-nums">
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-accent"
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ) : tab === 'feedback' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'open', 'resolved'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFeedbackStatus(st)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer capitalize',
                  feedbackStatus === st
                    ? 'bg-accent-soft border-accent/40 text-accent-text'
                    : 'bg-surface border-border text-muted hover:text-text'
                )}
              >
                {st}
              </button>
            ))}
          </div>

          {feedbackList.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No feedback found"
              description="User feedback submissions will appear here."
            />
          ) : (
            <div className="space-y-3">
              {feedbackList.map((item) => (
                <Card key={item._id} className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip
                          variant={item.status === 'resolved' ? 'success' : 'warning'}
                        >
                          {item.status}
                        </Chip>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                          <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          {item.rating}/5
                        </span>
                        <span className="text-xs font-mono text-muted">
                          {item.userEmail || item.userId?.email || 'Deleted user'}
                        </span>
                      </div>
                      <p className="text-sm text-text leading-relaxed">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-muted">
                        {new Date(item.createdAt).toLocaleString('en-PK')}
                      </p>
                    </div>

                    {item.status === 'open' && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busyId === item._id}
                        leftIcon={Check}
                        onClick={() => handleResolveFeedback(item)}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'history' ? (
        historyLogs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No history logs found"
            description="Audit events are automatically retained for 90 days."
          />
        ) : (
          <div className="space-y-3">
            {historyLogs.map((log) => (
              <Card key={log._id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip variant="accent">{log.type}</Chip>
                      <Chip
                        variant={log.result === 'failed' ? 'danger' : 'success'}
                      >
                        {log.result}
                      </Chip>
                      <span className="text-xs font-mono text-text truncate">
                        {log.userEmail || 'deleted-user'}
                      </span>
                      {log.ipAddress && (
                        <Chip variant="neutral" className="font-mono">
                          IP: {log.ipAddress}
                        </Chip>
                      )}
                      {log.device?.deviceType && (
                        <Chip variant="neutral" className="capitalize">
                          {log.device.deviceType} • {log.device.os} •{' '}
                          {log.device.browser}
                        </Chip>
                      )}
                    </div>
                    {log.meta && Object.keys(log.meta).length > 0 && (
                      <p className="text-xs text-muted truncate">
                        {Object.entries(log.meta)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' • ')}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-muted shrink-0">
                    {new Date(log.createdAt).toLocaleString('en-PK')}
                  </span>
                </div>
              </Card>
            ))}

            {historyPagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-muted">
                  Page {historyPage} of {historyPagination.totalPages} (
                  {historyPagination.total} events)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={historyPage <= 1}
                    onClick={() =>
                      setHistoryPageState({
                        key: historyKey,
                        page: Math.max(1, historyPage - 1),
                      })
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={historyPage >= historyPagination.totalPages}
                    onClick={() =>
                      setHistoryPageState({
                        key: historyKey,
                        page: Math.min(historyPagination.totalPages, historyPage + 1),
                      })
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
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
