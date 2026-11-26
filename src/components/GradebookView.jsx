import React, { useState, useEffect } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  GraduationCap,
  TrendingUp,
  Search,
  BookOpen,
  Plus,
  Trash2,
  Printer,
  Download,
  Pencil,
  Check,
  X
} from "lucide-react";

export const GradebookView = () => {
  const {
    students,
    ensureFullRoster,
    avgGpa,
    openStudentModal,
    updateGrade,
    deleteGrade,
    addToast,
    downloadTranscriptPdf,
    isStudent,
    isLight,
    currentScholar
  } = useStudentSystem();

  useEffect(() => {
    if (!isStudent) ensureFullRoster?.();
  }, [isStudent, ensureFullRoster]);

  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [editingGradeId, setEditingGradeId] = useState(null);
  const [editingScore, setEditingScore] = useState("");

  const handleStartEditGrade = (gradeItem) => {
    setEditingGradeId(gradeItem.id);
    setEditingScore(String(gradeItem.score ?? ""));
  };

  const handleSaveEditGrade = async (gradeId) => {
    const parsed = Number(editingScore);
    if (editingScore === "" || Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
      addToast("Please enter marks between 0 and 100.", "error");
      return;
    }
    const ok = await updateGrade(gradeId, parsed);
    if (ok) {
      setEditingGradeId(null);
      setEditingScore("");
    }
  };

  const currentStudent = isStudent
    ? (currentScholar || null)
    : (selectedStudentId ? students.find((s) => s.id === selectedStudentId) || null : students[0] || null);

  const getGradeBadge = (grade) => {
    if (!grade) return isLight ? "bg-slate-100 text-slate-500 border-slate-200" : "bg-white/[0.04] text-slate-400 border-white/[0.08]";
    if (grade.startsWith("A")) return isLight ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-amber-500/10 text-amber-300 border-amber-500/20";
    if (grade.startsWith("B")) return isLight ? "bg-blue-50 text-blue-700 border-blue-300" : "bg-blue-500/10 text-blue-300 border-blue-500/20";
    if (grade.startsWith("C")) return isLight ? "bg-sky-50 text-sky-700 border-sky-300" : "bg-sky-500/10 text-sky-300 border-sky-500/20";
    return isLight ? "bg-rose-50 text-rose-700 border-rose-300" : "bg-rose-500/10 text-rose-300 border-rose-500/20";
  };

  const filteredStudentList = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      s.id.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Header Atmosphere & Metric Strip */}
      <div className={`pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b ${isLight ? "border-slate-900/[0.07]" : "border-white/[0.05]"}`}>
        <div className="space-y-2 max-w-2xl">
          <div className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <span>{isStudent ? "Scholar Portal • Personal Transcript" : "Academic Performance • Transcript Evaluations"}</span>
          </div>
          <h1 className={`text-3xl sm:text-5xl font-semibold tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>
            {isStudent ? "My Academic Transcript" : "Gradebook & Transcripts"}
          </h1>
          <p className={`text-sm font-light leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {isStudent
              ? "Verified personal grade records, academic transcript evaluations, and cumulative GPA standing."
              : "Institutional transcript evaluations, cumulative GPA tracking, and course performance scores."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {isStudent ? (
            <>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/30 border-white/[0.06]"}`}>
                <span className={`text-xs font-light ${isLight ? "text-slate-600" : "text-slate-400"}`}>Academic Standing:</span>
                <span className="text-xs font-mono font-bold text-amber-500">
                  {(currentStudent?.gpa || 3.8) >= 3.8 ? "Dean's List (3.8+)" : "Good Standing"}
                </span>
              </div>

              <button
                onClick={() => downloadTranscriptPdf(currentStudent?.id)}
                className={`px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/20 to-amber-600/30 hover:from-amber-500/30 hover:to-amber-600/40 text-amber-300 text-xs font-semibold border border-amber-500/40 shadow-sm transition flex items-center gap-2 cursor-pointer ${FOCUS_RING}`}
                title="Download Official Cryptographically Authenticated Academic Transcript PDF"
              >
                <Download className="h-3.5 w-3.5 text-academic-gold" />
                <span>Download Transcript PDF</span>
              </button>

              <button
                onClick={() => window.print()}
                className={`px-4 py-2 rounded-full text-xs font-medium border transition flex items-center gap-2 cursor-pointer ${FOCUS_RING} ${isLight ? "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm" : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border-white/[0.08]"}`}
              >
                <Printer className={`h-3.5 w-3.5 ${isLight ? "text-slate-500" : "text-slate-400"}`} />
                <span>Print</span>
              </button>
            </>
          ) : (
            <>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/30 border-white/[0.06]"}`}>
                <span className={`text-xs font-light ${isLight ? "text-slate-600" : "text-slate-400"}`}>Campus Average:</span>
                <span className="text-xs font-mono font-bold text-amber-500">
                  {avgGpa} GPA
                </span>
              </div>

              {/* Teacher & Admin feature: Record Grade */}
              {students.length > 0 && (
                <button
                  onClick={() => openStudentModal("add_grade", currentStudent)}
                  className={`px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] transition flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Record Grade</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Content Layout */}
      {students.length === 0 ? (
        <div className={`text-center py-20 px-4 rounded-3xl border backdrop-blur-xl ${isLight ? "bg-white/60 border-slate-200" : "bg-black/20 border-white/[0.05]"}`}>
          <GraduationCap className={`h-10 w-10 mx-auto mb-3 ${isLight ? "text-slate-400" : "text-slate-600"}`} />
          <h3 className={`text-base font-semibold ${isLight ? "text-slate-800" : "text-slate-200"}`}>No scholar transcripts registered</h3>
          <p className={`text-xs mt-1 max-w-sm mx-auto ${isLight ? "text-slate-500" : "text-slate-500"}`}>
            Enroll scholars into the institutional registry to record subject grades and calculate cumulative GPAs.
          </p>
        </div>
      ) : isStudent ? (
        /* Full-width Personal Transcript (No Teacher Scholar Selector!) */
        <div className={`rounded-3xl border backdrop-blur-xl p-6 sm:p-9 space-y-6 ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
          {/* Scholar Header */}
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
            <div className="flex items-center gap-4">
              <img
                src={currentStudent?.avatar}
                alt={currentStudent?.name}
                className={`h-16 w-16 rounded-full object-cover shadow-lg ${isLight ? "border-2 border-slate-200" : "border border-white/15"}`}
              />
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className={`text-xl font-semibold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>{currentStudent?.name}</h2>
                  {(currentStudent?.gpa || 3.8) >= 3.8 && (
                    <span className={`text-[10px] border px-2.5 py-0.5 rounded-full font-mono ${isLight ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-amber-500/10 text-amber-300 border-amber-500/20"}`}>
                      Dean's List
                    </span>
                  )}
                </div>
                <p className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                  {currentStudent?.department} • {currentStudent?.year} ({currentStudent?.semester})
                </p>
                <p className="text-[11px] font-mono text-blue-500 mt-0.5">{currentStudent?.id}</p>
              </div>
            </div>

            <div className={`text-right sm:border-l sm:pl-6 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
              <span className={`text-[11px] uppercase font-mono block ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                Cumulative GPA
              </span>
              <span className="text-3xl sm:text-4xl font-semibold text-amber-500 font-mono">
                {currentStudent?.gpa}
              </span>
            </div>
          </div>

          {/* Evaluations Table */}
          <div className="space-y-3">
            <h3 className={`text-xs uppercase font-mono tracking-wider flex items-center gap-2 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              <BookOpen className="h-3.5 w-3.5 text-blue-500" />
              <span>Evaluated Modules & Continuous Assessments</span>
            </h3>

            <div className={`rounded-2xl border overflow-hidden ${isLight ? "border-slate-200 bg-white/60" : "border-white/[0.06] bg-black/20"}`}>
              <table className="w-full text-left text-xs">
                <thead className={`text-[10px] uppercase font-mono tracking-wider border-b ${isLight ? "text-slate-500 border-slate-200 bg-slate-50/80" : "text-slate-500 border-white/[0.06]"}`}>
                  <tr>
                    <th className="px-5 py-3 font-normal">Code</th>
                    <th className="px-5 py-3 font-normal">Course Name</th>
                    <th className="px-5 py-3 font-normal text-center">Score</th>
                    <th className="px-5 py-3 font-normal text-center">Letter Grade</th>
                    <th className="px-5 py-3 font-normal text-right">Academic Status</th>
                  </tr>
                </thead>
                <tbody className={`divide-y text-xs ${isLight ? "divide-slate-100 text-slate-700" : "divide-white/[0.04] text-slate-300"}`}>
                  {(currentStudent?.grades || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className={`px-5 py-8 text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                        No evaluations recorded yet for current term.
                      </td>
                    </tr>
                  ) : (
                    (currentStudent?.grades || []).map((g) => (
                      <tr key={g.id || g.code} className={`transition ${isLight ? "hover:bg-slate-50/80" : "hover:bg-white/[0.02]"}`}>
                        <td className="px-5 py-3.5 font-mono text-blue-500">{g.code}</td>
                        <td className={`px-5 py-3.5 font-medium ${isLight ? "text-slate-900" : "text-white"}`}>{g.title}</td>
                        <td className={`px-5 py-3.5 text-center font-mono ${isLight ? "text-slate-700" : ""}`}>{g.score}%</td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-mono border ${getGradeBadge(g.grade)}`}
                          >
                            {g.grade}
                          </span>
                        </td>
                        <td className={`px-5 py-3.5 text-right font-mono ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                          Completed ✓
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assessment Footer Banner */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.02] border-white/[0.05]"}`}>
            <div>
              <div className={`text-xs font-medium ${isLight ? "text-slate-800" : "text-slate-200"}`}>Institutional Standing</div>
              <div className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                {(currentStudent?.gpa || 3.8) >= 3.5
                  ? "Outstanding scholastic standing. Eligible for research honors and dean commendation."
                  : (currentStudent?.gpa || 3.0) >= 2.5
                  ? "Satisfactory standing. Continues on regular academic schedule."
                  : "Academic review recommended. Consult faculty advisor."}
              </div>
            </div>
            <div className={`p-2 rounded-full ${isLight ? "bg-blue-50 text-blue-600" : "bg-white/[0.04] text-blue-400"}`}>
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Scholar Selector (4 Cols) */}
          <div className={`lg:col-span-4 rounded-3xl border backdrop-blur-xl p-5 flex flex-col h-[600px] ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
            <div className="relative mb-4">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search scholar name or ID..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className={`w-full rounded-full pl-9 pr-4 py-2 text-xs placeholder-slate-400 outline-none transition font-light ${FOCUS_RING} ${isLight ? "bg-slate-100 border border-slate-200 text-slate-800 focus:border-blue-400" : "bg-black/40 border border-white/[0.08] hover:border-white/[0.15] text-slate-200 focus:border-blue-500/50"}`}
              />
            </div>

            <div className="overflow-y-auto space-y-1.5 flex-1 pr-1 custom-scrollbar">
              {filteredStudentList.length === 0 ? (
                <div className={`text-center py-10 text-xs font-mono ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                  No scholars match search
                </div>
              ) : (
                filteredStudentList.map((s) => {
                  const isSelected = s.id === currentStudent?.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelectedStudentId(s.id)}
                      className={`w-full p-3 rounded-2xl flex items-center justify-between text-left transition-all duration-200 cursor-pointer ${FOCUS_RING} ${
                        isSelected
                          ? isLight
                            ? "bg-blue-50/90 border border-blue-500/35 text-slate-900 shadow-sm"
                            : "bg-white/[0.08] border border-white/[0.15] text-white"
                          : isLight
                          ? "bg-transparent hover:bg-slate-900/[0.04] border border-transparent text-slate-600"
                          : "bg-white/[0.01] hover:bg-white/[0.04] border border-transparent text-slate-400"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={s.avatar}
                          alt={s.name}
                          className={`h-8 w-8 rounded-full object-cover flex-shrink-0 ${isLight ? "border border-slate-200" : "border border-white/10"}`}
                        />
                        <div className="truncate">
                          <div className={`text-xs font-medium truncate ${isLight ? "text-slate-900" : "text-white"}`}>{s.name}</div>
                          <div className={`text-[10px] font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>{s.id}</div>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0 ml-2">
                        <div className={`text-xs font-mono font-semibold ${isLight ? "text-amber-600" : "text-amber-300"}`}>{s.gpa}</div>
                        <div className={`text-[10px] font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>{s.year}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active Scholar Transcript Dossier (8 Cols) */}
          {currentStudent && (
            <div className={`lg:col-span-8 rounded-3xl border backdrop-blur-xl p-6 sm:p-8 space-y-6 ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
              {/* Scholar Header */}
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
                <div className="flex items-center gap-4">
                  <img
                    src={currentStudent.avatar}
                    alt={currentStudent.name}
                    className={`h-16 w-16 rounded-full object-cover shadow-lg ${isLight ? "border-2 border-slate-200" : "border border-white/15"}`}
                  />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className={`text-xl font-semibold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>{currentStudent.name}</h2>
                      {currentStudent.gpa >= 3.8 && (
                        <span className={`text-[10px] border px-2.5 py-0.5 rounded-full font-mono ${isLight ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-amber-500/10 text-amber-300 border-amber-500/20"}`}>
                          Dean's List
                        </span>
                      )}
                    </div>
                    <p className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      {currentStudent.department} • {currentStudent.year} ({currentStudent.semester})
                    </p>
                    <p className="text-[11px] font-mono text-blue-500 mt-0.5">{currentStudent.id}</p>
                  </div>
                </div>

                <div className={`text-right sm:border-l sm:pl-6 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
                  <span className={`text-[11px] uppercase font-mono block ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                    Cumulative GPA
                  </span>
                  <span className={`text-3xl sm:text-4xl font-semibold font-mono ${isLight ? "text-amber-600" : "text-amber-300"}`}>
                    {currentStudent.gpa}
                  </span>
                </div>
              </div>

              {/* Evaluations Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className={`text-xs uppercase font-mono tracking-wider flex items-center gap-2 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    <BookOpen className="h-3.5 w-3.5 text-blue-500" />
                    <span>Evaluated Modules</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => downloadTranscriptPdf(currentStudent.id)}
                      className={`text-xs font-medium flex items-center gap-1 transition cursor-pointer px-2.5 py-1 rounded-full border ${FOCUS_RING} ${isLight ? "text-amber-600 hover:text-amber-700 bg-amber-50 border-amber-200" : "text-amber-400 hover:text-amber-300 bg-amber-500/10 border-amber-500/20"}`}
                      title="Download Official Academic Transcript PDF"
                    >
                      <Download className="h-3 w-3" />
                      <span>Transcript PDF</span>
                    </button>
                    <button
                      onClick={() => openStudentModal("add_grade", currentStudent)}
                      className={`text-xs font-medium flex items-center gap-1 px-2 py-1 rounded-full transition cursor-pointer ${FOCUS_RING} ${isLight ? "text-blue-600 hover:text-blue-700" : "text-blue-400 hover:text-blue-300"}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Evaluation</span>
                    </button>
                  </div>
                </div>

                <div className={`rounded-2xl border overflow-hidden ${isLight ? "border-slate-200 bg-white/60" : "border-white/[0.06] bg-black/20"}`}>
                  <table className="w-full text-left text-xs">
                    <thead className={`text-[10px] uppercase font-mono tracking-wider border-b ${isLight ? "text-slate-500 border-slate-200 bg-slate-50/80" : "text-slate-500 border-white/[0.06]"}`}>
                      <tr>
                        <th className="px-5 py-3 font-normal">Code</th>
                        <th className="px-5 py-3 font-normal">Course Name</th>
                        <th className="px-5 py-3 font-normal text-center">Score</th>
                        <th className="px-5 py-3 font-normal text-center">Letter Grade</th>
                        <th className="px-5 py-3 font-normal text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-xs ${isLight ? "divide-slate-100 text-slate-700" : "divide-white/[0.04] text-slate-300"}`}>
                      {(currentStudent.grades || []).length === 0 ? (
                        <tr>
                          <td colSpan={5} className={`px-5 py-8 text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                            No evaluations recorded yet for this scholar.
                          </td>
                        </tr>
                      ) : (
                        (currentStudent.grades || []).map((g) => (
                          <tr key={g.id} className={`transition ${isLight ? "hover:bg-slate-50/80" : "hover:bg-white/[0.02]"}`}>
                            <td className="px-5 py-3.5 font-mono text-blue-500">{g.code}</td>
                            <td className={`px-5 py-3.5 font-medium ${isLight ? "text-slate-900" : "text-white"}`}>{g.title}</td>
                            <td className={`px-5 py-3.5 text-center font-mono ${isLight ? "text-slate-700" : ""}`}>
                              {editingGradeId === g.id ? (
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.5"
                                  aria-label={`Marks for ${g.code}`}
                                  value={editingScore}
                                  onChange={(e) => setEditingScore(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleSaveEditGrade(g.id);
                                    } else if (e.key === "Escape") {
                                      setEditingGradeId(null);
                                      setEditingScore("");
                                    }
                                  }}
                                  className={`w-20 rounded-lg border px-2 py-1 text-center text-xs font-mono outline-none ${FOCUS_RING} ${
                                    isLight
                                      ? "bg-white border-blue-500 text-slate-900"
                                      : "bg-black/40 border-blue-500/60 text-white"
                                  }`}
                                />
                              ) : (
                                `${g.score}%`
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-mono border ${getGradeBadge(
                                  g.grade
                                )}`}
                              >
                                {g.grade}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              {editingGradeId === g.id ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditGrade(g.id)}
                                    className={`p-1.5 rounded-full text-emerald-400 hover:bg-emerald-500/15 transition cursor-pointer ${FOCUS_RING}`}
                                    title="Save Marks"
                                    aria-label={`Save marks for ${g.code}`}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingGradeId(null);
                                      setEditingScore("");
                                    }}
                                    className={`p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer ${FOCUS_RING}`}
                                    title="Cancel"
                                    aria-label={`Cancel editing marks for ${g.code}`}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditGrade(g)}
                                    className={`p-1.5 rounded-full text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 transition cursor-pointer ${FOCUS_RING}`}
                                    title="Change Marks (Subject Locked)"
                                    aria-label={`Edit marks for ${g.code}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteGrade(g.id)}
                                    className={`p-1.5 rounded-full text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer ${FOCUS_RING}`}
                                    title="Delete Evaluation (Faculty Only)"
                                    aria-label={`Delete grade for ${g.code}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Assessment Footer Banner */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.02] border-white/[0.05]"}`}>
                <div>
                  <div className={`text-xs font-medium ${isLight ? "text-slate-800" : "text-slate-200"}`}>Institutional Standing</div>
                  <div className={`text-xs font-light mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                    {currentStudent.gpa >= 3.5
                      ? "Outstanding scholastic standing. Eligible for research honors and dean commendation."
                      : currentStudent.gpa >= 2.5
                      ? "Satisfactory standing. Continues on regular academic schedule."
                      : "Academic review recommended. Consult faculty advisor."}
                  </div>
                </div>
                <div className={`p-2 rounded-full ${isLight ? "bg-blue-50 text-blue-600" : "bg-white/[0.04] text-blue-400"}`}>
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
