import React, { useState, useEffect, useCallback } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { getSafeAvatar } from "@/lib/avatar";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import {
  Sliders,
  ShieldCheck,
  Mail,
  Database,
  Save,
  Send,
  RefreshCw,
  Search,
  CheckCircle2,
  HardDrive,
  Activity,
  Users,
  UserPlus,
  Trash2
} from "lucide-react";

export const AdminSettingsView = () => {
  const { authFetch, addToast, currentUser, isLight } = useStudentSystem();
  const fieldClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm transition ${FOCUS_RING} ${
    isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-amber-500"
      : "bg-white/[0.04] border-white/[0.1] text-white placeholder-slate-500 focus:border-amber-400"
  }`;
  const selectClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm transition cursor-pointer ${FOCUS_RING} ${
    isLight
      ? "bg-white border-slate-300 text-slate-900 focus:border-amber-500"
      : "bg-[#090d1e] border-white/[0.1] text-white focus:border-amber-400"
  }`;
  const [activeTab, setActiveTab] = useState("settings");

  // Settings State
  const [settings, setSettings] = useState({
    institution_name: "Aura Academy of Advanced Sciences",
    campus_motto: "Excellence in Computational Intelligence & Research",
    registrar_email: "registrar@aura-academy.edu",
    active_semester: "Spring 2026",
    attendance_warning_threshold: "75",
    honor_roll_gpa_threshold: "3.50",
    email_smtp_mode: "simulated",
    faculty_invite_code: "AURA-FACULTY-2026"
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Faculty / Teacher Provisioning State
  const [teachers, setTeachers] = useState([]);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [teacherTitle, setTeacherTitle] = useState("Faculty");
  const [isCreatingTeacher, setIsCreatingTeacher] = useState(false);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage] = useState(1);
  const [auditActionFilter] = useState("");
  const [auditSearch, setAuditSearch] = useState("");
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);

  // Email Logs State
  const [emailLogs, setEmailLogs] = useState([]);
  const [testEmailRecipient, setTestEmailRecipient] = useState(currentUser?.email || "admin@aura-academy.edu");
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  // Backup State
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [lastBackup, setLastBackup] = useState(null);

  // Fetch initial settings
  const fetchSettings = useCallback(async () => {
    try {
      const res = await authFetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    }
  }, [authFetch]);

  // Fetch audit logs
  const fetchAuditLogs = useCallback(async () => {
    setIsLoadingAudit(true);
    try {
      const params = new URLSearchParams({
        page: String(auditPage),
        limit: "15",
        ...(auditActionFilter ? { action: auditActionFilter } : {}),
        ...(auditSearch ? { search: auditSearch } : {})
      });
      const res = await authFetch(`/api/audit-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs || []);
        setAuditTotal(data.pagination?.total || 0);
      }
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setIsLoadingAudit(false);
    }
  }, [authFetch, auditPage, auditActionFilter, auditSearch]);

  // Fetch email logs
  const fetchEmailLogs = useCallback(async () => {
    try {
      const res = await authFetch("/api/admin/email-logs");
      if (res.ok) {
        const data = await res.json();
        setEmailLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to load email logs:", err);
    }
  }, [authFetch]);

  // Fetch teacher accounts
  const fetchTeachers = useCallback(async () => {
    try {
      const res = await authFetch("/api/admin/teachers");
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.teachers || []);
      }
    } catch (err) {
      console.error("Failed to load teacher accounts:", err);
    }
  }, [authFetch]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (activeTab === "audit") fetchAuditLogs();
    if (activeTab === "email") fetchEmailLogs();
    if (activeTab === "faculty") fetchTeachers();
  }, [activeTab, fetchAuditLogs, fetchEmailLogs, fetchTeachers]);

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    if (!teacherName.trim() || !teacherEmail.trim() || teacherPassword.length < 6) {
      addToast("Provide teacher name, valid email, and password (min 6 chars).", "error");
      return;
    }
    setIsCreatingTeacher(true);
    try {
      const res = await authFetch("/api/admin/teachers", {
        method: "POST",
        body: JSON.stringify({
          name: teacherName.trim(),
          email: teacherEmail.trim(),
          password: teacherPassword,
          role: teacherTitle.trim() || "Faculty"
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to provision teacher account");
      }
      setTeachers((prev) => [data.teacher, ...prev]);
      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");
      addToast(`Teacher account provisioned for ${data.teacher.name}`, "success");
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setIsCreatingTeacher(false);
    }
  };

  const handleDeleteTeacher = async (id, name) => {
    try {
      const res = await authFetch(`/api/admin/teachers/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTeachers((prev) => prev.filter((t) => t.id !== id));
        addToast(`Removed teacher account: ${name}`, "info");
      }
    } catch {
      addToast("Failed to remove teacher account", "error");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await authFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        addToast("Institutional settings saved successfully", "success");
      } else {
        const data = await res.json();
        throw new Error(data.error || "Failed to update settings");
      }
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleTriggerBackup = async () => {
    setIsCreatingBackup(true);
    try {
      const res = await authFetch("/api/admin/backup", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setLastBackup(data);
        addToast(`Hot snapshot created: ${data.filename} (${data.sizeMb} MB)`, "success");
      } else {
        throw new Error(data.error || "Backup failed");
      }
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const handleSendTestEmail = async () => {
    setIsSendingTestEmail(true);
    try {
      const res = await authFetch("/api/admin/email/test", {
        method: "POST",
        body: JSON.stringify({ to: testEmailRecipient })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || "Test email dispatched successfully", "success");
        fetchEmailLogs();
      } else {
        throw new Error(data.error || "Failed to dispatch email");
      }
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl border backdrop-blur-xl ${
          isLight
            ? "bg-gradient-to-r from-white/90 via-amber-50/60 to-blue-50/75 border-slate-200/80 shadow-sm"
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
              Institutional Governance
            </span>
            <span className={`text-[10px] font-mono ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Admin Control Plane
            </span>
          </div>
          <h1
            className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            System Administration & Settings
            <Sliders className={`h-4 w-4 ${isLight ? "text-amber-600" : "text-academic-gold"}`} />
          </h1>
          <p className={`text-xs mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Configure institutional policies, inspect immutable audit trails, dispatch mailers, and trigger hot backups
          </p>
        </div>

        {/* Tab Controls */}
        <div
          className={`flex items-center gap-1.5 p-1 rounded-2xl border ${
            isLight ? "bg-slate-100/90 border-slate-200" : "bg-black/40 border-white/[0.08]"
          }`}
        >
          {[
            { id: "settings", label: "Governance", icon: Sliders },
            { id: "faculty", label: "Faculty Access", icon: Users },
            { id: "audit", label: "Audit Logs", icon: ShieldCheck },
            { id: "email", label: "Email Outbox", icon: Mail },
            { id: "backup", label: "Backups", icon: Database }
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${FOCUS_RING} ${
                  isSelected
                    ? isLight
                      ? "bg-white border border-amber-300 text-amber-800 shadow-sm"
                      : "bg-amber-500/15 border border-academic-gold/40 text-amber-300 shadow-sm"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= TAB 1: GOVERNANCE SETTINGS ================= */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Academic Settings Card */}
            <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/[0.06] pb-3">
                <Sliders className="h-4 w-4 text-academic-gold" />
                Institutional Identity
              </h3>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">INSTITUTION NAME</label>
                <input
                  type="text"
                  value={settings.institution_name}
                  onChange={(e) => setSettings({ ...settings, institution_name: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">CAMPUS MOTTO</label>
                <input
                  type="text"
                  value={settings.campus_motto}
                  onChange={(e) => setSettings({ ...settings, campus_motto: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">REGISTRAR EMAIL</label>
                <input
                  type="email"
                  value={settings.registrar_email}
                  onChange={(e) => setSettings({ ...settings, registrar_email: e.target.value })}
                  className={`${fieldClass} font-mono`}
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">ACTIVE ACADEMIC SEMESTER</label>
                <input
                  type="text"
                  value={settings.active_semester}
                  onChange={(e) => setSettings({ ...settings, active_semester: e.target.value })}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Academic Thresholds & Policies */}
            <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/[0.06] pb-3">
                <Activity className="h-4 w-4 text-emerald-400" />
                Policies & Thresholds
              </h3>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-mono text-slate-300">ATTENDANCE WARNING THRESHOLD</label>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    {settings.attendance_warning_threshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="90"
                  value={settings.attendance_warning_threshold}
                  onChange={(e) => setSettings({ ...settings, attendance_warning_threshold: e.target.value })}
                  className={`w-full accent-amber-400 rounded-lg ${FOCUS_RING}`}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Scholars falling below this attendance level receive official warnings and advisor alerts.
                </p>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">MINIMUM HONOR ROLL GPA</label>
                <input
                  type="number"
                  step="0.05"
                  min="2.0"
                  max="4.0"
                  value={settings.honor_roll_gpa_threshold}
                  onChange={(e) => setSettings({ ...settings, honor_roll_gpa_threshold: e.target.value })}
                  className={`${fieldClass} font-mono`}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Required cumulative GPA for Dean's List and Summa Cum Laude citations.
                </p>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">EMAIL DISPATCH MODE</label>
                <select
                  value={settings.email_smtp_mode}
                  onChange={(e) => setSettings({ ...settings, email_smtp_mode: e.target.value })}
                  className={`${selectClass} font-mono`}
                >
                  <option value="simulated">Development Simulated Mailbox (Outbox Audit Log)</option>
                  <option value="smtp">Direct SMTP Relay (Configured via .env)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">FACULTY AUTHORIZATION CODE</label>
                <input
                  type="text"
                  value={settings.faculty_invite_code || ""}
                  onChange={(e) => setSettings({ ...settings, faculty_invite_code: e.target.value })}
                  className={`${fieldClass} font-mono ${isLight ? "text-amber-700" : "text-amber-300"}`}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Required when instructors self-register as Teacher / Faculty on the login screen.
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingSettings}
              className={`py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-black font-extrabold text-sm shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition ${FOCUS_RING}`}
            >
              <Save className="h-4 w-4" />
              <span>{isSavingSettings ? "Saving Settings..." : "Save Governance Settings"}</span>
            </button>
          </div>
        </form>
      )}

      {/* ================= TAB: FACULTY / TEACHER ACCOUNTS ================= */}
      {activeTab === "faculty" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateTeacher}
            className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4"
          >
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/[0.06] pb-3">
              <UserPlus className="h-4 w-4 text-amber-400" />
              Provision Teacher Account
            </h3>
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">FULL NAME</label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Prof. Alistair Vance"
                className={`${fieldClass} text-xs`}
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">FACULTY EMAIL</label>
              <input
                type="email"
                required
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
                placeholder="teacher@aura.edu"
                className={`${fieldClass} text-xs font-mono`}
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">ROLE TITLE</label>
              <select
                value={teacherTitle}
                onChange={(e) => setTeacherTitle(e.target.value)}
                className={`${selectClass} text-xs`}
              >
                <option value="Faculty">Faculty</option>
                <option value="Professor">Professor</option>
                <option value="Teacher">Teacher</option>
                <option value="Instructor">Instructor</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-mono text-slate-300 block mb-1">INITIAL PASSWORD (MIN 6 CHARS)</label>
              <input
                type="password"
                required
                value={teacherPassword}
                onChange={(e) => setTeacherPassword(e.target.value)}
                placeholder="••••••••"
                className={`${fieldClass} text-xs`}
              />
            </div>
            <button
              type="submit"
              disabled={isCreatingTeacher}
              className={`w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
            >
              {isCreatingTeacher ? "Provisioning..." : "Create Teacher Login"}
            </button>
          </form>

          <div className="lg:col-span-2 p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-400" />
                Active Faculty & Teacher Logins ({teachers.length})
              </h3>
              <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
                Invite Code: {settings.faculty_invite_code || "AURA-FACULTY-2026"}
              </span>
            </div>
            {teachers.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No Teacher / Faculty accounts provisioned yet. Use the form on the left or register with the Faculty Authorization Code on the login page.
              </div>
            ) : (
              <div className="space-y-2.5">
                {teachers.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-2xl bg-black/30 border border-white/[0.06] flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={getSafeAvatar(t.avatar, t.name, t.role || "faculty")}
                        alt={t.name}
                        className="h-9 w-9 rounded-full object-cover border border-white/15"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{t.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">{t.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        {t.role}
                      </span>
                      <button
                        onClick={() => handleDeleteTeacher(t.id, t.name)}
                        className={`p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer ${FOCUS_RING}`}
                        title="Remove teacher account"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: AUDIT LOGS ================= */}
      {activeTab === "audit" && (
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Immutable Operational Audit Log
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {auditTotal} security events recorded with user, action, IP, and payload hashes
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs w-44 sm:w-56 transition ${FOCUS_RING} ${
                    isLight
                      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-amber-500"
                      : "bg-white/[0.04] border-white/[0.08] text-white placeholder-slate-500 focus:border-amber-400"
                  }`}
                />
              </div>
              <button
                onClick={fetchAuditLogs}
                className={`p-2 rounded-xl border transition cursor-pointer ${FOCUS_RING} ${
                  isLight
                    ? "bg-white border-slate-300 text-slate-600 hover:text-slate-900"
                    : "bg-white/[0.04] border-white/[0.08] text-slate-300 hover:text-white"
                }`}
                title="Refresh logs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAudit ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] text-slate-400 font-mono uppercase text-[10px] border-b border-white/[0.06]">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Entity</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 font-mono">
                      No audit events matching criteria.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02] transition">
                      <td className="p-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : "Recent"}
                      </td>
                      <td className="p-3 font-mono text-emerald-400 font-semibold whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="p-3 text-slate-300 whitespace-nowrap">
                        <div>{log.user_email || "System"}</div>
                        <span className="text-[10px] font-mono text-slate-500">{log.user_role}</span>
                      </td>
                      <td className="p-3 font-mono text-slate-400 whitespace-nowrap">
                        {log.entity_type} {log.entity_id && `(${log.entity_id})`}
                      </td>
                      <td className="p-3 font-mono text-[10px] text-slate-400 max-w-xs truncate">
                        {log.details || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 3: TRANSACTIONAL EMAIL LOGS ================= */}
      {activeTab === "email" && (
        <div className="space-y-6">
          {/* Dispatch Test Email Bar */}
          <div className="p-5 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Mail className="h-4 w-4 text-academic-gold" />
                Dispatch Telemetry Mailer
              </h4>
              <p className="text-xs text-slate-400">
                Send an immediate test verification email to confirm transport delivery
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={testEmailRecipient}
                onChange={(e) => setTestEmailRecipient(e.target.value)}
                placeholder="recipient@aura-academy.edu"
                className={`${fieldClass} text-xs font-mono w-64 py-2`}
              />
              <button
                onClick={handleSendTestEmail}
                disabled={isSendingTestEmail}
                className={`py-2 px-4 rounded-xl bg-academic-gold hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer ${FOCUS_RING}`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSendingTestEmail ? "Sending..." : "Send Test"}</span>
              </button>
            </div>
          </div>

          {/* Email Outbox Table */}
          <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/[0.06] pb-3">
              <Mail className="h-4 w-4 text-blue-400" />
              Recent Transactional Email Dispatches
            </h3>

            <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-slate-400 font-mono uppercase text-[10px] border-b border-white/[0.06]">
                  <tr>
                    <th className="p-3">Sent At</th>
                    <th className="p-3">To Recipient</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Template</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {emailLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500 font-mono">
                        No transactional emails recorded in outbox.
                      </td>
                    </tr>
                  ) : (
                    emailLogs.map((em) => (
                      <tr key={em.id} className="hover:bg-white/[0.02] transition">
                        <td className="p-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {em.sent_at ? new Date(em.sent_at).toLocaleString() : "Recent"}
                        </td>
                        <td className="p-3 text-slate-200 font-mono text-[11px] whitespace-nowrap">
                          {em.to_email}
                        </td>
                        <td className="p-3 text-white font-medium max-w-sm truncate">
                          {em.subject}
                        </td>
                        <td className="p-3 font-mono text-amber-400 text-[10px] whitespace-nowrap">
                          {em.template}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                              em.status === "sent"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                            }`}
                          >
                            {em.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: DATABASE & BACKUPS ================= */}
      {activeTab === "backup" && (
        <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Database className="h-4 w-4 text-academic-gold" />
                Zero-Downtime Hot Database Backups
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Atomic SQLite WAL online snapshots with Gzip compression and automated 10-backup retention
              </p>
            </div>

            <button
              onClick={handleTriggerBackup}
              disabled={isCreatingBackup}
              className={`py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 disabled:opacity-50 transition cursor-pointer ${FOCUS_RING}`}
            >
              <HardDrive className={`h-4 w-4 ${isCreatingBackup ? "animate-spin" : ""}`} />
              <span>{isCreatingBackup ? "Creating Snapshot..." : "Trigger Instant Hot Backup"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">DATABASE ENGINE</span>
              <span className="text-base font-bold text-white font-mono">SQLite (WAL Concurrency)</span>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">COMPRESSION</span>
              <span className="text-base font-bold text-emerald-400 font-mono">GZIP Level 9 (.db.gz)</span>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">RETENTION POLICY</span>
              <span className="text-base font-bold text-amber-400 font-mono">10 Rolling Snapshots</span>
            </div>
          </div>

          {lastBackup && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-400 block flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Snapshot Captured Successfully
                </span>
                <span className="text-[11px] font-mono text-slate-300">
                  {lastBackup.filename} • {lastBackup.sizeMb} MB
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {new Date(lastBackup.createdAt).toLocaleTimeString()}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
