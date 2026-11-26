import React, { useEffect, useMemo } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  InteractiveBarChart,
  InteractiveAreaTrendChart,
  InteractiveTuitionChart
} from "@/components/ui/InteractiveCharts";
import {
  BarChart3,
  TrendingUp,
  Users,
  Award,
  CalendarCheck,
  CreditCard,
  FileSpreadsheet,
  FileJson,
  Sparkles,
  ArrowUpRight
} from "lucide-react";

export const ReportsView = () => {
  const { students, ensureFullRoster, stats, invoices, sectionRecords = [], isLight, addToast } = useStudentSystem();

  useEffect(() => {
    ensureFullRoster?.();
  }, [ensureFullRoster]);

  // Calculations for institutional analytics
  const totalScholars = students.length || stats.totalStudents || 0;
  const avgGpa = stats.avgGpa || "3.42";
  const avgAttendance = stats.avgAttendance || 88;
  const totalBilled = stats.totalBilled || 0;
  const totalCollected = stats.totalCollected || 0;
  const collectionPercent = stats.paidTuitionPercent || (totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0);

  // Department distribution
  const deptCounts = students.reduce((acc, s) => {
    const d = s.department || "Other";
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  // GPA Distribution
  const gpaBuckets = [
    { label: "3.80 - 4.00 (High Honors)", count: students.filter((s) => s.gpa >= 3.8).length, color: "bg-amber-400" },
    { label: "3.50 - 3.79 (Dean's List)", count: students.filter((s) => s.gpa >= 3.5 && s.gpa < 3.8).length, color: "bg-amber-500" },
    { label: "3.00 - 3.49 (Good Standing)", count: students.filter((s) => s.gpa >= 3.0 && s.gpa < 3.5).length, color: "bg-blue-400" },
    { label: "2.00 - 2.99 (Satisfactory)", count: students.filter((s) => s.gpa >= 2.0 && s.gpa < 3.0).length, color: "bg-slate-400" },
    { label: "< 2.00 (Academic Warning)", count: students.filter((s) => s.gpa < 2.0).length, color: "bg-rose-500" }
  ];

  // Attendance brackets
  const atRiskAttendance = students.filter((s) => (s.attendance !== undefined ? s.attendance : 100) < 75);
  const satisfactoryAttendance = students.filter((s) => {
    const att = s.attendance !== undefined ? s.attendance : 100;
    return att >= 75 && att < 90;
  });
  const highAttendance = students.filter((s) => (s.attendance !== undefined ? s.attendance : 100) >= 90);

  // Department GPA & Enrollment series for interactive bar chart
  const departmentChartData = useMemo(() => {
    if (stats?.departmentStats?.length > 0) {
      return stats.departmentStats.map((d) => ({
        label: d.department,
        fullLabel: d.department,
        count: Number(d.count || 0),
        meta: `Avg GPA ${d.avgGpa ?? "0.00"} • ${d.avgAttendance ?? 100}% Att`,
        hex: "#fbbf24",
        hexEnd: "#d97706"
      }));
    }
    return Object.entries(deptCounts).map(([dept, count]) => {
      const cohort = students.filter((s) => (s.department || "Other") === dept && Number(s.gpa) > 0);
      const meanGpa = cohort.length > 0
        ? (cohort.reduce((acc, s) => acc + Number(s.gpa), 0) / cohort.length).toFixed(2)
        : "0.00";
      return {
        label: dept,
        fullLabel: dept,
        count,
        meta: `Avg GPA ${meanGpa}`,
        hex: "#fbbf24",
        hexEnd: "#d97706"
      };
    });
  }, [stats, deptCounts, students]);

  // Interactive GPA chart series
  const gpaChartData = [
    { label: "3.8–4.0", fullLabel: "3.80 - 4.00 (High Honors)", count: gpaBuckets[0].count, hex: "#fbbf24", hexEnd: "#d97706" },
    { label: "3.5–3.79", fullLabel: "3.50 - 3.79 (Dean's List)", count: gpaBuckets[1].count, hex: "#f59e0b", hexEnd: "#b45309" },
    { label: "3.0–3.49", fullLabel: "3.00 - 3.49 (Good Standing)", count: gpaBuckets[2].count, hex: "#38bdf8", hexEnd: "#2563eb" },
    { label: "2.0–2.99", fullLabel: "2.00 - 2.99 (Satisfactory)", count: gpaBuckets[3].count, hex: "#94a3b8", hexEnd: "#475569" },
    { label: "< 2.0", fullLabel: "< 2.00 (Academic Warning)", count: gpaBuckets[4].count, hex: "#fb7185", hexEnd: "#be123c" }
  ];

  // Interactive Attendance Timeline / Subject Attendance Series
  const attendanceTrendSeries = useMemo(() => {
    if (stats?.attendanceTrend?.length >= 2) {
      return stats.attendanceTrend.map((pt) => ({
        label: pt.date,
        shortLabel: String(pt.date).slice(5),
        rate: Number(pt.rate || 0),
        detail: `${pt.present || 0} Present • ${pt.late || 0} Late • ${pt.absent || 0} Absent`
      }));
    }
    const sem3Rows = sectionRecords.filter((r) => (r.semester || "").startsWith("3rd"));
    if (sem3Rows.length > 0) {
      const subjects = [
        { key: "ca301", label: "CA-301", max: 11 },
        { key: "ca302", label: "CA-302", max: 9 },
        { key: "ca304", label: "CA-304", max: 9 },
        { key: "ca305", label: "CA-305", max: 11 },
        { key: "ca391", label: "CA-391", max: 10 }
      ];
      return subjects.map((subj) => {
        const vals = sem3Rows.map((r) => Math.min(100, Math.round(((Number(r[subj.key]) || 0) / subj.max) * 100)));
        const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
        return {
          label: subj.label,
          shortLabel: subj.label,
          rate: avg,
          detail: `Avg across ${vals.length} section records`
        };
      });
    }
    return [];
  }, [stats, sectionRecords]);

  // Interactive Monthly Tuition Collection series
  const monthlyTuitionSeries = useMemo(() => {
    if (stats?.monthlyTuition?.length > 0) {
      return stats.monthlyTuition;
    }
    const map = {};
    invoices.forEach((inv) => {
      const rawDate = inv.issueDate || inv.issue_date || "2026-01";
      const month = String(rawDate).slice(0, 7) || "2026-01";
      if (!map[month]) map[month] = { month, collected: 0, outstanding: 0, billed: 0 };
      const amt = Number(inv.amount || 0);
      map[month].billed += amt;
      if (inv.status === "Paid") map[month].collected += amt;
      else map[month].outstanding += amt;
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
  }, [stats, invoices]);

  // Export functions
  const exportCsv = () => {
    const headers = ["ID", "Name", "Email", "Department", "Year", "GPA", "Attendance%", "TuitionStatus"];
    const rows = students.map((s) => [
      `"${s.id}"`,
      `"${s.name}"`,
      `"${s.email}"`,
      `"${s.department}"`,
      `"${s.year}"`,
      s.gpa,
      s.attendance,
      `"${s.tuition_status || s.tuitionStatus || "Paid"}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AuraAcademy_Analytics_Report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast("Institutional Analytics CSV exported successfully", "success");
  };

  const exportJson = () => {
    const data = {
      institution: "Aura Academy of Advanced Sciences",
      exportedAt: new Date().toISOString(),
      summary: {
        totalScholars,
        avgGpa,
        avgAttendance,
        collectionPercent,
        totalBilled,
        totalCollected
      },
      departmentDistribution: deptCounts,
      gpaBuckets,
      scholars: students
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `AuraAcademy_Telemetry_${Date.now()}.json`;
    link.click();
    addToast("Institutional JSON telemetry exported", "success");
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl border backdrop-blur-xl ${
          isLight
            ? "bg-gradient-to-r from-white/90 via-blue-50/80 to-indigo-50/75 border-slate-200/80 shadow-sm"
            : "bg-gradient-to-r from-[#0d142b]/80 via-[#0a0f21]/70 to-[#04060e]/80 border-white/[0.08]"
        }`}
      >
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wider font-semibold uppercase border ${
                isLight
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-amber-500/10 text-academic-gold border-amber-500/20"
              }`}
            >
              Institutional Intelligence
            </span>
            <span className={`text-[10px] font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Spring 2026
            </span>
          </div>
          <h1
            className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            Campus Telemetry & Analytics
            <Sparkles className={`h-4 w-4 ${isLight ? "text-amber-600" : "text-academic-gold"}`} />
          </h1>
          <p className={`text-xs mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Holistic academic performance, attendance distribution, and bursary liquidity analysis
          </p>
        </div>

        {/* Export Toolbar */}
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            className={`py-2 px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${FOCUS_RING} ${
              isLight
                ? "bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-sm"
                : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-white"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={exportJson}
            className={`py-2 px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${FOCUS_RING} ${
              isLight
                ? "bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-sm"
                : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-white"
            }`}
          >
            <FileJson className="h-3.5 w-3.5 text-blue-500" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Scholars */}
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Scholars</span>
            <Users className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{totalScholars}</div>
          <div className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-1">
            <ArrowUpRight className="h-3 w-3" /> 100% active roster
          </div>
        </div>

        {/* Institutional GPA */}
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Average GPA</span>
            <Award className="h-4 w-4 text-academic-gold" />
          </div>
          <div className="text-2xl font-black text-academic-gold font-mono">{avgGpa}</div>
          <div className="text-[10px] font-mono text-slate-400 mt-1">4.0 Scale Standard</div>
        </div>

        {/* Roll Call Attendance */}
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Attendance Index</span>
            <CalendarCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">{avgAttendance}%</div>
          <div className="text-[10px] font-mono text-slate-400 mt-1">
            {atRiskAttendance.length > 0 ? (
              <span className="text-rose-400 font-semibold">{atRiskAttendance.length} scholars at risk (&lt;75%)</span>
            ) : (
              <span className="text-emerald-400">All scholars above 75%</span>
            )}
          </div>
        </div>

        {/* Tuition Collection Efficiency */}
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Bursary Liquidity</span>
            <CreditCard className="h-4 w-4 text-teal-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{collectionPercent}%</div>
          <div className="text-[10px] font-mono text-slate-400 mt-1">
            ${totalCollected.toLocaleString()} of ${totalBilled.toLocaleString()} collected
          </div>
        </div>
      </div>

      {/* Main Analytics Telemetry Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Enrollment & GPA Telemetry */}
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-academic-gold" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Enrollment &amp; GPA by Department
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {departmentChartData.length} Faculties
            </span>
          </div>

          <InteractiveBarChart
            data={departmentChartData}
            valueKey="count"
            labelKey="label"
            secondaryLabel="Avg GPA"
            isLight={isLight}
            formatValue={(v) => `${v} Scholars`}
          />
        </div>

        {/* GPA Bell Curve Distribution */}
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Academic GPA Distribution
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Cumulative Records</span>
          </div>

          <InteractiveBarChart
            data={gpaChartData}
            valueKey="count"
            labelKey="label"
            secondaryLabel="GPA Distribution"
            isLight={isLight}
            formatValue={(v) => `${v} Scholars`}
          />
        </div>

        {/* Attendance Trend Over Time + Risk Telemetry */}
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Attendance Trend &amp; Risk Telemetry
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">75% Warning Threshold</span>
          </div>

          <InteractiveAreaTrendChart
            data={attendanceTrendSeries}
            isLight={isLight}
          />

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <span className="text-[10px] font-mono text-emerald-400 block mb-1">Satisfactory (&ge;90%)</span>
              <span className="text-lg font-bold font-mono text-white">{highAttendance.length}</span>
            </div>
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
              <span className="text-[10px] font-mono text-amber-400 block mb-1">Moderate (75-89%)</span>
              <span className="text-lg font-bold font-mono text-white">{satisfactoryAttendance.length}</span>
            </div>
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
              <span className="text-[10px] font-mono text-rose-400 block mb-1">At Risk (&lt;75%)</span>
              <span className="text-lg font-bold font-mono text-rose-400">{atRiskAttendance.length}</span>
            </div>
          </div>

          {atRiskAttendance.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-xs font-bold text-slate-300 block">Scholars Requiring Intervention:</span>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {atRiskAttendance.map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white block">{s.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {s.id} • {s.department}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-rose-400">
                      {s.attendance}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Monthly Bursary Tuition Collection Chart */}
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Monthly Tuition Collection
              </h3>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 font-bold">
              {collectionPercent}% Settled
            </span>
          </div>

          <InteractiveTuitionChart
            data={monthlyTuitionSeries}
            isLight={isLight}
          />

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <span className="text-[10px] font-mono text-slate-400 block">Total Collected</span>
              <span className="text-lg font-bold font-mono text-emerald-400">
                ${totalCollected.toLocaleString()} USD
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <span className="text-[10px] font-mono text-slate-400 block">Outstanding Balance</span>
              <span className="text-lg font-bold font-mono text-amber-400">
                ${Math.max(0, totalBilled - totalCollected).toLocaleString()} USD
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
