import React from "react";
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
  IdCard
} from "lucide-react";

export const DashboardView = () => {
  const {
    students,
    stats,
    courses,
    notices,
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
    isAdmin,
    isTeacher,
    isStudent,
    currentScholar,
    isLight
  } = useStudentSystem();

  // Active student profile when student role is logged in
  const scholar = currentScholar || null;

  // Top honor students (use server /api/stats slice before full roster is lazily fetched)
  const honorStudents = students.length > 0
    ? [...students].sort((a, b) => b.gpa - a.gpa).slice(0, 5)
    : (stats?.honorStudents || []).map((s) => ({
        ...s,
        avatar: s.avatar || s.image,
        year: s.year || (s.designation?.split("•")[1]?.trim() || "Scholar")
      }));

  // GPA Distribution calculation for analytics chart (falls back to SQL counts from /api/stats)
  const serverBuckets = stats?.gpaBuckets || [];
  const serverCountByLabel = (label) => serverBuckets.find((b) => b.label === label)?.count || 0;

  const gpaBuckets = [
    {
      label: "Dean's List (3.8 - 4.0)",
      shortLabel: "3.8 – 4.0",
      sub: "Highest Honors Tier",
      count: students.length > 0 ? students.filter((s) => s.gpa >= 3.8).length : serverCountByLabel("3.8 - 4.0"),
      color: "from-amber-400 to-amber-500",
      hex: "#fbbf24",
      hexEnd: "#d97706",
      accent: "text-amber-300"
    },
    {
      label: "Institutional Honors (3.5 - 3.7)",
      shortLabel: "3.5 – 3.7",
      sub: "Distinction Cohort",
      count: students.length > 0 ? students.filter((s) => s.gpa >= 3.5 && s.gpa < 3.8).length : serverCountByLabel("3.5 - 3.7"),
      color: "from-blue-400 to-blue-600",
      hex: "#38bdf8",
      hexEnd: "#2563eb",
      accent: "text-blue-300"
    },
    {
      label: "Proficient Standing (3.0 - 3.4)",
      shortLabel: "3.0 – 3.4",
      sub: "Core Standard Cohort",
      count: students.length > 0 ? students.filter((s) => s.gpa >= 3.0 && s.gpa < 3.5).length : serverCountByLabel("3.0 - 3.4"),
      color: "from-blue-600 to-indigo-600",
      hex: "#818cf8",
      hexEnd: "#4338ca",
      accent: "text-indigo-300"
    },
    {
      label: "Academic Review (< 3.0)",
      shortLabel: "< 3.0",
      sub: "Advising Support Track",
      count: students.length > 0 ? students.filter((s) => s.gpa < 3.0).length : serverCountByLabel("< 3.0"),
      color: "from-rose-500 to-rose-700",
      hex: "#fb7185",
      hexEnd: "#be123c",
      accent: "text-rose-400"
    }
  ];

  return (
    <div className="relative space-y-12 pb-24 max-w-7xl mx-auto">
      {/* 1. Cinematic Hero Atmosphere & Editorial Statement */}
      <div className="relative pt-6 sm:pt-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              <span className="text-[11px] font-mono tracking-widest text-slate-300 uppercase">
                AuraAcademy Operational Telemetry • 2026
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-semibold text-white tracking-tight leading-[1.08] font-sans">
              Campus Intelligence at{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-white">
                Infinite Scale.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-400 font-light max-w-2xl leading-relaxed">
              {isStudent
                ? "Your personal academic portal tracking active evaluations, timetable schedules, biometric badge sync, and Bursary clearances."
                : "Institutional governance orchestrating scholar directories, real-time transcripts, biometrics, and fiscal bursary clearances."}
            </p>
          </div>

          {/* Reference-styled Action Capsule Pills */}
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <>
                <button
                  onClick={exportStudentsToCSV}
                  disabled={students.length === 0}
                  className={`px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 border border-white/[0.08] text-slate-300 hover:text-white text-xs font-medium tracking-wide transition-all backdrop-blur-md cursor-pointer flex items-center gap-2 ${FOCUS_RING}`}
                >
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                  <span>Export CSV</span>
                </button>

                <button
                  onClick={() => openStudentModal("create")}
                  className={`px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_25px_rgba(37,99,235,0.4)] transition-all flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Enroll Scholar</span>
                </button>
              </>
            )}

            {isTeacher && (
              <>
                <button
                  onClick={exportStudentsToCSV}
                  disabled={students.length === 0}
                  className={`px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 border border-white/[0.08] text-slate-300 hover:text-white text-xs font-medium tracking-wide transition-all backdrop-blur-md cursor-pointer flex items-center gap-2 ${FOCUS_RING}`}
                >
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                  <span>Export Class Roster</span>
                </button>

                <button
                  onClick={() => setActiveView("attendance")}
                  className={`px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_25px_rgba(37,99,235,0.4)] transition-all flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
                >
                  <CalendarCheck className="h-4 w-4 stroke-[2.5]" />
                  <span>Roll Call</span>
                </button>
              </>
            )}

            {isStudent && (
              <>
                <button
                  onClick={() => setActiveView("gradebook")}
                  className={`px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white text-xs font-medium tracking-wide transition-all backdrop-blur-md cursor-pointer flex items-center gap-2 ${FOCUS_RING}`}
                >
                  <GraduationCap className="h-3.5 w-3.5 text-blue-400" />
                  <span>My Transcript</span>
                </button>

                <button
                  onClick={() => {
                    if (scholar) openStudentModal("id_badge", scholar);
                  }}
                  className={`px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_25px_rgba(37,99,235,0.4)] transition-all flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
                >
                  <IdCard className="h-4 w-4 stroke-[2.5]" />
                  <span>My Smart ID Pass</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Route Nav Pills */}
        <div className="mt-8 flex flex-wrap items-center gap-2 pt-6 border-t border-white/[0.05]">
          <span className="text-[11px] font-mono uppercase text-slate-500 tracking-wider mr-2">
            Direct Access:
          </span>
          {(isStudent
            ? [
                { label: "My Transcript", view: "gradebook", icon: GraduationCap },
                { label: "My Attendance", view: "attendance", icon: CalendarCheck },
                { label: "Curriculum Catalog", view: "courses", icon: BookOpen },
                { label: "Bursary Clearance", view: "finance", icon: CreditCard }
              ]
            : [
                { label: "Directory", view: "students", icon: Users },
                { label: "Gradebook", view: "gradebook", icon: GraduationCap },
                { label: "Attendance", view: "attendance", icon: CalendarCheck },
                { label: "Courses", view: "courses", icon: BookOpen },
                { label: "Bursary", view: "finance", icon: CreditCard }
              ]
          ).map((item) => (
            <button
              key={item.view}
              onClick={() => setActiveView(item.view)}
              className={`px-3.5 py-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.05] hover:border-white/[0.15] text-slate-300 hover:text-white text-xs font-light tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${FOCUS_RING}`}
            >
              <item.icon className="h-3 w-3 text-slate-400" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Floating Asymmetric Telemetry Strip */}
      <div className="relative py-8 px-6 sm:px-10 rounded-3xl bg-black/20 border border-white/[0.06] backdrop-blur-xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Telemetry 1: GPA */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span className="text-[11px] font-mono uppercase tracking-wider">
                {isStudent ? "My Cumulative GPA" : "Institutional GPA"}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-tight font-mono">
                {isStudent
                  ? scholar?.gpa != null
                    ? Number(scholar.gpa).toFixed(2)
                    : "0.00"
                  : avgGpa}
              </span>
              <span className="text-xs text-slate-500 font-mono">/ 4.00</span>
            </div>
            <p className="text-xs text-slate-400 font-light">
              {isStudent ? (
                Number(scholar?.gpa || 0) >= 3.8 ? (
                  <span className="text-amber-300 font-medium">Dean's Honor Standing</span>
                ) : Number(scholar?.gpa || 0) >= 3.0 ? (
                  <span className="text-blue-300 font-medium">Good Academic Standing</span>
                ) : (
                  <span className="text-slate-400 font-medium">Standard Standing</span>
                )
              ) : (
                <>
                  <span className="text-amber-300 font-medium">Top 5%</span> national ranking curve
                </>
              )}
            </p>
          </div>

          {/* Telemetry 2: Active Scholars / Student Faculty */}
          <div className="space-y-1.5 sm:border-l border-white/[0.06] sm:pl-8 lg:pl-10">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span className="text-[11px] font-mono uppercase tracking-wider">
                {isStudent ? "Academic Faculty" : "Active Enrollment"}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight truncate">
                {isStudent ? (scholar?.department || "General Studies") : totalStudents}
              </span>
              {!isStudent && <span className="text-xs text-blue-400 font-mono">Scholars</span>}
            </div>
            <p className="text-xs text-slate-400 font-light">
              {isStudent ? `${scholar?.year || "1st Year"} • ${scholar?.semester || "Semester 1"}` : "Across 6 academic faculties"}
            </p>
          </div>

          {/* Telemetry 3: Attendance Health */}
          <div className="space-y-1.5 border-t sm:border-t-0 lg:border-l border-white/[0.06] pt-6 sm:pt-0 lg:pl-10">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-mono uppercase tracking-wider">
                {isStudent ? "My Attendance Rate" : "Attendance Rate"}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-tight font-mono">
                {isStudent
                  ? scholar?.attendance != null
                    ? `${Math.round(scholar.attendance)}%`
                    : "100%"
                  : `${avgAttendance}%`}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-light">
              {isStudent ? "Biometric roll-call compliant" : "Biometric check-in compliance"}
            </p>
          </div>

          {/* Telemetry 4: Bursary Clearance */}
          <div className="space-y-1.5 border-t sm:border-t-0 border-l-0 sm:border-l border-white/[0.06] pt-6 sm:pt-0 sm:pl-8 lg:pl-10">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              <span className="text-[11px] font-mono uppercase tracking-wider">
                {isStudent ? "Bursary Clearance" : "Bursary Clearance"}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight font-mono ${
                isStudent
                  ? scholar?.tuitionStatus === "Paid"
                    ? "text-emerald-400"
                    : "text-amber-400"
                  : "text-emerald-400"
              }`}>
                {isStudent ? (scholar?.tuitionStatus || "Pending") : `${paidTuitionPercent}%`}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-light">
              {isStudent
                ? scholar?.tuitionStatus === "Paid"
                  ? "Semester tuition settled"
                  : "Tuition settlement pending"
                : "Tuition settlements logged"}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Asymmetric Section: Student Personal Coursework vs Faculty Performance Matrix */}
      {isStudent ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: My Enrolled Coursework & Evaluations (8 Cols) */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-9 backdrop-blur-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <BookOpen className="h-4 w-4 text-blue-400" />
                <div>
                  <h2 className="text-lg font-semibold text-white tracking-tight">
                    My Active Coursework & Evaluations
                  </h2>
                  <p className="text-xs text-slate-400 font-light mt-0.5">
                    Official continuous assessments and letter grades for current term
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveView("gradebook")}
                className={`text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer ${FOCUS_RING}`}
              >
                <span>Full Transcript</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-6 space-y-3">
              {(scholar?.grades || []).length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Award className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-300">Continuous assessments pending evaluation</p>
                  <p className="text-xs text-slate-500 mt-1">Course modules are active in institutional database.</p>
                </div>
              ) : (
                scholar.grades.map((grade) => (
                  <div
                    key={grade.id || grade.code}
                    className="p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.05] transition flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-400">{grade.code}</span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-200 font-medium truncate">{grade.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono mt-1">Continuous Term Assessment</p>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xs font-mono font-bold text-white">{grade.score}%</span>
                      <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        {grade.grade}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: My Official Smart ID Pass (4 Cols) */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-8 backdrop-blur-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-5">
                <div className="flex items-center gap-2">
                  <IdCard className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-base font-semibold text-white tracking-tight">
                    My Smart ID Pass
                  </h3>
                </div>
                <span className="text-[10px] text-emerald-300 font-mono uppercase bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-semibold">
                  NFC Active
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-b from-white/[0.04] to-transparent border border-white/[0.08] space-y-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={scholar?.avatar}
                    alt={scholar?.name}
                    className="h-14 w-14 rounded-2xl object-cover border border-white/20 shadow-md"
                  />
                  <div>
                    <h4 className="text-sm font-semibold text-white">{scholar?.name}</h4>
                    <p className="text-[11px] font-mono text-blue-400">{scholar?.id}</p>
                    <p className="text-xs text-slate-400 font-light mt-0.5">{scholar?.department}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>Semester: {scholar?.semester || "Semester 1"}</span>
                  <span className="text-amber-300 font-semibold">
                    GPA {scholar?.gpa != null ? Number(scholar.gpa).toFixed(2) : "0.00"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => openStudentModal("id_badge", scholar)}
              className={`mt-6 w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] transition flex items-center justify-center gap-2 cursor-pointer ${FOCUS_RING}`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Launch Smart ID Pass</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left (8 Cols): Academic Performance Matrix */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-9 backdrop-blur-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-400" />
                  <h2 className="text-lg font-semibold text-white tracking-tight">
                    Academic Performance Matrix
                  </h2>
                </div>
                <p className="text-xs text-slate-400 font-light mt-1">
                  Evaluation distribution curve compiled from active transcripts
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400 bg-white/[0.03] border border-white/[0.06] px-3 py-1 rounded-full">
                  {totalStudents} Enrolled
                </span>
              </div>
            </div>

            {/* Interactive Performance Distribution Chart */}
            <div className="mt-6">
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

            <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 font-light">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
                  <span>Dean's List (3.8+)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                  <span>Honors (3.5+)</span>
                </div>
              </div>

              {atRiskCount > 0 ? (
                <div className="flex items-center gap-1.5 text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{atRiskCount} scholars in academic review</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>All scholars meet baseline standards</span>
                </div>
              )}
            </div>
          </div>

          {/* Right (5 Cols): Dean's Honor Scholars */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-8 backdrop-blur-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-5">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" />
                  <h3 className="text-base font-semibold text-white tracking-tight">
                    Dean's Honor Roll
                  </h3>
                </div>
                <span className="text-[10px] text-amber-300 font-mono uppercase bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                  Top Scholars
                </span>
              </div>

              <p className="text-xs text-slate-400 font-light mb-5">
                Institutional leadership recognizing supreme academic mastery.
              </p>

              <div className="space-y-3">
                {honorStudents.map((honorScholar) => (
                  <div
                    key={honorScholar.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.04] transition group/honor"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={honorScholar.avatar}
                        alt={honorScholar.name}
                        className="h-9 w-9 rounded-full object-cover border border-white/10 group-hover/honor:border-amber-400/40 transition"
                      />
                      <div className="flex flex-col truncate">
                        <span className="text-xs font-medium text-white truncate group-hover/honor:text-amber-200 transition">
                          {honorScholar.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono truncate">
                          {honorScholar.department} • Year {honorScholar.year}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                        {honorScholar.gpa}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-white/[0.06]">
              <button
                onClick={() => setActiveView("students")}
                className={`w-full py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 hover:text-white transition flex items-center justify-center gap-2 cursor-pointer ${FOCUS_RING}`}
              >
                <span>Explore Student Directory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Campus Notices & Dispatches — Editorial Ledger */}
      <div className="rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-9 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06] mb-6">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            <div>
              <h3 className="text-lg font-semibold text-white tracking-tight">
                Official Campus Bulletins & Dispatches
              </h3>
              <p className="text-xs text-slate-400 font-light mt-0.5">
                Real-time institutional notices disseminated to scholars and faculty
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-mono">{notices.length} Published</span>
            {(isAdmin || isTeacher) && (
              <button
                onClick={() => openStudentModal("add_notice")}
                className={`px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide transition flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(37,99,235,0.3)] ${FOCUS_RING}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Publish Notice</span>
              </button>
            )}
          </div>
        </div>

        {notices.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <Bell className="h-8 w-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-300">No active notices logged</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className="p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.05] hover:border-white/[0.12] transition-all duration-200 flex flex-col justify-between group/notice"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                        notice.priority === "Urgent"
                          ? "bg-rose-500/10 text-rose-300 border-rose-500/20"
                          : notice.priority === "High"
                          ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                          : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                      }`}
                    >
                      {notice.priority || "NORMAL"} • {notice.category || "ACADEMIC"}
                    </span>
                    {isAdmin && (
                      <button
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
                        className={`text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-full transition cursor-pointer p-1.5 ${FOCUS_RING}`}
                        title="Delete Notice"
                        aria-label={`Delete notice ${notice.title}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-white group-hover/notice:text-blue-300 transition">
                    {notice.title}
                  </h4>
                  <p className="text-xs text-slate-400 font-light leading-relaxed line-clamp-3">
                    {notice.content}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>{notice.date || "Today"}</span>
                  <span className="text-blue-400">Authenticated ✓</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Featured Syllabi Preview */}
      <div className="rounded-3xl bg-black/25 border border-white/[0.06] p-6 sm:p-9 backdrop-blur-xl">
        <div className="flex items-center justify-between pb-6 border-b border-white/[0.06] mb-6">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-blue-400" />
            <h3 className="text-lg font-semibold text-white tracking-tight">
              Featured Academic Syllabi
            </h3>
          </div>
          <button
            onClick={() => setActiveView("courses")}
            className={`text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer ${FOCUS_RING}`}
          >
            <span>Explore All ({courses.length}) Courses</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {courses.slice(0, 3).map((c) => (
            <div
              key={c.id || c.code}
              className="p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.05] hover:border-white/[0.12] transition duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold text-blue-400">{c.code}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.04] text-slate-400">
                    {c.credits} Credits
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-white line-clamp-1">{c.title}</h4>
                <p className="text-xs text-slate-400 font-light mt-1">{c.instructor || "Faculty Assigned"}</p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/[0.04] flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono text-[11px]">{c.schedule}</span>
                <span className="text-blue-300 font-mono text-xs">
                  {c.enrolled || 0}/{c.capacity || 40} Registered
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
