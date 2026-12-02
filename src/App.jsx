import React, { Suspense, lazy } from "react";
import { StudentProvider, useStudentSystem } from "@/context/StudentContext";
import { Sidebar, SidebarBody, SidebarLink, useSidebar } from "@/components/ui/sidebar";
import { Navbar } from "@/components/Navbar";
import { HeroLanding } from "@/components/HeroLanding";
import { LandingIntro } from "@/components/LandingIntro";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { GlassConfirmModal } from "@/components/ui/GlassConfirmModal";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { getSafeAvatar } from "@/lib/avatar";

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((mod) => ({ default: mod[exportName] })));

import { AboutCreator } from "@/components/AboutCreator";
const LoginView = lazyNamed(() => import("@/components/LoginView"), "LoginView");
const DashboardView = lazyNamed(() => import("@/components/DashboardView"), "DashboardView");
const StudentsView = lazyNamed(() => import("@/components/StudentsView"), "StudentsView");
const GradebookView = lazyNamed(() => import("@/components/GradebookView"), "GradebookView");
const AttendanceView = lazyNamed(() => import("@/components/AttendanceView"), "AttendanceView");
const CoursesView = lazyNamed(() => import("@/components/CoursesView"), "CoursesView");
const FinanceView = lazyNamed(() => import("@/components/FinanceView"), "FinanceView");
const ReportsView = lazyNamed(() => import("@/components/ReportsView"), "ReportsView");
const AdminSettingsView = lazyNamed(() => import("@/components/AdminSettingsView"), "AdminSettingsView");
const StudentModal = lazyNamed(() => import("@/components/StudentModal"), "StudentModal");
const ProfileModal = lazyNamed(() => import("@/components/ProfileModal"), "ProfileModal");

const ViewFallback = ({ isLight }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <div
      className={`h-8 w-8 rounded-full border-2 border-t-transparent animate-spin ${
        isLight ? "border-blue-600" : "border-blue-400"
      }`}
    />
    <span className={`text-xs font-mono tracking-wider uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
      Loading view...
    </span>
  </div>
);
import {
  Compass,
  Code2,
  LayoutDashboard,
  Users,
  Award,
  CalendarCheck,
  BookOpen,
  CreditCard,
  BarChart3,
  Sliders,
  LogOut,
  Camera,
  KeyRound,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const SidebarFooterProfile = ({ currentUser, logout }) => {
  const { open, animate } = useSidebar();
  const isCollapsed = animate && !open;
  const { setProfileModalOpen, isLight } = useStudentSystem();
  const avatar = getSafeAvatar(currentUser?.avatar, currentUser?.name, currentUser?.role);

  // ── Collapsed sidebar state ──
  if (isCollapsed) {
    return (
      <div className={`pt-4 border-t flex flex-col items-center gap-2 ${isLight ? "border-slate-900/[0.08]" : "border-white/[0.06]"}`}>
        <button
          onClick={() => setProfileModalOpen(true)}
          className="relative group focus:outline-none cursor-pointer"
          title="Profile & Change Password"
        >
          <img
            src={avatar}
            alt={currentUser?.name || "User"}
            className={`h-8 w-8 rounded-full object-cover border group-hover:border-amber-400/50 transition-colors ${isLight ? "border-slate-900/15" : "border-white/20"}`}
          />
          <span className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="h-3 w-3 text-white" />
          </span>
          <span className={`absolute bottom-0 right-0 h-2 w-2 bg-emerald-400 border-2 rounded-full ${isLight ? "border-white" : "border-[#030813]"}`} />
        </button>

        <button
          onClick={logout}
          className={`w-full h-9 rounded-2xl border transition flex items-center justify-center cursor-pointer ${
            isLight
              ? "bg-white/60 hover:bg-rose-500/10 border-slate-900/[0.08] hover:border-rose-500/30 text-slate-600 hover:text-rose-600"
              : "bg-white/[0.03] hover:bg-rose-500/15 border-white/[0.06] hover:border-rose-500/30 text-slate-400 hover:text-rose-400"
          }`}
          title={`Sign Out (${currentUser?.name || "User"})`}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // ── Expanded sidebar state ──
  return (
    <div className={`pt-4 border-t flex flex-col gap-0 ${isLight ? "border-slate-900/[0.08]" : "border-white/[0.06]"}`}>
      <div
        className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl border transition ${
          isLight
            ? "bg-white/65 hover:bg-white/90 border-slate-900/[0.08] shadow-sm"
            : "bg-white/[0.03] hover:bg-white/[0.06] border-white/[0.06]"
        }`}
      >
        <button
          type="button"
          onClick={() => setProfileModalOpen(true)}
          className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer group"
          title="Open Profile & Change Password"
        >
          <div className="relative flex-shrink-0">
            <img
              src={avatar}
              alt={currentUser?.name || "User"}
              className={`h-9 w-9 rounded-full object-cover border group-hover:border-amber-400/60 transition-colors duration-200 ${isLight ? "border-slate-900/15" : "border-white/20"}`}
            />
            <span className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <Camera className="h-3.5 w-3.5 text-amber-300" />
            </span>
            <span className={`absolute bottom-0 right-0 h-2 w-2 bg-emerald-400 border-2 rounded-full ${isLight ? "border-white" : "border-[#030813]"}`} />
          </div>

          <div className="flex flex-col min-w-0">
            <span className={`text-xs font-semibold truncate ${isLight ? "text-slate-900" : "text-white"}`}>{currentUser?.name}</span>
            <span className={`text-[10px] font-mono truncate ${isLight ? "text-slate-500" : "text-slate-400"}`}>{currentUser?.role}</span>
          </div>
        </button>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => setProfileModalOpen(true)}
            className={`p-2 rounded-xl transition flex items-center justify-center cursor-pointer ${
              isLight
                ? "text-slate-500 hover:text-blue-600 hover:bg-blue-500/10"
                : "text-slate-400 hover:text-blue-400 hover:bg-blue-500/10"
            }`}
            title="Profile & Change Password"
          >
            <KeyRound className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={logout}
            className={`p-2 rounded-xl transition flex items-center justify-center cursor-pointer ${
              isLight
                ? "text-slate-500 hover:text-rose-600 hover:bg-rose-500/10"
                : "text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
            }`}
            title="Sign Out of Portal"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Main app shell ─────────────────────────────────────────────────────────────
