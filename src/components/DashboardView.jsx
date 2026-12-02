import React, { useEffect, useMemo, useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { InteractiveBarChart } from "@/components/ui/InteractiveCharts";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  Users,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Award,
  Download,
  Plus,
  Trash2,
  Bell,
  CheckCircle2,
  TrendingUp,
  QrCode,
  IdCard,
  Activity,
  FilePlus2,
  Receipt
} from "lucide-react";

export const DashboardView = () => {
  const {
    students,
    stats,
    courses,
    notices,
    invoices,
    totalStudents,
    avgGpa,
    avgAttendance,
    atRiskCount,
    paidTuitionPercent,
    setActiveView,
    openStudentModal,
    exportStudentsToCSV,
    deleteNotice,
    requestConfirm,
    authToken,
    isAdmin,
    isTeacher,
    isStudent,
    currentScholar,
    isLight
  } = useStudentSystem();

  const scholar = currentScholar || null;
  const [recentLogs, setRecentLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Fetch latest 5 audit log events for Admin activity feed
  useEffect(() => {
    if (!isAdmin || !authToken || typeof fetch !== "function") return undefined;
    let ignore = false;
    setLogsLoading(true);
    fetch("/api/audit-logs?limit=5", {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.logs) {
          setRecentLogs(data.logs.slice(0, 5));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLogsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [isAdmin, authToken]);

  // Shared design tokens matching AuraAcademy Light & Dark modes
  const cardSurface = isLight
    ? "bg-white/85 border-slate-200/90 shadow-sm"
    : "bg-[#060b16]/75 border-white/[0.08]";
  const innerRowSurface = isLight
    ? "bg-slate-50/80 hover:bg-slate-100/80 border-slate-200/70"
    : "bg-white/[0.025] hover:bg-white/[0.05] border-white/[0.06]";
  const headingText = isLight ? "text-slate-900" : "text-white";
  const mutedText = isLight ? "text-slate-500" : "text-slate-400";
  const dividerClass = isLight ? "border-slate-200/80" : "border-white/[0.07]";
  const secondaryBtnClass = isLight
    ? "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:text-slate-900 shadow-xs"
    : "bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.1] text-slate-200 hover:text-white";

  // GPA distribution buckets (real roster or /api/stats SQL aggregate)
  const gpaBuckets = useMemo(() => {
    const serverBuckets = stats?.gpaBuckets || [];
    const serverCountByLabel = (label) => serverBuckets.find((b) => b.label === label)?.count || 0;

    return [
      {
        label: "Dean's List (3.8 - 4.0)",
        shortLabel: "3.8–4.0",
        sub: "Highest Honors",
        count: students.length > 0 ? students.filter((s) => s.gpa >= 3.8).length : serverCountByLabel("3.8 - 4.0"),
        hex: "#f59e0b",
        hexEnd: "#d97706"
      },
      {
        label: "Honors (3.5 - 3.7)",
        shortLabel: "3.5–3.7",
        sub: "Distinction",
        count:
          students.length > 0
            ? students.filter((s) => s.gpa >= 3.5 && s.gpa < 3.8).length
            : serverCountByLabel("3.5 - 3.7"),
        hex: "#38bdf8",
        hexEnd: "#2563eb"
      },
      {
        label: "Proficient (3.0 - 3.4)",
        shortLabel: "3.0–3.4",
        sub: "Good Standing",
        count:
          students.length > 0
            ? students.filter((s) => s.gpa >= 3.0 && s.gpa < 3.5).length
            : serverCountByLabel("3.0 - 3.4"),
        hex: "#818cf8",
        hexEnd: "#4f46e5"
      },
      {
        label: "Academic Review (< 3.0)",
        shortLabel: "< 3.0",
        sub: "Needs Support",
        count: students.length > 0 ? students.filter((s) => s.gpa < 3.0).length : serverCountByLabel("< 3.0"),
        hex: "#fb7185",
        hexEnd: "#e11d48"
      }
    ];
  }, [students, stats]);

  const deansListCount = gpaBuckets[0]?.count || 0;

  // Real financial summary computed from invoices
  const invoiceSummary = useMemo(() => {
    let collected = 0;
    let pending = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    for (const inv of invoices) {
      const amount = Number(inv.amount || 0);
      if (inv.status === "Paid") {
        collected += amount;
      } else {
        pending += amount;
        pendingCount += 1;
        if (inv.status === "Overdue") overdueCount += 1;
      }
    }
    return { collected, pending, pendingCount, overdueCount };
  }, [invoices]);

  // Real at-risk scholars preview (when roster is loaded)
  const atRiskScholars = useMemo(
    () =>
      students
        .filter((s) => s.status === "At Risk" || Number(s.attendance) < 75 || (Number(s.gpa) > 0 && Number(s.gpa) < 2.5))
        .slice(0, 3),
    [students]
  );

  // Top honor scholars fallback for Faculty activity column
  const honorStudents = useMemo(() => {
    if (students.length > 0) {
      return [...students].sort((a, b) => Number(b.gpa || 0) - Number(a.gpa || 0)).slice(0, 4);
    }
    return (stats?.honorStudents || []).slice(0, 4).map((s) => ({
      ...s,
      avatar: s.avatar || s.image
    }));
  }, [students, stats]);

  const latestNotices = notices.slice(0, 3);

  // ── STUDENT PORTAL DASHBOARD ────────────────────────────────────────────────
  if (isStudent) {
    return (
      <div className="space-y-6 pb-16 max-w-7xl mx-auto">
        {/* Clean Student Header */}
        <div className={`pt-2 pb-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${dividerClass}`}>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${headingText}`}>
              Welcome back, {scholar?.name?.split(" ")[0] || "Scholar"}
            </h1>
            <p className={`text-sm mt-1 ${mutedText}`}>
              {scholar?.department || "Academic Studies"} • {scholar?.semester || "Current Term"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveView("gradebook")}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${FOCUS_RING} ${secondaryBtnClass}`}
            >
              <GraduationCap className="h-3.5 w-3.5 text-blue-500" />
              <span>My Transcript</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (scholar) openStudentModal("id_badge", scholar);
              }}
              className={`px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition flex items-center gap-2 cursor-pointer ${FOCUS_RING}`}
            >
              <IdCard className="h-3.5 w-3.5" />
              <span>Smart ID Pass</span>
            </button>
          </div>
        </div>

        {/* 4 Personal KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`p-5 rounded-2xl border backdrop-blur-xl ${cardSurface}`}>
            <span className={`text-xs font-medium ${mutedText}`}>Cumulative GPA</span>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className={`text-2xl sm:text-3xl font-bold font-mono ${headingText}`}>
                {scholar?.gpa != null ? Number(scholar.gpa).toFixed(2) : "0.00"}
              </span>
              <span className={`text-xs font-mono ${mutedText}`}>/ 4.00</span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border backdrop-blur-xl ${cardSurface}`}>
            <span className={`text-xs font-medium ${mutedText}`}>Attendance Rate</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className={`text-2xl sm:text-3xl font-bold font-mono ${headingText}`}>
                {scholar?.attendance != null ? `${Math.round(scholar.attendance)}%` : "100%"}
              </span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border backdrop-blur-xl ${cardSurface}`}>
            <span className={`text-xs font-medium ${mutedText}`}>Active Courses</span>
            <div className="mt-2">
              <span className={`text-2xl sm:text-3xl font-bold font-mono ${headingText}`}>
                {courses.length}
              </span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border backdrop-blur-xl ${cardSurface}`}>
            <span className={`text-xs font-medium ${mutedText}`}>Tuition Status</span>
            <div className="mt-2">
              <span
                className={`text-xl sm:text-2xl font-bold font-mono ${
                  scholar?.tuitionStatus === "Paid"
                    ? isLight ? "text-emerald-600" : "text-emerald-400"
                    : isLight ? "text-amber-600" : "text-amber-400"
                }`}
              >
                {scholar?.tuitionStatus || "Pending"}
              </span>
            </div>
          </div>
        </div>

        {/* Coursework + ID Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={`lg:col-span-7 xl:col-span-8 rounded-2xl border p-6 backdrop-blur-xl ${cardSurface}`}>
            <div className={`flex items-center justify-between pb-4 border-b ${dividerClass}`}>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-500" />
                <h2 className={`text-base font-semibold ${headingText}`}>My Coursework &amp; Evaluations</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("gradebook")}
                className={`text-xs font-medium text-blue-500 hover:text-blue-400 flex items-center gap-1 cursor-pointer rounded px-1.5 py-0.5 ${FOCUS_RING}`}
              >
                <span>Full Transcript</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {(scholar?.grades || []).length === 0 ? (
                <div className={`py-10 text-center ${mutedText}`}>
                  <Award className="h-7 w-7 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No evaluations posted yet for this term.</p>
                </div>
              ) : (
                scholar.grades.map((grade) => (
                  <div
                    key={grade.id || grade.code}
                    className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-4 ${innerRowSurface}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-500">{grade.code}</span>
                        <span className={`text-xs font-medium truncate ${headingText}`}>{grade.title}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span className={`text-xs font-mono font-bold ${headingText}`}>{grade.score}%</span>
                      <span
                        className={`font-mono text-xs font-semibold px-2 py-0.5 rounded-md border ${
                          isLight
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                        }`}
                      >
                        {grade.grade}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`lg:col-span-5 xl:col-span-4 rounded-2xl border p-6 backdrop-blur-xl ${cardSurface}`}>
            <div className={`flex items-center justify-between pb-4 border-b mb-4 ${dividerClass}`}>
              <h3 className={`text-base font-semibold ${headingText}`}>Smart ID Pass</h3>
              <span
                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border font-semibold ${
                  isLight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                }`}
              >
                Active
              </span>
            </div>

            <div className="flex items-center gap-3.5 mb-5">
              <img
                src={scholar?.avatar}
                alt={scholar?.name}
                className={`h-14 w-14 rounded-2xl object-cover border ${isLight ? "border-slate-200" : "border-white/15"}`}
              />
              <div className="min-w-0">
                <h4 className={`text-sm font-semibold truncate ${headingText}`}>{scholar?.name}</h4>
                <p className="text-xs font-mono text-blue-500">{scholar?.id}</p>
                <p className={`text-xs truncate ${mutedText}`}>{scholar?.department}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openStudentModal("id_badge", scholar)}
              className={`w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${FOCUS_RING}`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Open Digital ID</span>
            </button>
          </div>
        </div>

        {/* Notices */}
        {latestNotices.length > 0 && (
          <div className={`rounded-2xl border p-6 backdrop-blur-xl ${cardSurface}`}>
            <h3 className={`text-base font-semibold mb-4 ${headingText}`}>Latest Campus Notices</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestNotices.map((notice) => (
                <div key={notice.id} className={`p-4 rounded-xl border ${innerRowSurface}`}>
                  <span className={`text-[10px] font-mono uppercase ${mutedText}`}>
                    {notice.priority || "Normal"} • {notice.date || "Today"}
                  </span>
                  <h4 className={`text-sm font-semibold mt-1.5 ${headingText}`}>{notice.title}</h4>
                  <p className={`text-xs mt-1 line-clamp-2 ${mutedText}`}>{notice.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── ADMIN & FACULTY OPERATIONAL DASHBOARD ───────────────────────────────────
  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto">
      {/* 1. Compact Header & Quick Actions */}
      <div className={`pt-2 pb-5 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${dividerClass}`}>
        <div>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${headingText}`}>
            {isAdmin ? "Admin Overview" : "Faculty Overview"}
          </h1>
          <p className={`text-sm mt-1 ${mutedText}`}>
            {totalStudents} active scholars across {courses.length} active courses
          </p>
        </div>

        {/* Quick Administrative Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openStudentModal("create")}
                className={`px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Enroll Scholar</span>
              </button>
              <button
                type="button"
                onClick={() => openStudentModal("add_notice")}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING} ${secondaryBtnClass}`}
              >
                <FilePlus2 className="h-3.5 w-3.5 text-blue-500" />
                <span>Publish Notice</span>
              </button>
              <button
                type="button"
                onClick={() => openStudentModal("add_invoice")}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING} ${secondaryBtnClass}`}
              >
                <Receipt className="h-3.5 w-3.5 text-emerald-500" />
                <span>Issue Invoice</span>
              </button>
              <button
                type="button"
                onClick={exportStudentsToCSV}
                disabled={students.length === 0}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${FOCUS_RING} ${secondaryBtnClass}`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </>
          )}

          {isTeacher && (
            <>
              <button
                type="button"
                onClick={() => setActiveView("attendance")}
                className={`px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING}`}
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                <span>Take Roll Call</span>
              </button>
              <button
                type="button"
                onClick={() => openStudentModal("add_notice")}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING} ${secondaryBtnClass}`}
              >
                <FilePlus2 className="h-3.5 w-3.5 text-blue-500" />
                <span>Publish Notice</span>
              </button>
              <button
                type="button"
                onClick={exportStudentsToCSV}
                disabled={students.length === 0}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${FOCUS_RING} ${secondaryBtnClass}`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Roster</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Key Statistics (4 High-Signal KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Enrollment */}
        <button
          type="button"
          onClick={() => setActiveView("students")}
          className={`text-left p-5 rounded-2xl border backdrop-blur-xl transition hover:border-blue-500/40 cursor-pointer ${FOCUS_RING} ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Active Scholars</span>
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          <div className={`mt-2.5 text-3xl font-bold tracking-tight font-mono ${headingText}`}>
            {totalStudents}
          </div>
          <p className={`mt-1.5 text-xs ${mutedText}`}>
            {courses.length} active courses offered
          </p>
        </button>

        {/* KPI 2: Institutional GPA */}
        <button
          type="button"
          onClick={() => setActiveView("gradebook")}
          className={`text-left p-5 rounded-2xl border backdrop-blur-xl transition hover:border-amber-500/40 cursor-pointer ${FOCUS_RING} ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Average GPA</span>
            <GraduationCap className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className={`text-3xl font-bold tracking-tight font-mono ${headingText}`}>
              {avgGpa}
            </span>
            <span className={`text-xs font-mono ${mutedText}`}>/ 4.00</span>
          </div>
          <p className={`mt-1.5 text-xs ${mutedText}`}>
            {deansListCount} on Dean&apos;s List (≥ 3.8)
          </p>
        </button>

        {/* KPI 3: Attendance */}
        <button
          type="button"
          onClick={() => setActiveView("attendance")}
          className={`text-left p-5 rounded-2xl border backdrop-blur-xl transition hover:border-emerald-500/40 cursor-pointer ${FOCUS_RING} ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Attendance Rate</span>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className={`mt-2.5 text-3xl font-bold tracking-tight font-mono ${headingText}`}>
            {avgAttendance}%
          </div>
          <p
            className={`mt-1.5 text-xs font-medium ${
              atRiskCount > 0
                ? isLight ? "text-rose-600" : "text-rose-400"
                : isLight ? "text-emerald-600" : "text-emerald-400"
            }`}
          >
            {atRiskCount > 0 ? `${atRiskCount} scholars flagged for review` : "All scholars compliant"}
          </p>
        </button>

        {/* KPI 4: Tuition Collection */}
        <button
          type="button"
          onClick={() => setActiveView("finance")}
          className={`text-left p-5 rounded-2xl border backdrop-blur-xl transition hover:border-teal-500/40 cursor-pointer ${FOCUS_RING} ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Tuition Collected</span>
            <CreditCard className="h-4 w-4 text-teal-500" />
          </div>
          <div className={`mt-2.5 text-3xl font-bold tracking-tight font-mono ${headingText}`}>
            {paidTuitionPercent}%
          </div>
          <p className={`mt-1.5 text-xs ${mutedText}`}>
            {invoiceSummary.pendingCount > 0
              ? `$${Math.round(invoiceSummary.pending).toLocaleString()} pending (${invoiceSummary.pendingCount})`
              : "All invoices settled"}
          </p>
        </button>
      </div>

      {/* 3. Performance Overview (7 cols) + Important Updates / Action Required (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* GPA Distribution Chart */}
        <div className={`lg:col-span-7 rounded-2xl border p-6 backdrop-blur-xl flex flex-col justify-between ${cardSurface}`}>
          <div>
            <div className={`flex items-center justify-between gap-4 pb-4 border-b ${dividerClass}`}>
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                  <h2 className={`text-base font-semibold ${headingText}`}>Academic Performance Distribution</h2>
                </div>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  GPA cohort breakdown across active scholar transcripts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("reports")}
                className={`text-xs font-medium text-blue-500 hover:text-blue-400 flex items-center gap-1 cursor-pointer rounded px-2 py-1 ${FOCUS_RING}`}
              >
                <span>Analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5">
              <InteractiveBarChart
                data={gpaBuckets.map((b) => ({
                  ...b,
                  fullLabel: b.label,
                  meta: b.sub
                }))}
                valueKey="count"
                labelKey="shortLabel"
                secondaryLabel="GPA Tiers"
                isLight={isLight}
                formatValue={(v) => `${v} Scholars`}
              />
            </div>
          </div>

          <div className={`mt-5 pt-4 border-t flex items-center justify-between text-xs ${dividerClass} ${mutedText}`}>
            <span>Total evaluated cohort: {gpaBuckets.reduce((acc, b) => acc + b.count, 0)}</span>
            {atRiskCount > 0 ? (
              <span className={`font-medium ${isLight ? "text-rose-600" : "text-rose-400"}`}>
                {atRiskCount} below threshold
              </span>
            ) : (
              <span className={`font-medium ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                All cohorts on track
              </span>
            )}
          </div>
        </div>

        {/* Action Required / Pending Attention Panel */}
        <div className={`lg:col-span-5 rounded-2xl border p-6 backdrop-blur-xl flex flex-col justify-between ${cardSurface}`}>
          <div>
            <div className={`flex items-center justify-between pb-4 border-b mb-4 ${dividerClass}`}>
              <div className="flex items-center gap-2">
                <AlertTriangle className={`h-4 w-4 ${atRiskCount > 0 || invoiceSummary.overdueCount > 0 ? "text-amber-500" : "text-emerald-500"}`} />
                <h2 className={`text-base font-semibold ${headingText}`}>Action Required</h2>
              </div>
              <span
                className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
                  atRiskCount > 0 || invoiceSummary.overdueCount > 0
                    ? isLight
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                    : isLight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                }`}
              >
                {atRiskCount > 0 || invoiceSummary.overdueCount > 0 ? "Needs Attention" : "All Clear"}
              </span>
            </div>

            <div className="space-y-3">
              {/* Alert 1: Attendance & Academic Risk */}
              <div className={`p-4 rounded-xl border ${innerRowSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-xs font-semibold ${headingText}`}>
                      {atRiskCount > 0
                        ? `${atRiskCount} Scholar${atRiskCount === 1 ? "" : "s"} Flagged At-Risk`
                        : "Attendance & GPA Healthy"}
                    </div>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      {atRiskCount > 0
                        ? "Attendance under 75% or GPA under 2.50 threshold."
                        : "No scholars currently fall below compliance thresholds."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView("attendance")}
                    className={`text-xs font-semibold text-blue-500 hover:text-blue-400 whitespace-nowrap cursor-pointer ${FOCUS_RING}`}
                  >
                    Review →
                  </button>
                </div>

                {atRiskScholars.length > 0 && (
                  <div className={`mt-3 pt-2.5 border-t space-y-1.5 ${dividerClass}`}>
                    {atRiskScholars.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-[11px]">
                        <span className={`font-medium truncate ${headingText}`}>{s.name}</span>
                        <span className={`font-mono ${isLight ? "text-rose-600" : "text-rose-400"}`}>
                          {Math.round(s.attendance || 0)}% att • {Number(s.gpa || 0).toFixed(2)} GPA
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Alert 2: Pending / Overdue Tuition Invoices */}
              <div className={`p-4 rounded-xl border ${innerRowSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-xs font-semibold ${headingText}`}>
                      {invoiceSummary.pendingCount > 0
                        ? `${invoiceSummary.pendingCount} Unpaid Tuition Invoice${invoiceSummary.pendingCount === 1 ? "" : "s"}`
                        : "All Tuition Invoices Cleared"}
                    </div>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      {invoiceSummary.pendingCount > 0
                        ? `$${Math.round(invoiceSummary.pending).toLocaleString()} outstanding${
                            invoiceSummary.overdueCount > 0 ? ` (${invoiceSummary.overdueCount} overdue)` : ""
                          }.`
                        : `$${Math.round(invoiceSummary.collected).toLocaleString()} collected cleanly.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView("finance")}
                    className={`text-xs font-semibold text-blue-500 hover:text-blue-400 whitespace-nowrap cursor-pointer ${FOCUS_RING}`}
                  >
                    Finance →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-5 pt-4 border-t flex items-center justify-between text-xs ${dividerClass} ${mutedText}`}>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Live database telemetry
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveView("settings")}
                className={`font-medium hover:underline cursor-pointer ${FOCUS_RING}`}
              >
                System Settings
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Recent Activity (6 cols) + Campus Notices (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recent System Activity (Admin Audit Logs) or Top Honor Scholars (Faculty) */}
        <div className={`lg:col-span-6 rounded-2xl border p-6 backdrop-blur-xl ${cardSurface}`}>
          <div className={`flex items-center justify-between pb-4 border-b mb-4 ${dividerClass}`}>
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <Activity className="h-4 w-4 text-blue-500" />
              ) : (
                <Award className="h-4 w-4 text-amber-500" />
              )}
              <h2 className={`text-base font-semibold ${headingText}`}>
                {isAdmin ? "Recent Admin Activity" : "Top Academic Standing"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveView(isAdmin ? "settings" : "gradebook")}
              className={`text-xs font-medium text-blue-500 hover:text-blue-400 flex items-center gap-1 cursor-pointer rounded px-1.5 py-0.5 ${FOCUS_RING}`}
            >
              <span>{isAdmin ? "Full Audit Log" : "Gradebook"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {isAdmin ? (
            logsLoading ? (
              <div className={`py-8 text-center text-xs ${mutedText}`}>Loading recent activity...</div>
            ) : recentLogs.length === 0 ? (
              <div className={`py-8 text-center text-xs ${mutedText}`}>
                No recent audit events recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${innerRowSurface}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-blue-500">
                          {log.action}
                        </span>
                        {log.entity_type && (
                          <span className={`text-[11px] font-mono truncate ${mutedText}`}>
                            • {log.entity_type} {log.entity_id ? `(${log.entity_id})` : ""}
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] truncate mt-0.5 ${mutedText}`}>
                        {log.user_email || "System"} {log.details ? `— ${log.details}` : ""}
                      </div>
                    </div>
                    <span className={`text-[10px] font-mono whitespace-nowrap flex-shrink-0 ${mutedText}`}>
                      {log.created_at ? new Date(log.created_at).toLocaleDateString() : "Recent"}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              {honorStudents.length === 0 ? (
                <div className={`py-8 text-center text-xs ${mutedText}`}>No scholar transcripts available yet.</div>
              ) : (
                honorStudents.map((honorScholar) => (
                  <div
                    key={honorScholar.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${innerRowSurface}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={honorScholar.avatar}
                        alt={honorScholar.name}
                        className={`h-8 w-8 rounded-full object-cover border ${isLight ? "border-slate-200" : "border-white/10"}`}
                      />
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold truncate ${headingText}`}>{honorScholar.name}</div>
                        <div className={`text-[11px] font-mono truncate ${mutedText}`}>{honorScholar.department}</div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                        isLight
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                      }`}
                    >
                      {Number(honorScholar.gpa || 0).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Recent Campus Notices */}
        <div className={`lg:col-span-6 rounded-2xl border p-6 backdrop-blur-xl ${cardSurface}`}>
          <div className={`flex items-center justify-between pb-4 border-b mb-4 ${dividerClass}`}>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-500" />
              <h2 className={`text-base font-semibold ${headingText}`}>Recent Campus Notices</h2>
            </div>
            {(isAdmin || isTeacher) && (
              <button
                type="button"
                onClick={() => openStudentModal("add_notice")}
                className={`text-xs font-semibold text-blue-500 hover:text-blue-400 flex items-center gap-1 cursor-pointer rounded px-1.5 py-0.5 ${FOCUS_RING}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Notice</span>
              </button>
            )}
          </div>

          {latestNotices.length === 0 ? (
            <div className={`py-8 text-center text-xs ${mutedText}`}>
              No active campus notices published.
            </div>
          ) : (
            <div className="space-y-2.5">
              {latestNotices.map((notice) => (
                <div
                  key={notice.id}
                  className={`p-3.5 rounded-xl border transition flex items-start justify-between gap-3 ${innerRowSurface}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                          notice.priority === "Urgent"
                            ? isLight
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-rose-500/10 text-rose-300 border-rose-500/20"
                            : notice.priority === "High"
                            ? isLight
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                            : isLight
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                        }`}
                      >
                        {notice.priority || "Normal"}
                      </span>
                      <span className={`text-[11px] font-mono ${mutedText}`}>{notice.date || "Today"}</span>
                    </div>
                    <h4 className={`text-xs font-semibold truncate ${headingText}`}>{notice.title}</h4>
                    <p className={`text-xs mt-0.5 line-clamp-1 ${mutedText}`}>{notice.content}</p>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        requestConfirm({
                          title: "Delete Campus Notice",
                          badge: notice.category || "ACADEMIC",
                          message: `Delete notice "${notice.title}"?`,
                          detail: "This dispatch will be removed from all portal dashboards.",
                          confirmLabel: "Delete Notice",
                          tone: "danger",
                          onConfirm: () => deleteNotice(notice.id)
                        });
                      }}
                      className={`p-1.5 rounded-lg transition cursor-pointer flex-shrink-0 ${FOCUS_RING} ${
                        isLight
                          ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          : "text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                      }`}
                      title="Delete Notice"
                      aria-label={`Delete notice ${notice.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
