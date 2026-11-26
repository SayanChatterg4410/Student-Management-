import React, { useState, useRef } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { departmentsList } from "@/data/mockData";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  Filter,
  LayoutGrid,
  List,
  Plus,
  GraduationCap,
  Edit2,
  Trash2,
  Eye,
  IdCard,
  AlertCircle,
  Clock,
  Download,
  Upload,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  Award
} from "lucide-react";

export const StudentsView = () => {
  const {
    students,
    filteredStudents,
    paginatedStudents,
    totalPages,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    selectedDepartment,
    setSelectedDepartment,
    selectedSection,
    setSelectedSection,
    selectedSemester,
    setSelectedSemester,
    selectedStatus,
    setSelectedStatus,
    openStudentModal,
    deleteStudent,
    requestConfirm,
    exportStudentsToCSV,
    importStudentsFromCSV,
    isLoading,
    isDirectoryLoading,
    isAdmin,
    isTeacher,
    isStudent,
    setActiveView
  } = useStudentSystem();

  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'table'
  const fileInputRef = useRef(null);

  const isGpaUnscored = (student) => {
    const numGpa = Number(student.gpa || 0);
    const gradeCount = Array.isArray(student.grades) ? student.grades.length : 0;
    return gradeCount === 0 && numGpa <= 0;
  };

  const getAttendanceTone = (rate) => {
    const pct = Math.max(0, Math.min(100, Math.round(rate ?? 0)));
    if (pct >= 80) {
      return { pct, textClass: "text-blue-400", barClass: "bg-blue-400" };
    }
    if (pct >= 75) {
      return { pct, textClass: "text-emerald-400", barClass: "bg-emerald-400" };
    }
    if (pct >= 50) {
      return { pct, textClass: "text-amber-400", barClass: "bg-amber-400" };
    }
    return { pct, textClass: "text-rose-400", barClass: "bg-rose-500" };
  };

  const confirmDeleteStudent = (student) => {
    requestConfirm({
      title: "Delete Scholar Record",
      badge: "Registry Deletion",
      message: `Delete student record for ${student.name}?`,
      detail: `${student.id} • ${student.department || "Academic Registry"}. Removes scholar profile, grades, and attendance logs.`,
      confirmLabel: "Delete Scholar",
      tone: "danger",
      onConfirm: () => deleteStudent(student.id)
    });
  };

  if (isStudent) {
    return (
      <div className="py-24 text-center max-w-2xl mx-auto space-y-6">
        <div className="h-16 w-16 rounded-3xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(59,130,246,0.2)]">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Institutional Directory Restricted</h2>
          <p className="text-sm text-slate-400 font-light leading-relaxed">
            The full campus student directory, peer transcripts, and contact dossiers are restricted to Faculty and Institutional Administration to safeguard scholar privacy.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setActiveView("dashboard")}
            className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide transition shadow-[0_0_20px_rgba(37,99,235,0.4)] cursor-pointer"
          >
            Return to My Overview
          </button>
          <button
            onClick={() => setActiveView("gradebook")}
            className="px-6 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white text-xs font-medium tracking-wide transition cursor-pointer"
          >
            View My Transcript
          </button>
        </div>
      </div>
    );
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importStudentsFromCSV(text);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 flex-shrink-0" />
            Active
          </span>
        );
      case "At Risk":
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
            <AlertCircle className="h-3 w-3 flex-shrink-0" />
            At Risk
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-300 border border-slate-500/20">
            <Clock className="h-3 w-3 flex-shrink-0" />
            {status}
          </span>
        );
    }
  };

  const getTuitionBadge = (status) => {
    switch (status) {
      case "Paid":
        return (
          <span className="inline-flex items-center whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
            Settled
          </span>
        );
      case "Pending":
        return (
          <span className="inline-flex items-center whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
            Pending
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center whitespace-nowrap flex-shrink-0 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
            Overdue
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Hidden File Input for CSV Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".csv,text/csv"
        className="hidden"
      />

      {/* Header Atmosphere & Control Strip */}
      <div className="pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.05]">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 uppercase tracking-wider">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            <span>Scholar Registry • Institutional Database</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-tight">
            Student Body Directory
          </h1>
          <p className="text-sm text-slate-400 font-light leading-relaxed flex items-center gap-2">
            <span>Direct telemetry records of {filteredStudents.length} enrolled scholars across institutional faculties.</span>
            {isDirectoryLoading && (
              <span className="inline-block h-3 w-3 border-2 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
            )}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Toggle Pill */}
          <div className="flex items-center p-1 bg-black/40 border border-white/[0.06] rounded-full">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-full transition-all ${FOCUS_RING} ${
                viewMode === "grid"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Grid View"
              aria-label="Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-full transition-all ${FOCUS_RING} ${
                viewMode === "table"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Table View"
              aria-label="Table View"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Import CSV - Admin only */}
          {isAdmin && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-slate-300 hover:text-white text-xs font-medium tracking-wide flex items-center gap-2 transition cursor-pointer backdrop-blur-md"
            >
              <Upload className="h-3.5 w-3.5 text-slate-400" />
              <span>Import</span>
            </button>
          )}

          {/* Export CSV */}
          <button
            onClick={exportStudentsToCSV}
            disabled={filteredStudents.length === 0}
            className="px-4 py-2 rounded-full bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-30 border border-white/[0.06] text-slate-300 hover:text-white text-xs font-medium tracking-wide flex items-center gap-2 transition cursor-pointer backdrop-blur-md"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Export</span>
          </button>

          {/* Enroll Scholar Button - Admin only */}
          {isAdmin && (
            <button
              onClick={() => openStudentModal("create")}
              className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] flex items-center gap-2 transition active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Enroll Scholar</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Sorting Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-black/25 border border-white/[0.06] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 h-9 text-slate-400 mr-0.5 flex-shrink-0">
            <Filter className="h-3.5 w-3.5 text-blue-400" />
            <span className="font-mono uppercase text-[11px] tracking-wider">Filter:</span>
          </div>

          {/* Section Filter (Sec-A / Sec-B) */}
          <div className="inline-flex items-center h-9 p-1 rounded-full bg-black/50 border border-white/[0.08] flex-shrink-0">
            {[
              { id: "All", label: "All Sections" },
              { id: "Sec-A", label: "Sec-A" },
              { id: "Sec-B", label: "Sec-B" }
            ].map((sec) => (
              <button
                key={sec.id}
                onClick={() => {
                  setSelectedSection(sec.id);
                  setCurrentPage(1);
                }}
                className={`h-7 px-3 rounded-full text-xs font-mono inline-flex items-center justify-center whitespace-nowrap transition cursor-pointer ${
                  selectedSection === sec.id
                    ? "bg-amber-400 text-black font-semibold shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {/* Subject / Department Filter */}
          <div className="relative inline-flex items-center flex-shrink-0">
            <select
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none h-9 max-w-[190px] truncate bg-black/40 border border-white/[0.08] hover:border-white/[0.18] text-xs text-slate-200 rounded-full pl-3.5 pr-8 outline-none focus:border-blue-500/50 transition cursor-pointer font-normal"
            >
              {departmentsList.map((dept) => (
                <option key={dept} value={dept} className="bg-[#020612]">
                  {dept === "All Departments" ? "All Subjects" : dept}
                </option>
              ))}
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Semester Filter (1 to 4) */}
          <div className="relative inline-flex items-center flex-shrink-0">
            <select
              value={selectedSemester}
              onChange={(e) => {
                setSelectedSemester(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none h-9 bg-black/40 border border-white/[0.08] hover:border-white/[0.18] text-xs text-slate-200 rounded-full pl-3.5 pr-8 outline-none focus:border-blue-500/50 transition cursor-pointer font-normal"
            >
              <option value="All" className="bg-[#020612]">All Semesters</option>
              <option value="1st Sem" className="bg-[#020612]">Semester 1</option>
              <option value="2nd Sem" className="bg-[#020612]">Semester 2</option>
              <option value="3rd Sem" className="bg-[#020612]">Semester 3</option>
              <option value="4th Sem" className="bg-[#020612]">Semester 4</option>
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Status Filter */}
          <div className="relative inline-flex items-center flex-shrink-0">
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none h-9 bg-black/40 border border-white/[0.08] hover:border-white/[0.18] text-xs text-slate-200 rounded-full pl-3.5 pr-8 outline-none focus:border-blue-500/50 transition cursor-pointer font-normal"
            >
              <option value="All" className="bg-[#020612]">All Status</option>
              <option value="Active" className="bg-[#020612]">Active</option>
              <option value="At Risk" className="bg-[#020612]">At Risk</option>
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          {(selectedDepartment !== "All Departments" ||
            selectedSection !== "All" ||
            selectedSemester !== "3rd Sem" ||
            selectedStatus !== "All") && (
            <button
              onClick={() => {
                setSelectedDepartment("All Departments");
                setSelectedSection("All");
                setSelectedSemester("3rd Sem");
                setSelectedStatus("All");
                setCurrentPage(1);
              }}
              className="h-9 px-2.5 text-[11px] text-blue-400 hover:text-blue-300 underline font-mono cursor-pointer inline-flex items-center"
            >
              Reset
            </button>
          )}
        </div>

        {/* Sorting Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Sort:</span>
          <div className="relative inline-flex items-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none h-9 bg-black/40 border border-white/[0.08] hover:border-white/[0.18] text-xs text-slate-200 rounded-full pl-3.5 pr-8 outline-none focus:border-blue-500/50 transition cursor-pointer font-mono"
            >
              <option value="created_at" className="bg-[#020612]">Date Enrolled</option>
              <option value="name" className="bg-[#020612]">Scholar Name</option>
              <option value="gpa" className="bg-[#020612]">Cumulative GPA</option>
              <option value="attendance" className="bg-[#020612]">Attendance Rate</option>
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
            className={`h-9 w-9 inline-flex items-center justify-center rounded-full bg-black/40 border border-white/[0.08] hover:border-white/[0.18] text-slate-300 hover:text-white transition cursor-pointer flex-shrink-0 ${FOCUS_RING}`}
            title={`Toggle order (${sortOrder})`}
            aria-label={`Toggle sort order (${sortOrder})`}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Content Rendering */}
      {(isLoading || isDirectoryLoading) && paginatedStudents.length === 0 ? (
        viewMode === "table" ? (
          <div
            role="status"
            aria-label="Loading scholars table"
            className="rounded-3xl bg-black/25 border border-white/[0.06] backdrop-blur-xl overflow-hidden animate-pulse"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/[0.06] font-mono">
                  <tr>
                    <th className="px-6 py-4 font-normal">Scholar</th>
                    <th className="px-6 py-4 font-normal">Registry ID</th>
                    <th className="px-6 py-4 font-normal">Department & Year</th>
                    <th className="px-6 py-4 font-normal">Cumulative GPA</th>
                    <th className="px-6 py-4 font-normal">Attendance</th>
                    <th className="px-6 py-4 font-normal">Status</th>
                    <th className="px-6 py-4 font-normal">Bursary</th>
                    <th className="px-6 py-4 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {[0, 1, 2, 3, 4, 5].map((rowIdx) => (
                    <tr
                      key={rowIdx}
                      className={rowIdx % 2 === 1 ? "bg-white/[0.015]" : ""}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-white/[0.08] flex-shrink-0" />
                          <div className="space-y-1.5">
                            <div className="h-3 w-32 rounded-full bg-white/[0.09]" />
                            <div className="h-2.5 w-40 rounded-full bg-white/[0.05]" />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-3 w-24 rounded-full bg-white/[0.07]" />
                      </td>
                      <td className="px-6 py-4 space-y-1.5">
                        <div className="h-3 w-28 rounded-full bg-white/[0.08]" />
                        <div className="h-2.5 w-20 rounded-full bg-white/[0.05]" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-3.5 w-14 rounded-full bg-white/[0.07]" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="w-16 space-y-1.5">
                          <div className="h-3 w-9 rounded-full bg-white/[0.08]" />
                          <div className="h-[2px] w-full rounded-full bg-white/[0.06]" />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 w-16 rounded-full bg-white/[0.07]" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 w-14 rounded-full bg-white/[0.06]" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="h-6 w-6 rounded-full bg-white/[0.06]" />
                          <div className="h-6 w-6 rounded-full bg-white/[0.06]" />
                          <div className="h-6 w-6 rounded-full bg-white/[0.06]" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div
            role="status"
            aria-label="Loading scholars grid"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-pulse"
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="rounded-3xl bg-black/25 border border-white/[0.06] p-6 backdrop-blur-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="h-12 w-12 rounded-full bg-white/[0.08] border border-white/[0.06] flex-shrink-0" />
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="h-4 w-3/4 rounded-full bg-white/[0.09]" />
                        <div className="h-2.5 w-1/2 rounded-full bg-white/[0.05]" />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <div className="h-5 w-12 rounded-full bg-white/[0.07]" />
                      <div className="h-5 w-14 rounded-full bg-white/[0.06]" />
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="h-2.5 w-12 rounded-full bg-white/[0.05]" />
                      <div className="h-2.5 w-28 rounded-full bg-white/[0.07]" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="h-2.5 w-12 rounded-full bg-white/[0.05]" />
                      <div className="h-2.5 w-32 rounded-full bg-white/[0.06]" />
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.04] grid grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-2">
                      <div className="h-2 w-14 rounded-full bg-white/[0.05]" />
                      <div className="h-4 w-16 rounded-full bg-white/[0.08]" />
                    </div>
                    <div className="p-2.5 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-2">
                      <div className="h-2 w-16 rounded-full bg-white/[0.05]" />
                      <div className="h-4 w-10 rounded-full bg-white/[0.08]" />
                      <div className="h-[2px] w-full rounded-full bg-white/[0.06]" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.04] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="h-7 w-7 rounded-full bg-white/[0.06]" />
                    <div className="h-7 w-7 rounded-full bg-white/[0.06]" />
                    <div className="h-7 w-7 rounded-full bg-white/[0.06]" />
                  </div>
                  <div className="h-7 w-20 rounded-full bg-white/[0.07]" />
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredStudents.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-3xl bg-black/20 border border-white/[0.05] backdrop-blur-xl">
          <GraduationCap className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">
            {selectedSemester === "4th Sem" ? "Semester 4 Not Started Yet" : "No scholar records found"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {selectedSemester === "4th Sem"
              ? "Semester 4 has not started yet — this roster is blank."
              : students.length === 0
              ? "The database is currently clean and empty. Begin by enrolling the first scholar or importing a CSV roster."
              : "No scholars matched the selected filter criteria. Reset filters or search for another scholar."}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        /* Spacious Editorial Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {paginatedStudents.map((student) => (
            <div
              key={student.id}
              className="group/card rounded-3xl bg-black/25 hover:bg-black/35 border border-white/[0.06] hover:border-white/[0.12] p-6 backdrop-blur-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Header with Avatar and ID */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative flex-shrink-0">
                      <img
                        src={student.avatar}
                        alt={student.name}
                        className="h-12 w-12 rounded-full object-cover border border-white/10 group-hover/card:border-blue-400/40 transition"
                      />
                      <span className="absolute bottom-0 right-0">
                        {student.status === "Active" ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-blue-400 border border-black block" />
                        ) : (
                          <span className="h-2.5 w-2.5 rounded-full bg-rose-500 border border-black block" />
                        )}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3
                        className="text-sm sm:text-base font-medium text-white group-hover/card:text-blue-200 transition truncate"
                        title={student.name}
                      >
                        {student.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-500 truncate">
                        {student.id}{student.exam_roll_no ? ` • ${student.exam_roll_no}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {student.section && (
                      <span className="inline-flex items-center whitespace-nowrap flex-shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {student.section}
                      </span>
                    )}
                    {getStatusBadge(student.status)}
                  </div>
                </div>

                {/* Department & Academic Meta */}
                <div className="mt-5 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-light">Faculty:</span>
                    <span className="text-slate-300">{student.department}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-light">Cohort:</span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {student.year} • {student.semester}
                    </span>
                  </div>
                </div>

                {/* Floating Metric Chips */}
                {(() => {
                  const unscored = isGpaUnscored(student);
                  const attTone = getAttendanceTone(student.attendance);
                  return (
                    <div className="mt-5 pt-4 border-t border-white/[0.04] grid grid-cols-2 gap-3">
                      <div
                        className="p-2.5 rounded-2xl bg-white/[0.02] border border-white/[0.04]"
                        title={unscored ? "No subject evaluations recorded yet" : `Cumulative GPA: ${Number(student.gpa).toFixed(2)}`}
                      >
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">
                          GPA Metric
                        </span>
                        {unscored ? (
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-base font-semibold text-slate-400 font-mono">—</span>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide">
                              Unscored
                            </span>
                          </div>
                        ) : (
                          <span className="text-base font-semibold text-amber-300 font-mono block mt-0.5">
                            {Number(student.gpa).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">
                          Attendance
                        </span>
                        <span className={`text-base font-semibold font-mono block mt-0.5 ${attTone.textClass}`}>
                          {attTone.pct}%
                        </span>
                        <div className="mt-1.5 h-[2px] w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            role="progressbar"
                            aria-label={`${student.name} attendance ${attTone.pct}%`}
                            aria-valuenow={attTone.pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className={`h-full rounded-full transition-all duration-300 ${attTone.barClass}`}
                            style={{ width: `${attTone.pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Action Strip */}
              <div className="mt-6 pt-4 border-t border-white/[0.04] flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openStudentModal("id_badge", student)}
                    className={`p-2 rounded-full hover:bg-white/[0.06] text-slate-400 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
                    title={isStudent ? "My Smart ID Pass" : "Digital ID Card"}
                    aria-label={isStudent ? `Open Smart ID Pass for ${student.name}` : `Digital ID Card for ${student.name}`}
                  >
                    <IdCard className="h-3.5 w-3.5" />
                  </button>

                  {/* Teacher action: Grade evaluation */}
                  {(isAdmin || isTeacher) && (
                    <button
                      type="button"
                      onClick={() => openStudentModal("add_grade", student)}
                      className={`p-2 rounded-full hover:bg-blue-500/10 text-slate-400 hover:text-blue-400 transition cursor-pointer ${FOCUS_RING}`}
                      title="Record Evaluation"
                      aria-label={`Record Evaluation for ${student.name}`}
                    >
                      <Award className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {/* Admin Only: Edit Profile */}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openStudentModal("edit", student)}
                      className={`p-2 rounded-full hover:bg-white/[0.06] text-slate-400 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
                      title="Edit Record"
                      aria-label={`Edit Record for ${student.name}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {/* Admin Only: Delete Record. REMOVED for teachers and students! */}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => confirmDeleteStudent(student)}
                      className={`p-2 rounded-full hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition cursor-pointer ${FOCUS_RING}`}
                      title="Delete Record"
                      aria-label={`Delete Record for ${student.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openStudentModal("view", student)}
                  className={`px-3.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-light tracking-wide border border-white/[0.06] transition flex items-center gap-1.5 cursor-pointer ${FOCUS_RING}`}
                >
                  <Eye className="h-3 w-3" />
                  <span>Dossier</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Spacious Editorial Data Table */
        <div className="rounded-3xl bg-black/25 border border-white/[0.06] backdrop-blur-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/[0.06] font-mono">
                <tr>
                  <th className="px-6 py-4 font-normal">Scholar</th>
                  <th className="px-6 py-4 font-normal">Registry ID</th>
                  <th className="px-6 py-4 font-normal">Department & Year</th>
                  <th className="px-6 py-4 font-normal">Cumulative GPA</th>
                  <th className="px-6 py-4 font-normal">Attendance</th>
                  <th className="px-6 py-4 font-normal">Status</th>
                  <th className="px-6 py-4 font-normal">Bursary</th>
                  <th className="px-6 py-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] font-sans">
                {paginatedStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-white/[0.02] transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.avatar}
                          alt={student.name}
                          className="h-8 w-8 rounded-full object-cover border border-white/10"
                        />
                        <div>
                          <div className="font-medium text-white text-xs flex items-center gap-2">
                            <span>{student.name}</span>
                            {student.section && (
                              <span className="inline-flex items-center whitespace-nowrap flex-shrink-0 px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                {student.section}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-light">{student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-blue-400">
                      {student.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-300 text-xs">{student.department}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{student.semester || student.year}</div>
                    </td>
                    <td className="px-6 py-4">
                      {isGpaUnscored(student) ? (
                        <span
                          className="font-mono text-xs text-slate-500"
                          title="No subject evaluations recorded yet"
                        >
                          — Unscored
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-semibold text-amber-300">
                          {Number(student.gpa).toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const attTone = getAttendanceTone(student.attendance);
                        return (
                          <div className="w-16">
                            <span className={`font-mono text-xs font-medium ${attTone.textClass}`}>
                              {attTone.pct}%
                            </span>
                            <div className="mt-1 h-[2px] w-full rounded-full bg-white/[0.08] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${attTone.barClass}`}
                                style={{ width: `${attTone.pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(student.status)}</td>
                    <td className="px-6 py-4">{getTuitionBadge(student.tuitionStatus)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openStudentModal("id_badge", student)}
                          className={`p-1.5 rounded-full hover:bg-white/[0.06] text-slate-500 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
                          title={isStudent ? "My Smart ID Pass" : "Official ID Pass"}
                          aria-label={isStudent ? `Open Smart ID Pass for ${student.name}` : `Official ID Pass for ${student.name}`}
                        >
                          <IdCard className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openStudentModal("view", student)}
                          className={`p-1.5 rounded-full hover:bg-white/[0.06] text-slate-500 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
                          title="View Dossier"
                          aria-label={`View Dossier for ${student.name}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {/* Teacher & Admin: Record Evaluation */}
                        {(isAdmin || isTeacher) && (
                          <button
                            type="button"
                            onClick={() => openStudentModal("add_grade", student)}
                            className={`p-1.5 rounded-full hover:bg-blue-500/10 text-slate-500 hover:text-blue-400 transition cursor-pointer ${FOCUS_RING}`}
                            title="Record Evaluation"
                            aria-label={`Record Evaluation for ${student.name}`}
                          >
                            <Award className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Admin Only: Edit Student Profile */}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openStudentModal("edit", student)}
                            className={`p-1.5 rounded-full hover:bg-white/[0.06] text-slate-500 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
                            title="Edit Student"
                            aria-label={`Edit Student ${student.name}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Admin Only: Delete Student Record */}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => confirmDeleteStudent(student)}
                            className={`p-1.5 rounded-full hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition cursor-pointer ${FOCUS_RING}`}
                            title="Delete"
                            aria-label={`Delete ${student.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {filteredStudents.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-black/20 border border-white/[0.05] backdrop-blur-md">
          <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
            <span>
              Page <span className="text-slate-300">{currentPage}</span> of{" "}
              <span className="text-slate-300">{totalPages}</span> ({filteredStudents.length} total scholars)
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-black/40 border border-white/[0.08] text-[11px] text-slate-300 rounded-full px-2.5 py-1 outline-none cursor-pointer"
              title="Scholars per page"
            >
              <option value={12} className="bg-[#020612]">12 / page</option>
              <option value={24} className="bg-[#020612]">24 / page</option>
              <option value={43} className="bg-[#020612]">43 / page (1 Section)</option>
              <option value={86} className="bg-[#020612]">86 / page (All)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-1.5 rounded-full bg-black/40 border border-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed hover:border-white/[0.15] text-slate-400 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
              title="Previous Page"
              aria-label="Previous Page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {(() => {
              if (totalPages <= 7) {
                return Array.from({ length: totalPages }, (_, i) => i + 1);
              }
              const pages = [1];
              if (currentPage > 3) pages.push('...');
              const start = Math.max(2, currentPage - 1);
              const end = Math.min(totalPages - 1, currentPage + 1);
              for (let i = start; i <= end; i++) {
                if (!pages.includes(i)) pages.push(i);
              }
              if (currentPage < totalPages - 2) pages.push('...');
              if (!pages.includes(totalPages)) pages.push(totalPages);
              return pages;
            })().map((pg, idx) =>
              pg === '...' ? (
                <span key={`ellipsis-${idx}`} className="px-1 text-xs text-slate-600 font-mono">
                  ...
                </span>
              ) : (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  aria-label={`Page ${pg}`}
                  className={`h-7 w-7 rounded-full text-xs font-mono transition cursor-pointer ${FOCUS_RING} ${
                    currentPage === pg
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-black/30 border border-white/[0.04] text-slate-500 hover:text-white hover:border-white/[0.1]"
                  }`}
                >
                  {pg}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-1.5 rounded-full bg-black/40 border border-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed hover:border-white/[0.15] text-slate-400 hover:text-white transition cursor-pointer ${FOCUS_RING}`}
              title="Next Page"
              aria-label="Next Page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