const MainContent = () => {
  const {
    activeView,
    setActiveView,
    totalStudents,
    showIntro,
    setShowIntro,
    currentUser,
    logout,
    toasts,
    removeToast,
    confirmDialog,
    isConfirmLoading,
    closeConfirm,
    handleConfirmAction,
    isTeacher,
    isStudent,
    isLight,
  } = useStudentSystem();

  const links = isStudent
    ? [
        { id: "landing",   label: "Landing Hero",       icon: <Compass       className="h-5 w-5 text-amber-400" /> },
        { id: "dashboard", label: "My Overview",         icon: <LayoutDashboard className="h-5 w-5" /> },
        { id: "gradebook", label: "My Transcript",       icon: <Award         className="h-5 w-5" /> },
        { id: "attendance",label: "My Attendance",       icon: <CalendarCheck className="h-5 w-5" /> },
        { id: "courses",   label: "Courses & Syllabi",   icon: <BookOpen      className="h-5 w-5" /> },
        { id: "finance",   label: "Bursary Clearance",   icon: <CreditCard    className="h-5 w-5" /> },
        { id: "creator",   label: "About Creator",       icon: <Code2         className="h-5 w-5 text-blue-400" /> },
      ]
    : isTeacher
    ? [
        { id: "landing",   label: "Landing Hero",        icon: <Compass       className="h-5 w-5 text-amber-400" /> },
        { id: "dashboard", label: "Dashboard",           icon: <LayoutDashboard className="h-5 w-5" /> },
        { id: "students",  label: "Class Roster",        icon: <Users         className="h-5 w-5" />, badge: `${totalStudents}` },
        { id: "gradebook", label: "Gradebook",           icon: <Award         className="h-5 w-5" /> },
        { id: "attendance",label: "Roll Call",           icon: <CalendarCheck className="h-5 w-5" /> },
        { id: "courses",   label: "Courses & Syllabi",   icon: <BookOpen      className="h-5 w-5" /> },
        { id: "reports",   label: "Telemetry & Reports", icon: <BarChart3     className="h-5 w-5 text-indigo-400" /> },
        { id: "creator",   label: "About Creator",       icon: <Code2         className="h-5 w-5 text-blue-400" /> },
      ]
    : [
        { id: "landing",   label: "Landing Hero",        icon: <Compass       className="h-5 w-5 text-amber-400" /> },
        { id: "dashboard", label: "Dashboard",           icon: <LayoutDashboard className="h-5 w-5" /> },
        { id: "students",  label: "Students",            icon: <Users         className="h-5 w-5" />, badge: `${totalStudents}` },
        { id: "gradebook", label: "Gradebook",           icon: <Award         className="h-5 w-5" /> },
        { id: "attendance",label: "Attendance",          icon: <CalendarCheck className="h-5 w-5" /> },
        { id: "courses",   label: "Courses",             icon: <BookOpen      className="h-5 w-5" /> },
        { id: "finance",   label: "Financials",          icon: <CreditCard    className="h-5 w-5" /> },
        { id: "reports",   label: "Telemetry & Reports", icon: <BarChart3     className="h-5 w-5 text-indigo-400" /> },
        { id: "settings",  label: "Admin Governance",    icon: <Sliders       className="h-5 w-5 text-amber-400" /> },
        { id: "creator",   label: "About Creator",       icon: <Code2         className="h-5 w-5 text-blue-400" /> },
      ];

  return (
    <div
      className={`w-full min-h-screen overflow-x-hidden transition-colors duration-300 ${
        isLight
          ? "bg-[#edf3fb] text-slate-900 selection:bg-blue-500/20 selection:text-blue-900"
          : "bg-black text-slate-100 selection:bg-amber-500/30 selection:text-amber-200"
      }`}
    >
      <AnimatePresence mode="wait">
        {/* 1. Hero landing */}
        {activeView === "landing" && (
          <motion.div
            key="landing-page-hero"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            className={`w-full min-h-screen transition-colors duration-300 ${
              isLight ? "bg-[#eef4fc]" : "cosmic-dark-surface bg-black"
            }`}
          >
            <HeroLanding
              onEnterPortal={() => setActiveView("dashboard")}
              onExploreStudents={() => setActiveView("students")}
            />
          </motion.div>
        )}

        {/* 2. Login */}
        {activeView === "login" && (
          <motion.div
            key="login-section"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            className={`w-full min-h-screen transition-colors duration-300 ${
              isLight ? "bg-[#eef4fc]" : "cosmic-dark-surface bg-black"
            }`}
          >
            <Suspense fallback={<ViewFallback isLight={isLight} />}>
              <LoginView onBack={() => setActiveView("landing")} />
            </Suspense>
          </motion.div>
        )}

        {/* 3. About Creator */}
        {activeView === "creator" && (
          <motion.div
            key="about-creator-section"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            className={`w-full min-h-screen transition-colors duration-300 ${
              isLight ? "bg-[#eef4fc]" : "cosmic-dark-surface bg-black"
            }`}
          >
            <AboutCreator
              onBack={() => setActiveView("landing")}
              onEnterPortal={() => setActiveView("dashboard")}
            />
          </motion.div>
        )}

        {/* 4. Portal (requires auth) */}
        {activeView !== "landing" && activeView !== "creator" && activeView !== "login" && (
          !currentUser ? (
            <motion.div
              key="auth-required-login"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`w-full min-h-screen transition-colors duration-300 ${
                isLight ? "bg-[#eef4fc]" : "cosmic-dark-surface bg-black"
              }`}
            >
              <Suspense fallback={<ViewFallback isLight={isLight} />}>
                <LoginView onBack={() => setActiveView("landing")} />
              </Suspense>
            </motion.div>
          ) : (
            <motion.div
              key="portal-main"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className={`aura-portal-theme flex flex-col md:flex-row w-full min-h-screen md:h-screen md:overflow-hidden relative transition-colors duration-500 ${
                isLight ? "bg-[#eef4fc]" : "bg-[#02050c]"
              }`}
            >
              {/* Dynamic Atmospheric Background (Adapts seamlessly between Light & Dark) */}
              <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                <picture>
                  <source srcSet="/hero-bg.avif" type="image/avif" />
                  <source srcSet="/hero-bg.webp" type="image/webp" />
                  <img
                    src="/hero-bg.jpg"
                    alt="Cosmic background"
                    decoding="async"
                    className={`h-full w-full object-cover scale-105 transition-all duration-700 ${
                      isLight
                        ? "opacity-[0.14] brightness-150 contrast-75 saturate-75"
                        : "opacity-50"
                    }`}
                  />
                </picture>
                {isLight ? (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-br from-[#eef4fd]/85 via-[#f7fafe]/80 to-[#e9effa]/90" />
                    <div className="absolute inset-0 bg-gradient-to-r from-white/55 via-transparent to-sky-50/45" />
                    <div className="absolute -top-24 -left-24 w-[620px] h-[620px] rounded-full bg-sky-300/30 blur-[150px]" />
                    <div className="absolute top-1/3 right-0 w-[560px] h-[560px] rounded-full bg-indigo-300/20 blur-[160px]" />
                    <div className="absolute -bottom-32 left-1/3 w-[600px] h-[600px] rounded-full bg-amber-200/30 blur-[160px]" />
                  </>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-[#02050c]/60 to-[#000000]/90" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#010308]/90 via-transparent to-[#010308]/85" />
                    <div className="absolute top-1/4 -left-40 w-[650px] h-[650px] rounded-full bg-electric-blue/[0.07] blur-[160px]" />
                    <div className="absolute bottom-1/4 right-10 w-[650px] h-[650px] rounded-full bg-academic-gold/[0.05] blur-[170px]" />
                  </>
                )}
              </div>

              {/* Sidebar */}
              <Sidebar>
                <SidebarBody
                  className={`justify-between gap-6 backdrop-blur-2xl border-r transition-colors duration-300 ${
                    isLight
                      ? "bg-white/65 border-slate-900/[0.08]"
                      : "bg-[#020409]/75 border-white/[0.07]"
                  }`}
                >
                  <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                    {/* Brand */}
                    <div
                      onClick={() => setActiveView("landing")}
                      className="flex items-center gap-3 px-2 py-4 mb-6 cursor-pointer hover:opacity-90 transition group"
                    >
                      <div
                        className={`relative flex h-8 w-8 items-center justify-center rounded-xl border flex-shrink-0 transition ${
                          isLight
                            ? "border-slate-900/10 bg-slate-900 shadow-sm"
                            : "border-white/15 bg-white shadow-md"
                        }`}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
                          fill="none"
                          stroke={isLight ? "#ffffff" : "#020617"}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 3L4 20h3.2l1.6-3.6h6.4L16.8 20H20L12 3z" />
                          <path d="M9.8 13.4L12 8.2l2.2 5.2" />
                        </svg>
                      </div>
                      <div className="flex flex-col leading-none truncate">
                        <span
                          className={`text-[15px] tracking-tight truncate ${
                            isLight ? "text-slate-900" : "text-white"
                          }`}
                        >
                          <span className="font-bold">Aura</span>
                          <span className="font-normal opacity-80">Academy</span>
                        </span>
                        <span className={`mt-1 text-[9px] font-medium tracking-[0.14em] uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                          Academic Portal
                        </span>
                      </div>
                    </div>

                    {/* Nav links */}
                    <div className="flex flex-col gap-1">
                      {links.map((link) => (
                        <SidebarLink
                          key={link.id}
                          link={link}
                          isActive={activeView === link.id}
                          onClick={() => setActiveView(link.id)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Profile footer */}
                  <SidebarFooterProfile currentUser={currentUser} logout={logout} />
                </SidebarBody>
              </Sidebar>

              {/* Main content */}
              <div className="flex-1 flex flex-col min-w-0 md:h-screen md:overflow-y-auto relative z-10">
                <Navbar />
                <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto relative z-10">
                  <ErrorBoundary onReset={() => setActiveView("dashboard")}>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeView}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.25 }}
                      >
                        <Suspense fallback={<ViewFallback isLight={isLight} />}>
                          {activeView === "dashboard"  && <DashboardView />}
                          {activeView === "students"   && <StudentsView />}
                          {activeView === "gradebook"  && <GradebookView />}
                          {activeView === "attendance" && <AttendanceView />}
                          {activeView === "courses"    && <CoursesView />}
                          {activeView === "finance"    && <FinanceView />}
                          {activeView === "reports"    && <ReportsView />}
                          {activeView === "settings"   && <AdminSettingsView />}
                        </Suspense>
                      </motion.div>
                    </AnimatePresence>
                  </ErrorBoundary>
                </main>
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* Intro splash */}
      <LandingIntro isVisible={showIntro} isLight={isLight} onEnter={() => setShowIntro(false)} />

      {/* Portal Modals & Toasts (inherit active Light/Dark frosted glass styling) */}
      <div className="aura-portal-theme">
        <Suspense fallback={null}>
          <StudentModal />
          <ProfileModal />
        </Suspense>
        <GlassConfirmModal
          isOpen={!!confirmDialog}
          title={confirmDialog?.title}
          message={confirmDialog?.message}
          detail={confirmDialog?.detail}
          badge={confirmDialog?.badge}
          confirmLabel={confirmDialog?.confirmLabel}
          cancelLabel={confirmDialog?.cancelLabel}
          tone={confirmDialog?.tone}
          isLoading={isConfirmLoading}
          isLight={isLight}
          onConfirm={handleConfirmAction}
          onCancel={closeConfirm}
        />
        <ToastContainer toasts={toasts} onDismiss={removeToast} isLight={isLight} />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <StudentProvider>
      <MainContent />
    </StudentProvider>
  );
}
