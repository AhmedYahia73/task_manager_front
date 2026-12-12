import React, { useState, useEffect } from 'react';
import { X, Calendar, User as UserIcon, ShieldCheck, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGet } from '@/hooks/useGet';
import { useMutation } from '@/hooks/useMutation';
import { toast } from 'sonner';

export default function OverTimeRequestModal({
  isOpen,
  onClose,
  onSuccess,
  initialData = null,
  isAdmin = false,
}) {
  const { data: usersData } = useGet(isAdmin && isOpen ? '/api/admin/user?limit=200' : null, isAdmin && isOpen);
  const { mutate, loading } = useMutation();

  const [formData, setFormData] = useState({
    userId: '',
    date: '',
    status: 'pending',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        userId: initialData.user?.id || initialData.userId || '',
        date: initialData.date ? new Date(initialData.date).toISOString().split('T')[0] : '',
        status: initialData.status || 'pending',
      });
    } else {
      setFormData({
        userId: '',
        date: new Date().toISOString().split('T')[0],
        status: 'pending',
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const usersList = usersData?.Users || usersData?.users || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.date) {
      toast.error('Please select a date');
      return;
    }

    if (isAdmin && !formData.userId) {
      toast.error('Please select a user');
      return;
    }

    const isEdit = Boolean(initialData);
    const url = isAdmin
      ? isEdit
        ? `/api/admin/hrm/over-time-requests/${initialData.id}`
        : '/api/admin/hrm/over-time-requests'
      : isEdit
        ? `/api/user/requests/over-time/${initialData.id}`
        : '/api/user/requests/over-time';

    const payload = isAdmin
      ? {
          userId: formData.userId,
          date: formData.date,
          status: formData.status,
        }
      : {
          date: formData.date,
        };

    const res = await mutate({
      method: isEdit ? 'PUT' : 'POST',
      url,
      data: payload,
      showToast: false,
    });

    if (res?.success) {
      toast.success(res.data?.message || (isEdit ? 'Overtime request updated' : 'Overtime request submitted'));
      onSuccess();
    } else {
      toast.error(res?.error || 'Failed to save overtime request');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {initialData ? 'Edit Overtime Request' : 'New Overtime Request'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isAdmin ? 'Admin full control' : 'Only pending requests can be edited'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground hover:bg-muted p-1.5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {isAdmin && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <UserIcon className="w-4 h-4 text-primary" />
                Employee
              </label>
              <select
                value={formData.userId}
                onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                required
                className="flex w-full h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="">Select Employee...</option>
                {usersList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-primary" />
              Overtime Date
            </label>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
              className="h-11 rounded-xl"
            />
          </div>

          {isAdmin && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="flex w-full h-11 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="pending">Pending</option>
                <option value="approve">Approve</option>
                <option value="reject">Reject</option>
              </select>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="h-10 px-5 rounded-xl">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-10 px-6 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold"
            >
              {loading ? 'Saving...' : initialData ? 'Update Request' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
