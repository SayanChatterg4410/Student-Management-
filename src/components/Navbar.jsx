import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { NotificationDropdown } from "@/components/NotificationDropdown";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import { getSafeAvatar } from "@/lib/avatar";
import {
  Search,
  Plus,
  LogOut,
  Sun,
  Moon,
  Compass,
  LayoutDashboard,
  Users,
  Award,
  CalendarCheck,
  BookOpen,
  CreditCard,
  BarChart3,
  Sliders,
  Code2,
  CornerDownLeft,
} from "lucide-react";

export const Navbar = () => {
  const {
    searchQuery,
    setSearchQuery,
    openStudentModal,
    currentUser,
    currentScholar,
    isAdmin,
    isTeacher,
    isStudent,
    students = [],
    courses = [],
    invoices = [],
    activeView,
    setActiveView,
    logout,
    setProfileModalOpen,
    isLight,
    toggleTheme
  } = useStudentSystem();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Global Cmd/Ctrl + K shortcut and click-outside dismissal
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const handleGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setPaletteOpen(false);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  const viewItems = useMemo(() => {
    const base = isStudent
      ? [
          { id: "dashboard", label: "My Overview", keywords: "home summary gpa overview", icon: LayoutDashboard },
          { id: "gradebook", label: "My Transcript", keywords: "grades marks semester gpa", icon: Award },
          { id: "attendance", label: "My Attendance", keywords: "present absent roll call", icon: CalendarCheck },
          { id: "courses", label: "Courses & Syllabi", keywords: "subjects curriculum credits", icon: BookOpen },
          { id: "finance", label: "Bursary Clearance", keywords: "fees invoices billing pay", icon: CreditCard },
          { id: "creator", label: "About Creator", keywords: "stack architecture about", icon: Code2 },
          { id: "landing", label: "Landing Hero", keywords: "home hero start", icon: Compass },
        ]
      : isTeacher
      ? [
          { id: "dashboard", label: "Dashboard", keywords: "home overview telemetry", icon: LayoutDashboard },
          { id: "students", label: "Class Roster", keywords: "scholars directory profiles", icon: Users },
          { id: "gradebook", label: "Gradebook", keywords: "marks gpa evaluations", icon: Award },
          { id: "attendance", label: "Roll Call", keywords: "attendance registers present", icon: CalendarCheck },
          { id: "courses", label: "Courses & Syllabi", keywords: "subjects catalog faculty", icon: BookOpen },
          { id: "reports", label: "Telemetry & Reports", keywords: "analytics charts export", icon: BarChart3 },
          { id: "creator", label: "About Creator", keywords: "stack architecture about", icon: Code2 },
          { id: "landing", label: "Landing Hero", keywords: "home hero start", icon: Compass },
        ]
      : [
          { id: "dashboard", label: "Dashboard", keywords: "home overview telemetry", icon: LayoutDashboard },
          { id: "students", label: "Students Directory", keywords: "scholars profiles roster", icon: Users },
          { id: "gradebook", label: "Gradebook", keywords: "marks gpa evaluations", icon: Award },
          { id: "attendance", label: "Attendance", keywords: "roll call registers present", icon: CalendarCheck },
          { id: "courses", label: "Courses", keywords: "subjects catalog syllabus", icon: BookOpen },
          { id: "finance", label: "Financials", keywords: "invoices fees billing ledger", icon: CreditCard },
          { id: "reports", label: "Telemetry & Reports", keywords: "analytics charts export", icon: BarChart3 },
          { id: "settings", label: "Admin Governance", keywords: "settings faculty audit security", icon: Sliders },
          { id: "creator", label: "About Creator", keywords: "stack architecture about", icon: Code2 },
          { id: "landing", label: "Landing Hero", keywords: "home hero start", icon: Compass },
        ];
    return base;
  }, [isStudent, isTeacher]);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchedViews = viewItems
      .filter((v) => !q || `${v.label} ${v.id} ${v.keywords}`.toLowerCase().includes(q))
      .slice(0, q ? 5 : 6)
      .map((v) => ({
        key: `view-${v.id}`,
        group: "Quick Views",
        title: v.label,
        subtitle: v.id === activeView ? "Current view" : `Jump to /?view=${v.id}`,
        badge: v.id === activeView ? "Active" : "View",
        icon: v.icon,
        onSelect: () => {
          setActiveView(v.id);
          setPaletteOpen(false);
        },
      }));

    const matchedStudents =
      !isStudent && q
        ? students
            .filter((s) =>
              `${s.name || ""} ${s.id || ""} ${s.email || ""} ${s.department || ""} ${s.section || ""} ${s.rollNo || ""}`
                .toLowerCase()
                .includes(q)
            )
            .slice(0, 4)
            .map((s) => ({
              key: `student-${s.id}`,
              group: "Scholars",
              title: s.name,
              subtitle: `${s.id} • ${s.department || "Scholar"}${s.section ? ` • ${s.section}` : ""}`,
              badge: `GPA ${Number(s.gpa || 0).toFixed(2)}`,
              icon: Users,
              onSelect: () => {
                openStudentModal("view", s);
                setPaletteOpen(false);
              },
            }))
        : [];

    const matchedCourses = q
      ? courses
          .filter((c) =>
            `${c.code || ""} ${c.title || ""} ${c.department || ""} ${c.instructor || ""}`
              .toLowerCase()
              .includes(q)
          )
          .slice(0, 4)
          .map((c) => ({
            key: `course-${c.id || c.code}`,
            group: "Courses",
            title: `${c.code} — ${c.title}`,
            subtitle: `${c.department || "Curriculum"}${c.instructor ? ` • ${c.instructor}` : ""}`,
            badge: `${c.credits || 3} Cr`,
            icon: BookOpen,
            onSelect: () => {
              setActiveView("courses");
              setPaletteOpen(false);
            },
          }))
      : [];

    const visibleInvoices = isStudent
      ? invoices.filter((inv) => {
          const invStudentId = inv.studentId || inv.student_id;
          const invStudentName = (inv.studentName || inv.student_name || "").toLowerCase();
          return (
            (currentScholar?.id && invStudentId === currentScholar.id) ||
            (currentUser?.studentId && invStudentId === currentUser.studentId) ||
            (currentScholar?.name && invStudentName === currentScholar.name.toLowerCase()) ||
            (currentUser?.name && invStudentName === currentUser.name.toLowerCase())
          );
        })
      : isAdmin
      ? invoices
      : [];

    const matchedInvoices = q
      ? visibleInvoices
          .filter((inv) =>
            `${inv.id || ""} ${inv.studentName || inv.student_name || ""} ${inv.studentId || inv.student_id || ""} ${inv.description || ""} ${inv.status || ""}`
              .toLowerCase()
              .includes(q)
          )
          .slice(0, 4)
          .map((inv) => ({
            key: `invoice-${inv.id}`,
            group: "Invoices",
            title: `${inv.id} — ${inv.studentName || inv.student_name || "Scholar"}`,
            subtitle: `${inv.description || "Tuition & Bursary"} • $${Number(inv.amount || 0).toLocaleString()}`,
            badge: inv.status || "Pending",
            icon: CreditCard,
            onSelect: () => {
              setActiveView("finance");
              setPaletteOpen(false);
            },
          }))
      : [];

    return [...matchedViews, ...matchedStudents, ...matchedCourses, ...matchedInvoices];
  }, [
    searchQuery,
    viewItems,
    activeView,
    isStudent,
    isAdmin,
    students,
    courses,
    invoices,
    currentScholar,
    currentUser,
    setActiveView,
    openStudentModal,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery, paletteOpen]);

  const groupedResults = useMemo(() => {
    const groups = [];
    const seen = new Map();
    results.forEach((item, index) => {
      if (!seen.has(item.group)) {
        const entry = { label: item.group, items: [] };
        seen.set(item.group, entry);
        groups.push(entry);
      }
      seen.get(item.group).items.push({ ...item, flatIndex: index });
    });
    return groups;
  }, [results]);

  const handleInputKeyDown = (e) => {
    if (e.key === "Escape") {
      if (paletteOpen) {
        e.preventDefault();
        setPaletteOpen(false);
      } else if (searchQuery) {
        setSearchQuery("");
      }
      return;
    }

    if (!paletteOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      setPaletteOpen(true);
      return;
    }

    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && paletteOpen && results[activeIndex]) {
      e.preventDefault();
      results[activeIndex].onSelect();
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full flex-shrink-0 min-h-[64px] h-16 sm:h-[68px] backdrop-blur-2xl px-4 sm:px-8 flex items-center justify-between gap-4 relative transition-colors duration-300 ${
        isLight
          ? "bg-white/65 border-b border-slate-900/[0.08] shadow-[0_4px_24px_rgba(15,23,42,0.05)]"
          : "bg-[#020612]/80 border-b border-white/[0.07]"
      }`}
    >
      {/* Global Command Palette Search Input */}
      <div ref={containerRef} className="relative z-20 flex-1 max-w-md group">
        <div
          className={`relative flex items-center rounded-full px-4 py-2 transition-all duration-300 ${
            isLight
              ? "bg-white/75 hover:bg-white/90 border border-slate-900/[0.09] group-focus-within:border-blue-500/60 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]"
              : "bg-black/40 hover:bg-black/50 border border-white/[0.07] group-focus-within:border-blue-500/50 shadow-inner"
          }`}
        >
          <Search
            className={`h-3.5 w-3.5 mr-2.5 flex-shrink-0 group-focus-within:text-blue-500 transition-colors ${
              isLight ? "text-slate-500" : "text-slate-500"
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setPaletteOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPaletteOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Quick jump or search scholars, courses, invoices..."
            aria-label="Global command search"
            className={`bg-transparent border-none outline-none text-xs w-full font-light tracking-wide ${
              isLight
                ? "text-slate-800 placeholder-slate-400"
                : "text-slate-200 placeholder-slate-500"
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                inputRef.current?.focus();
              }}
              className={`text-[10px] ml-2 font-mono px-1.5 py-0.5 rounded cursor-pointer ${FOCUS_RING} ${
                isLight
                  ? "text-slate-600 hover:text-slate-900 bg-slate-900/[0.06]"
                  : "text-slate-400 hover:text-white bg-white/[0.06]"
              }`}
            >
              CLEAR
            </button>
          )}
        </div>

        {/* Global Command Palette Popover */}
        {paletteOpen && (
          <div
            role="listbox"
            aria-label="Global quick-search results"
            className={`absolute left-0 right-0 top-[calc(100%+10px)] rounded-2xl overflow-hidden border backdrop-blur-2xl transition-all ${
              isLight
                ? "bg-white/95 border-slate-900/[0.1] shadow-[0_20px_50px_rgba(15,23,42,0.16)] text-slate-900"
                : "bg-[#070d1b]/95 border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.7)] text-slate-100"
            }`}
          >
            <div className="max-h-[380px] overflow-y-auto p-2 space-y-2">
              {groupedResults.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <p className={`text-xs font-medium ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                    No matches for "{searchQuery}"
                  </p>
                  <p className={`text-[11px] mt-1 ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                    Try searching a view name, scholar ID, course code, or invoice ID.
                  </p>
                </div>
              ) : (
                groupedResults.map((group) => (
                  <div key={group.label}>
                    <div
                      className={`px-3 py-1 text-[10px] font-mono uppercase tracking-widest ${
                        isLight ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      {group.label}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isSelected = item.flatIndex === activeIndex;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setActiveIndex(item.flatIndex)}
                            onClick={item.onSelect}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                              isSelected
                                ? isLight
                                  ? "bg-blue-600/10 text-blue-950 border border-blue-500/25"
                                  : "bg-blue-500/15 text-white border border-blue-400/30"
                                : isLight
                                ? "hover:bg-slate-900/[0.04] border border-transparent text-slate-800"
                                : "hover:bg-white/[0.05] border border-transparent text-slate-200"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                  isSelected
                                    ? "bg-blue-500 text-white"
                                    : isLight
                                    ? "bg-slate-900/[0.06] text-slate-600"
                                    : "bg-white/[0.06] text-slate-300"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">{item.title}</div>
                                <div
                                  className={`text-[11px] truncate ${
                                    isLight ? "text-slate-500" : "text-slate-400"
                                  }`}
                                >
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full flex-shrink-0 ${
                                isLight
                                  ? "bg-slate-900/[0.06] text-slate-600"
                                  : "bg-white/[0.07] text-slate-300"
                              }`}
                            >
                              {item.badge}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div
              className={`px-3.5 py-2 border-t flex items-center justify-between text-[10px] font-mono ${
                isLight
                  ? "border-slate-900/[0.08] bg-slate-50/70 text-slate-500"
                  : "border-white/[0.07] bg-black/30 text-slate-400"
              }`}
            >
              <span>↑↓ Navigate • ↵ Select • Esc Close</span>
              <span className="inline-flex items-center gap-1">
                <CornerDownLeft className="h-2.5 w-2.5" /> Global Command
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Controls Bar */}
      <div className="relative z-10 flex items-center gap-2.5 sm:gap-3">
        {/* Fixed Institutional Clearance Badge */}
        <div
          className={`hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono border ${
            isLight
              ? "bg-white/75 border-slate-900/[0.08] text-slate-700"
              : "bg-black/40 border-white/[0.08]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isAdmin
                ? "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"
                : isTeacher
                ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
            }`}
          />
          <span className={isLight ? "text-slate-700 font-medium" : "text-slate-300 font-medium"}>
            {isAdmin ? "Admin Console" : isTeacher ? "Faculty Portal" : "Scholar Portal"}
          </span>
        </div>

        {/* Light / Dark Theme Toggle Pill */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95 ${
            isLight
              ? "bg-white/80 hover:bg-white border-slate-900/[0.1] text-slate-700 shadow-sm"
              : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-slate-200"
          }`}
        >
          {isLight ? (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden lg:inline font-mono text-[11px]">Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden lg:inline font-mono text-[11px]">Light</span>
            </>
          )}
        </button>

        {/* Admin only: Add Scholar button */}
        {isAdmin && (
          <button
            onClick={() => openStudentModal("create")}
            className="px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.35)] flex items-center gap-1.5 transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">Add Scholar</span>
          </button>
        )}

        {/* Interactive In-App Notification Center */}
        <NotificationDropdown />

        {/* User profile avatar pill (opens Profile & Security Modal) */}
        <div
          className={`flex items-center gap-2.5 pl-2 sm:border-l ${
            isLight ? "border-slate-900/[0.08]" : "border-white/[0.06]"
          }`}
        >
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className={`flex items-center gap-2.5 rounded-full py-1 px-1.5 transition cursor-pointer text-left ${
              isLight ? "hover:bg-slate-900/[0.05]" : "hover:bg-white/[0.05]"
            }`}
            title="Profile & Change Password"
          >
            <div className="relative">
              <img
                src={getSafeAvatar(currentUser?.avatar, currentUser?.name, currentUser?.role)}
                alt={currentUser?.name || "User"}
                className={`h-7 w-7 rounded-full object-cover border ${
                  isLight ? "border-slate-900/15" : "border-white/10"
                }`}
              />
              <span
                className={`absolute bottom-0 right-0 h-1.5 w-1.5 rounded-full ${
                  isAdmin ? "bg-blue-500" : isTeacher ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
            </div>
            <div className="hidden md:flex flex-col">
              <span
                className={`text-xs font-medium leading-tight ${
                  isLight ? "text-slate-900" : "text-slate-200"
                }`}
              >
                {currentUser?.name || "Academic User"}
              </span>
              <span
                className={`text-[10px] font-mono leading-tight ${
                  isLight ? "text-slate-500" : "text-slate-500"
                }`}
              >
                {currentUser?.role || (isAdmin ? "Director" : isTeacher ? "Faculty" : "Scholar")}
              </span>
            </div>
          </button>
          <button
            onClick={logout}
            className={`p-1.5 rounded-full transition cursor-pointer ${
              isLight
                ? "text-slate-500 hover:text-rose-600 hover:bg-rose-500/10"
                : "text-slate-500 hover:text-rose-400 hover:bg-white/[0.04]"
            }`}
            title="Log Out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
