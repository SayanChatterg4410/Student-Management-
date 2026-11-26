import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStudentSystem } from "@/context/StudentContext";
import { getSafeAvatar } from "@/lib/avatar";
import {
  FOCUS_RING,
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";
import {
  X,
  UserPlus,
  Trash2,
  BookOpen,
  Search
} from "lucide-react";

export const CourseRosterModal = ({ course, isOpen, onClose }) => {
  const {
    students,
    ensureFullRoster,
    fetchCourseRoster,
    enrollStudentInCourse,
    dropStudentFromCourse,
    requestConfirm,
    confirmDialog,
    isLight,
    addToast
  } = useStudentSystem();

  const [roster, setRoster] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [searchRoster, setSearchRoster] = useState("");

  const loadRoster = useCallback(async () => {
    if (!course) return;
    setIsLoading(true);
    try {
      const data = await fetchCourseRoster(course.id);
      setRoster(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [course, fetchCourseRoster]);

  useEffect(() => {
    if (course && isOpen) {
      loadRoster();
      ensureFullRoster?.({ includeGrades: false });
      setSelectedStudentId("");
      setSearchRoster("");
    }
  }, [course, isOpen, ensureFullRoster, loadRoster]);

  useModalEscape(isOpen && !!course && !confirmDialog, onClose);

  if (!isOpen || !course) return null;

  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      addToast("Please select a scholar to enroll", "error");
      return;
    }
    const success = await enrollStudentInCourse(course.id, selectedStudentId);
    if (success) {
      setSelectedStudentId("");
      loadRoster();
    }
  };

  const handleDrop = (studentId, studentName) => {
    requestConfirm({
      title: "Remove Scholar from Section",
      badge: course.code,
      message: `Remove ${studentName} from this course section?`,
      detail: `${course.title} (${course.department})`,
      confirmLabel: "Remove Scholar",
      tone: "warning",
      onConfirm: async () => {
        const success = await dropStudentFromCourse(course.id, studentId);
        if (success) {
          loadRoster();
        }
      }
    });
  };

  // Filter out students already enrolled for the add dropdown
  const enrolledIds = new Set(roster.map((s) => s.id));
  const availableStudents = students.filter((s) => !enrolledIds.has(s.id));

  const filteredRoster = roster.filter(
    (s) =>
      s.name.toLowerCase().includes(searchRoster.toLowerCase()) ||
      s.id.toLowerCase().includes(searchRoster.toLowerCase())
  );

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${course.code} Section Roster`}
        onClick={onClose}
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl ${getModalBackdropClass(
          isLight
        )}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full max-w-2xl border rounded-3xl p-6 sm:p-8 backdrop-blur-2xl overflow-hidden ${getModalSurfaceClass(
            isLight
          )}`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  {course.code} • Section Roster
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400">
                    {roster.length} Registered
                  </span>
                </h3>
                <p className="text-xs text-slate-400">{course.title} ({course.department})</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close roster modal"
              onClick={onClose}
              className={getModalCloseBtnClass(isLight)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick Enroll Scholar Toolbar (Admin/Faculty) */}
          <form onSubmit={handleEnroll} className="mb-6 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col sm:flex-row items-center gap-3">
            <div className="flex-1 w-full">
              <label className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">
                Enroll Scholar into Section
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#090d1e] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
              >
                <option value="">-- Select scholar from institutional directory --</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id}) • {s.department}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={!selectedStudentId}
              className="w-full sm:w-auto mt-auto py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Enroll Scholar</span>
            </button>
          </form>

          {/* Enrolled Scholars List Header */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
              Enrolled Scholars ({filteredRoster.length})
            </span>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Filter roster..."
                value={searchRoster}
                onChange={(e) => setSearchRoster(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400 w-44"
              />
            </div>
          </div>

          {/* Enrolled Scholars Table */}
          <div className="max-h-64 overflow-y-auto rounded-2xl border border-white/[0.06] divide-y divide-white/[0.03]">
            {filteredRoster.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs font-mono">
                {isLoading ? "Loading section roster..." : "No scholars enrolled in this section."}
              </div>
            ) : (
              filteredRoster.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getSafeAvatar(s.avatar, s.name, "scholar")}
                      alt={s.name}
                      className="h-8 w-8 rounded-full object-cover border border-white/10 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white block truncate">{s.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 block truncate">
                        {s.id} • {s.department} • GPA: {s.gpa || "3.80"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Enrolled
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDrop(s.id, s.name)}
                      className={`p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer ${FOCUS_RING}`}
                      title="Drop scholar from section"
                      aria-label={`Drop ${s.name} from section`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className={`py-2 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold transition cursor-pointer ${FOCUS_RING}`}
            >
              Close Roster
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
