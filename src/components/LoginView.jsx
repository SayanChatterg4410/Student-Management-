import React, { useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import { Mail, Lock, User, GraduationCap, ArrowRight, ArrowLeft, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, KeyRound, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export const LoginView = ({ onBack }) => {
  const { login, register, requestPasswordReset, confirmPasswordReset, isLight, toggleTheme } = useStudentSystem();
  const [tab, setTab] = useState("signin"); // 'signin' | 'register' | 'forgot'

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register states
  const [name, setName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [role, setRole] = useState("Scholar");
  const [facultyCode, setFacultyCode] = useState("");
  const [loginPortalHint, setLoginPortalHint] = useState("Scholar"); // 'Scholar' | 'Faculty' | 'Admin'

  // Forgot/Reset Password states
  const [resetEmail, setResetEmail] = useState("");
  const [resetStep, setResetStep] = useState("request"); // 'request' | 'verify'
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [devResetHint, setDevResetHint] = useState("");

  // Feedback states
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await login(email.trim(), password, rememberMe);
      setLoading(false);
      if (!res.success) {
        setErrorMsg(res.error || "Invalid institutional credentials.");
      }
    } catch {
      setLoading(false);
      setErrorMsg("Unable to reach authentication services. Please verify your connection.");
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setDevResetHint("");
    if (!resetEmail.trim()) {
      setErrorMsg("Please enter your registered institutional email.");
      return;
    }
    setLoading(true);
    const res = await requestPasswordReset(resetEmail.trim());
    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.error || "Unable to initiate password reset.");
      return;
    }
    setResetStep("verify");
    setSuccessMsg(res.message || "Verification code dispatched. Check your inbox.");
    if (res.devResetCode) {
      setDevResetHint(res.devResetCode);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!resetCode.trim() || newPassword.length < 6) {
      setErrorMsg("Enter the verification code and a new password (min 6 characters).");
      return;
    }
    setLoading(true);
    const res = await confirmPasswordReset(resetEmail.trim(), resetCode.trim(), newPassword);
    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.error || "Invalid or expired verification code.");
      return;
    }
    setEmail(resetEmail.trim());
    setPassword("");
    setResetCode("");
    setNewPassword("");
    setDevResetHint("");
    setResetStep("request");
    setTab("signin");
    setSuccessMsg("Password updated. Sign in with your new password.");
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim() || !regEmail.trim() || !regPassword.trim()) {
      setErrorMsg("Please complete all required verification fields.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg("Security password must contain at least 6 characters.");
      return;
    }

    if (role === "Faculty" && !facultyCode.trim()) {
      setErrorMsg("Faculty Authorization Code is required to register a Teacher / Faculty account.");
      return;
    }

    setLoading(true);
    try {
      const res = await register(name.trim(), regEmail.trim(), regPassword, role, facultyCode.trim());
      setLoading(false);
      if (!res.success) {
        setErrorMsg(res.error || "Account registration could not be completed.");
      }
    } catch {
      setLoading(false);
      setErrorMsg("Unable to complete registration. Please try again.");
    }
  };

  const inputSurfaceClass = isLight
    ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 shadow-xs"
    : "bg-[#040914] border-white/15 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25";

  return (
    <div
      className={`relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden select-none transition-colors duration-300 ${
        isLight ? "bg-[#eef4fc] text-slate-900" : "bg-black text-slate-100"
      }`}
    >
      {/* Background Artwork */}
      <picture
        className={`pointer-events-none absolute inset-0 z-0 transition-all duration-500 ${
          isLight ? "opacity-30 brightness-125 contrast-90 saturate-90" : "opacity-45"
        }`}
      >
        <source srcSet="/hero-bg.avif" type="image/avif" />
        <source srcSet="/hero-bg.webp" type="image/webp" />
        <img
          src="/hero-bg.jpg"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>
      <div
        className={`pointer-events-none absolute inset-0 z-0 ${
          isLight
            ? "bg-gradient-to-b from-[#eef4fc]/90 via-[#f4f8ff]/82 to-[#eef4fc]/95"
            : "bg-gradient-to-b from-[#000000]/88 via-[#02050b]/84 to-[#000000]/95"
        }`}
      />

      {/* Ambient Accent Lighting */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className={`absolute top-1/4 -left-32 w-[520px] h-[520px] rounded-full blur-[140px] ${isLight ? "bg-sky-300/25" : "bg-blue-500/10"}`} />
        <div className={`absolute -bottom-32 right-10 w-[480px] h-[480px] rounded-full blur-[150px] ${isLight ? "bg-amber-200/25" : "bg-amber-400/10"}`} />
      </div>

      {/* Top Theme Toggle */}
      <div className="fixed top-5 right-5 sm:top-7 sm:right-8 z-30">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95 ${FOCUS_RING} ${
            isLight
              ? "bg-white/90 hover:bg-white border-slate-900/10 text-slate-700 shadow-sm"
              : "bg-white/[0.08] hover:bg-white/[0.15] border-white/15 text-slate-200"
          }`}
        >
          {isLight ? (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              <span className="font-mono text-[11px]">Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono text-[11px]">Light</span>
            </>
          )}
        </button>
      </div>

      {/* Main Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[440px]"
      >
        <div
          className={`relative rounded-[28px] border backdrop-blur-2xl p-7 sm:p-9 transition-colors duration-300 ${
            isLight
              ? "bg-white/92 border-slate-200/90 shadow-[0_24px_70px_rgba(15,23,42,0.10)]"
              : "bg-[#060b16]/90 border-white/[0.12] shadow-[0_28px_90px_rgba(0,0,0,0.85)]"
          }`}
        >
          {/* Subtle Top Accent Line */}
          <div
            className={`absolute top-0 left-12 right-12 h-px bg-gradient-to-r from-transparent to-transparent pointer-events-none ${
              isLight ? "via-blue-500/30" : "via-white/25"
            }`}
          />

        {/* Brand Crest Header */}
        <div className="text-center mb-7">
          <div
            className={`inline-flex items-center justify-center h-11 w-11 rounded-2xl border shadow-sm mb-3 ${
              isLight
                ? "border-slate-900/10 bg-slate-900 text-white"
                : "border-white/15 bg-white text-slate-950"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3L4 20h3.2l1.6-3.6h6.4L16.8 20H20L12 3z" />
              <path d="M9.8 13.4L12 8.2l2.2 5.2" />
            </svg>
          </div>
          <h1 className={`text-2xl tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
            <span className="font-bold">Aura</span>
            <span className="font-normal opacity-80">Academy</span>
          </h1>
          <p className={`text-[11px] font-medium mt-1 tracking-[0.14em] uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            Academic Portal
          </p>
        </div>

        {/* Segmented Tab Pill Controller */}
        <div
          className={`grid grid-cols-2 p-1 border rounded-2xl mb-6 relative ${
            isLight ? "bg-slate-100 border-slate-200" : "bg-[#030711] border-white/10"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${FOCUS_RING} ${
              tab === "signin"
                ? "bg-blue-600 text-white shadow-sm"
                : isLight
                ? "text-slate-600 hover:text-slate-900"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${FOCUS_RING} ${
              tab === "register"
                ? "bg-blue-600 text-white shadow-sm"
                : isLight
                ? "text-slate-600 hover:text-slate-900"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error & Success Feedback Banners */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className={`mb-5 p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                isLight
                  ? "bg-rose-50 border-rose-200 text-rose-700"
                  : "bg-rose-500/15 border-rose-500/30 text-rose-300"
              }`}
            >
              <AlertCircle className={`h-4 w-4 flex-shrink-0 mt-0.5 ${isLight ? "text-rose-600" : "text-rose-400"}`} />
              <span className="leading-relaxed">{errorMsg}</span>
            </motion.div>
          )}
          {successMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className={`mb-5 p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                isLight
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
              }`}
            >
              <CheckCircle2 className={`h-4 w-4 flex-shrink-0 mt-0.5 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
              <span className="leading-relaxed">{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab 1: SIGN IN */}
        {tab === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Portal Access Selector (Scholar / Teacher / Admin) */}
            <div className="space-y-1.5 text-left">
              <label className={`text-[11px] font-medium uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Portal Role
              </label>
              <div
                className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-[#030711] border-white/10"
                }`}
              >
                {[
                  { id: "Scholar", label: "Scholar" },
                  { id: "Faculty", label: "Teacher" },
                  { id: "Admin", label: "Admin" }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLoginPortalHint(opt.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${FOCUS_RING} ${
                      loginPortalHint === opt.id
                        ? opt.id === "Faculty"
                          ? isLight
                            ? "bg-amber-50 text-amber-700 border border-amber-300 shadow-xs"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : opt.id === "Admin"
                          ? isLight
                            ? "bg-purple-50 text-purple-700 border border-purple-300 shadow-xs"
                            : "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                          : isLight
                          ? "bg-white text-blue-700 border border-blue-200 shadow-xs"
                          : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                        : isLight
                        ? "text-slate-600 hover:text-slate-900 border border-transparent"
                        : "text-slate-400 hover:text-white border border-transparent"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Institutional Email</label>
              <div className="relative group">
                <Mail className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@aura.edu"
                  className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email.trim());
                    setResetStep("request");
                    setErrorMsg("");
                    setSuccessMsg("");
                    setDevResetHint("");
                    setTab("forgot");
                  }}
                  className={`text-[11px] transition cursor-pointer ${isLight ? "text-slate-500 hover:text-blue-600" : "text-slate-400 hover:text-blue-400"}`}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative group">
                <Lock className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full border rounded-xl pl-10 pr-10 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute right-3.5 top-3.5 transition cursor-pointer ${isLight ? "text-slate-400 hover:text-slate-700" : "text-slate-500 hover:text-white"}`}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between py-0.5">
              <label className={`flex items-center gap-2 text-xs cursor-pointer select-none ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className={`rounded text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer h-3.5 w-3.5 ${
                    isLight ? "bg-white border-slate-300" : "bg-black border-white/20"
                  }`}
                />
                <span>Keep me signed in</span>
              </label>
            </div>

            {/* Primary CTA Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_10px_28px_rgba(37,99,235,0.32)] transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:opacity-50 mt-2 ${FOCUS_RING}`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>
                    {loginPortalHint === "Faculty"
                      ? "Sign In as Teacher"
                      : loginPortalHint === "Admin"
                      ? "Sign In as Admin"
                      : "Sign In to Student Portal"}
                  </span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                </>
              )}
            </button>

            {/* Institutional Access Footnote */}
            <div className={`mt-5 pt-4 border-t text-center text-[11px] ${isLight ? "border-slate-200 text-slate-500" : "border-white/10 text-slate-400"}`}>
              {loginPortalHint === "Faculty" ? (
                <span>
                  New instructor? Switch to{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setRole("Faculty");
                      setTab("register");
                      setErrorMsg("");
                    }}
                    className={`underline cursor-pointer ${isLight ? "text-amber-700 hover:text-amber-800" : "text-amber-300 hover:text-amber-200"}`}
                  >
                    Create Account → Teacher / Faculty
                  </button>{" "}
                  with your faculty authorization code.
                </span>
              ) : (
                <span>Use your institutional email and password to access your portal.</span>
              )}
            </div>
          </form>
        )}

        {/* Tab 2: CREATE ACCOUNT */}
        {tab === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Full Name</label>
              <div className="relative group">
                <User className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sayan Chatterjee"
                  className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Institutional Email</label>
              <div className="relative group">
                <Mail className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@aura.edu"
                  className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Account Role</label>
              <div
                className={`grid grid-cols-2 gap-2 p-1 rounded-xl border ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-[#030711] border-white/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setRole("Scholar")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${FOCUS_RING} ${
                    role === "Scholar"
                      ? isLight
                        ? "bg-white text-blue-700 border border-blue-200 shadow-xs"
                        : "bg-blue-600/25 text-blue-300 border border-blue-500/40"
                      : isLight
                      ? "text-slate-600 hover:text-slate-900 border border-transparent"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Scholar / Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("Faculty")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${FOCUS_RING} ${
                    role === "Faculty"
                      ? isLight
                        ? "bg-amber-50 text-amber-700 border border-amber-300 shadow-xs"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                      : isLight
                      ? "text-slate-600 hover:text-slate-900 border border-transparent"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Teacher / Faculty</span>
                </button>
              </div>
              {role === "Faculty" ? (
                <div className="pt-2 space-y-1.5">
                  <label className={`text-xs font-semibold flex items-center justify-between ${isLight ? "text-amber-700" : "text-amber-300"}`}>
                    <span>Faculty Authorization Code</span>
                    <span className={`text-[10px] font-mono ${isLight ? "text-slate-500" : "text-slate-400"}`}>Issued by Admin</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={facultyCode}
                    onChange={(e) => setFacultyCode(e.target.value)}
                    placeholder="e.g. AURA-FACULTY-2026"
                    className={`w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono outline-none transition ${
                      isLight
                        ? "bg-white border-amber-300 focus:border-amber-500 text-slate-900 placeholder-slate-400"
                        : "bg-[#040914] border-amber-500/30 focus:border-amber-400 text-white placeholder-slate-500"
                    }`}
                  />
                  <p className="text-[11px] text-slate-500 font-light">
                    Teachers can register using the institutional Faculty Code or be provisioned directly under Admin Governance.
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 font-light mt-1">
                  Self-service enrollment provisions Scholar accounts. Switch to Teacher / Faculty above if you have a faculty code.
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-left">
              <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Password (min 6 characters)</label>
              <div className="relative group">
                <Lock className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_10px_28px_rgba(37,99,235,0.32)] transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:opacity-50 mt-2 ${FOCUS_RING}`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account &amp; Enter</span>
                  <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 3: FORGOT / RESET PASSWORD */}
        {tab === "forgot" && (
          <div className="space-y-4">
            {resetStep === "request" ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>Institutional Email</label>
                  <div className="relative group">
                    <Mail className={`h-4 w-4 absolute left-3.5 top-3.5 transition-colors ${isLight ? "text-slate-400 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-blue-400"}`} />
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="name@aura.edu"
                      className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition font-sans ${inputSurfaceClass}`}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_10px_28px_rgba(37,99,235,0.32)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  <span>{loading ? "Sending Code..." : "Send Verification Code"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {devResetHint && (
                  <div
                    className={`p-3 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                      isLight
                        ? "bg-amber-50 border-amber-200 text-amber-800"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-200"
                    }`}
                  >
                    <span>
                      Simulated SMTP Code:{" "}
                      <strong className={`font-mono ${isLight ? "text-amber-700" : "text-amber-300"}`}>{devResetHint}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setResetCode(devResetHint)}
                      className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                        isLight
                          ? "bg-amber-100 hover:bg-amber-200 text-amber-800"
                          : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-200"
                      }`}
                    >
                      Auto-fill
                    </button>
                  </div>
                )}
                <div className="space-y-1.5 text-left">
                  <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>6-Digit Verification Code</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className={`w-full border rounded-xl px-4 py-3 text-xs sm:text-sm font-mono tracking-widest outline-none transition ${inputSurfaceClass}`}
                  />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className={`text-xs font-semibold ${isLight ? "text-slate-700" : "text-slate-300"}`}>New Password (min 6 characters)</label>
                  <div className="relative group">
                    <Lock className={`h-4 w-4 absolute left-3.5 top-3.5 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className={`w-full border rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm outline-none transition ${inputSurfaceClass}`}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_10px_28px_rgba(37,99,235,0.32)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>{loading ? "Updating Password..." : "Reset Password & Sign In"}</span>
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => {
                setTab("signin");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`w-full text-center text-xs transition cursor-pointer ${
                isLight ? "text-slate-500 hover:text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              Back to Sign In
            </button>
          </div>
        )}

        {/* Back to Home Overview Button */}
        <div className={`mt-6 pt-4 border-t text-center ${isLight ? "border-slate-200" : "border-white/10"}`}>
          <button
            type="button"
            onClick={onBack}
            className={`text-xs transition flex items-center justify-center gap-2 mx-auto cursor-pointer group rounded-lg px-2 py-1 ${FOCUS_RING} ${
              isLight ? "text-slate-500 hover:text-slate-900" : "text-slate-400 hover:text-white"
            }`}
          >
            <ArrowLeft className={`h-3.5 w-3.5 transition-colors ${isLight ? "text-slate-400 group-hover:text-slate-900" : "text-slate-500 group-hover:text-white"}`} />
            <span>Back to Home</span>
          </button>
        </div>
        </div>
      </motion.div>
    </div>
  );
};

