import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { generateTranscriptPdf, generateInvoicePdf } from "@/lib/pdfGenerator";
import { getSafeAvatar } from "@/lib/avatar";
import { playSound, preloadSound } from "@/components/sounds/react-bits-sound";
import clasp from "@/components/sounds/clasp";
import unclasp from "@/components/sounds/unclasp";
import nib from "@/components/sounds/nib";

const StudentContext = createContext();

const PUBLIC_VIEWS = new Set(["landing", "login", "creator"]);
const VALID_VIEWS = new Set([
  "landing", "login", "creator", "dashboard", "students",
  "gradebook", "attendance", "courses", "finance", "reports", "settings"
]);

function parseViewFromLocation() {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const qView = params.get("view");
    if (qView && VALID_VIEWS.has(qView)) return qView;
    const hashView = window.location.hash ? window.location.hash.replace("#", "") : "";
    if (hashView && VALID_VIEWS.has(hashView)) return hashView;
  }
  return "landing";
}

function getStorageSafe(type) {
  try {
    return typeof window !== "undefined" && window[type] ? window[type] : null;
  } catch {
    return null;
  }
}

function readAuthItem(key) {
  const local = getStorageSafe("localStorage");
  const session = getStorageSafe("sessionStorage");
  return local?.getItem(key) || session?.getItem(key) || null;
}

function writeAuthSession(token, user, rememberMe = true) {
  const local = getStorageSafe("localStorage");
  const session = getStorageSafe("sessionStorage");
  if (rememberMe) {
    session?.removeItem("aura_auth_token");
    session?.removeItem("aura_auth_user");
    local?.setItem("aura_auth_token", token);
    local?.setItem("aura_auth_user", JSON.stringify(user));
  } else {
    local?.removeItem("aura_auth_token");
    local?.removeItem("aura_auth_user");
    session?.setItem("aura_auth_token", token);
    session?.setItem("aura_auth_user", JSON.stringify(user));
  }
}

function syncStoredUser(user) {
  const local = getStorageSafe("localStorage");
  const session = getStorageSafe("sessionStorage");
  if (local?.getItem("aura_auth_token")) {
    local.setItem("aura_auth_user", JSON.stringify(user));
  } else if (session?.getItem("aura_auth_token")) {
    session.setItem("aura_auth_user", JSON.stringify(user));
  } else {
    local?.setItem("aura_auth_user", JSON.stringify(user));
  }
}

function clearAuthSession() {
  const local = getStorageSafe("localStorage");
  const session = getStorageSafe("sessionStorage");
  local?.removeItem("aura_auth_token");
  local?.removeItem("aura_auth_user");
  session?.removeItem("aura_auth_token");
  session?.removeItem("aura_auth_user");
}

export const useStudentSystem = () => {
  const context = useContext(StudentContext);
  if (!context) {
    throw new Error("useStudentSystem must be used within a StudentProvider");
  }
  return context;
};

