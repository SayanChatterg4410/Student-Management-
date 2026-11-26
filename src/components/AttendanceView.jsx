import React, { useState, useMemo, useEffect } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { departmentsList } from "@/data/mockData";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  CalendarCheck,
  Check,
  X,
  Clock,
  Calendar,
  CheckCircle2,
  Sparkles,
  Filter,
  Radio,
  AlertTriangle,
  Search,
  Download,
  Edit2,
  Save,
  FileSpreadsheet,
  Users,
  Flag
} from "lucide-react";

const SUBJECT_COLUMNS = [
  { key: "ca301", totalKey: "ca301_total", label: "CA-301", name: "Data Science" },
  { key: "ca302", totalKey: "ca302_total", label: "CA-302", name: "Software Engineering" },
  { key: "ca303", totalKey: "ca303_total", label: "CA-303", name: "Computer Networks" },
  { key: "ca304", totalKey: "ca304_total", label: "CA-304", name: "Design & Analysis of Algorithm" },
  { key: "ca305", totalKey: "ca305_total", label: "CA-305", name: "Cyber Security" },
  { key: "ca391", totalKey: "ca391_total", label: "CA-391", name: "Lab / Practical" }
];

export const AttendanceView = () => {
  const {
    students,
    ensureFullRoster,
    attendanceRecords,
    myAttendanceData,
    sectionSheets,
    sectionRecords,
    updateSectionAttendanceRow,
    markAttendance,
    markAllPresent,
    dispatchAttendanceWarning,
    selectedDate,
    setSelectedDate,
    isAdmin,
    isTeacher,
    isStudent,
    isLight,
    currentScholar,
    addToast
  } = useStudentSystem();

  const [attendanceMode, setAttendanceMode] = useState("section"); // 'section' | 'daily'

  useEffect(() => {
    if (!isStudent) ensureFullRoster?.({ includeGrades: false });
  }, [isStudent, ensureFullRoster]);
  const [activeSemester, setActiveSemester] = useState("3rd Sem");
  const [activeSection, setActiveSection] = useState("Sec-A");
  const [sectionSearch, setSectionSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all"); // 'all' | 'below50' | 'below75' | 'compliant' | 'flagged'
  const [editingRowId, setEditingRowId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [isSavingRow, setIsSavingRow] = useState(false);

  const [filterDept, setFilterDept] = useState("All Departments");
  const [dailySemester, setDailySemester] = useState("3rd Sem");
  const [dailySection, setDailySection] = useState("All");
  const [onlyAtRisk, setOnlyAtRisk] = useState(false);

  const getPercentagePillClass = (pct) => {
    const val = Number(pct || 0);
    if (val >= 75) {
      return isLight
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    }
    if (val >= 50) {
      return isLight
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-amber-500/15 text-amber-300 border-amber-500/30";
    }
    return isLight
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-rose-500/15 text-rose-400 border-rose-500/30";
  };

  const stickyCellSurface = isLight
    ? "bg-white/95 backdrop-blur-xl"
    : "bg-[#060d1c]/95 backdrop-blur-xl";

  const scholar = currentScholar || null;

  // Map student_id -> section register roll order & exam roll number
  const sectionRollByStudentId = useMemo(() => {
    const map = new Map();
    for (const r of sectionRecords) {
      if (!r.student_id) continue;
      map.set(r.student_id, {
        rowOrder: Number(r.row_order || 0),
        section: r.section || "",
        examRollNo: r.exam_roll_no || ""
      });
    }
    return map;
  }, [sectionRecords]);

  // Faculty/Admin daily roll-call calculations for selected date (section-wise roll order)
  const todayAttendance = attendanceRecords[selectedDate] || {};
  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        const meta = sectionRollByStudentId.get(s.id);
        const studentSection = s.section || meta?.section || "";
        const matchesSemester =
          dailySemester === "All" ||
          (s.semester || "").startsWith(dailySemester);
        const matchesSection =
          dailySection === "All" ||
          studentSection === dailySection;
        const matchesDept =
          filterDept === "All Departments" ||
          s.department === filterDept ||
          (Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.includes(filterDept)) ||
          (Array.isArray(s.grades) && s.grades.some((g) => g.title === filterDept));
        const matchesRisk = !onlyAtRisk || (s.attendance !== undefined && s.attendance < 75);
        return matchesSemester && matchesSection && matchesDept && matchesRisk;
      })
      .sort((a, b) => {
        const metaA = sectionRollByStudentId.get(a.id);
        const metaB = sectionRollByStudentId.get(b.id);
        const secA = a.section || metaA?.section || "ZZZ";
        const secB = b.section || metaB?.section || "ZZZ";
        if (secA !== secB) return secA.localeCompare(secB);
        const rollA = metaA?.rowOrder || Number.MAX_SAFE_INTEGER;
        const rollB = metaB?.rowOrder || Number.MAX_SAFE_INTEGER;
        if (rollA !== rollB) return rollA - rollB;
        return String(a.id).localeCompare(String(b.id));
      });
  }, [students, sectionRollByStudentId, dailySemester, dailySection, filterDept, onlyAtRisk]);

  const presentCount = filteredStudents.filter((s) => todayAttendance[s.id] === "Present").length;
  const absentCount = filteredStudents.filter((s) => todayAttendance[s.id] === "Absent").length;
  const lateCount = filteredStudents.filter((s) => todayAttendance[s.id] === "Late").length;
  const recordedCount = presentCount + absentCount + lateCount;
  const presentPercentage =
    recordedCount > 0 ? Math.round(((presentCount + lateCount * 0.5) / recordedCount) * 100) : 0;

  const activeColumns = useMemo(() => {
    const semDigit = activeSemester.startsWith("1")
      ? "1"
      : activeSemester.startsWith("2")
      ? "2"
      : activeSemester.startsWith("4")
      ? "4"
      : "3";
    return SUBJECT_COLUMNS.map((col, idx) => ({
      ...col,
      label: idx === 5 ? `CA-${semDigit}91` : `CA-${semDigit}0${idx + 1}`
    }));
  }, [activeSemester]);

  // Section-wise register memoized calculations
  const currentSheet = useMemo(
    () => sectionSheets.find((s) => s.semester === activeSemester && s.section === activeSection) || null,
    [sectionSheets, activeSemester, activeSection]
  );

  const currentSectionRows = useMemo(
    () => sectionRecords.filter((r) => r.semester === activeSemester && r.section === activeSection),
    [sectionRecords, activeSemester, activeSection]
  );

  const filteredSectionRows = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    return currentSectionRows.filter((row) => {
      if (
        q &&
        !row.student_name.toLowerCase().includes(q) &&
        !(row.exam_roll_no || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      if (sectionFilter === "below50") return row.percentage < 50;
      if (sectionFilter === "below75") return row.percentage < 75;
      if (sectionFilter === "compliant") return row.percentage >= 75;
      if (sectionFilter === "flagged") return Boolean(row.is_flagged_name);
      return true;
    });
  }, [currentSectionRows, sectionSearch, sectionFilter]);

  const sectionStats = useMemo(() => {
    const total = currentSectionRows.length;
    if (total === 0) {
      return { total: 0, avgPct: 0, below50: 0, below75: 0, compliant: 0, flagged: 0 };
    }
    const avgPct = Math.round(
      currentSectionRows.reduce((sum, r) => sum + (Number(r.percentage) || 0), 0) / total
    );
    const below50 = currentSectionRows.filter((r) => r.percentage < 50).length;
    const below75 = currentSectionRows.filter((r) => r.percentage < 75).length;
    const compliant = currentSectionRows.filter((r) => r.percentage >= 75).length;
    const flagged = currentSectionRows.filter((r) => Boolean(r.is_flagged_name)).length;
    return { total, avgPct, below50, below75, compliant, flagged };
  }, [currentSectionRows]);

  const startEditRow = (row) => {
    setEditingRowId(row.id);
    setEditDraft({
      ca301: row.ca301 ?? "",
      ca302: row.ca302 ?? "",
      ca303: row.ca303 ?? "",
      ca304: row.ca304 ?? "",
      ca305: row.ca305 ?? "",
      ca391: row.ca391 ?? "",
      total_attended: row.total_attended,
      percentage: row.percentage,
      is_flagged_name: Boolean(row.is_flagged_name)
    });
  };

  const handleSaveEditRow = async (rowId) => {
    setIsSavingRow(true);
    const toNullableInt = (v) => (v === "" || v === null || v === undefined ? null : Math.max(0, parseInt(v, 10) || 0));
    const payload = {
      ca301: toNullableInt(editDraft.ca301),
      ca302: toNullableInt(editDraft.ca302),
      ca303: toNullableInt(editDraft.ca303),
      ca304: toNullableInt(editDraft.ca304),
      ca305: toNullableInt(editDraft.ca305),
      ca391: toNullableInt(editDraft.ca391),
      is_flagged_name: Boolean(editDraft.is_flagged_name)
    };
    const ok = await updateSectionAttendanceRow(rowId, payload);
    setIsSavingRow(false);
    if (ok) {
      setEditingRowId(null);
      setEditDraft({});
    }
  };

  const exportSectionCSV = () => {
    if (filteredSectionRows.length === 0) {
      addToast("No records in current filter to export.", "info");
      return;
    }
    const headers = [
      "Semester",
      "Section",
      "Exam. Roll No.",
      "Student's Name",
      ...activeColumns.map((c) => c.label),
      "TOTAL",
      "%GE"
    ];
    const rows = filteredSectionRows.map((r) => [
      r.semester,
      r.section,
      `"${r.exam_roll_no}"`,
      `"${r.student_name}"`,
      r.ca301 ?? "",
      r.ca302 ?? "",
      r.ca303 ?? "",
      r.ca304 ?? "",
      r.ca305 ?? "",
      r.ca391 ?? "",
      r.total_attended,
      r.percentage
    ]);
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", `ATTENDANCE_${activeSemester.replace(/\s+/g, "_")}_${activeSection}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${filteredSectionRows.length} rows for ${activeSection}.`, "success");
  };

  // ==========================================
  // 1. STUDENT VIEW: REAL PERSONAL ATTENDANCE TELEMETRY
  // ==========================================
  if (isStudent) {
    const sectionRec = myAttendanceData?.sectionRecord || null;
    const sectionMeta = myAttendanceData?.sectionMeta || null;
    const historyLogs = myAttendanceData?.history || [];
    const summary = myAttendanceData?.summary || {
      totalSessions: 0,
      presentCount: 0,
      lateCount: 0,
      absentCount: 0,
      rate: scholar?.attendance ?? 100
    };
    const enrolledCourses = myAttendanceData?.enrolledCourses || [];

    const personalAttendance = sectionRec ? sectionRec.percentage : summary.rate;
    const totalAttended = sectionRec ? sectionRec.total_attended : summary.presentCount;
    const totalClasses = sectionMeta ? sectionMeta.total_classes : summary.totalSessions;
    const standingLabel =
      personalAttendance >= 75
        ? "Good Standing"
        : personalAttendance >= 50
        ? "Warning (<75%)"
        : "Critical (<50%)";

    const subjectBreakdown = sectionRec
      ? SUBJECT_COLUMNS.map((col) => {
          const attended = sectionRec[col.key];
          const total = sectionMeta ? sectionMeta[col.totalKey] : null;
          const rate =
            attended !== null && attended !== undefined && total
              ? Math.min(100, Math.round((attended / total) * 100))
              : null;
          return {
            code: col.label,
            name: col.name,
            attended,
            total,
            rate
          };
        })
      : [];

    return (
      <div className="space-y-8 pb-20 max-w-7xl mx-auto">
        {/* Header Atmosphere & Date Control */}
        <div className={`pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b ${isLight ? "border-slate-900/[0.07]" : "border-white/[0.05]"}`}>
          <div className="space-y-2 max-w-2xl">
            <div className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span>
                {sectionRec
                  ? `3rd Sem Register • ${sectionRec.section} • Roll ${sectionRec.exam_roll_no}`
                  : "Live Institutional Attendance Telemetry"}
              </span>
            </div>
            <h1 className={`text-3xl sm:text-5xl font-semibold tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>
              My Attendance Telemetry
            </h1>
            <p className={`text-sm font-light leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Verified subject-wise class counts and daily roll-call logs synced directly from the institutional database.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 border rounded-full px-4 py-2 text-xs backdrop-blur-md ${isLight ? "bg-white/80 border-slate-200 text-slate-700 shadow-sm" : "bg-black/40 border-white/[0.08] text-slate-200"}`}>
              <Calendar className="h-3.5 w-3.5 text-blue-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`bg-transparent border-none outline-none cursor-pointer font-mono text-xs ${isLight ? "text-slate-700" : "text-slate-200"}`}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-mono">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{sectionRec ? sectionRec.section : "Live DB Sync"}</span>
            </div>
          </div>
        </div>

        {/* Low Attendance Warning Alert */}
        {personalAttendance < 75 && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-xs text-rose-300">
            <AlertTriangle className="h-5 w-5 text-rose-400 flex-shrink-0" />
            <div>
              <span className="font-bold text-white block">
                Official Attendance Warning: {personalAttendance}%
              </span>
              <span className="text-slate-300">
                Your attendance is below the institutional 75% requirement. Please consult your academic advisor.
              </span>
            </div>
          </div>
        )}

        {/* Floating Telemetry Strip (Real Personal Metrics) */}
        <div className={`py-7 px-6 sm:px-10 rounded-3xl border backdrop-blur-xl ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/20 border-white/[0.06]"}`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-1">
              <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Personal Attendance</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${
                    personalAttendance < 50
                      ? "text-rose-400"
                      : personalAttendance < 75
                      ? "text-amber-300"
                      : "text-emerald-400"
                  }`}
                >
                  {personalAttendance}%
                </span>
              </div>
              <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {sectionRec ? `${sectionRec.semester} (${sectionRec.section})` : "Overall recorded rate"}
              </p>
            </div>

            <div className={`space-y-1 sm:border-l sm:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
              <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                <span>Sessions Attended</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                  {totalAttended}
                </span>
                <span className={`text-xs font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>/ {totalClasses} Classes</span>
              </div>
              <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {sectionRec ? "From official 3rd Sem ledger" : "Daily roll-call sessions"}
              </p>
            </div>

            <div className={`space-y-1 border-t sm:border-t-0 lg:border-l pt-5 sm:pt-0 lg:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
              <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span>Late / Absent Logs</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-semibold text-amber-500 tracking-tight font-mono">
                  {summary.lateCount}
                </span>
                <span className={`text-xs font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                  Late • {summary.absentCount} Absent
                </span>
              </div>
              <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>Recorded daily roll calls</p>
            </div>

            <div className={`space-y-1 border-t sm:border-t-0 border-l-0 sm:border-l pt-5 sm:pt-0 sm:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
              <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                <span>Academic Standing</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-xl sm:text-2xl font-semibold tracking-tight font-sans ${
                    personalAttendance >= 75
                      ? "text-blue-300"
                      : personalAttendance >= 50
                      ? "text-amber-300"
                      : "text-rose-400"
                  }`}
                >
                  {standingLabel}
                </span>
              </div>
              <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {personalAttendance >= 75 ? "Eligible for examinations" : "75% minimum threshold"}
              </p>
            </div>
          </div>
        </div>

        {/* Section 1: Subject-by-Subject 3rd Sem Attendance OR Enrolled Courses */}
        <div className={`rounded-3xl border p-6 sm:p-9 backdrop-blur-xl ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b mb-6 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
            <div className="flex items-center gap-3">
              <Radio className="h-4 w-4 text-blue-400" />
              <div>
                <h3 className={`text-lg font-semibold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                  {sectionRec
                    ? `3rd Sem Subject Attendance Breakdown (${sectionRec.section})`
                    : "Enrolled Course Modules"}
                </h3>
                <p className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                  {sectionRec
                    ? "Exact subject-wise class attendance from ATTENDANCE 3RD SEM register"
                    : "Your active course enrollments synced from the curriculum catalog"}
                </p>
              </div>
            </div>
            <span className={`text-xs font-mono border px-3 py-1 rounded-full ${isLight ? "text-slate-500 bg-slate-50 border-slate-200" : "text-slate-400 bg-white/[0.03] border-white/[0.06]"}`}>
              {sectionRec ? `${SUBJECT_COLUMNS.length} Papers` : `${enrolledCourses.length} Enrolled Modules`}
            </span>
          </div>

          {sectionRec ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {subjectBreakdown.map((item) => (
                <div
                  key={item.code}
                  className={`p-5 rounded-2xl border transition flex flex-col justify-between ${isLight ? "bg-white/70 hover:bg-white/90 border-slate-200" : "bg-white/[0.02] hover:bg-white/[0.04] border-white/[0.05]"}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full border ${isLight ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-blue-500/10 text-blue-300 border-blue-500/20"}`}>
                      {item.code}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold ${
                        item.rate === null
                          ? isLight ? "text-slate-400" : "text-slate-400"
                          : item.rate < 50
                          ? "text-rose-500"
                          : item.rate < 75
                          ? "text-amber-500"
                          : "text-emerald-500"
                      }`}
                    >
                      {item.rate !== null ? `${item.rate}%` : "N/A"}
                    </span>
                  </div>
                  <div className={`text-xs font-medium mb-3 truncate ${isLight ? "text-slate-900" : "text-white"}`} title={item.name}>
                    {item.name}
                  </div>
                  <div className="space-y-2">
                    <div className={`flex justify-between text-xs font-mono ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      <span>Classes Attended</span>
                      <span className={isLight ? "text-slate-700" : "text-slate-200"}>
                        {item.attended ?? "—"} {item.total ? `/ ${item.total}` : ""}
                      </span>
                    </div>
                    <div className={`w-full rounded-full h-1.5 overflow-hidden ${isLight ? "bg-slate-200" : "bg-white/[0.05]"}`}>
                      <div
                        className={`h-full rounded-full ${
                          item.rate === null
                            ? isLight ? "bg-slate-300" : "bg-slate-600"
                            : item.rate < 50
                            ? "bg-rose-500"
                            : item.rate < 75
                            ? "bg-amber-400"
                            : "bg-gradient-to-r from-emerald-500 to-teal-400"
                        }`}
                        style={{ width: `${item.rate ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : enrolledCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {enrolledCourses.map((course) => (
                <div
                  key={course.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between ${isLight ? "bg-white/70 border-slate-200" : "bg-white/[0.02] border-white/[0.05]"}`}
                >
                  <div>
                    <span className={`font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full border ${isLight ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-blue-500/10 text-blue-300 border-blue-500/20"}`}>
                      {course.code}
                    </span>
                    <h4 className={`text-sm font-semibold tracking-tight mt-2 ${isLight ? "text-slate-900" : "text-white"}`}>{course.title}</h4>
                    <p className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      {course.instructor} • {course.schedule}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`text-center py-10 text-xs ${isLight ? "text-slate-400" : "text-slate-400"}`}>
              No subject-level attendance records or course enrollments found yet.
            </div>
          )}
        </div>

        {/* Section 2: Real Daily Roll Call History */}
        <div className={`rounded-3xl border p-6 sm:p-9 backdrop-blur-xl ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
          <div className={`flex items-center justify-between pb-6 border-b mb-6 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <div>
                <h3 className={`text-lg font-semibold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                  Daily Roll-Call History
                </h3>
                <p className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                  Official dated attendance entries recorded by faculty & administration
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              {historyLogs.length} Records
            </span>
          </div>

          {historyLogs.length === 0 ? (
            <div className={`text-center py-10 text-xs ${isLight ? "text-slate-400" : "text-slate-400"}`}>
              No individual daily roll-call scans have been logged for your account yet.
            </div>
          ) : (
            <div className="space-y-3">
              {historyLogs.map((log, index) => (
                <div
                  key={`${log.date}-${index}`}
                  className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isLight ? "bg-slate-50/80 hover:bg-white border-slate-200" : "bg-white/[0.02] hover:bg-white/[0.04] border-white/[0.05]"}`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`h-9 w-9 rounded-xl border flex items-center justify-center flex-shrink-0 ${isLight ? "bg-blue-50 border-blue-200" : "bg-black/40 border-white/10"}`}>
                      <CalendarCheck className="h-4 w-4 text-blue-400" />
                    </div>
                    <div>
                      <div className={`text-xs font-medium ${isLight ? "text-slate-800" : "text-white"}`}>Institutional Roll Call</div>
                      <div className={`text-[11px] font-light mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        Recorded: {log.recorded_at || log.date}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:flex-shrink-0">
                    <div className={`text-right font-mono text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>{log.date}</div>
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-mono border ${
                        log.status === "Present"
                          ? isLight ? "bg-emerald-50 text-emerald-700 border-emerald-300" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : log.status === "Late"
                          ? isLight ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                          : isLight ? "bg-rose-50 text-rose-700 border-rose-300" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. FACULTY & ADMIN VIEW: 3RD SEM SECTION REGISTER + DAILY ROLL CALL
  // ==========================================
  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Header Atmosphere & Mode Switcher */}
      <div className={`pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b ${isLight ? "border-slate-900/[0.07]" : "border-white/[0.05]"}`}>
        <div className="space-y-2 max-w-2xl">
          <div className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Biometric Sensor Sync • Lecture & Section Attendance</span>
          </div>
          <h1 className={`text-3xl sm:text-5xl font-semibold tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>
            {attendanceMode === "section" ? `${activeSemester} Attendance Register` : "Daily Attendance Telemetry"}
          </h1>
          <p className={`text-sm font-light leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {attendanceMode === "section"
              ? `Section-wise ${activeSemester} attendance ledger (Sec-A & Sec-B) across ${activeColumns[0].label} through ${activeColumns[5].label}.`
              : "Real-time classroom roll call and biometric badge check-ins across campus facilities."}
          </p>
        </div>

        {/* Mode Switcher + Context Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex p-1 rounded-full border ${
              isLight ? "bg-slate-100 border-slate-200" : "bg-black/50 border-white/[0.08]"
            }`}
          >
            <button
              onClick={() => setAttendanceMode("section")}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
                attendanceMode === "section"
                  ? "bg-blue-600 text-white shadow-sm"
                  : isLight
                  ? "text-slate-600 hover:text-slate-900"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Section Register</span>
            </button>
            <button
              onClick={() => setAttendanceMode("daily")}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
                attendanceMode === "daily"
                  ? "bg-blue-600 text-white shadow-sm"
                  : isLight
                  ? "text-slate-600 hover:text-slate-900"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>Daily Roll Call</span>
            </button>
          </div>

          {attendanceMode === "section" ? (
            <button
              onClick={exportSectionCSV}
              className={`px-4 py-2 rounded-full border text-xs font-medium flex items-center gap-2 transition cursor-pointer ${FOCUS_RING} ${
                isLight
                  ? "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm"
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-slate-200"
              }`}
            >
              <Download className={`h-3.5 w-3.5 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
              <span>Export {activeSection} CSV</span>
            </button>
          ) : (
            <>
              <div
                className={`flex items-center gap-2 border rounded-full px-4 py-2 text-xs backdrop-blur-md transition ${
                  isLight
                    ? "bg-white border-slate-200 hover:border-slate-300 text-slate-700 shadow-sm"
                    : "bg-black/40 border-white/[0.08] hover:border-white/[0.15] text-slate-200"
                }`}
              >
                <Calendar className={`h-3.5 w-3.5 ${isLight ? "text-blue-600" : "text-blue-400"}`} />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={`bg-transparent border-none outline-none cursor-pointer font-mono text-xs rounded ${FOCUS_RING} ${
                    isLight ? "text-slate-800" : "text-slate-200"
                  }`}
                />
              </div>
              <button
                onClick={() => markAllPresent(selectedDate, filteredStudents.map((s) => s.id))}
                disabled={filteredStudents.length === 0}
                className={`px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] flex items-center gap-2 transition active:scale-95 cursor-pointer ${FOCUS_RING}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Mark All Present</span>
              </button>
            </>
          )}
        </div>
      </div>

      {attendanceMode === "section" ? (
        <div className="space-y-6">
          {/* Semester Tabs + Section Workbook Tabs (Sec-A / Sec-B) + Stats */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={`inline-flex items-center gap-1 p-1.5 rounded-2xl border w-fit ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-black/40 border-white/[0.08]"
                }`}
              >
                {[
                  { id: "1st Sem", label: "Sem 1" },
                  { id: "2nd Sem", label: "Sem 2" },
                  { id: "3rd Sem", label: "Sem 3" },
                  { id: "4th Sem", label: "Sem 4" }
                ].map((sem) => (
                  <button
                    key={sem.id}
                    onClick={() => {
                      setActiveSemester(sem.id);
                      setEditingRowId(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold font-mono transition cursor-pointer ${FOCUS_RING} ${
                      activeSemester === sem.id
                        ? "bg-blue-600 text-white shadow-sm"
                        : isLight
                        ? "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                        : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    {sem.label}
                  </button>
                ))}
              </div>

              <div
                className={`inline-flex items-center gap-2 p-1.5 rounded-2xl border w-fit ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-black/40 border-white/[0.08]"
                }`}
              >
                {["Sec-A", "Sec-B"].map((sec) => {
                  const count = sectionRecords.filter((r) => r.semester === activeSemester && r.section === sec).length;
                  const active = activeSection === sec;
                  return (
                    <button
                      key={sec}
                      onClick={() => {
                        setActiveSection(sec);
                        setEditingRowId(null);
                      }}
                      className={`px-5 py-2 rounded-xl text-xs font-semibold font-mono transition cursor-pointer flex items-center gap-2 ${FOCUS_RING} ${
                        active
                          ? "bg-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.3)]"
                          : isLight
                          ? "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                          : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                      }`}
                    >
                      <span>{sec}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          active
                            ? "bg-black/15 text-black"
                            : isLight
                            ? "bg-slate-200/80 text-slate-600"
                            : "bg-white/[0.06] text-slate-400"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section Summary Strip */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <div
                className={`px-3.5 py-2 rounded-xl border flex items-center gap-2 ${
                  isLight ? "bg-white border-slate-200 text-slate-700" : "bg-white/[0.03] border-white/[0.06] text-slate-300"
                }`}
              >
                <Users className={`h-3.5 w-3.5 ${isLight ? "text-blue-600" : "text-blue-400"}`} />
                <span>Total: <strong className={isLight ? "text-slate-900" : "text-white"}>{sectionStats.total}</strong></span>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl border ${
                  isLight ? "bg-white border-slate-200 text-slate-700" : "bg-white/[0.03] border-white/[0.06] text-slate-300"
                }`}
              >
                Classes Held: <strong className={isLight ? "text-amber-600" : "text-amber-300"}>{currentSheet?.total_classes ?? "—"}</strong>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl border ${
                  isLight ? "bg-white border-slate-200 text-slate-700" : "bg-white/[0.03] border-white/[0.06] text-slate-300"
                }`}
              >
                Avg %GE: <strong className={isLight ? "text-blue-600" : "text-blue-300"}>{sectionStats.avgPct}%</strong>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl border ${
                  isLight
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : "bg-rose-500/10 border-rose-500/20 text-rose-300"
                }`}
              >
                &lt; 50%: <strong>{sectionStats.below50}</strong>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl border ${
                  isLight
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                }`}
              >
                &ge; 75%: <strong>{sectionStats.compliant}</strong>
              </div>
            </div>
          </div>

          {/* Search & Filter Row */}
          <div
            className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl border backdrop-blur-md ${
              isLight ? "bg-white/75 border-slate-200 shadow-sm" : "bg-black/20 border-white/[0.05]"
            }`}
          >
            <div className="relative flex-1 max-w-sm">
              <Search className={`h-3.5 w-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
              <input
                type="text"
                value={sectionSearch}
                onChange={(e) => setSectionSearch(e.target.value)}
                placeholder={`Search student in ${activeSection}...`}
                className={`w-full border focus:border-blue-500/50 rounded-full pl-9 pr-4 py-1.5 text-xs outline-none transition ${
                  isLight
                    ? "bg-white border-slate-200 text-slate-800 placeholder-slate-400"
                    : "bg-black/40 border-white/[0.08] text-slate-200 placeholder-slate-500"
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "All" },
                { id: "below50", label: "< 50% (Red)" },
                { id: "below75", label: "< 75% Warning" },
                { id: "compliant", label: "≥ 75% Compliant" },
                { id: "flagged", label: `Flagged (${sectionStats.flagged})` }
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setSectionFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-mono transition cursor-pointer ${FOCUS_RING} ${
                    sectionFilter === pill.id
                      ? "bg-blue-600 text-white"
                      : isLight
                      ? "bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200"
                      : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section-Wise Ledger Table */}
          <div
            className={`rounded-3xl border backdrop-blur-xl overflow-hidden ${
              isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/30 border-white/[0.07]"
            }`}
          >
            <div className="overflow-auto max-h-[70vh]">
              <table className={`w-full text-left text-xs border-separate border-spacing-0 ${isLight ? "text-slate-700" : "text-slate-200"}`}>
                <thead className={`sticky top-0 z-20 ${stickyCellSurface}`}>
                  {/* Row 1: TOTAL NO. OF CLASSES --> */}
                  <tr
                    className={`border-b font-mono text-[11px] ${
                      isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.03] border-white/[0.07]"
                    }`}
                  >
                    <th
                      colSpan={3}
                      className={`sticky left-0 z-30 px-4 py-2.5 text-right font-bold tracking-wide border-b ${
                        isLight ? "text-slate-600 border-slate-200" : "text-slate-300 border-white/[0.07]"
                      } ${stickyCellSurface}`}
                    >
                      TOTAL NO. OF CLASSES &rarr;
                    </th>
                    {SUBJECT_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3 py-2.5 text-center font-bold border-b ${
                          isLight ? "text-slate-900 border-slate-200" : "text-white border-white/[0.07]"
                        }`}
                      >
                        {currentSheet?.[col.totalKey] ?? "—"}
                      </th>
                    ))}
                    <th
                      className={`px-3 py-2.5 text-center font-extrabold border-b ${
                        isLight ? "text-blue-600 border-slate-200" : "text-blue-300 border-white/[0.07]"
                      }`}
                    >
                      {currentSheet?.total_classes ?? "—"}
                    </th>
                    <th
                      className={`px-3 py-2.5 text-center border-b ${
                        isLight ? "text-slate-500 border-slate-200" : "text-slate-500 border-white/[0.07]"
                      }`}
                    >
                      100%
                    </th>
                    {(isAdmin || isTeacher) && (
                      <th className={`px-3 py-2.5 border-b ${isLight ? "border-slate-200" : "border-white/[0.07]"}`} />
                    )}
                  </tr>

                  {/* Row 2: Yellow-accented Column Headers matching spreadsheet */}
                  <tr
                    className={`border-b text-[11px] uppercase tracking-wider font-mono ${
                      isLight
                        ? "bg-amber-50 border-amber-200 text-amber-900"
                        : "bg-amber-400/15 border-amber-400/30 text-amber-200"
                    }`}
                  >
                    <th
                      className={`sticky left-0 z-30 px-3 py-3 font-bold text-center w-11 min-w-[44px] border-b ${
                        isLight ? "bg-amber-50/95 border-amber-200" : "bg-[#1a180d]/95 border-amber-400/30 backdrop-blur-xl"
                      }`}
                    >
                      #
                    </th>
                    <th
                      className={`sticky left-11 z-30 px-4 py-3 font-bold border-b border-r ${
                        isLight ? "bg-amber-50/95 border-amber-200" : "bg-[#1a180d]/95 border-amber-400/30 backdrop-blur-xl"
                      }`}
                    >
                      Student&apos;s Name
                    </th>
                    <th className={`px-4 py-3 font-bold border-b ${isLight ? "border-amber-200" : "border-amber-400/30"}`}>Exam. Roll No.</th>
                    {activeColumns.map((col) => (
                      <th key={col.key} className={`px-3 py-3 font-bold text-center border-b ${isLight ? "border-amber-200" : "border-amber-400/30"}`} title={col.name}>
                        <div>{col.label}</div>
                        <div
                          className={`text-[9px] font-normal normal-case tracking-normal max-w-[90px] truncate mx-auto ${
                            isLight ? "text-amber-700/80" : "text-amber-200/70"
                          }`}
                        >
                          {col.name}
                        </div>
                      </th>
                    ))}
                    <th className={`px-3 py-3 font-bold text-center border-b ${isLight ? "text-blue-700 border-amber-200" : "text-blue-200 border-amber-400/30"}`}>TOTAL</th>
                    <th className={`px-3 py-3 font-bold text-center border-b ${isLight ? "border-amber-200" : "border-amber-400/30"}`}>%GE</th>
                    {(isAdmin || isTeacher) && (
                      <th className={`px-3 py-3 font-bold text-right border-b ${isLight ? "border-amber-200" : "border-amber-400/30"}`}>Edit</th>
                    )}
                  </tr>
                </thead>

                <tbody className={`divide-y font-mono ${isLight ? "divide-slate-200/80" : "divide-white/[0.04]"}`}>
                  {filteredSectionRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className={`px-6 py-14 text-center font-sans ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        {currentSectionRows.length === 0
                          ? `${activeSemester} has not started yet — register is blank.`
                          : `No students found matching your filter in ${activeSection}.`}
                      </td>
                    </tr>
                  ) : (
                    filteredSectionRows.map((row, idx) => {
                      const isEditing = editingRowId === row.id;
                      const isFlagged = Boolean(row.is_flagged_name);

                      return (
                        <React.Fragment key={row.id}>
                          {row.group_break_before === 1 && sectionFilter === "all" && !sectionSearch.trim() && (
                            <tr className={`border-y ${isLight ? "bg-slate-100 border-slate-200" : "bg-black/80 border-white/10"}`}>
                              <td colSpan={9} className="py-1" />
                              <td className={`py-1 text-center text-[10px] font-bold ${isLight ? "text-blue-600/70" : "text-blue-400/60"}`}>0</td>
                              <td colSpan={(isAdmin || isTeacher) ? 2 : 1} className="py-1" />
                            </tr>
                          )}
                          <tr className={`group/row transition ${isLight ? "hover:bg-slate-50/90" : "hover:bg-white/[0.03]"}`}>
                            <td
                              className={`sticky left-0 z-10 w-11 min-w-[44px] px-3 py-2.5 text-center text-slate-500 text-[11px] border-b ${
                                isLight ? "border-slate-200/80" : "border-white/[0.04]"
                              } ${stickyCellSurface}`}
                            >
                              {row.row_order || idx + 1}
                            </td>
                            <td
                              className={`sticky left-11 z-10 px-4 py-2.5 font-sans font-semibold whitespace-nowrap border-b border-r ${
                                isLight
                                  ? "border-slate-200/80 shadow-[4px_0_12px_-6px_rgba(15,23,42,0.12)]"
                                  : "border-white/[0.05] shadow-[4px_0_12px_-6px_rgba(0,0,0,0.45)]"
                              } ${stickyCellSurface}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className={isFlagged ? (isLight ? "text-rose-600" : "text-rose-400") : (isLight ? "text-slate-900" : "text-white")}>
                                  {row.student_name}
                                </span>
                                {isFlagged && (
                                  <span
                                    title="Flagged in attendance register"
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-mono ${
                                      isLight
                                        ? "bg-rose-50 border-rose-200 text-rose-700"
                                        : "bg-rose-500/15 border-rose-500/30 text-rose-300"
                                    }`}
                                  >
                                    <Flag className="h-2.5 w-2.5 mr-0.5" />
                                    Flag
                                  </span>
                                )}
                              </div>
                            </td>
                            <td
                              className={`px-4 py-2.5 text-[11px] whitespace-nowrap border-b ${
                                isLight ? "text-slate-500 border-slate-200/80" : "text-slate-400 border-white/[0.04]"
                              }`}
                            >
                              {row.exam_roll_no}
                            </td>

                            {SUBJECT_COLUMNS.map((col) => (
                              <td key={col.key} className={`px-2 py-2 text-center ${isLight ? "text-slate-700" : "text-slate-200"}`}>
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    value={editDraft[col.key]}
                                    onChange={(e) =>
                                      setEditDraft((d) => ({ ...d, [col.key]: e.target.value }))
                                    }
                                    className={`w-12 text-center border border-blue-500/50 rounded px-1 py-0.5 text-xs outline-none ${
                                      isLight ? "bg-white text-slate-900" : "bg-black/60 text-white"
                                    }`}
                                  />
                                ) : row[col.key] !== null && row[col.key] !== undefined ? (
                                  row[col.key]
                                ) : (
                                  <span className={isLight ? "text-slate-400" : "text-slate-600"}>—</span>
                                )}
                              </td>
                            ))}

                            <td className={`px-3 py-2.5 text-center font-bold ${isLight ? "text-blue-600" : "text-blue-300"}`}>
                              {row.total_attended}
                            </td>

                            <td className={`px-3 py-2 text-center border-b ${isLight ? "border-slate-200/80" : "border-white/[0.04]"}`}>
                              <span
                                className={`inline-flex items-center justify-center min-w-[3.1rem] px-2 py-0.5 rounded-full text-[11px] font-bold border ${getPercentagePillClass(
                                  row.percentage
                                )}`}
                              >
                                {row.percentage}%
                              </span>
                            </td>

                            {(isAdmin || isTeacher) && (
                              <td className="px-3 py-2 text-right whitespace-nowrap">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      onClick={() =>
                                        setEditDraft((d) => ({
                                          ...d,
                                          is_flagged_name: !d.is_flagged_name
                                        }))
                                      }
                                      title="Toggle red name flag"
                                      aria-label={`Toggle flag for ${row.student_name}`}
                                      className={`p-1 rounded border cursor-pointer ${FOCUS_RING} ${
                                        editDraft.is_flagged_name
                                          ? isLight
                                            ? "bg-rose-50 border-rose-300 text-rose-700"
                                            : "bg-rose-500/20 border-rose-500/40 text-rose-300"
                                          : isLight
                                          ? "bg-slate-100 border-slate-300 text-slate-500"
                                          : "bg-white/[0.04] border-white/10 text-slate-400"
                                      }`}
                                    >
                                      <Flag className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={() => handleSaveEditRow(row.id)}
                                      disabled={isSavingRow}
                                      className={`p-1 rounded border cursor-pointer ${FOCUS_RING} ${
                                        isLight
                                          ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-700"
                                          : "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-300"
                                      }`}
                                      title="Save changes"
                                      aria-label={`Save attendance for ${row.student_name}`}
                                    >
                                      <Save className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingRowId(null);
                                        setEditDraft({});
                                      }}
                                      className={`p-1 rounded cursor-pointer ${FOCUS_RING} ${
                                        isLight
                                          ? "bg-slate-100 hover:bg-slate-200 text-slate-600"
                                          : "bg-white/[0.05] hover:bg-white/10 text-slate-300"
                                      }`}
                                      title="Cancel"
                                      aria-label="Cancel attendance edit"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => startEditRow(row)}
                                    className={`p-1.5 rounded-lg transition cursor-pointer ${FOCUS_RING} ${
                                      isLight
                                        ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                        : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
                                    }`}
                                    title="Edit attendance counts"
                                    aria-label={`Edit attendance for ${row.student_name}`}
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Daily Roll Call Telemetry Strip */}
          <div
            className={`py-7 px-6 sm:px-10 rounded-3xl border backdrop-blur-xl ${
              isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/20 border-white/[0.06]"
            }`}
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                  <span>Aggregate Rate</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                    {presentPercentage}%
                  </span>
                </div>
                <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>Campus average today</p>
              </div>

              <div className={`space-y-1 sm:border-l sm:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>Present Scholars</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                    {presentCount}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">/ {filteredStudents.length}</span>
                </div>
                <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>Verified in sessions</p>
              </div>

              <div className={`space-y-1 border-t sm:border-t-0 lg:border-l pt-5 sm:pt-0 lg:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <span>Late Arrivals</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-amber-600" : "text-amber-300"}`}>
                    {lateCount}
                  </span>
                </div>
                <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>Within grace window</p>
              </div>

              <div className={`space-y-1 border-t sm:border-t-0 border-l-0 sm:border-l pt-5 sm:pt-0 sm:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  <span>Unexcused Absences</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl sm:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-rose-600" : "text-rose-400"}`}>
                    {absentCount}
                  </span>
                </div>
                <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>Subject to review</p>
              </div>
            </div>
          </div>

          {/* Filter Row */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border backdrop-blur-md ${
              isLight ? "bg-white/75 border-slate-200 shadow-sm" : "bg-black/20 border-white/[0.05]"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Filter className={`h-3.5 w-3.5 ${isLight ? "text-blue-600" : "text-blue-400"}`} />
              {/* Section-Wise Roll Filter Pills */}
              <div
                className={`inline-flex items-center h-9 p-1 rounded-full border flex-shrink-0 ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-black/50 border-white/[0.08]"
                }`}
              >
                {[
                  { id: "All", label: "All Sections" },
                  { id: "Sec-A", label: "Sec-A" },
                  { id: "Sec-B", label: "Sec-B" }
                ].map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setDailySection(sec.id)}
                    className={`h-7 px-3 rounded-full text-xs font-mono inline-flex items-center justify-center whitespace-nowrap transition cursor-pointer ${FOCUS_RING} ${
                      dailySection === sec.id
                        ? "bg-amber-400 text-black font-semibold shadow-sm"
                        : isLight
                        ? "text-slate-600 hover:text-slate-900"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>

              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className={`border text-xs rounded-full px-3.5 py-1.5 outline-none focus:border-blue-500/50 transition cursor-pointer ${FOCUS_RING} ${
                  isLight
                    ? "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
                    : "bg-black/40 border-white/[0.08] hover:border-white/[0.15] text-slate-200"
                }`}
              >
                {departmentsList.map((dept) => (
                  <option key={dept} value={dept} className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>
                    {dept === "All Departments" ? "All Subjects" : dept}
                  </option>
                ))}
              </select>

              <select
                value={dailySemester}
                onChange={(e) => setDailySemester(e.target.value)}
                className={`border text-xs rounded-full px-3.5 py-1.5 outline-none focus:border-blue-500/50 transition cursor-pointer font-mono ${FOCUS_RING} ${
                  isLight
                    ? "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
                    : "bg-black/40 border-white/[0.08] hover:border-white/[0.15] text-slate-200"
                }`}
              >
                <option value="All" className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>All Semesters</option>
                <option value="1st Sem" className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>Sem 1</option>
                <option value="2nd Sem" className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>Sem 2</option>
                <option value="3rd Sem" className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>Sem 3</option>
                <option value="4th Sem" className={isLight ? "bg-white text-slate-900" : "bg-[#020612]"}>Sem 4</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setOnlyAtRisk(!onlyAtRisk)}
                className={`px-3 py-1.5 rounded-full text-xs font-mono font-medium flex items-center gap-1.5 border transition cursor-pointer ${FOCUS_RING} ${
                  onlyAtRisk
                    ? isLight
                      ? "bg-rose-50 border-rose-300 text-rose-700 shadow-sm"
                      : "bg-rose-500/20 border-rose-500/40 text-rose-300 shadow-sm"
                    : isLight
                    ? "bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900"
                    : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
                }`}
              >
                <AlertTriangle className={`h-3.5 w-3.5 ${isLight ? "text-rose-600" : "text-rose-400"}`} />
                <span>At-Risk (&lt;75%)</span>
              </button>

              {(filterDept !== "All Departments" || dailySection !== "All" || dailySemester !== "3rd Sem") && (
                <button
                  onClick={() => {
                    setFilterDept("All Departments");
                    setDailySection("All");
                    setDailySemester("3rd Sem");
                    setOnlyAtRisk(false);
                  }}
                  className={`text-[11px] underline font-mono px-1.5 py-0.5 rounded cursor-pointer ${FOCUS_RING} ${
                    isLight ? "text-blue-600 hover:text-blue-700" : "text-blue-400 hover:text-blue-300"
                  }`}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Daily Attendance Ledger Table */}
          <div
            className={`rounded-3xl border backdrop-blur-xl overflow-hidden ${
              isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"
            }`}
          >
            <div className="overflow-x-auto">
              <table className={`w-full text-left text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                <thead
                  className={`text-[11px] uppercase tracking-wider text-slate-500 border-b font-mono ${
                    isLight ? "bg-slate-50 border-slate-200" : "border-white/[0.06]"
                  }`}
                >
                  <tr>
                    <th className="px-4 py-4 font-normal text-center">Roll #</th>
                    <th className="px-5 py-4 font-normal">Scholar</th>
                    <th className="px-5 py-4 font-normal">Section &amp; ID</th>
                    <th className="px-5 py-4 font-normal">Faculty</th>
                    <th className="px-5 py-4 font-normal">Cumulative %</th>
                    <th className="px-5 py-4 font-normal text-center">Status ({selectedDate})</th>
                    <th className="px-5 py-4 font-normal text-right">Quick Roll Call</th>
                  </tr>
                </thead>
                <tbody className={`divide-y font-sans ${isLight ? "divide-slate-200/80" : "divide-white/[0.04]"}`}>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="7" className={`px-6 py-16 text-center ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        <CalendarCheck className={`h-10 w-10 mx-auto mb-2 ${isLight ? "text-slate-400" : "text-slate-600"}`} />
                        <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                          {students.length === 0
                            ? "No Scholars Enrolled for Attendance"
                            : "No scholars found matching the selected filters"}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student, idx) => {
                      const status = todayAttendance[student.id];
                      const rollMeta = sectionRollByStudentId.get(student.id);
                      const rollNum = rollMeta?.rowOrder || idx + 1;
                      const sectionName = student.section || rollMeta?.section;
                      return (
                        <tr key={student.id} className={`transition ${isLight ? "hover:bg-slate-50/90" : "hover:bg-white/[0.02]"}`}>
                          <td className={`px-4 py-4 text-center font-mono text-xs font-bold whitespace-nowrap ${isLight ? "text-amber-600" : "text-amber-300"}`}>
                            #{String(rollNum).padStart(2, "0")}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={student.avatar}
                                alt={student.name}
                                className={`h-8 w-8 rounded-full object-cover border ${isLight ? "border-slate-200" : "border-white/10"}`}
                              />
                              <div className="min-w-0">
                                <div className={`font-medium text-xs truncate ${isLight ? "text-slate-900" : "text-white"}`}>{student.name}</div>
                                {(student.exam_roll_no || rollMeta?.examRollNo) && (
                                  <div className="text-[10px] font-mono text-slate-500">
                                    Roll: {student.exam_roll_no || rollMeta?.examRollNo}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {sectionName && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] border ${
                                    isLight
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                                  }`}
                                >
                                  {sectionName}
                                </span>
                              )}
                              <span className={isLight ? "text-blue-600" : "text-blue-400"}>{student.id}</span>
                            </div>
                          </td>
                          <td className={`px-5 py-4 text-xs ${isLight ? "text-slate-600" : "text-slate-300"}`}>{student.department}</td>
                          <td className="px-6 py-4 text-xs font-mono font-semibold">
                            <div className="flex items-center gap-2">
                              <span
                                className={
                                  student.attendance < 75
                                    ? isLight ? "text-rose-600 font-bold" : "text-rose-400 font-bold"
                                    : isLight ? "text-amber-600" : "text-amber-300"
                                }
                              >
                                {student.attendance}%
                              </span>
                              {student.attendance < 75 && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                                    isLight
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                                  }`}
                                >
                                  At Risk
                                </span>
                              )}
                              {(isAdmin || isTeacher) && student.attendance < 75 && (
                                <button
                                  onClick={() => dispatchAttendanceWarning(student.id)}
                                  className={`p-1 rounded-full transition cursor-pointer ${FOCUS_RING} ${
                                    isLight
                                      ? "text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                      : "text-rose-400 hover:text-white hover:bg-rose-500/20"
                                  }`}
                                  title="Dispatch Official Attendance Warning Notice & Email"
                                  aria-label={`Send attendance warning to ${student.name}`}
                                >
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span
                              className={`inline-block px-3 py-0.5 rounded-full text-xs font-mono border ${
                                status === "Present"
                                  ? isLight
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : status === "Late"
                                  ? isLight
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                                  : status === "Absent"
                                  ? isLight
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                  : isLight
                                  ? "bg-slate-100 text-slate-600 border-slate-200"
                                  : "bg-white/[0.04] text-slate-400 border-white/[0.08]"
                              }`}
                            >
                              {status || "Unrecorded"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div
                              className={`inline-flex items-center gap-1 p-1 rounded-full border ${
                                isLight ? "bg-slate-100 border-slate-200" : "bg-black/40 border-white/[0.06]"
                              }`}
                            >
                              <button
                                onClick={() => markAttendance(selectedDate, student.id, "Present")}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition cursor-pointer flex items-center gap-1 ${FOCUS_RING} ${
                                  status === "Present"
                                    ? "bg-emerald-500 text-black font-semibold shadow-sm"
                                    : isLight
                                    ? "text-slate-600 hover:text-emerald-700"
                                    : "text-slate-400 hover:text-emerald-400"
                                }`}
                                title="Mark Present"
                              >
                                <Check className="h-3 w-3 stroke-[2.5]" />
                                <span>Present</span>
                              </button>
                              <button
                                onClick={() => markAttendance(selectedDate, student.id, "Late")}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition cursor-pointer flex items-center gap-1 ${FOCUS_RING} ${
                                  status === "Late"
                                    ? "bg-amber-400 text-black font-semibold shadow-sm"
                                    : isLight
                                    ? "text-slate-600 hover:text-amber-700"
                                    : "text-slate-400 hover:text-amber-300"
                                }`}
                                title="Mark Late"
                              >
                                <Clock className="h-3 w-3" />
                                <span>Late</span>
                              </button>
                              <button
                                onClick={() => markAttendance(selectedDate, student.id, "Absent")}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition cursor-pointer flex items-center gap-1 ${FOCUS_RING} ${
                                  status === "Absent"
                                    ? "bg-rose-500 text-white font-semibold shadow-sm"
                                    : isLight
                                    ? "text-slate-600 hover:text-rose-700"
                                    : "text-slate-400 hover:text-rose-400"
                                }`}
                                title="Mark Absent"
                              >
                                <X className="h-3 w-3 stroke-[2.5]" />
                                <span>Absent</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
