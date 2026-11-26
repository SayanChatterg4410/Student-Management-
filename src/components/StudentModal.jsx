import React, { useState, useEffect, useMemo } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { Modal, ModalBody, ModalContent, ModalFooter } from "@/components/ui/animated-modal";
import { departmentsList, CORE_SUBJECTS } from "@/data/mockData";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  GraduationCap,
  Sparkles,
  Mail,
  Award,
  QrCode,
  Printer,
  BookOpen,
  Bell,
  CreditCard,
  Plus,
  Trash2,
  Lock,
  IdCard,
  AlertTriangle,
  Pencil,
  Check,
  X
} from "lucide-react";
import confetti from "canvas-confetti";
import { DigitalStudentIdModal } from "@/components/DigitalStudentIdModal";
import { getSafeAvatar } from "@/lib/avatar";

export const StudentModal = () => {
  const {
    modalOpen,
    closeStudentModal,
    openStudentModal,
    modalMode,
    activeStudent,
    students,
    courses = [],
    ensureFullRoster,
    addStudent,
    updateStudent,
    deleteGrade,
    addGrade,
    updateGrade,
    addCourse,
    addNotice,
    addInvoice,
    downloadTranscriptPdf,
    dispatchAttendanceWarning,
    addToast,
    isAdmin,
    isTeacher,
    isStudent,
    isLight
  } = useStudentSystem();

  const [showDigitalIdModal, setShowDigitalIdModal] = useState(false);
  const [editingGradeId, setEditingGradeId] = useState(null);
  const [editingScore, setEditingScore] = useState("");

  const modalLabelClass = `text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`;
  const modalFieldClass = `w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition ${FOCUS_RING} ${
    isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500"
      : "bg-[#030813] border-white/15 text-slate-100 placeholder-slate-500 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40"
  }`;
  const modalCancelBtnClass = `px-4 py-2 rounded-full text-xs font-semibold transition border cursor-pointer backdrop-blur-md ${FOCUS_RING} ${
    isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
      : "bg-white/[0.08] hover:bg-white/[0.14] text-slate-300 border-white/15"
  }`;

  useEffect(() => {
    if (modalOpen && !isStudent && (modalMode === "add_grade" || modalMode === "add_invoice")) {
      ensureFullRoster?.();
    }
  }, [modalOpen, modalMode, isStudent, ensureFullRoster]);

  // Student Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    department: "Data Science",
    year: "1st Year",
    semester: "Semester 1",
    gpa: 3.80,
    attendance: 95,
    status: "Active",
    tuitionStatus: "Paid",
    avatar: "",
    bio: "",
    guardianName: "",
    guardianPhone: "",
    guardianRelation: "Guardian"
  });

  // Build 6-subject catalog option list (CORE_SUBJECTS updated with live course titles + any extra courses)
  const subjectOptions = useMemo(() => {
    const byCode = new Map();
    for (const subj of CORE_SUBJECTS) {
      byCode.set(subj.code.toUpperCase(), { code: subj.code, title: subj.title });
    }
    for (const c of courses) {
      if (!c?.code) continue;
      const key = String(c.code).trim().toUpperCase();
      byCode.set(key, { code: String(c.code).trim().toUpperCase(), title: c.title || key });
    }
    return Array.from(byCode.values());
  }, [courses]);

  const selectedGradeStudent = useMemo(() => {
    if (!activeStudent) return null;
    return students.find((s) => s.id === activeStudent.id) || activeStudent;
  }, [students, activeStudent]);

  const recordedCourseCodes = useMemo(() => {
    return new Set(
      (selectedGradeStudent?.grades || [])
        .map((g) => String(g.code || "").trim().toUpperCase())
        .filter(Boolean)
    );
  }, [selectedGradeStudent]);

  const firstAvailableSubject = useMemo(
    () => subjectOptions.find((subj) => !recordedCourseCodes.has(subj.code.toUpperCase())) || null,
    [subjectOptions, recordedCourseCodes]
  );

  // Grade Form state
  const [gradeForm, setGradeForm] = useState({
    studentId: "",
    code: CORE_SUBJECTS[0].code,
    title: CORE_SUBJECTS[0].title,
    score: 88
  });

  // Course Form state
  const [courseForm, setCourseForm] = useState({
    code: "",
    title: "",
    department: "Data Science",
    credits: 4,
    instructor: "",
    schedule: "Mon / Wed 10:00 AM",
    room: "Quantum Hall 301",
    capacity: 45
  });

  // Notice Form state
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    content: "",
    category: "Academic",
    priority: "Normal"
  });

  // Invoice Form state
  const [invoiceForm, setInvoiceForm] = useState({
    studentId: "",
    description: "Fall 2026 Academic Term Tuition",
    amount: 4500,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    status: "Pending"
  });

  useEffect(() => {
    if (activeStudent && (modalMode === "edit" || modalMode === "view" || modalMode === "id_badge")) {
      setFormData({
        name: activeStudent.name || "",
        email: activeStudent.email || "",
        phone: activeStudent.phone || "",
        department: activeStudent.department || "Data Science",
        year: activeStudent.year || "1st Year",
        semester: activeStudent.semester || "Spring 2026",
        gpa: activeStudent.gpa !== undefined ? activeStudent.gpa : 0.00,
        attendance: activeStudent.attendance !== undefined ? activeStudent.attendance : 100,
        status: activeStudent.status || "Active",
        tuitionStatus: activeStudent.tuitionStatus || "Paid",
        avatar: getSafeAvatar(activeStudent.avatar, activeStudent.name, "scholar"),
        bio: activeStudent.bio || "",
        guardianName: activeStudent.guardian?.name || activeStudent.guardian_name || "",
        guardianPhone: activeStudent.guardian?.phone || activeStudent.guardian_phone || "",
        guardianRelation: activeStudent.guardian?.relation || activeStudent.guardian_relation || "Parent"
      });
    } else {
      setFormData({
        name: "",
        email: "",
        phone: "",
        department: "Data Science",
        year: "1st Year",
        semester: "Spring 2026",
        gpa: 0.00, // Derived from grades
        attendance: 100, // Derived from attendance records
        status: "Active",
        tuitionStatus: "Paid",
        avatar: "",
        bio: "",
        guardianName: "",
        guardianPhone: "",
        guardianRelation: "Parent"
      });
    }

    if (modalMode === "add_grade") {
      setGradeForm((prev) => {
        const targetId = selectedGradeStudent?.id || "";
        const studentChanged = prev.studentId !== targetId;
        const prevCodeRecorded = prev.code && recordedCourseCodes.has(prev.code.toUpperCase());
        const nextSubject = (!studentChanged && prev.code && !prevCodeRecorded)
          ? subjectOptions.find((s) => s.code === prev.code) || firstAvailableSubject
          : firstAvailableSubject;
        return {
          studentId: targetId,
          code: nextSubject ? nextSubject.code : "",
          title: nextSubject ? nextSubject.title : "",
          score: studentChanged ? 88 : prev.score
        };
      });
    }

    if (modalMode === "view") {
      setEditingGradeId(null);
      setEditingScore("");
    }

    if (modalMode === "add_invoice") {
      const d = new Date(Date.now() + 30 * 86400000);
      const localDueDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      setInvoiceForm({
        studentId: activeStudent?.id || "",
        description: "Spring 2026 Academic Term Tuition",
        amount: 4500,
        dueDate: localDueDate,
        status: "Pending"
      });
    }
  }, [activeStudent, modalMode, modalOpen, selectedGradeStudent?.id, firstAvailableSubject, recordedCourseCodes, subjectOptions]);

  // Handle Student Submit
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (modalMode === "create") {
      await addStudent({
        name: formData.name,
        email: formData.email || `${formData.name.toLowerCase().replace(/\s+/g, ".")}@aura.edu`,
        phone: formData.phone || "+1 (555) 019-2834",
        department: formData.department,
        year: formData.year,
        semester: formData.semester || "Spring 2026",
        status: formData.status,
        tuitionStatus: formData.tuitionStatus,
        avatar: getSafeAvatar(formData.avatar, formData.name, "scholar"),
        bio: formData.bio || "Scholar enrolled in academic curriculum.",
        guardianName: formData.guardianName || "Parent Contact",
        guardianRelation: formData.guardianRelation || "Parent",
        guardianPhone: formData.guardianPhone || "+1 (555) 998-1122",
        guardian: {
          name: formData.guardianName || "Parent Contact",
          relation: formData.guardianRelation || "Parent",
          phone: formData.guardianPhone || "+1 (555) 998-1122"
        }
      });

      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {}
    } else if (modalMode === "edit" && activeStudent) {
      await updateStudent(activeStudent.id, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        department: formData.department,
        year: formData.year,
        semester: formData.semester,
        status: formData.status,
        tuitionStatus: formData.tuitionStatus,
        avatar: formData.avatar,
        bio: formData.bio,
        guardianName: formData.guardianName,
        guardianRelation: formData.guardianRelation,
        guardianPhone: formData.guardianPhone,
        guardian: {
          name: formData.guardianName,
          relation: formData.guardianRelation,
          phone: formData.guardianPhone
        }
      });
    }

    closeStudentModal();
  };

  // Handle Add Grade Submit
  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    const targetStudentId = selectedGradeStudent?.id || gradeForm.studentId;
    if (!targetStudentId) {
      addToast("Please select a valid scholar first", "error");
      return;
    }
    if (!gradeForm.code.trim() || !gradeForm.title.trim()) {
      addToast("All 6 subjects already have marks recorded or no subject was selected", "error");
      return;
    }
    if (recordedCourseCodes.has(gradeForm.code.trim().toUpperCase())) {
      addToast(`Marks for ${gradeForm.code.trim().toUpperCase()} are already recorded for this scholar`, "error");
      return;
    }

    await addGrade(targetStudentId, {
      code: gradeForm.code.toUpperCase(),
      title: gradeForm.title,
      score: parseFloat(gradeForm.score) || 0
    });
  };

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

  // Handle Add Course Submit
  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    if (!courseForm.code.trim() || !courseForm.title.trim()) {
      addToast("Course code and title are required", "error");
      return;
    }

    await addCourse({
      code: courseForm.code.toUpperCase(),
      title: courseForm.title,
      department: courseForm.department,
      credits: parseInt(courseForm.credits) || 3,
      instructor: courseForm.instructor || "Faculty Assigned",
      schedule: courseForm.schedule || "TBD",
      room: courseForm.room || "TBD",
      capacity: parseInt(courseForm.capacity) || 30
    });
    closeStudentModal();
  };

  // Handle Add Notice Submit
  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.content.trim()) {
      addToast("Notice title and content are required", "error");
      return;
    }

    await addNotice({
      title: noticeForm.title,
      content: noticeForm.content,
      category: noticeForm.category,
      priority: noticeForm.priority
    });
    closeStudentModal();
  };

  // Handle Add Invoice Submit
  const handleInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (!invoiceForm.studentId) {
      addToast("Please select a student for this invoice", "error");
      return;
    }

    await addInvoice({
      studentId: invoiceForm.studentId,
      student_id: invoiceForm.studentId,
      description: invoiceForm.description,
      term: invoiceForm.description,
      amount: parseFloat(invoiceForm.amount) || 0,
      dueDate: invoiceForm.dueDate,
      due_date: invoiceForm.dueDate,
      status: invoiceForm.status
    });
    closeStudentModal();
  };

  return (
    <>
      <Modal open={modalOpen} setOpen={closeStudentModal}>
      <ModalBody className="max-w-2xl bg-[#040a17]/95 border border-white/15 backdrop-blur-2xl text-slate-100 shadow-[0_25px_80px_rgba(0,0,0,0.95),0_0_50px_rgba(0,153,255,0.1)]">
        {/* MODE: ID BADGE GENERATION */}
        {modalMode === "id_badge" && activeStudent && (
          <ModalContent>
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-electric-blue/10 border border-electric-blue/30 text-electric-blue text-xs font-semibold font-mono tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Smart Campus NFC Pass</span>
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight mt-2.5">Official Scholar ID Credential</h2>
              <p className="text-xs text-slate-400">Cryptographically verifiable institutional identification pass</p>
            </div>

            <div
              id="printable-id-card"
              className="mx-auto w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#07111F] to-[#02050b] border border-white/20 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(0,153,255,0.15)] relative overflow-hidden text-slate-100"
            >
              {/* Top ambient glow */}
              <div className="absolute -top-14 -right-14 w-40 h-40 bg-electric-blue/20 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-academic-gold/15 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-black/60 shadow-sm flex-shrink-0">
                    <div className="h-3 w-3 rounded-[3px] bg-gradient-to-tr from-electric-blue to-blue-300 shadow-[0_0_10px_rgba(0,153,255,0.8)]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold tracking-wider text-white uppercase">AuraAcademy</div>
                    <div className="text-[9px] text-electric-blue font-mono">Cosmic Intelligence Pass</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-academic-gold/15 text-academic-gold border border-academic-gold/30 font-semibold">
                  {activeStudent.year} • {activeStudent.semester || "Semester 1"}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4 relative z-10">
                <div className="relative">
                  <img
                    src={activeStudent.avatar}
                    alt={activeStudent.name}
                    className="h-20 w-20 rounded-2xl object-cover border-2 border-electric-blue/40 shadow-lg shadow-black/60"
                  />
                  <div className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[#07111F]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">{activeStudent.name}</h3>
                  <p className="text-xs font-mono font-semibold text-electric-blue mt-0.5">{activeStudent.id}</p>
                  <p className="text-xs text-slate-300 font-medium mt-1">{activeStudent.department}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[10px] bg-white/[0.06] border border-white/10 px-2 py-0.5 rounded-md text-slate-300 font-mono">
                      Active: 2026-2028
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between relative z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-300 font-mono">
                    <Mail className="h-3 w-3 text-electric-blue" />
                    <span>{activeStudent.email}</span>
                  </div>
                  <div className="text-[9px] text-slate-400 font-mono">NFC #99482-AURA-01</div>
                </div>
                <div className="h-10 w-10 bg-white p-1 rounded-xl flex items-center justify-center shadow">
                  <QrCode className="h-8 w-8 text-black" />
                </div>
              </div>
            </div>

            <ModalFooter>
              <button
                type="button"
                onClick={() => window.print()}
                className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition cursor-pointer backdrop-blur-md border ${FOCUS_RING} ${
                  isLight
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                    : "bg-white/[0.08] hover:bg-white/[0.14] border-white/15 text-slate-200"
                }`}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Pass</span>
              </button>
              <button
                type="button"
                onClick={closeStudentModal}
                className={`px-5 py-2 rounded-full bg-electric-blue hover:bg-blue-600 text-white text-xs font-semibold shadow-[0_0_20px_rgba(0,153,255,0.4)] transition cursor-pointer ${FOCUS_RING}`}
              >
                Done
              </button>
            </ModalFooter>
          </ModalContent>
        )}

        {/* MODE: VIEW PROFILE DETAILS */}
        {modalMode === "view" && activeStudent && (
          <ModalContent>
            <div className="flex items-start gap-4 pb-6 border-b border-white/10">
              <img
                src={getSafeAvatar(activeStudent.avatar, activeStudent.name, "scholar")}
                alt={activeStudent.name}
                className="h-20 w-20 rounded-2xl object-cover border-2 border-electric-blue/40 shadow-xl shadow-black/80"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white tracking-tight">{activeStudent.name}</h2>
                  <span className="text-xs font-mono px-3 py-1 rounded-full bg-electric-blue/15 text-electric-blue border border-electric-blue/30 font-semibold">
                    {activeStudent.id}
                  </span>
                </div>
                <p className="text-xs text-academic-gold font-medium mt-1">
                  {activeStudent.department} • {activeStudent.year} • {activeStudent.semester || "Semester 1"}
                </p>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">{activeStudent.bio || "No bio registered in directory."}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 my-5">
              <div className="p-3.5 rounded-2xl bg-[#07111F]/70 border border-white/10 text-center backdrop-blur-md">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">GPA Score</span>
                <span className="text-xl font-extrabold text-academic-gold font-mono">
                  {activeStudent.gpa != null ? Number(activeStudent.gpa).toFixed(2) : "0.00"}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#07111F]/70 border border-white/10 text-center backdrop-blur-md">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Attendance</span>
                <span className="text-xl font-extrabold text-emerald-400 font-mono">
                  {Math.round(activeStudent.attendance || 0)}%
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#07111F]/70 border border-white/10 text-center backdrop-blur-md">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">Bursary</span>
                <span className="text-xl font-extrabold text-white font-mono">{activeStudent.tuitionStatus}</span>
              </div>
            </div>

            {/* Attendance At-Risk Urgent Banner */}
            {(activeStudent.attendance !== undefined && activeStudent.attendance < 75) && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3 text-xs mb-5">
                <div className="flex items-center gap-2 text-rose-300">
                  <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />
                  <span>
                    <strong>Attendance At Risk:</strong> Current roll call ({activeStudent.attendance}%) is below 75% threshold.
                  </span>
                </div>
                {(isAdmin || isTeacher) && (
                  <button
                    type="button"
                    onClick={() => dispatchAttendanceWarning(activeStudent.id)}
                    className="px-3 py-1 rounded-full bg-rose-500 hover:bg-rose-400 text-black font-bold text-[10px] uppercase font-mono tracking-wider transition whitespace-nowrap cursor-pointer shadow-sm"
                  >
                    Send Official Notice
                  </button>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 font-mono">
                  <Award className="h-4 w-4 text-blue-400" />
                  <span>Enrolled Course Evaluations</span>
                </h3>

                {/* Teacher / Admin Action: Add grade evaluation directly */}
                {(isAdmin || isTeacher) && (
                  <button
                    type="button"
                    onClick={() => openStudentModal("add_grade", activeStudent)}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Evaluation</span>
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                {activeStudent.grades && activeStudent.grades.length > 0 ? (
                  activeStudent.grades.map((g, idx) => (
                    <div
                      key={g.id || idx}
                      className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.05] text-xs transition"
                    >
                      <div>
                        <span className="font-mono font-bold text-blue-400 mr-2">{g.code}</span>
                        <span className="text-slate-200">{g.title}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        {editingGradeId === g.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              aria-label={`Edit marks for ${g.code}`}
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
                              className="w-16 bg-black/40 border border-blue-500/50 rounded-lg px-2 py-1 text-xs font-mono text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEditGrade(g.id)}
                              className={`p-1 rounded-full text-emerald-400 hover:bg-emerald-500/15 transition cursor-pointer ${FOCUS_RING}`}
                              aria-label={`Save marks for ${g.code}`}
                              title="Save Marks"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGradeId(null);
                                setEditingScore("");
                              }}
                              className={`p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer ${FOCUS_RING}`}
                              aria-label={`Cancel editing marks for ${g.code}`}
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-slate-400 font-mono">{g.score}%</span>
                            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                              {g.grade}
                            </span>

                            {(isAdmin || isTeacher) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStartEditGrade(g)}
                                  className={`p-1 rounded-full text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 transition cursor-pointer ${FOCUS_RING}`}
                                  title="Edit Marks (Subject Locked)"
                                  aria-label={`Edit marks for ${g.code}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteGrade(g.id)}
                                  className={`p-1 rounded-full text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer ${FOCUS_RING}`}
                                  title="Delete Evaluation (Faculty Permission)"
                                  aria-label={`Delete grade for ${g.code}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-4 text-center bg-white/[0.02] rounded-2xl border border-white/[0.04]">
                    No grade evaluations recorded yet for this scholar.
                  </p>
                )}
              </div>
            </div>

            {activeStudent.guardian && (
              <div className="mt-5 pt-4 border-t border-white/[0.06]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
                  Guardian & Emergency Details
                </h3>
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.05] text-xs flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="text-slate-500">Name: </span>
                    <span className="text-slate-200 font-medium">{activeStudent.guardian.name}</span>
                    <span className="text-slate-500 ml-1">({activeStudent.guardian.relation})</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Emergency Phone: </span>
                    <span className="text-slate-300 font-mono">{activeStudent.guardian.phone}</span>
                  </div>
                </div>
              </div>
            )}

            <ModalFooter className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-white/[0.06]">
              {/* Role-Specific Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openStudentModal("edit", activeStudent)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${FOCUS_RING} ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                        : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border-white/[0.08]"
                    }`}
                  >
                    Edit Profile
                  </button>
                )}

                {(isAdmin || isTeacher) && (
                  <button
                    type="button"
                    onClick={() => openStudentModal("add_grade", activeStudent)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${FOCUS_RING} ${
                      isLight
                        ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                        : "bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border-blue-500/30"
                    }`}
                  >
                    Record Evaluation
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openStudentModal("id_badge", activeStudent)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border-white/[0.08]"
                  }`}
                >
                  <IdCard className="h-3.5 w-3.5 text-slate-400" />
                  <span>ID Badge</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTranscriptPdf(activeStudent.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
                    isLight
                      ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
                  }`}
                  title="Generate Official Cryptographically Signed Academic Transcript PDF"
                >
                  <Award className={`h-3.5 w-3.5 ${isLight ? "text-amber-600" : "text-academic-gold"}`} />
                  <span>Transcript PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDigitalIdModal(true)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
                    isLight
                      ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                      : "bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/30"
                  }`}
                  title="View Scannable Holographic QR Student Smart ID Pass"
                >
                  <QrCode className="h-3.5 w-3.5 text-blue-500" />
                  <span>Digital QR Pass</span>
                </button>
              </div>

              <button
                type="button"
                onClick={closeStudentModal}
                className={`px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition cursor-pointer shadow-[0_0_15px_rgba(37,99,235,0.35)] ${FOCUS_RING}`}
              >
                Done
              </button>
            </ModalFooter>
          </ModalContent>
        )}

        {/* MODE: CREATE / EDIT STUDENT */}
        {(modalMode === "create" || modalMode === "edit") && isAdmin && (
          <form onSubmit={handleStudentSubmit}>
            <ModalContent>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-electric-blue/15 border border-electric-blue/30 text-electric-blue">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {modalMode === "create" ? "Enroll New Scholar" : "Update Scholar Profile"}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {modalMode === "create"
                      ? "Create an official academic record in the cosmic database."
                      : `Modifying record for ID: ${activeStudent?.id}`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Cassandra Vance"
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="student@aura.edu"
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Academic Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition cursor-pointer"
                  >
                    {departmentsList
                      .filter((d) => d !== "All Departments")
                      .map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Academic Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition cursor-pointer"
                  >
                    <option value="1st Year">1st Year (Freshman)</option>
                    <option value="2nd Year">2nd Year (Sophomore)</option>
                    <option value="3rd Year">3rd Year (Junior)</option>
                    <option value="4th Year">4th Year (Senior)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">GPA Score (Derived)</label>
                    <span className="text-[10px] font-mono text-blue-400">Derived from grades</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    disabled
                    value={formData.gpa !== undefined ? formData.gpa : "0.00"}
                    className="w-full bg-[#030813]/60 opacity-80 cursor-not-allowed border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-500 font-light block">Calculated from student academic evaluations</span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">Attendance Score (Derived)</label>
                    <span className="text-[10px] font-mono text-emerald-400">Derived from roll call</span>
                  </div>
                  <input
                    type="number"
                    disabled
                    value={formData.attendance !== undefined ? formData.attendance : 100}
                    className="w-full bg-[#030813]/60 opacity-80 cursor-not-allowed border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 outline-none font-mono"
                  />
                  <span className="text-[10px] text-slate-500 font-light block">Calculated from sensor check-ins & roll call</span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">Standing Status</label>
                    {isStudent && (
                      <span className="text-[10px] font-mono text-amber-400 flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" /> Faculty Decided
                      </span>
                    )}
                  </div>
                  <select
                    disabled={isStudent}
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-[#030813] disabled:opacity-50 disabled:cursor-not-allowed border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-blue-500 transition cursor-pointer"
                  >
                    <option value="Active">Active Standing</option>
                    <option value="At Risk">At Risk Warning</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">Bursary Status</label>
                    {!isAdmin && (
                      <span className="text-[10px] font-mono text-amber-400 flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" /> Bursar Only
                      </span>
                    )}
                  </div>
                  <select
                    disabled={!isAdmin}
                    value={formData.tuitionStatus}
                    onChange={(e) => setFormData({ ...formData, tuitionStatus: e.target.value })}
                    className="w-full bg-[#030813] disabled:opacity-50 disabled:cursor-not-allowed border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-blue-500 transition cursor-pointer"
                  >
                    <option value="Paid">Settled</option>
                    <option value="Pending">Pending Clearance</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Avatar Image URL</label>
                  <input
                    type="url"
                    value={formData.avatar}
                    onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-[#030813] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 transition"
                  />
                </div>

                <div className="sm:col-span-2 pt-2 border-t border-white/10">
                  <h4 className="text-xs font-bold text-slate-400 mb-2">Guardian / Emergency Contact</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Guardian Name"
                      value={formData.guardianName}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      className="bg-[#030813] border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-electric-blue/80"
                    />
                    <input
                      type="text"
                      placeholder="Relationship"
                      value={formData.guardianRelation}
                      onChange={(e) => setFormData({ ...formData, guardianRelation: e.target.value })}
                      className="bg-[#030813] border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-electric-blue/80"
                    />
                    <input
                      type="text"
                      placeholder="Guardian Phone"
                      value={formData.guardianPhone}
                      onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                      className="bg-[#030813] border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-electric-blue/80"
                    />
                  </div>
                </div>
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeStudentModal}
                  className={modalCancelBtnClass}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-full bg-electric-blue hover:bg-blue-600 text-white text-xs font-semibold shadow-[0_0_20px_rgba(0,153,255,0.4)] transition cursor-pointer ${FOCUS_RING}`}
                >
                  {modalMode === "create" ? "Enroll Scholar" : "Save Record"}
                </button>
              </ModalFooter>
            </ModalContent>
          </form>
        )}

        {/* MODE: ADD GRADE EVALUATION */}
        {modalMode === "add_grade" && (isAdmin || isTeacher) && (
          <form onSubmit={handleGradeSubmit}>
            <ModalContent>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-electric-blue/15 border border-electric-blue/30 text-electric-blue">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h2 className={`text-lg font-bold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                    Record Grade Evaluation
                  </h2>
                  <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Select one of the 6 subjects for the scholar and record evaluation marks.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Selected Scholar (Read-only, no student dropdown) */}
                <div className="space-y-1">
                  <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                    Selected Scholar
                  </label>
                  {selectedGradeStudent ? (
                    <div
                      data-testid="selected-grade-scholar"
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                        isLight
                          ? "bg-slate-50 border-slate-200 text-slate-900"
                          : "bg-[#030813] border-white/15 text-slate-100"
                      }`}
                    >
                      <img
                        src={getSafeAvatar(selectedGradeStudent.avatar, selectedGradeStudent.name, "scholar")}
                        alt={selectedGradeStudent.name}
                        className="h-8 w-8 rounded-full object-cover border border-blue-500/30 flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-semibold truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                          {selectedGradeStudent.name}
                        </div>
                        <div className={`text-[11px] font-mono truncate ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                          {selectedGradeStudent.id} • {selectedGradeStudent.department}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                        isLight
                          ? "bg-rose-50 border-rose-200 text-rose-700"
                          : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                      }`}
                    >
                      No scholar selected. Please open Record Evaluation from a scholar row or dossier.
                    </div>
                  )}
                </div>

                {/* Subject Selector (All 6 subjects; recorded subjects cannot be re-selected) */}
                <div className="space-y-1">
                  <label
                    htmlFor="grade-subject-select"
                    className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}
                  >
                    Subject (6 Core Subjects) *
                  </label>
                  <select
                    id="grade-subject-select"
                    aria-label="Subject"
                    value={gradeForm.code}
                    onChange={(e) => {
                      const chosen = subjectOptions.find((subj) => subj.code === e.target.value);
                      setGradeForm((prev) => ({
                        ...prev,
                        code: chosen ? chosen.code : e.target.value,
                        title: chosen ? chosen.title : ""
                      }));
                    }}
                    required
                    disabled={!firstAvailableSubject}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${FOCUS_RING} ${
                      isLight
                        ? "bg-white border-slate-300 text-slate-900 focus:border-blue-500"
                        : "bg-[#030813] border-white/15 text-slate-100 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40"
                    }`}
                  >
                    {!firstAvailableSubject && (
                      <option value="">All 6 subjects already have marks recorded</option>
                    )}
                    {subjectOptions.map((subj) => {
                      const isRecorded = recordedCourseCodes.has(subj.code.toUpperCase());
                      return (
                        <option key={subj.code} value={subj.code} disabled={isRecorded}>
                          {subj.code} — {subj.title}{isRecorded ? " (Already Recorded)" : ""}
                        </option>
                      );
                    })}
                  </select>
                  <span className={`text-[10px] block ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    {firstAvailableSubject
                      ? "Once a subject is recorded for this scholar, it cannot be selected again. Marks can still be updated below."
                      : "All 6 subjects have been evaluated for this scholar. You can adjust their marks below."}
                  </span>
                </div>

                {/* Score */}
                <div className="space-y-1">
                  <label
                    htmlFor="grade-score-input"
                    className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}
                  >
                    Evaluation Marks (0 - 100) *
                  </label>
                  <input
                    id="grade-score-input"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    required
                    disabled={!firstAvailableSubject || !selectedGradeStudent}
                    value={gradeForm.score}
                    onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition font-mono disabled:opacity-60 ${FOCUS_RING} ${
                      isLight
                        ? "bg-white border-slate-300 text-slate-900 focus:border-blue-500"
                        : "bg-[#030813] border-white/15 text-slate-100 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40"
                    }`}
                  />
                  <span className={`text-[10px] block ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Letter grade and GPA point automatically calculated according to university scale.
                  </span>
                </div>

                {/* Already Recorded Subjects — Subject Locked, Marks Editable */}
                {(selectedGradeStudent?.grades || []).length > 0 && (
                  <div className={`pt-3 border-t space-y-2 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                    <div className={`text-[11px] font-semibold uppercase tracking-wider font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      Recorded Subjects (Subject Locked • Marks Editable)
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                      {(selectedGradeStudent?.grades || []).map((g) => (
                        <div
                          key={g.id || g.code}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                            isLight
                              ? "bg-slate-50 border-slate-200 text-slate-800"
                              : "bg-white/[0.03] border-white/[0.08] text-slate-200"
                          }`}
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-mono font-semibold text-blue-500 mr-2">{g.code}</span>
                            <span className="truncate">{g.title}</span>
                          </div>
                          {editingGradeId === g.id ? (
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                aria-label={`Edit marks for ${g.code}`}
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
                                className={`w-16 rounded-lg border px-2 py-1 text-xs font-mono outline-none ${
                                  isLight
                                    ? "bg-white border-blue-500 text-slate-900"
                                    : "bg-black/50 border-blue-500/60 text-white"
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveEditGrade(g.id)}
                                className={`p-1 rounded-full text-emerald-500 hover:bg-emerald-500/15 transition cursor-pointer ${FOCUS_RING}`}
                                aria-label={`Save marks for ${g.code}`}
                                title="Save Marks"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGradeId(null);
                                  setEditingScore("");
                                }}
                                className={`p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-500/10 transition cursor-pointer ${FOCUS_RING}`}
                                aria-label={`Cancel editing marks for ${g.code}`}
                                title="Cancel"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="font-mono font-semibold">{g.score}%</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                {g.grade}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEditGrade(g)}
                                className={`p-1 rounded-full transition cursor-pointer ${FOCUS_RING} ${
                                  isLight
                                    ? "text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                                    : "text-slate-400 hover:text-blue-400 hover:bg-blue-500/10"
                                }`}
                                aria-label={`Edit marks for ${g.code}`}
                                title="Change Marks"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeStudentModal}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition border cursor-pointer backdrop-blur-md ${FOCUS_RING} ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                      : "bg-white/[0.08] hover:bg-white/[0.14] text-slate-300 border-white/15"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!firstAvailableSubject || !selectedGradeStudent}
                  className={`px-5 py-2 rounded-full bg-electric-blue hover:bg-blue-600 text-white text-xs font-semibold shadow-[0_0_20px_rgba(0,153,255,0.4)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                >
                  Add Evaluation
                </button>
              </ModalFooter>
            </ModalContent>
          </form>
        )}

        {/* MODE: ADD COURSE */}
        {modalMode === "add_course" && isAdmin && (
          <form onSubmit={handleCourseSubmit}>
            <ModalContent>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-electric-blue/15 border border-electric-blue/30 text-electric-blue">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Create Academic Course</h2>
                  <p className="text-xs text-slate-400">
                    Add an accredited syllabus module to the university course catalog.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
                <div className="space-y-1">
                  <label className={modalLabelClass}>Course Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS450"
                    value={courseForm.code}
                    onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                    className={`${modalFieldClass} font-mono uppercase`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Credits *</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    required
                    value={courseForm.credits}
                    onChange={(e) => setCourseForm({ ...courseForm, credits: e.target.value })}
                    className={`${modalFieldClass} font-mono`}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className={modalLabelClass}>Course Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Distributed Neural Architectures"
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Department</label>
                  <select
                    value={courseForm.department}
                    onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}
                    className={`${modalFieldClass} cursor-pointer`}
                  >
                    {departmentsList
                      .filter((d) => d !== "All Departments")
                      .map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Instructor Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Alistair Vance"
                    value={courseForm.instructor}
                    onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Lecture Schedule</label>
                  <input
                    type="text"
                    placeholder="e.g. Mon / Wed 11:00 AM"
                    value={courseForm.schedule}
                    onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Auditorium / Hall</label>
                  <input
                    type="text"
                    placeholder="e.g. Quantum Hall 402"
                    value={courseForm.room}
                    onChange={(e) => setCourseForm({ ...courseForm, room: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Capacity Seat Count</label>
                  <input
                    type="number"
                    min="5"
                    max="500"
                    value={courseForm.capacity}
                    onChange={(e) => setCourseForm({ ...courseForm, capacity: e.target.value })}
                    className={`${modalFieldClass} font-mono`}
                  />
                </div>
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeStudentModal}
                  className={modalCancelBtnClass}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-full bg-electric-blue hover:bg-blue-600 text-white text-xs font-semibold shadow-[0_0_20px_rgba(0,153,255,0.4)] transition cursor-pointer ${FOCUS_RING}`}
                >
                  Register Course
                </button>
              </ModalFooter>
            </ModalContent>
          </form>
        )}

        {/* MODE: ADD NOTICE */}
        {modalMode === "add_notice" && (isAdmin || isTeacher) && (
          <form onSubmit={handleNoticeSubmit}>
            <ModalContent>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-academic-gold/15 border border-academic-gold/30 text-academic-gold">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Publish Campus Bulletin</h2>
                  <p className="text-xs text-slate-400">
                    Post an official institutional notice visible across the campus dashboard.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className={modalLabelClass}>Notice Headline *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mid-Term Examination Schedule Released"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className={modalLabelClass}>Category</label>
                    <select
                      value={noticeForm.category}
                      onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                      className={`${modalFieldClass} cursor-pointer`}
                    >
                      <option value="Academic">Academic</option>
                      <option value="General">General</option>
                      <option value="Administrative">Administrative</option>
                      <option value="Event">Campus Event</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className={modalLabelClass}>Priority Level</label>
                    <select
                      value={noticeForm.priority}
                      onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value })}
                      className={`${modalFieldClass} cursor-pointer`}
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent Alert</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Bulletin Content *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write announcement details..."
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                    className={`${modalFieldClass} resize-none`}
                  />
                </div>
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeStudentModal}
                  className={modalCancelBtnClass}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-full bg-academic-gold hover:bg-amber-500 text-black text-xs font-semibold shadow-[0_0_20px_rgba(251,191,36,0.3)] transition cursor-pointer ${FOCUS_RING}`}
                >
                  Publish Bulletin
                </button>
              </ModalFooter>
            </ModalContent>
          </form>
        )}

        {/* MODE: ADD INVOICE */}
        {modalMode === "add_invoice" && isAdmin && (
          <form onSubmit={handleInvoiceSubmit}>
            <ModalContent>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Issue Bursary Invoice</h2>
                  <p className="text-xs text-slate-400">
                    Generate an official student tuition fee bill and sync account balances.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className={modalLabelClass}>Select Scholar *</label>
                  <select
                    value={invoiceForm.studentId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, studentId: e.target.value })}
                    required
                    className={`${modalFieldClass} cursor-pointer`}
                  >
                    <option value="" disabled>
                      -- Choose a scholar --
                    </option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.id}) — {s.department}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={modalLabelClass}>Billing Description *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fall 2026 Academic Term Tuition"
                    value={invoiceForm.description}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, description: e.target.value })}
                    className={modalFieldClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className={modalLabelClass}>Amount (USD) *</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={invoiceForm.amount}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                      className={`${modalFieldClass} font-mono`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className={modalLabelClass}>Due Date</label>
                    <input
                      type="date"
                      required
                      value={invoiceForm.dueDate}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                      className={`${modalFieldClass} font-mono`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className={modalLabelClass}>Initial Status</label>
                    <select
                      value={invoiceForm.status}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, status: e.target.value })}
                      className={`${modalFieldClass} cursor-pointer`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid (Settled)</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                </div>
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeStudentModal}
                  className={modalCancelBtnClass}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-[0_0_20px_rgba(16,185,129,0.3)] transition cursor-pointer ${FOCUS_RING}`}
                >
                  Generate Invoice
                </button>
              </ModalFooter>
            </ModalContent>
          </form>
        )}
      </ModalBody>
    </Modal>
    {activeStudent && (
      <DigitalStudentIdModal
        student={activeStudent}
        isOpen={showDigitalIdModal}
        onClose={() => setShowDigitalIdModal(false)}
      />
    )}
  </>
  );
};
