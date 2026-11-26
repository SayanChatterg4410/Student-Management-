import React, { useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { BookOpen, Users, Clock, MapPin, Filter, Plus, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { departmentsList } from "@/data/mockData";
import { CourseRosterModal } from "./CourseRosterModal";
import { getSafeAvatar } from "@/lib/avatar";
import { FOCUS_RING } from "@/components/ui/modalTokens";

export const CoursesView = () => {
  const {
    courses,
    openStudentModal,
    deleteCourse,
    isAdmin,
    isTeacher,
    isStudent,
    isLight,
    enrolledCourseIds = [],
    enrollCourse,
    unenrollCourse,
    addToast,
    requestConfirm
  } = useStudentSystem();
  const [selectedDept, setSelectedDept] = useState("All");
  const [processingCourseId, setProcessingCourseId] = useState(null);
  const [rosterCourse, setRosterCourse] = useState(null);

  const handleEnroll = async (courseId) => {
    try {
      setProcessingCourseId(courseId);
      await enrollCourse(courseId);
    } catch (err) {
      addToast(err.message || "Failed to enroll in course.", "error");
    } finally {
      setProcessingCourseId(null);
    }
  };

  const handleUnenroll = (courseId, title) => {
    requestConfirm({
      title: "Withdraw from Course",
      badge: "Enrollment Change",
      message: `Are you sure you want to withdraw from ${title}?`,
      detail: "Your seat will be released back to the section capacity pool.",
      confirmLabel: "Withdraw",
      tone: "warning",
      onConfirm: async () => {
        try {
          setProcessingCourseId(courseId);
          await unenrollCourse(courseId);
        } catch (err) {
          addToast(err.message || "Failed to drop course.", "error");
        } finally {
          setProcessingCourseId(null);
        }
      }
    });
  };

  const filteredCourses = courses.filter(
    (c) => selectedDept === "All" || c.department === selectedDept
  );

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Header Atmosphere & Metric Strip */}
      <div className="pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.05]">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 uppercase tracking-wider">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            <span>
              {isStudent
                ? "Academic Curriculum • Course Schedules & Syllabi"
                : "Academic Syllabi • Curriculum Catalog"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-tight">
            {isStudent ? "Curriculum & Lecture Syllabi" : "Curriculum & Syllabi"}
          </h1>
          <p className="text-sm text-slate-400 font-light leading-relaxed">
            {isStudent
              ? "Access your course curriculum, lecture timetables, faculty leads, and assigned lecture halls."
              : "Institutional course modules, faculty assignments, schedule telemetry, and capacity quotas."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 border border-white/[0.06]">
            <span className={`text-xs font-light ${isLight ? "text-slate-600" : "text-slate-400"}`}>Curriculum Catalog:</span>
            <span className={`text-xs font-mono font-bold ${isLight ? "text-blue-700" : "text-blue-300"}`}>
              {courses.length} Modules
            </span>
          </div>

          {isStudent && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className={`text-xs font-light ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>My Enrolled:</span>
              <span className={`text-xs font-mono font-bold ${isLight ? "text-emerald-800" : "text-emerald-300"}`}>
                {enrolledCourseIds.length} Modules
              </span>
            </div>
          )}

          {isAdmin && (
            <button
              onClick={() => openStudentModal("add_course")}
              className={`px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] transition flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Add Course</span>
            </button>
          )}
        </div>
      </div>

      {/* Department Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-black/20 border border-white/[0.05] backdrop-blur-md">
        <div className={`flex items-center gap-1.5 text-xs mr-2 px-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
          <Filter className="h-3 w-3 text-blue-500" />
          <span className="font-mono uppercase text-[11px]">Faculty:</span>
        </div>
        <button
          onClick={() => setSelectedDept("All")}
          className={`px-3 py-1 rounded-full text-xs font-light transition cursor-pointer ${FOCUS_RING} ${
            selectedDept === "All"
              ? "bg-blue-600 text-white shadow-sm"
              : isLight
              ? "text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
              : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
          }`}
        >
          All Faculties
        </button>
        {departmentsList.filter((d) => d !== "All Departments").map((dept) => (
          <button
            key={dept}
            onClick={() => setSelectedDept(dept)}
            className={`px-3 py-1 rounded-full text-xs font-light transition cursor-pointer ${FOCUS_RING} ${
              selectedDept === dept
                ? "bg-blue-600 text-white shadow-sm"
                : isLight
                ? "text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
                : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            {dept}
          </button>
        ))}
      </div>

      {/* Courses Cards Grid */}
      {filteredCourses.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-3xl bg-black/20 border border-white/[0.05] backdrop-blur-xl">
          <BookOpen className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No Course Modules Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {courses.length === 0
              ? "The curriculum catalog is currently empty. Register courses into the university database."
              : "No course syllabi found for this faculty department selection."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map((course) => {
            const enrolled = course.enrolled || 0;
            return (
              <div
                key={course.id || course.code}
                className="group/course rounded-3xl bg-black/25 hover:bg-black/35 border border-white/[0.06] hover:border-white/[0.12] p-6 backdrop-blur-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        isLight
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                      }`}
                    >
                      {course.code}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        {course.credits} Credits
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => {
                            requestConfirm({
                              title: "Delete Course Module",
                              badge: course.code,
                              message: `Remove course ${course.code}: ${course.title}?`,
                              detail: `${course.department} • Associated section enrollments will also be cleared.`,
                              confirmLabel: "Remove Course",
                              tone: "danger",
                              onConfirm: () => deleteCourse(course.id)
                            });
                          }}
                          className={`p-1 rounded-full text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer ${FOCUS_RING}`}
                          title="Delete Course"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3
                    className={`text-base font-medium transition tracking-tight ${
                      isLight
                        ? "text-slate-900 group-hover/course:text-blue-700"
                        : "text-white group-hover/course:text-blue-200"
                    }`}
                  >
                    {course.title}
                  </h3>
                  <p className={`text-xs font-light mt-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                    {course.department}
                  </p>
                </div>

                {/* Faculty Instructor */}
                <div className="mt-5 pt-4 border-t border-white/[0.04] flex items-center gap-3">
                  <img
                    src={getSafeAvatar(course.instructorAvatar, course.instructor || "Faculty Assigned", "faculty")}
                    alt={course.instructor}
                    className="h-8 w-8 rounded-full object-cover border border-white/10"
                  />
                  <div>
                    <div className="text-xs font-medium text-white">{course.instructor || "Faculty Assigned"}</div>
                    <div className="text-[10px] text-slate-500 font-mono">Lead Lecturer</div>
                  </div>
                </div>

                {/* Logistics */}
                <div className="mt-4 p-3 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-1 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3 text-blue-400" />
                    <span className="font-mono text-[11px]">{course.schedule}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3 text-amber-400" />
                    <span>{course.room}</span>
                  </div>
                </div>

                {/* Scholar Enrollment Action Bar */}
                {isStudent && (
                  <div className="mt-4 pt-3 border-t border-white/[0.04] flex items-center justify-between gap-3">
                    {enrolledCourseIds.includes(course.id) ? (
                      <>
                        <div className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Enrolled</span>
                        </div>
                        <button
                          type="button"
                          disabled={processingCourseId === course.id}
                          onClick={() => handleUnenroll(course.id, course.title)}
                          className={`px-3 py-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 text-[11px] font-medium transition cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                        >
                          {processingCourseId === course.id ? "Dropping..." : "Drop Course"}
                        </button>
                      </>
                    ) : (
                      <>
                        <span className={`text-[11px] font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                          {enrolled} enrolled
                        </span>
                        <button
                          type="button"
                          disabled={processingCourseId === course.id}
                          onClick={() => handleEnroll(course.id)}
                          className={`px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_15px_rgba(37,99,235,0.3)] transition cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5 ${FOCUS_RING} ${
                            isLight ? "disabled:bg-slate-200 disabled:text-slate-400" : "disabled:bg-slate-800 disabled:text-slate-500"
                          }`}
                        >
                          {processingCourseId === course.id ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Enrolling...</span>
                            </>
                          ) : (
                            <span>Enroll</span>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Faculty / Admin Roster Management */}
                {(isAdmin || isTeacher) && (
                  <div className="mt-4 pt-3 border-t border-white/[0.04] flex items-center justify-between gap-3">
                    <span className={`text-[11px] font-mono flex items-center gap-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      <Users className="h-3 w-3 text-indigo-500" />
                      <span>{enrolled} enrolled</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setRosterCourse(course)}
                      className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95 ${FOCUS_RING} ${
                        isLight
                          ? "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                          : "bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border-indigo-500/20"
                      }`}
                    >
                      <Users className="h-3 w-3" />
                      <span>Manage Roster</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Course Roster Enrollment Modal */}
      <CourseRosterModal
        course={rosterCourse}
        isOpen={!!rosterCourse}
        onClose={() => setRosterCourse(null)}
      />
    </div>
  );
};
