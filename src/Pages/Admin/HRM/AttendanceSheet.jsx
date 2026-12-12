import React, { useState, useMemo } from 'react';
import { useGet } from '@/hooks/useGet';
import {
  FileSpreadsheet,
  Search,
  Globe,
  Clock,
  AlertTriangle,
  Building2,
  User as UserIcon,
  CalendarCheck,
  X,
  LogIn,
  LogOut,
  Layers,
  Download,
  CalendarOff,
  CheckCircle2,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';

const MONTHS = [
  { num: 1, short: 'Jan', full: 'January' },
  { num: 2, short: 'Feb', full: 'February' },
  { num: 3, short: 'Mar', full: 'March' },
  { num: 4, short: 'Apr', full: 'April' },
  { num: 5, short: 'May', full: 'May' },
  { num: 6, short: 'Jun', full: 'June' },
  { num: 7, short: 'Jul', full: 'July' },
  { num: 8, short: 'Aug', full: 'August' },
  { num: 9, short: 'Sep', full: 'September' },
  { num: 10, short: 'Oct', full: 'October' },
  { num: 11, short: 'Nov', full: 'November' },
  { num: 12, short: 'Dec', full: 'December' },
];

const formatMinutesToHHMM = (totalMinutes) => {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export default function AttendanceSheet() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [selectedMonths, setSelectedMonths] = useState([now.getMonth() + 1]);
  const [search, setSearch] = useState('');
  const [onlineModalRow, setOnlineModalRow] = useState(null);
  const [holidayModalRow, setHolidayModalRow] = useState(null);

  const monthsParam = useMemo(() => [...selectedMonths].sort((a, b) => a - b).join(','), [selectedMonths]);
  const { data, loading } = useGet(`/api/admin/hrm/attendance-sheet?year=${year}&months=${monthsParam}`);

  const rows = useMemo(() => {
    const raw = data?.data || [];
    const q = search.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (r) =>
        r.user?.name?.toLowerCase().includes(q) ||
        r.user?.department?.toLowerCase().includes(q) ||
        r.user?.phone?.toLowerCase().includes(q) ||
        r.user?.role?.toLowerCase().includes(q)
    );
  }, [data, search]);

  const totals = useMemo(() => {
    let attendanceDays = 0;
    let onlineDays = 0;
    let overtimeMinutes = 0;
    let delayMinutes = 0;

    for (const r of rows) {
      attendanceDays += r.attendanceDays || 0;
      onlineDays += r.onlineDays || 0;
      overtimeMinutes += Math.round((r.overtimeHours || 0) * 60);
      delayMinutes += Math.round((r.delayHours || 0) * 60);
    }

    return {
      employees: rows.length,
      attendanceDays,
      onlineDays,
      overtimeFormatted: formatMinutesToHHMM(overtimeMinutes),
      delayFormatted: formatMinutesToHHMM(delayMinutes),
    };
  }, [rows]);

  const toggleMonth = (monthNum) => {
    setSelectedMonths((prev) => {
      if (prev.includes(monthNum)) {
        if (prev.length === 1) return prev; // Keep at least 1 month selected
        return prev.filter((m) => m !== monthNum);
      }
      return [...prev, monthNum].sort((a, b) => a - b);
    });
  };

  const handleExportCsv = () => {
    if (!rows.length) return;
    const headers = [
      'Name',
      'Department',
      'Attendance Days',
      'Online Days',
      'Check-in Online Only',
      'Check-out Online Only',
      'Online All',
      'Holidays',
      'Holidays (With Approve)',
      'Holidays (Without Request)',
      'Holidays (With Reject)',
      'Overtime Hours (HH:MM)',
      'Delay Hours (HH:MM)',
    ];
    const csvRows = rows.map((r) => [
      `"${(r.user?.name || '').replace(/"/g, '""')}"`,
      `"${(r.user?.department || '-').replace(/"/g, '""')}"`,
      r.attendanceDays,
      r.onlineDays,
      r.onlineCheckinOnlyDays,
      r.onlineCheckoutOnlyDays,
      r.onlineAllDays,
      r.holidayDays,
      r.holidayWithApproveDays,
      r.holidayWithoutRequestDays,
      r.holidayWithRejectDays,
      `"${r.overtimeFormatted}"`,
      `"${r.delayFormatted}"`,
    ]);
    const csvContent = [headers.join(','), ...csvRows.map((c) => c.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-sheet-${year}-m${monthsParam}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const yearsList = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Attendance Summary Sheet
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Multi-month attendance, online breakdown, and delay hours calculated with the attendance report engine.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {yearsList.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={!rows.length}
              className="h-10 rounded-xl gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Month Circles Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Select Months ({selectedMonths.length} selected)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedMonths([now.getMonth() + 1])}
                className="text-xs font-medium text-primary hover:underline"
              >
                Current Month
              </button>
              <span className="text-muted-foreground/40">|</span>
              <button
                type="button"
                onClick={() => setSelectedMonths(MONTHS.map((m) => m.num))}
                className="text-xs font-medium text-primary hover:underline"
              >
                Select All
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {MONTHS.map((m) => {
              const isSelected = selectedMonths.includes(m.num);
              return (
                <button
                  key={m.num}
                  type="button"
                  onClick={() => toggleMonth(m.num)}
                  title={m.full}
                  className={`w-12 h-12 rounded-full flex flex-col items-center justify-center text-xs font-bold transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-md scale-105'
                      : 'bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  <span className="text-[11px] leading-none">{m.short}</span>
                  <span className={`text-[10px] mt-0.5 ${isSelected ? 'text-white/80' : 'text-muted-foreground/70'}`}>
                    {String(m.num).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI Strip + Search Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Employees</p>
            <p className="text-xl font-bold text-foreground">{totals.employees}</p>
          </div>
          <UserIcon className="w-5 h-5 text-primary" />
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Attendance Days</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{totals.attendanceDays}</p>
          </div>
          <CalendarCheck className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Online Days</p>
            <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{totals.onlineDays}</p>
          </div>
          <Globe className="w-5 h-5 text-blue-500" />
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Overtime</p>
            <p className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
              {totals.overtimeFormatted}
            </p>
          </div>
          <Clock className="w-5 h-5 text-indigo-500" />
        </div>
        <div className="col-span-2 lg:col-span-1 bg-card border border-border rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Delay</p>
            <p className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400">
              {totals.delayFormatted}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-rose-500" />
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-card border border-border rounded-2xl p-3 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-muted-foreground ml-2 shrink-0" />
        <Input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by employee name, department, or phone..."
          className="border-0 shadow-none focus-visible:ring-0 h-10 bg-transparent"
        />
        {search && (
          <Button variant="ghost" size="sm" onClick={() => setSearch('')} className="text-xs">
            Clear
          </Button>
        )}
      </div>

      {/* Sheet Table */}
      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Calculating attendance sheet...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <FileSpreadsheet className="w-10 h-10 text-muted-foreground/50 mx-auto" />
            <p className="text-base font-semibold text-foreground">No employees found</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search or month selection.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Department</th>
                  <th className="px-5 py-4 text-center">Attendance Days</th>
                  <th className="px-5 py-4 text-center">Online Days</th>
                  <th className="px-5 py-4 text-center">Holidays</th>
                  <th className="px-5 py-4 text-center">Overtime Hours</th>
                  <th className="px-5 py-4 text-center">Delay Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((row, idx) => (
                  <motion.tr
                    key={row.user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15, delay: Math.min(idx * 0.02, 0.3) }}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {row.user.image ? (
                          <img
                            src={row.user.image}
                            alt={row.user.name}
                            className="w-9 h-9 rounded-full object-cover ring-1 ring-border shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                            {row.user.name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-foreground">{row.user.name}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {row.user.role?.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      {row.user.department ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-foreground text-xs font-medium">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                          {row.user.department}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-xs">
                        {row.attendanceDays} days
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => setOnlineModalRow(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-950/60 dark:hover:bg-blue-900/80 dark:text-blue-300 font-bold text-xs transition-colors cursor-pointer"
                        title="Click to view online breakdown"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        {row.onlineDays} days
                      </button>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => setHolidayModalRow(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 dark:text-amber-300 font-bold text-xs transition-colors cursor-pointer"
                        title="Click to view holidays breakdown"
                      >
                        <CalendarOff className="w-3.5 h-3.5" />
                        {row.holidayDays} days
                      </button>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono font-bold text-xs ${
                          row.overtimeHours > 0
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {row.overtimeFormatted}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono font-bold text-xs ${
                          row.delayHours > 0
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {row.delayFormatted}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Online Breakdown Modal */}
      {onlineModalRow && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setOnlineModalRow(null)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-base">{onlineModalRow.user.name}</h3>
                  <p className="text-xs text-muted-foreground">Online Attendance Breakdown</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOnlineModalRow(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-600 flex items-center justify-center">
                    <LogIn className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Check-in Online Only</p>
                    <p className="text-xs text-muted-foreground">Checked in online, checked out onsite</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-foreground">
                  {onlineModalRow.onlineCheckinOnlyDays} <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Check-out Online Only</p>
                    <p className="text-xs text-muted-foreground">Checked in onsite, checked out online</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-foreground">
                  {onlineModalRow.onlineCheckoutOnlyDays} <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Online All</p>
                    <p className="text-xs text-muted-foreground">Both check-in and check-out online</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-foreground">
                  {onlineModalRow.onlineAllDays} <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-border text-sm">
                <span className="text-muted-foreground font-medium">Total Online Days:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 text-base">
                  {onlineModalRow.onlineDays} days
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Holidays Breakdown Modal */}
      {holidayModalRow && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setHolidayModalRow(null)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <CalendarOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-base">{holidayModalRow.user.name}</h3>
                  <p className="text-xs text-muted-foreground">Holidays & Absence Breakdown</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHolidayModalRow(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">With Approve Request</p>
                    <p className="text-xs text-muted-foreground">Approved holiday / allowed absence</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {holidayModalRow.holidayWithApproveDays}{' '}
                  <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-orange-500/15 text-orange-600 flex items-center justify-center">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Without Request</p>
                    <p className="text-xs text-muted-foreground">Unexcused absence / pending request</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-orange-600 dark:text-orange-400">
                  {holidayModalRow.holidayWithoutRequestDays}{' '}
                  <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 border border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-600 flex items-center justify-center">
                    <XCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">With Reject Request</p>
                    <p className="text-xs text-muted-foreground">Holiday request was rejected</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
                  {holidayModalRow.holidayWithRejectDays}{' '}
                  <span className="text-xs font-normal text-muted-foreground">days</span>
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-border text-sm">
                <span className="text-muted-foreground font-medium">Total Holidays:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400 text-base">
                  {holidayModalRow.holidayDays} days
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