export const StudentProvider = ({ children }) => {
  // Authentication State (Secure Token & User Session honoring localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState(() => {
    try {
      return readAuthItem("aura_auth_token");
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const token = readAuthItem("aura_auth_token");
      const saved = readAuthItem("aura_auth_user");
      return token && saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Canonical Role Calculation ('admin' | 'teacher' | 'student' | 'guest')
  const userRole = (() => {
    if (!currentUser?.role) return 'guest';
    const r = currentUser.role.toLowerCase();
    if (r.includes('admin') || r.includes('director') || r.includes('dean')) return 'admin';
    if (r.includes('faculty') || r.includes('teacher') || r.includes('instructor') || r.includes('prof')) return 'teacher';
    if (r.includes('student') || r.includes('scholar')) return 'student';
    return 'student';
  })();

  const isAdmin = userRole === 'admin';
  const isTeacher = userRole === 'teacher';
  const isStudent = userRole === 'student';
  const isAuthenticated = !!currentUser && !!authToken;

  // Theme State ('dark' | 'light') persisted in localStorage
  const [theme, setTheme] = useState(() => {
    try {
      const saved = getStorageSafe("localStorage")?.getItem("aura_theme");
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const isLight = theme === "light";

  useEffect(() => {
    try {
      if (typeof document !== "undefined") {
        const root = document.documentElement;
        root.classList.remove("dark", "light");
        root.classList.add(theme);
        root.setAttribute("data-theme", theme);
      }
      getStorageSafe("localStorage")?.setItem("aura_theme", theme);
    } catch { }
  }, [theme]);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (typeof window === "undefined" || (!window.AudioContext && !window.webkitAudioContext)) {
      return undefined;
    }

    let preloaded = false;
    const ensurePreloaded = () => {
      if (preloaded) return;
      preloaded = true;
      preloadSound(clasp);
      preloadSound(unclasp);
      preloadSound(nib);
    };

    const handleFirstGesture = () => {
      ensurePreloaded();
    };

    const handleGlobalTap = (event) => {
      ensurePreloaded();
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest(
        'button, a, [role="button"], [role="tab"], [role="menuitem"], select, input[type="checkbox"], input[type="radio"]'
      );
      if (!target) return;
      if (target.disabled || target.getAttribute("aria-disabled") === "true") return;
      if (target.closest('[data-theme-toggle="true"], [aria-label*="Switch to Dark Mode"], [aria-label*="Switch to Light Mode"]')) {
        return;
      }
      playSound(nib, { volume: 3 }).catch((err) => console.warn("Tap sound error:", err));
    };

    window.addEventListener("pointerdown", handleFirstGesture, { capture: true, passive: true, once: true });
    window.addEventListener("keydown", handleFirstGesture, { capture: true, passive: true, once: true });
    document.addEventListener("click", handleGlobalTap, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleFirstGesture, { capture: true });
      window.removeEventListener("keydown", handleFirstGesture, { capture: true });
      document.removeEventListener("click", handleGlobalTap, { capture: true });
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const isSwitchingToLight = themeRef.current === "dark";
    if (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) {
      playSound(isSwitchingToLight ? clasp : unclasp, { volume: 3 }).catch((err) =>
        console.warn("Theme sound error:", err)
      );
    }
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  // Floating Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Authenticated Fetch Helper
  const authFetch = useCallback(async (url, options = {}) => {
    const token = authToken || readAuthItem("aura_auth_token");
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {})
    };

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      // Session expired or token invalidated
      setAuthToken(null);
      setCurrentUser(null);
      clearAuthSession();
    }
    return res;
  }, [authToken]);

  // Data States from Real Database
  const [students, setStudents] = useState([]);
  const studentsRef = useRef([]);
  studentsRef.current = students;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  // For student accounts: identify their own scholar record from the database
  const currentScholar = (() => {
    if (!isStudent || !currentUser) return null;

    // 1. Try matching by email
    const byEmail = students.find(
      (s) => s.email && currentUser.email && s.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()
    );
    if (byEmail) return byEmail;

    // 2. Try matching by studentId or user id
    const byId = students.find(
      (s) => (currentUser.studentId && s.id === currentUser.studentId) || (currentUser.id && s.id === currentUser.id)
    );
    if (byId) return byId;

    // 3. Try matching by exact name
    const byName = students.find(
      (s) => s.name && currentUser.name && s.name.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
    );
    if (byName) return byName;

    // 4. Default: Synthesize the logged-in user's own personalized scholar card
    // NEVER fall back to another student's record (e.g. students[0])!
    return {
      id: currentUser.studentId || (currentUser.id ? `STU-2026-${currentUser.id.replace(/\D/g, '').slice(-3) || '001'}` : 'STU-2026-001'),
      name: currentUser.name || "Enrolled Scholar",
      email: currentUser.email || "",
      department: "Computer Science",
      year: "1st Year",
      semester: "Spring 2026",
      gpa: 0.00,
      attendance: 100,
      status: "Active",
      tuition_status: "Paid",
      avatar: getSafeAvatar(currentUser.avatar, currentUser.name || "Enrolled Scholar", "scholar"),
      bio: "Scholar enrolled in academic curriculum.",
      guardian: { name: "", relation: "Parent", phone: "" },
      grades: []
    };
  })();

  const [courses, setCourses] = useState([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([]);
  const [notices, setNotices] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [myAttendanceData, setMyAttendanceData] = useState({
    history: [],
    summary: { totalSessions: 0, presentCount: 0, lateCount: 0, absentCount: 0, rate: 100 },
    sectionRecord: null,
    sectionMeta: null,
    enrolledCourses: []
  });
  const [sectionSheets, setSectionSheets] = useState([]);
  const [sectionRecords, setSectionRecords] = useState([]);
  const [systemSettings, setSystemSettings] = useState({
    institution_name: "Aura Academy of Advanced Sciences",
    campus_motto: "Excellence in Computational Intelligence & Research",
    registrar_email: "registrar@aura-academy.edu",
    active_semester: "Spring 2026",
    attendance_warning_threshold: "75",
    honor_roll_gpa_threshold: "3.50",
    email_smtp_mode: "simulated"
  });
  const [stats, setStats] = useState({
    totalStudents: 0,
    avgGpa: "0.00",
    avgAttendance: 0,
    totalCourses: 0,
    atRiskCount: 0,
    totalBilled: 0,
    totalCollected: 0,
    paidTuitionPercent: 0,
    gpaBuckets: [],
    honorStudents: [],
    recentNotices: []
  });

  // UI / Async States
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  // Navigation & View State (URL-synced via History API + post-login redirect support)
  const [intendedView, setIntendedView] = useState(() => {
    try {
      const stored = getStorageSafe("sessionStorage")?.getItem("aura_intended_view");
      if (stored && VALID_VIEWS.has(stored) && !PUBLIC_VIEWS.has(stored)) return stored;
      const initial = parseViewFromLocation();
      const hasToken = !!readAuthItem("aura_auth_token");
      if (!hasToken && !PUBLIC_VIEWS.has(initial)) {
        getStorageSafe("sessionStorage")?.setItem("aura_intended_view", initial);
        return initial;
      }
      return null;
    } catch {
      return null;
    }
  });

  const [activeView, setActiveViewState] = useState(() => parseViewFromLocation());

  const syncHistoryUrl = useCallback((view, { replace = false } = {}) => {
    if (typeof window === "undefined" || typeof window.history?.pushState !== "function") return;
    try {
      const url = new URL(window.location.href);
      if (!view || view === "landing") {
        url.searchParams.delete("view");
      } else {
        url.searchParams.set("view", view);
      }
      url.hash = "";
      const nextUrl = url.pathname + (url.search ? url.search : "");
      if (replace) {
        window.history.replaceState({ view }, "", nextUrl);
      } else if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.pushState({ view }, "", nextUrl);
      }
    } catch { }
  }, []);

  const setActiveView = useCallback((nextView, options = {}) => {
    const target = VALID_VIEWS.has(nextView) ? nextView : "dashboard";
    const token = authToken || readAuthItem("aura_auth_token");

    if (!token && !PUBLIC_VIEWS.has(target)) {
      setIntendedView(target);
      getStorageSafe("sessionStorage")?.setItem("aura_intended_view", target);
      setActiveViewState("login");
      syncHistoryUrl("login", options);
      return;
    }

    setActiveViewState(target);
    syncHistoryUrl(target, options);
  }, [authToken, syncHistoryUrl]);

  // Listen to browser Back / Forward buttons (popstate)
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    const handlePopState = () => {
      const next = parseViewFromLocation();
      setActiveViewState(next);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const [showIntro, setShowIntroState] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("intro") === "0" || params.get("noIntro") === "1") return false;
      const targetView = parseViewFromLocation();
      if (targetView && targetView !== "landing") return false;
    }
    return true;
  });

  const setShowIntro = useCallback((visible) => {
    setShowIntroState(visible);
  }, []);

  const replayIntro = useCallback(() => {
    setShowIntro(true);
  }, [setShowIntro]);

  // Search, Filter, Sort & Pagination States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All Departments");
  const [selectedSection, setSelectedSection] = useState("All");
  const [selectedSemester, setSelectedSemester] = useState("3rd Sem");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortBy, setSortBy] = useState("name"); // 'name' | 'section' | 'gpa' | 'attendance' | 'created_at'
  const [sortOrder, setSortOrder] = useState("asc"); // 'asc' | 'desc'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Debounced Search State for Server-Side Filtering (250ms debounce)
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Server-Side Paginated Directory State
  const [serverStudents, setServerStudents] = useState([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [isDirectoryLoading, setIsDirectoryLoading] = useState(false);
  const [hasDirectoryLoaded, setHasDirectoryLoaded] = useState(false);
  const [isRosterLoading, setIsRosterLoading] = useState(false);
  const fullRosterLoadedRef = useRef(false);
  const fullRosterWithGradesRef = useRef(false);
  const fullRosterPromiseRef = useRef(null);

  // Reset to first page when search query or filter dimensions change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedDepartment, selectedSection, selectedSemester, selectedYear, selectedStatus, sortBy, sortOrder, pageSize]);

  // Selected Date for Attendance (local date YYYY-MM-DD avoiding UTC shift)
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [activeStudent, setActiveStudent] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Reusable Frosted-Glass Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const requestConfirm = useCallback((options) => {
    setConfirmDialog({
      title: options?.title || "Confirm Action",
      message: options?.message || "Are you sure you want to proceed?",
      detail: options?.detail || "",
      badge: options?.badge || "",
      confirmLabel: options?.confirmLabel || "Confirm",
      cancelLabel: options?.cancelLabel || "Cancel",
      tone: options?.tone || "danger",
      onConfirm: options?.onConfirm
    });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
    setIsConfirmLoading(false);
  }, []);

  const handleConfirmAction = useCallback(async () => {
    if (!confirmDialog?.onConfirm) {
      closeConfirm();
      return;
    }
    setIsConfirmLoading(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      setIsConfirmLoading(false);
      setConfirmDialog(null);
    }
  }, [confirmDialog, closeConfirm]);

  // Server-Side Directory Query Routine (Scalable LIMIT/OFFSET + Indexed Filter + Sort)
  const fetchDirectoryStudents = useCallback(async () => {
    const token = authToken || readAuthItem("aura_auth_token");
    if (!token) {
      setServerStudents([]);
      setServerTotal(0);
      return;
    }

    setIsDirectoryLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("limit", String(pageSize));
      if (debouncedSearch && debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
      if (selectedDepartment && selectedDepartment !== "All Departments") params.set("department", selectedDepartment);
      if (selectedSection && selectedSection !== "All") params.set("section", selectedSection);
      if (selectedSemester && selectedSemester !== "All") params.set("semester", selectedSemester);
      if (selectedYear && selectedYear !== "All") params.set("year", selectedYear);
      if (selectedStatus && selectedStatus !== "All") params.set("status", selectedStatus);
      if (sortBy) params.set("sort", sortBy);
      if (sortOrder) params.set("order", sortOrder);

      const res = await authFetch(`/api/students?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setServerStudents(data.students || []);
        setServerTotal(data.total !== undefined ? data.total : (data.students?.length || 0));
        setServerTotalPages(data.totalPages || 1);
        setHasDirectoryLoaded(true);
      }
    } catch (err) {
      console.error("Directory fetch error:", err);
    } finally {
      setIsDirectoryLoading(false);
    }
  }, [authToken, authFetch, currentPage, pageSize, debouncedSearch, selectedDepartment, selectedSection, selectedSemester, selectedYear, selectedStatus, sortBy, sortOrder]);

  // Fetch paginated directory whenever parameters change
  useEffect(() => {
    if (authToken) {
      fetchDirectoryStudents();
    }
  }, [authToken, fetchDirectoryStudents]);

  // Lazy Full Roster Loader (paginates in bounded chunks only for views/modals that require all scholars)
  const ensureFullRoster = useCallback(async ({ force = false, includeGrades = true } = {}) => {
    const token = authToken || readAuthItem("aura_auth_token");
    if (!token) return [];

    let storedUser = currentUserRef.current;
    if (!storedUser) {
      try {
        const raw = readAuthItem("aura_auth_user");
        storedUser = raw ? JSON.parse(raw) : null;
      } catch {
        storedUser = null;
      }
    }
    if (storedUser?.role === "Scholar") {
      return studentsRef.current;
    }

    if (!force && fullRosterLoadedRef.current && (!includeGrades || fullRosterWithGradesRef.current)) {
      return studentsRef.current;
    }
    if (!force && fullRosterPromiseRef.current) {
      return fullRosterPromiseRef.current;
    }

    const run = (async () => {
      setIsRosterLoading(true);
      try {
        const all = [];
        let page = 1;
        let hasMore = true;
        while (hasMore && page <= 50) {
          const params = new URLSearchParams({
            page: String(page),
            limit: "100",
            includeGrades: includeGrades ? "true" : "false"
          });
          const res = await authFetch(`/api/students?${params.toString()}`);
          if (!res.ok) break;
          const data = await res.json();
          const batch = data.students || [];
          all.push(...batch);
          hasMore = Boolean(data.hasMore) && batch.length > 0;
          page += 1;
        }
        fullRosterLoadedRef.current = true;
        if (includeGrades) {
          fullRosterWithGradesRef.current = true;
        }
        studentsRef.current = all;
        setStudents(all);
        return all;
      } catch (err) {
        console.error("Full roster fetch error:", err);
        return [];
      } finally {
        setIsRosterLoading(false);
        fullRosterPromiseRef.current = null;
      }
    })();

    fullRosterPromiseRef.current = run;
    return run;
  }, [authToken, authFetch]);

  // Central Database Fetch Routine (avoids unbounded limit=all fetch on initial login)
  const fetchAllData = useCallback(async () => {
    const token = authToken || readAuthItem("aura_auth_token");
    if (!token) {
      setIsLoading(false);
      return;
    }

    let effectiveUser = currentUserRef.current;
    if (!effectiveUser) {
      try {
        const raw = readAuthItem("aura_auth_user");
        effectiveUser = raw ? JSON.parse(raw) : null;
      } catch {
        effectiveUser = null;
      }
    }
    const roleIsStudent = effectiveUser?.role === "Scholar";
    const activeDate = selectedDateRef.current;

    setIsLoading(true);
    setError(null);
    try {
      const requests = [
        authFetch("/api/courses"),
        authFetch("/api/notices"),
        authFetch("/api/invoices"),
        authFetch("/api/stats"),
        authFetch(`/api/attendance?date=${activeDate}`),
        authFetch("/api/courses/my-enrollments"),
        authFetch("/api/attendance/my-history"),
        authFetch("/api/attendance/sections?semester=all"),
        roleIsStudent
          ? authFetch(`/api/students?search=${encodeURIComponent(effectiveUser?.email || effectiveUser?.name || "")}&limit=5`)
          : Promise.resolve(null)
      ];

      const [
        coursesRes,
        noticesRes,
        invoicesRes,
        statsRes,
        attendanceRes,
        enrollmentsRes,
        myHistoryRes,
        sectionsRes,
        ownScholarRes
      ] = await Promise.all(requests);

      if (coursesRes.status === 401 || ownScholarRes?.status === 401) return;

      const coursesData = coursesRes.ok ? await coursesRes.json() : { courses: [] };
      const noticesData = noticesRes.ok ? await noticesRes.json() : { notices: [] };
      const invoicesData = invoicesRes.ok ? await invoicesRes.json() : { invoices: [] };
      const statsData = statsRes.ok ? await statsRes.json() : {};
      const attendanceData = attendanceRes.ok ? await attendanceRes.json() : { records: {} };
      const enrollmentsData = enrollmentsRes.ok ? await enrollmentsRes.json() : { enrolledCourseIds: [] };
      const myHistoryData = myHistoryRes.ok ? await myHistoryRes.json() : null;
      const sectionsData = sectionsRes.ok ? await sectionsRes.json() : { sections: [], records: [] };

      if (roleIsStudent && ownScholarRes?.ok) {
        const ownData = await ownScholarRes.json();
        setStudents(ownData.students || []);
      } else if (!roleIsStudent && fullRosterLoadedRef.current) {
        await ensureFullRoster({ force: true, includeGrades: fullRosterWithGradesRef.current });
      }

      setCourses(coursesData.courses || []);
      setNotices(noticesData.notices || []);
      setInvoices(invoicesData.invoices || []);
      setStats(statsData || {});
      setAttendanceRecords((prev) => ({
        ...prev,
        [activeDate]: attendanceData.records || {}
      }));
      setEnrolledCourseIds(enrollmentsData.enrolledCourseIds || []);
      if (myHistoryData) {
        setMyAttendanceData({
          history: myHistoryData.history || [],
          summary: myHistoryData.summary || { totalSessions: 0, presentCount: 0, lateCount: 0, absentCount: 0, rate: 100 },
          sectionRecord: myHistoryData.sectionRecord || null,
          sectionMeta: myHistoryData.sectionMeta || null,
          enrolledCourses: myHistoryData.enrolledCourses || []
        });
      }
      setSectionSheets(sectionsData.sections || []);
      setSectionRecords(sectionsData.records || []);
    } catch (err) {
      console.error("Database fetch error:", err);
      setError(err.message || "Network error loading database.");
    } finally {
      setIsLoading(false);
    }
  }, [authToken, authFetch, ensureFullRoster]);

  // Automatically hydrate full roster when entering views or searching via Command Palette
  useEffect(() => {
    if (!authToken || isStudent) return;
    const needsRoster =
      activeView === "attendance" ||
      activeView === "gradebook" ||
      activeView === "reports" ||
      searchQuery.trim().length > 0;
    if (needsRoster) {
      ensureFullRoster();
    }
  }, [authToken, isStudent, activeView, searchQuery, ensureFullRoster]);

  // Validate session token on startup and refresh user info
  useEffect(() => {
    if (authToken) {
      authFetch("/api/auth/me")
        .then(res => res.json())
        .then(data => {
          if (data.success && data.user) {
            setCurrentUser(data.user);
            syncStoredUser(data.user);
            fetchAllData();
          } else {
            setAuthToken(null);
            setCurrentUser(null);
            clearAuthSession();
          }
        })
        .catch(() => {
          // If offline or network issue, continue with cached user
          fetchAllData();
        });
    } else {
      setStudents([]);
      setCourses([]);
      setNotices([]);
      setInvoices([]);
      setEnrolledCourseIds([]);
      setSectionSheets([]);
      setSectionRecords([]);
      setMyAttendanceData({
        history: [],
        summary: { totalSessions: 0, presentCount: 0, lateCount: 0, absentCount: 0, rate: 100 },
        sectionRecord: null,
        sectionMeta: null,
        enrolledCourses: []
      });
    }
  }, [authToken, authFetch, fetchAllData]);

  // Fetch attendance when selectedDate changes (for authenticated session)
  useEffect(() => {
    if (!authToken) return;
    let ignore = false;
    async function loadAttendanceForDate() {
      try {
        const res = await authFetch(`/api/attendance?date=${selectedDate}`);
        if (res.ok) {
          const data = await res.json();
          if (!ignore) {
            setAttendanceRecords((prev) => ({
              ...prev,
              [selectedDate]: data.records || {}
            }));
          }
        }
      } catch (e) {
        console.error("Attendance fetch error:", e);
      }
    }
    loadAttendanceForDate();
    return () => {
      ignore = true;
    };
  }, [selectedDate, authToken, authFetch]);

  // -------------------------------------------------------------
  // Authentication Actions
  // -------------------------------------------------------------
  const login = async (email, password, rememberMe = true) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Authentication failed." };
      }

      setAuthToken(data.token);
      setCurrentUser(data.user);
      writeAuthSession(data.token, data.user, rememberMe);

      const destination = intendedView && !PUBLIC_VIEWS.has(intendedView) ? intendedView : "dashboard";
      setIntendedView(null);
      getStorageSafe("sessionStorage")?.removeItem("aura_intended_view");
      setActiveViewState(destination);
      syncHistoryUrl(destination);
      addToast(`Authenticated as ${data.user.name}`, "success");
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: "Unable to connect to authentication server." };
    }
  };

  const register = async (name, email, password, role = "Scholar", facultyCode = "") => {
    try {
      const payload = { name, email, password, role };
      if (facultyCode) payload.facultyCode = facultyCode;

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Registration failed." };
      }

      setAuthToken(data.token);
      setCurrentUser(data.user);
      writeAuthSession(data.token, data.user, true);

      const destination = intendedView && !PUBLIC_VIEWS.has(intendedView) ? intendedView : "dashboard";
      setIntendedView(null);
      getStorageSafe("sessionStorage")?.removeItem("aura_intended_view");
      setActiveViewState(destination);
      syncHistoryUrl(destination);
      addToast(`Account created for ${data.user.name}`, "success");
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: "Unable to connect to registration server." };
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Failed to send reset code." };
      }
      return {
        success: true,
        message: data.message,
        simulated: data.simulated,
        devResetCode: data.devResetCode
      };
    } catch {
      return { success: false, error: "Unable to reach authentication service." };
    }
  };

  const confirmPasswordReset = async (email, code, newPassword) => {
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Invalid or expired verification code." };
      }
      addToast("Password reset successfully. Please sign in.", "success");
      return { success: true, message: data.message };
    } catch {
      return { success: false, error: "Unable to reach authentication service." };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const res = await authFetch("/api/auth/password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to update password.", "error");
        return { success: false, error: data.error };
      }
      addToast("Security password updated successfully.", "success");
      return { success: true };
    } catch {
      addToast("Network error changing password.", "error");
      return { success: false, error: "Network error" };
    }
  };

  const logout = () => {
    fullRosterLoadedRef.current = false;
    fullRosterWithGradesRef.current = false;
    fullRosterPromiseRef.current = null;
    setAuthToken(null);
    setCurrentUser(null);
    clearAuthSession();
    setStudents([]);
    setCourses([]);
    setNotices([]);
    setInvoices([]);
    setSectionSheets([]);
    setSectionRecords([]);
    setActiveView("landing");
    addToast("Signed out of campus portal", "info");
  };

  const updateUserAvatar = async (newAvatarUrl) => {
    if (!currentUser) return false;
    const prevUser = currentUser;
    try {
      const updatedUser = { ...currentUser, avatar: newAvatarUrl };
      setCurrentUser(updatedUser);
      syncStoredUser(updatedUser);

      const res = await authFetch(`/api/users/${currentUser.id}/avatar`, {
        method: "PUT",
        body: JSON.stringify({ avatar: newAvatarUrl })
      });
      const data = await res.json();
      if (!res.ok) {
        setCurrentUser(prevUser);
        syncStoredUser(prevUser);
        addToast(data.error || "Failed to save profile picture.", "error");
        return false;
      }

      setStudents((prev) =>
        prev.map((s) =>
          s.email && currentUser.email && s.email.toLowerCase() === currentUser.email.toLowerCase()
            ? { ...s, avatar: data.avatar }
            : s
        )
      );
      addToast("Profile picture saved", "success");
      return true;
    } catch {
      setCurrentUser(prevUser);
      syncStoredUser(prevUser);
      addToast("Failed to update profile picture", "error");
      return false;
    }
  };

  // -------------------------------------------------------------
  // Student CRUD Actions
  // -------------------------------------------------------------
  const addStudent = async (studentData) => {
    setIsSaving(true);
    try {
      const res = await authFetch("/api/students", {
        method: "POST",
        body: JSON.stringify(studentData)
      });

      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to create student.", "error");
        return { success: false, error: data.error };
      }

      setStudents((prev) => [data.student, ...prev]);
      addToast(`Scholar ${data.student.name} enrolled (${data.student.id})`, "success");
      closeStudentModal();
      fetchDirectoryStudents();
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return { success: true, student: data.student };
    } catch (err) {
      addToast("Network error creating student record.", "error");
      return { success: false, error: err.message };
    } finally {
      setIsSaving(false);
    }
  };

  const updateStudent = async (id, updatedFields) => {
    setIsSaving(true);
    try {
      const res = await authFetch(`/api/students/${id}`, {
        method: "PUT",
        body: JSON.stringify(updatedFields)
      });

      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to update student.", "error");
        return { success: false, error: data.error };
      }

      setStudents((prev) => prev.map((s) => (s.id === id ? data.student : s)));
      addToast(`Scholar ${data.student.name} updated.`, "success");
      closeStudentModal();
      fetchDirectoryStudents();
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return { success: true, student: data.student };
    } catch (err) {
      addToast("Network error updating scholar profile.", "error");
      return { success: false, error: err.message };
    } finally {
      setIsSaving(false);
    }
  };

  const deleteStudent = async (id) => {
    const student = students.find((s) => s.id === id);
    if (!student) return;

    try {
      const res = await authFetch(`/api/students/${id}`, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        addToast(data.error || "Failed to delete student.", "error");
        return false;
      }

      setStudents((prev) => prev.filter((s) => s.id !== id));
      addToast(`Scholar ${student.name} deleted.`, "info");
      fetchDirectoryStudents();
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return true;
    } catch {
      addToast("Network error deleting student record.", "error");
      return false;
    }
  };

  const importStudentsFromCSV = async (file) => {
    try {
      const text = typeof file === "string" ? file : await file.text();
      const lines = text.split("\n").filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        addToast("CSV file must contain a header row and at least one student data row.", "error");
        return;
      }

      const headers = lines[0].split(",").map(h => h.replace(/["']/g, "").trim().toLowerCase());
      const studentsToImport = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map(v => v.replace(/["']/g, "").trim());
        if (!values[0]) continue;

        const record = {};
        headers.forEach((h, idx) => {
          record[h] = values[idx] || "";
        });

        studentsToImport.push({
          name: record.name || record["scholar name"] || record.fullname,
          email: record.email || record["email address"],
          phone: record.phone || "",
          department: record.department || "Computer Science",
          year: record.year || "1st Year",
          gpa: parseFloat(record.gpa) || 0.0,
          attendance: parseInt(record.attendance) || 100,
          status: record.status || "Active",
          tuitionStatus: record.tuition || record.tuitionstatus || "Pending"
        });
      }

      const res = await authFetch("/api/students/import", {
        method: "POST",
        body: JSON.stringify({ students: studentsToImport })
      });

      const result = await res.json();
      if (res.ok) {
        addToast(`Successfully imported ${result.count} scholar records!`, "success");
        fetchAllData();
        fetchDirectoryStudents();
      } else {
        addToast(result.error || "Failed to import CSV.", "error");
      }
    } catch {
      addToast("Failed to parse CSV file.", "error");
    }
  };

  // Server-Side Complete Filtered Roster CSV Export
  const exportStudentsToCSV = async () => {
    try {
      const params = new URLSearchParams();
      params.set("limit", "all");
      if (debouncedSearch && debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
      if (selectedDepartment && selectedDepartment !== "All Departments") params.set("department", selectedDepartment);
      if (selectedSection && selectedSection !== "All") params.set("section", selectedSection);
      if (selectedSemester && selectedSemester !== "All") params.set("semester", selectedSemester);
      if (selectedYear && selectedYear !== "All") params.set("year", selectedYear);
      if (selectedStatus && selectedStatus !== "All") params.set("status", selectedStatus);
      if (sortBy) params.set("sort", sortBy);
      if (sortOrder) params.set("order", sortOrder);

      const res = await authFetch(`/api/students?${params.toString()}`);
      if (!res.ok) {
        addToast("Failed to export scholar records from server.", "error");
        return;
      }

      const data = await res.json();
      const recordsToExport = data.students || [];
      if (recordsToExport.length === 0) {
        addToast("No scholar records matching current filter to export.", "info");
        return;
      }

      const headers = ["ID", "Name", "Email", "Department", "Year", "GPA", "Attendance%", "Status", "Tuition"];
      const rows = recordsToExport.map((s) => [
        s.id,
        `"${s.name}"`,
        s.email,
        `"${s.department}"`,
        s.year,
        s.gpa,
        s.attendance,
        s.status,
        s.tuition_status || s.tuitionStatus || "Pending"
      ]);
      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `aura_academy_scholars_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast(`Exported ${recordsToExport.length} scholar records to CSV.`, "success");
    } catch {
      addToast("Failed to generate CSV export.", "error");
    }
  };

  // -------------------------------------------------------------
  // Gradebook Actions
  // -------------------------------------------------------------
  const syncStudentGradesState = (studentId, transformGrades, newGpa) => {
    const patchStudent = (s) => {
      if (s.id !== studentId) return s;
      return {
        ...s,
        gpa: newGpa !== undefined ? newGpa : s.gpa,
        grades: transformGrades(s.grades || [])
      };
    };

    setStudents((prev) => prev.map(patchStudent));
    setServerStudents((prev) => prev.map(patchStudent));
    setActiveStudent((prev) => (prev && prev.id === studentId ? patchStudent(prev) : prev));
  };

  const addGrade = async (studentId, gradeData) => {
    setIsSaving(true);
    try {
      const res = await authFetch(`/api/students/${studentId}/grades`, {
        method: "POST",
        body: JSON.stringify(gradeData)
      });

      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to record grade evaluation.", "error");
        return false;
      }

      syncStudentGradesState(
        studentId,
        (currentGrades) => [data.grade, ...currentGrades],
        data.newGpa
      );

      addToast("Evaluation grade saved successfully.", "success");
      closeStudentModal();
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return true;
    } catch {
      addToast("Network error submitting grade.", "error");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const updateGrade = async (gradeId, score) => {
    setIsSaving(true);
    try {
      const res = await authFetch(`/api/grades/${gradeId}`, {
        method: "PATCH",
        body: JSON.stringify({ score: Number(score) })
      });

      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to update evaluation marks.", "error");
        return false;
      }

      const updatedGrade = data.grade;
      const targetStudentId = updatedGrade?.student_id;

      if (targetStudentId) {
        syncStudentGradesState(
          targetStudentId,
          (currentGrades) =>
            currentGrades.map((g) => (g.id === gradeId ? { ...g, ...updatedGrade } : g)),
          data.newGpa
        );
      }

      addToast("Evaluation marks updated successfully.", "success");
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return true;
    } catch {
      addToast("Network error updating evaluation marks.", "error");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteGrade = async (gradeIdOrStudentId, maybeGradeId) => {
    const targetGradeId = maybeGradeId || gradeIdOrStudentId;
    try {
      const res = await authFetch(`/api/grades/${targetGradeId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to delete grade.", "error");
        return false;
      }

      const removeGradeFromList = (list) =>
        list.map((s) => {
          const currentGrades = s.grades || [];
          const filteredGrades = currentGrades.filter((g) => g.id !== targetGradeId);
          if (filteredGrades.length !== currentGrades.length) {
            return {
              ...s,
              gpa: data.newGpa,
              grades: filteredGrades
            };
          }
          return s;
        });

      setStudents(removeGradeFromList);
      setServerStudents(removeGradeFromList);
      setActiveStudent((prev) => {
        if (!prev) return prev;
        const currentGrades = prev.grades || [];
        const filteredGrades = currentGrades.filter((g) => g.id !== targetGradeId);
        return filteredGrades.length !== currentGrades.length
          ? { ...prev, gpa: data.newGpa, grades: filteredGrades }
          : prev;
      });

      addToast("Evaluation grade removed.", "info");
      authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      return true;
    } catch {
      addToast("Network error deleting grade.", "error");
      return false;
    }
  };

  // -------------------------------------------------------------
  // Attendance Actions
  // -------------------------------------------------------------
  const markAttendance = async (date, studentId, status) => {
    try {
      setAttendanceRecords((prev) => ({
        ...prev,
        [date]: {
          ...(prev[date] || {}),
          [studentId]: status
        }
      }));

      const res = await authFetch("/api/attendance", {
        method: "POST",
        body: JSON.stringify({ date, studentId, status })
      });

      const data = await res.json();
      if (res.ok) {
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, attendance: data.attendanceRate } : s))
        );
        authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
      } else {
        addToast(data.error || "Failed to mark attendance.", "error");
      }
    } catch {
      addToast("Network error saving roll call.", "error");
    }
  };

  const markAllPresent = async (date, targetIds = null) => {
    const studentIds = Array.isArray(targetIds) && targetIds.length > 0
      ? targetIds
      : students.map((s) => s.id);

    if (studentIds.length === 0) {
      addToast("No scholars enrolled to mark attendance.", "info");
      return;
    }

    try {
      const update = {};
      studentIds.forEach((id) => (update[id] = "Present"));

      setAttendanceRecords((prev) => ({
        ...prev,
        [date]: {
          ...(prev[date] || {}),
          ...update
        }
      }));

      const res = await authFetch("/api/attendance/bulk", {
        method: "POST",
        body: JSON.stringify({ date, studentIds, status: "Present" })
      });

      if (res.ok) {
        addToast(`Marked ${studentIds.length} scholar(s) present for ${date}.`, "success");
        await Promise.all([
          ensureFullRoster({ force: true, includeGrades: fullRosterWithGradesRef.current }),
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { })
        ]);
      } else {
        const data = await res.json();
        addToast(data.error || "Failed to mark all present.", "error");
      }
    } catch {
      addToast("Network error marking bulk roll call.", "error");
    }
  };

      const updateSectionAttendanceRow = async (recordId, updates) => {
        try {
          const res = await authFetch(`/api/attendance/sections/${recordId}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to update section attendance.", "error");
            return false;
          }
          setSectionRecords((prev) => prev.map((r) => (r.id === recordId ? data.record : r)));
          fetchDirectoryStudents();
          fetchAllData();
          addToast(`Updated attendance for ${data.record.student_name}`, "success");
          return true;
        } catch {
          addToast("Network error updating section attendance.", "error");
          return false;
        }
      };

      // -------------------------------------------------------------
      // Course Actions & Enrollments
      // -------------------------------------------------------------
      const enrollCourse = async (courseId) => {
        setIsSaving(true);
        try {
          const res = await authFetch(`/api/courses/${courseId}/enroll`, {
            method: "POST",
            body: JSON.stringify({})
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to enroll in course.", "error");
            return false;
          }
          setEnrolledCourseIds((prev) => Array.from(new Set([...prev, courseId])));
          setCourses((prev) =>
            prev.map((c) => (c.id === courseId ? { ...c, enrolled: (c.enrolled || 0) + 1 } : c))
          );
          addToast(data.message || "Enrolled in course module successfully!", "success");
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
          return true;
        } catch {
          addToast("Network error enrolling in course.", "error");
          return false;
        } finally {
          setIsSaving(false);
        }
      };

      const unenrollCourse = async (courseId) => {
        setIsSaving(true);
        try {
          const res = await authFetch(`/api/courses/${courseId}/enroll`, {
            method: "DELETE",
            body: JSON.stringify({})
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to drop course.", "error");
            return false;
          }
          setEnrolledCourseIds((prev) => prev.filter((id) => id !== courseId));
          setCourses((prev) =>
            prev.map((c) => (c.id === courseId ? { ...c, enrolled: Math.max(0, (c.enrolled || 1) - 1) } : c))
          );
          addToast(data.message || "Dropped course module.", "info");
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
          return true;
        } catch {
          addToast("Network error dropping course.", "error");
          return false;
        } finally {
          setIsSaving(false);
        }
      };

      const addCourse = async (courseData) => {
        setIsSaving(true);
        try {
          const res = await authFetch("/api/courses", {
            method: "POST",
            body: JSON.stringify(courseData)
          });

          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to add academic course.", "error");
            return false;
          }

          setCourses((prev) => [...prev, data.course]);
          addToast(`Course ${data.course.code} added to syllabus.`, "success");
          closeStudentModal();
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
          return true;
        } catch {
          addToast("Network error creating course module.", "error");
          return false;
        } finally {
          setIsSaving(false);
        }
      };

      const deleteCourse = async (courseId) => {
        try {
          const res = await authFetch(`/api/courses/${courseId}`, { method: "DELETE" });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to delete course.", "error");
            return false;
          }

          setCourses((prev) => prev.filter((c) => c.id !== courseId));
          addToast(data.message || "Course removed from curriculum.", "info");
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
          return true;
        } catch {
          addToast("Network error deleting course.", "error");
          return false;
        }
      };

      // -------------------------------------------------------------
      // Notices / Bulletins Actions
      // -------------------------------------------------------------
      const addNotice = async (noticeData) => {
        setIsSaving(true);
        try {
          const res = await authFetch("/api/notices", {
            method: "POST",
            body: JSON.stringify(noticeData)
          });

          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to publish notice.", "error");
            return false;
          }

          setNotices((prev) => [data.notice, ...prev]);
          addToast("Campus Bulletin dispatch published.", "success");
          closeStudentModal();
          authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
          return true;
        } catch {
          addToast("Network error publishing bulletin.", "error");
          return false;
        } finally {
          setIsSaving(false);
        }
      };

      const deleteNotice = async (noticeId) => {
        try {
          const res = await authFetch(`/api/notices/${noticeId}`, { method: "DELETE" });
          if (res.ok) {
            setNotices((prev) => prev.filter((n) => n.id !== noticeId));
            addToast("Bulletin dispatch archived.", "info");
            authFetch("/api/stats").then(r => r.json()).then(s => setStats(s)).catch(() => { });
            return true;
          }
          return false;
        } catch {
          return false;
        }
      };

      // -------------------------------------------------------------
      // Finance & Invoices Actions
      // -------------------------------------------------------------
      const addInvoice = async (invoiceData) => {
        setIsSaving(true);
        try {
          const res = await authFetch("/api/invoices", {
            method: "POST",
            body: JSON.stringify(invoiceData)
          });

          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to generate invoice.", "error");
            return false;
          }

          setInvoices((prev) => [data.invoice, ...prev]);
          addToast(`Invoice ${data.invoice.id} billed to ${data.invoice.student_name}.`, "success");
          closeStudentModal();
          fetchAllData();
          return true;
        } catch {
          addToast("Network error creating invoice.", "error");
          return false;
        } finally {
          setIsSaving(false);
        }
      };

      const toggleInvoiceStatus = async (invId) => {
        try {
          const res = await authFetch(`/api/invoices/${invId}/toggle`, { method: "PATCH" });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to update invoice status.", "error");
            return;
          }

          setInvoices((prev) =>
            prev.map((inv) =>
              inv.id === invId ? { ...inv, status: data.status, paid_date: data.paidDate } : inv
            )
          );

          addToast(`Invoice ${invId} marked as ${data.status}.`, "success");
          fetchAllData();
        } catch {
          addToast("Network error updating invoice ledger.", "error");
        }
      };

      const deleteInvoice = async (invId) => {
        try {
          const res = await authFetch(`/api/invoices/${invId}`, { method: "DELETE" });
          if (res.ok) {
            setInvoices((prev) => prev.filter((i) => i.id !== invId));
            addToast("Invoice record deleted.", "info");
            fetchAllData();
            return true;
          }
          return false;
        } catch {
          return false;
        }
      };

      // Settle invoice via bursary gateway
      const payInvoice = async (invoiceId, paymentData = {}) => {
        try {
          const res = await authFetch(`/api/invoices/${invoiceId}/pay`, {
            method: "POST",
            body: JSON.stringify(paymentData)
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Payment authorization failed.", "error");
            return { success: false, error: data.error };
          }
          addToast("Bursary invoice settled successfully.", "success");
          fetchAllData();
          return { success: true, receipt: data.receipt, invoice: data.invoice };
        } catch (err) {
          addToast("Network error settling payment.", "error");
          return { success: false, error: err.message };
        }
      };

      // -------------------------------------------------------------
      // Official Document Generation (PDF Transcripts & Receipts)
      // -------------------------------------------------------------
      const downloadTranscriptPdf = async (studentId) => {
        try {
          const targetId = studentId || currentScholar?.id || students[0]?.id;
          if (!targetId) {
            addToast("No scholar selected for transcript generation.", "error");
            return;
          }
          const res = await authFetch(`/api/students/${targetId}/transcript`);
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to compile academic transcript.", "error");
            return;
          }
          await generateTranscriptPdf(data.transcript);
          addToast(`Official transcript for ${data.transcript.scholar?.name} downloaded.`, "success");
        } catch {
          addToast("Failed to render PDF transcript.", "error");
        }
      };

      const downloadInvoicePdf = async (invoice, student = null) => {
        try {
          const targetStudent = student || students.find((s) => s.id === invoice.student_id || s.id === invoice.studentId) || currentScholar;
          await generateInvoicePdf(invoice, targetStudent);
          addToast(`Bursary receipt for invoice ${invoice.id} downloaded.`, "success");
        } catch {
          addToast("Failed to render receipt PDF.", "error");
        }
      };

      // -------------------------------------------------------------
      // Attendance Warnings Dispatch
      // -------------------------------------------------------------
      const dispatchAttendanceWarning = async (studentId, threshold = 75) => {
        try {
          const res = await authFetch("/api/attendance/warnings/dispatch", {
            method: "POST",
            body: JSON.stringify({ studentId, threshold })
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to dispatch warning notice.", "error");
            return false;
          }
          addToast(data.message || "Official attendance warning notice dispatched.", "success");
          return true;
        } catch {
          addToast("Network error dispatching attendance warning.", "error");
          return false;
        }
      };

      // -------------------------------------------------------------
      // Faculty/Admin Course Roster Management
      // -------------------------------------------------------------
      const fetchCourseRoster = async (courseId) => {
        try {
          const res = await authFetch(`/api/courses/${courseId}/roster`);
          if (res.ok) {
            const data = await res.json();
            return data.students || [];
          }
          return [];
        } catch {
          return [];
        }
      };

      const enrollStudentInCourse = async (courseId, studentId) => {
        try {
          const res = await authFetch(`/api/courses/${courseId}/roster`, {
            method: "POST",
            body: JSON.stringify({ studentId })
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to enroll student in course.", "error");
            return false;
          }
          addToast(data.message || "Scholar enrolled in course section.", "success");
          fetchAllData();
          return true;
        } catch {
          addToast("Network error enrolling scholar.", "error");
          return false;
        }
      };

      const dropStudentFromCourse = async (courseId, studentId) => {
        try {
          const res = await authFetch(`/api/courses/${courseId}/roster/${studentId}`, {
            method: "DELETE"
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to remove scholar from section.", "error");
            return false;
          }
          addToast(data.message || "Scholar dropped from section.", "info");
          fetchAllData();
          return true;
        } catch {
          addToast("Network error dropping scholar.", "error");
          return false;
        }
      };

      const updateSystemSettings = async (updates) => {
        try {
          const res = await authFetch("/api/settings", {
            method: "PUT",
            body: JSON.stringify(updates)
          });
          const data = await res.json();
          if (!res.ok) {
            addToast(data.error || "Failed to save institutional settings.", "error");
            return false;
          }
          setSystemSettings(data.settings);
          addToast("Institutional governance settings updated.", "success");
          return true;
        } catch {
          addToast("Network error saving settings.", "error");
          return false;
        }
      };

      // Modal Control
      const openStudentModal = (mode, student = null) => {
        if (isStudent && (mode === "create" || mode === "edit" || mode === "add_grade" || mode === "add_course" || mode === "add_notice" || mode === "add_invoice")) {
          addToast("Action Restricted: Feature reserved for Faculty and Administrators", "error");
          return;
        }
        if (isTeacher && (mode === "create" || mode === "edit" || mode === "add_course" || mode === "add_invoice")) {
          addToast("Action Restricted: Institutional Administrative Clearance Required", "error");
          return;
        }
        setModalMode(mode);
        setActiveStudent(student);
        setModalOpen(true);
      };

      const closeStudentModal = () => {
        setModalOpen(false);
        setActiveStudent(null);
      };

      // -------------------------------------------------------------
      // Filtered, Sorted, and Paginated Students for Directory
      // -------------------------------------------------------------
      // Server-side paginated students (direct indexed SQL slice)
      const paginatedStudents = (hasDirectoryLoaded || isDirectoryLoading)
        ? serverStudents
        : students.slice((currentPage - 1) * pageSize, currentPage * pageSize);

      const totalPages = Math.max(1, hasDirectoryLoaded ? serverTotalPages : Math.ceil(students.length / pageSize));
      const totalStudentsCount = hasDirectoryLoaded ? serverTotal : students.length;

      // High-performance array compatibility object for directory telemetry
      const filteredStudents = Object.assign([...paginatedStudents], { length: totalStudentsCount });

      return (
        <StudentContext.Provider
          value={{
            // Auth
            currentUser,
            updateUserAvatar,
            authToken,
            isAuthenticated,
            login,
            register,
            requestPasswordReset,
            confirmPasswordReset,
            changePassword,
            logout,
            // Live Data
            students,
            filteredStudents,
            totalStudentsCount,
            paginatedStudents,
            totalPages,
            currentPage,
            setCurrentPage,
            pageSize,
            setPageSize,
            isDirectoryLoading,
            fetchDirectoryStudents,
            ensureFullRoster,
            isRosterLoading,
            courses,
            enrolledCourseIds,
            notices,
            invoices,
            attendanceRecords,
            myAttendanceData,
            sectionSheets,
            sectionRecords,
            stats,
            // State
            isLoading,
            isSaving,
            error,
            fetchAllData,
            // Theme
            theme,
            isLight,
            setTheme,
            toggleTheme,
            // Toasts
            toasts,
            addToast,
            removeToast,
            // Role Permissions
            userRole,
            isAdmin,
            isTeacher,
            isStudent,
            currentScholar,
            // View & Navigation
            activeView,
            setActiveView,
            intendedView,
            showIntro,
            setShowIntro,
            replayIntro,
            // Filters & Search
            searchQuery,
            setSearchQuery,
            selectedDepartment,
            setSelectedDepartment,
            selectedSection,
            setSelectedSection,
            selectedSemester,
            setSelectedSemester,
            selectedYear,
            setSelectedYear,
            selectedStatus,
            setSelectedStatus,
            sortBy,
            setSortBy,
            sortOrder,
            setSortOrder,
            selectedDate,
            setSelectedDate,
            // Modal
            modalOpen,
            modalMode,
            activeStudent,
            openStudentModal,
            closeStudentModal,
            profileModalOpen,
            setProfileModalOpen,
            confirmDialog,
            isConfirmLoading,
            requestConfirm,
            closeConfirm,
            handleConfirmAction,
            // Operations
            addStudent,
            updateStudent,
            deleteStudent,
            importStudentsFromCSV,
            exportStudentsToCSV,
            addGrade,
            updateGrade,
            deleteGrade,
            markAttendance,
            markAllPresent,
            updateSectionAttendanceRow,
            addCourse,
            deleteCourse,
            enrollCourse,
            unenrollCourse,
            addNotice,
            deleteNotice,
            addInvoice,
            toggleInvoiceStatus,
            deleteInvoice,
            payInvoice,
            downloadTranscriptPdf,
            downloadInvoicePdf,
            dispatchAttendanceWarning,
            fetchCourseRoster,
            enrollStudentInCourse,
            dropStudentFromCourse,
            systemSettings,
            updateSystemSettings,
            // Derived KPIs from live stats
            totalStudents: stats.totalStudents || 0,
            avgGpa: stats.avgGpa || "0.00",
            avgAttendance: stats.avgAttendance || 0,
            totalCourses: stats.totalCourses || 0,
            atRiskCount: stats.atRiskCount || 0,
            totalBilled: stats.totalBilled || 0,
            totalCollected: stats.totalCollected || 0,
            paidTuitionPercent: stats.paidTuitionPercent || 0,
            gpaBuckets: stats.gpaBuckets || [],
            honorStudents: stats.honorStudents || [],
            recentNotices: stats.recentNotices || []
          }}
        >
          {children}
        </StudentContext.Provider>
      );
    };
