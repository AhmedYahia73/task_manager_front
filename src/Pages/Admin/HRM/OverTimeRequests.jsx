import React, { useState, useMemo } from 'react';
import { useGet } from '@/hooks/useGet';
import { useMutation } from '@/hooks/useMutation';
import {
  Clock,
  Check,
  X,
  Phone,
  User as UserIcon,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Filter,
  Lock,
  CheckCircle2,
  XCircle,
  Hourglass,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { getCurrentUser, isAdminRole, normalizeRole } from '@/utils/auth';
import OverTimeRequestModal from './OverTimeRequestModal';

const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/70',
    accent: 'bg-amber-500',
    Icon: Hourglass,
  },
  approve: {
    label: 'Approved',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/70',
    accent: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  reject: {
    label: 'Rejected',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200/70',
    accent: 'bg-rose-500',
    Icon: XCircle,
  },
};

export default function OverTimeRequests() {
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

  const currentUser = getCurrentUser();
  const role = normalizeRole(currentUser?.role);
  const isAdmin = isAdminRole(role);
  const isAllowedUser = role === 'engineer' || role === 'leader_sales';

  const limit = 9;

  const endpoint = useMemo(() => {
    if (isAdmin) {
      const params = new URLSearchParams({
        status: activeTab,
        page: String(page),
        limit: String(limit),
      });
      if (selectedUserId) params.set('userId', selectedUserId);
      return `/api/admin/hrm/over-time-requests?${params.toString()}`;
    }
    return `/api/user/requests/over-time?status=${activeTab}&page=${page}&limit=${limit}`;
  }, [isAdmin, activeTab, page, selectedUserId]);

  const { data, loading, refresh } = useGet(endpoint);
  const { data: usersData } = useGet(isAdmin ? '/api/admin/user?limit=200' : null, isAdmin);
  const { mutate, loading: actionLoading } = useMutation();

  const usersList = usersData?.Users || usersData?.users || [];
  const currentData = data?.data || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const counts = data?.counts || { pending: 0, history: 0 };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleUserFilterChange = (userId) => {
    setSelectedUserId(userId);
    setPage(1);
  };

  const handleStatusChange = async (id, status) => {
    const res = await mutate({
      method: 'PUT',
      url: `/api/admin/hrm/over-time-requests/${id}/status`,
      data: { status },
      showToast: false,
    });
    if (res?.success) {
      toast.success(`Request marked as ${status}`);
      refresh();
    } else {
      toast.error(res?.error || 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this pending overtime request?')) return;
    const url = isAdmin
      ? `/api/admin/hrm/over-time-requests/${id}`
      : `/api/user/requests/over-time/${id}`;

    const res = await mutate({
      method: 'DELETE',
      url,
      showToast: false,
    });
    if (res?.success) {
      toast.success('Overtime request deleted');
      refresh();
    } else {
      toast.error(res?.error || 'Failed to delete request');
    }
  };

  if (!isAdmin && !isAllowedUser) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center">
        <div className="bg-card border border-border rounded-2xl p-8 space-y-3">
          <Lock className="w-10 h-10 text-muted-foreground mx-auto" />
          <h2 className="text-lg font-bold text-foreground">Access Restricted</h2>
          <p className="text-sm text-muted-foreground">
            Overtime requests are available for Admin, Engineer, and Sales Leader roles.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Overtime Requests
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {isAdmin
                  ? 'Review all employee overtime requests, filter by employee, and manage approvals.'
                  : 'Submit overtime dates, track approval status, and edit or cancel pending requests.'}
              </p>
            </div>
          </div>

          <Button
            onClick={() => {
              setEditData(null);
              setModalOpen(true);
            }}
            className="bg-primary hover:bg-primary-hover text-white rounded-xl h-11 px-5 shadow-sm flex items-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            {isAdmin ? 'Add Overtime Request' : 'Request Overtime'}
          </Button>
        </div>

        {/* KPI Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
          <div className="bg-card/80 backdrop-blur-xs border border-border/70 rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Pending</p>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{counts.pending}</p>
            </div>
            <Hourglass className="w-5 h-5 text-amber-500/80" />
          </div>
          <div className="bg-card/80 backdrop-blur-xs border border-border/70 rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">History (Approved / Rejected)</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{counts.history}</p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-500/80" />
          </div>
          {isAdmin && (
            <div className="col-span-2 sm:col-span-1 bg-card/80 backdrop-blur-xs border border-border/70 rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="truncate pr-2">
                <p className="text-xs font-medium text-muted-foreground">Employee Filter</p>
                <p className="text-sm font-semibold text-foreground truncate">
                  {selectedUserId
                    ? usersList.find((u) => u.id === selectedUserId)?.name || 'Filtered'
                    : 'All Employees'}
                </p>
              </div>
              <Filter className="w-5 h-5 text-primary/80 shrink-0" />
            </div>
          )}
        </div>
      </div>

      {/* Tabs & Admin User Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border border-border rounded-2xl p-3 shadow-xs">
        <div className="inline-flex bg-muted/60 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabChange('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'pending'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Pending
            <span className="px-2 py-0.5 text-xs rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
              {counts.pending}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('history')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'history'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            History
            <span className="px-2 py-0.5 text-xs rounded-full bg-primary/15 text-primary">
              {counts.history}
            </span>
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
            <select
              value={selectedUserId}
              onChange={(e) => handleUserFilterChange(e.target.value)}
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 min-w-[200px]"
            >
              <option value="">All Employees</option>
              {usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
            {selectedUserId && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleUserFilterChange('')}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-primary" />
        </div>
      ) : currentData.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl py-16 text-center space-y-2">
          <Clock className="w-10 h-10 text-muted-foreground/60 mx-auto" />
          <p className="text-base font-semibold text-foreground">No {activeTab} overtime requests</p>
          <p className="text-sm text-muted-foreground">
            {activeTab === 'pending'
              ? 'New overtime requests will appear here.'
              : 'Approved and rejected requests will appear in history.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {currentData.map((req, idx) => {
            const statusMeta = STATUS_STYLES[req.status] || STATUS_STYLES.pending;
            const StatusIcon = statusMeta.Icon;
            const isPending = req.status === 'pending';
            const formattedDate = req.date
              ? new Date(req.date).toLocaleDateString('en-US', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : 'N/A';

            return (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                {/* Top Status Accent Strip */}
                <div className={`h-1.5 w-full ${statusMeta.accent}`} />

                <div className="p-5 space-y-4">
                  {/* User Info + Status Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {req.user?.image ? (
                        <img
                          src={req.user.image}
                          alt={req.user.name}
                          className="w-11 h-11 rounded-full object-cover ring-2 ring-border shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <UserIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground text-sm truncate">
                          {req.user?.name || 'Employee'}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          {req.user?.role && (
                            <span className="capitalize px-1.5 py-0.5 rounded bg-muted text-foreground/80 font-medium text-[11px]">
                              {req.user.role.replace('_', ' ')}
                            </span>
                          )}
                          {req.user?.phone && (
                            <span className="flex items-center gap-1 truncate">
                              <Phone className="w-3 h-3" />
                              {req.user.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${statusMeta.badge}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Date Display Box */}
                  <div className="bg-muted/40 border border-border/60 rounded-xl p-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <Calendar className="w-4 h-4 text-primary" />
                      Overtime Date
                    </div>
                    <span className="text-sm font-bold text-foreground">{formattedDate}</span>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-5 py-3.5 bg-muted/20 border-t border-border/60 space-y-2.5">
                  {/* Admin Quick Approve / Reject on Pending */}
                  {isAdmin && isPending && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange(req.id, 'approve')}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-9"
                      >
                        <Check className="w-4 h-4 mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange(req.id, 'reject')}
                        className="flex-1 text-rose-600 border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl h-9"
                      >
                        <X className="w-4 h-4 mr-1" /> Reject
                      </Button>
                    </div>
                  )}

                  {/* Admin Quick Status Switcher on History */}
                  {isAdmin && !isPending && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground font-medium">Change Status:</span>
                      <select
                        value={req.status}
                        disabled={actionLoading}
                        onChange={(e) => handleStatusChange(req.id, e.target.value)}
                        className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      >
                        <option value="pending">Pending</option>
                        <option value="approve">Approve</option>
                        <option value="reject">Reject</option>
                      </select>
                    </div>
                  )}

                  {/* Edit & Delete Row */}
                  <div className="flex items-center justify-between pt-1">
                    {!isAdmin && !isPending ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Lock className="w-3.5 h-3.5" />
                        Processed — read only
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        {isPending ? 'Pending review' : 'Admin editable'}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {(isAdmin || isPending) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditData(req);
                            setModalOpen(true);
                          }}
                          className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          title={isAdmin ? 'Edit Request' : 'Edit Date'}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => handleDelete(req.id)}
                          className="p-2 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                          title="Delete Pending Request"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm font-medium text-muted-foreground">
            Page {page} of {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={page === pagination.totalPages}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}

      <OverTimeRequestModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          setModalOpen(false);
          refresh();
        }}
        initialData={editData}
        isAdmin={isAdmin}
      />
    </div>
  );
}
