import React, { useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { CardSpotlight } from "@/components/ui/card-spotlight";
import { Sparkles, Mail, Lock, User, GraduationCap, ArrowRight, ArrowLeft, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, KeyRound } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export const LoginView = ({ onBack }) => {
  const { login, register, requestPasswordReset, confirmPasswordReset } = useStudentSystem();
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

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden select-none bg-black">
      {/* Universal Cosmic Starry Background */}
      <picture className="pointer-events-none absolute inset-0 z-0 opacity-50">
        <source srcSet="/hero-bg.avif" type="image/avif" />
        <source srcSet="/hero-bg.webp" type="image/webp" />
        <img
          src="/hero-bg.jpg"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>
      <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#000000]/90 via-[#02050b]/85 to-[#000000]/95" />

      {/* Ambient Electric Blue & Gold Lighting */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-1/4 -left-32 w-[550px] h-[550px] rounded-full bg-electric-blue/10 blur-[140px]" />
        <div className="absolute -top-32 right-1/4 w-[450px] h-[450px] rounded-full bg-electric-blue/15 blur-[150px]" />
        <div className="absolute -bottom-32 right-10 w-[500px] h-[500px] rounded-full bg-academic-gold/10 blur-[160px]" />
      </div>

      {/* Floating Luxury Monolith Card with Spotlight Background */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[440px]"
      >
        <CardSpotlight
          radius={280}
          color="rgba(4, 10, 23, 0.95)"
          className="rounded-[32px] border border-white/15 backdrop-blur-2xl p-7 sm:p-9 shadow-[0_30px_100px_rgba(0,0,0,0.95),0_0_50px_rgba(0,153,255,0.12)]"
        >
          {/* Glowing Top Edge Reflection */}
          <div className="absolute top-0 left-12 right-12 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Brand Crest Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl border border-white/20 bg-black/60 backdrop-blur-xl shadow-[0_0_20px_rgba(0,153,255,0.25)] mb-3 relative group">
            <div className="h-4 w-4 rounded-[4px] bg-gradient-to-tr from-electric-blue to-blue-300 shadow-[0_0_12px_rgba(0,153,255,0.8)]" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
            AuraAcademy
            <Sparkles className="h-4 w-4 text-electric-blue" />
          </h1>
          <p className="text-xs text-slate-400 font-normal mt-1 tracking-wide">
            Cosmic Campus Intelligence Portal
          </p>
        </div>

        {/* Segmented Tab Pill Controller */}
        <div className="grid grid-cols-2 p-1 bg-[#02050b]/80 border border-white/10 rounded-2xl mb-6 relative backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
              tab === "signin"
                ? "bg-electric-blue text-white shadow-[0_0_15px_rgba(0,153,255,0.35)]"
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
            className={`py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
              tab === "register"
                ? "bg-electric-blue text-white shadow-[0_0_15px_rgba(0,153,255,0.35)]"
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
              className="mb-5 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300"
            >
              <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </motion.div>
          )}
          {successMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mb-5 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span className="leading-relaxed">{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab 1: SIGN IN */}
        {tab === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Portal Access Selector (Scholar / Teacher / Admin) */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Portal Access
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#02050b] border border-white/10">
                {[
                  { id: "Scholar", label: "Scholar" },
                  { id: "Faculty", label: "Teacher" },
                  { id: "Admin", label: "Admin" }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLoginPortalHint(opt.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      loginPortalHint === opt.id
                        ? opt.id === "Faculty"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : opt.id === "Admin"
                          ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                          : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                        : "text-slate-400 hover:text-white border border-transparent"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold text-slate-300">Institutional Email</label>
              <div className="relative group">
                <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@aura.edu"
                  className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Security Password</label>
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
                  className="text-[11px] text-slate-400 hover:text-electric-blue transition cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative group">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-10 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-500 hover:text-white transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between py-0.5">
              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded bg-black border-white/20 text-electric-blue focus:ring-0 focus:ring-offset-0 cursor-pointer h-3.5 w-3.5"
                />
                <span>Remember this terminal</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">TLS 1.3 • AES-256</span>
            </div>

            {/* High-Contrast Luxury Primary CTA Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-electric-blue hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_0_25px_rgba(0,153,255,0.4)] hover:shadow-[0_0_35px_rgba(0,153,255,0.6)] transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:opacity-50 mt-2"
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
                      ? "Sign In to Teacher Portal"
                      : loginPortalHint === "Admin"
                      ? "Sign In to Admin Console"
                      : "Sign In to Cosmic Portal"}
                  </span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                </>
              )}
            </button>

            {/* Elegant Institutional Access Footnote */}
            <div className="mt-5 pt-4 border-t border-white/10 text-center text-[11px] text-slate-400">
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
                    className="text-amber-300 hover:text-amber-200 underline cursor-pointer"
                  >
                    Create Account → Teacher / Faculty
                  </button>{" "}
                  with your faculty authorization code.
                </span>
              ) : (
                <span>Enter your verified institutional credentials to access the terminal.</span>
              )}
            </div>
          </form>
        )}

        {/* Tab 2: CREATE ACCOUNT */}
        {tab === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold text-slate-300">Full Scholar Name</label>
              <div className="relative group">
                <User className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dean Harrison"
                  className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold text-slate-300">Institutional Email</label>
              <div className="relative group">
                <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="harrison@aura.edu"
                  className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold text-slate-300">Account Classification</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#02050b] border border-white/10">
                <button
                  type="button"
                  onClick={() => setRole("Scholar")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    role === "Scholar"
                      ? "bg-blue-600/25 text-blue-300 border border-blue-500/40"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Scholar / Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("Faculty")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    role === "Faculty"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Teacher / Faculty</span>
                </button>
              </div>
              {role === "Faculty" ? (
                <div className="pt-2 space-y-1.5">
                  <label className="text-xs font-semibold text-amber-300 flex items-center justify-between">
                    <span>Faculty Authorization Code</span>
                    <span className="text-[10px] font-mono text-slate-400">Issued by Admin</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={facultyCode}
                    onChange={(e) => setFacultyCode(e.target.value)}
                    placeholder="e.g. AURA-FACULTY-2026"
                    className="w-full bg-[#02050b] border border-amber-500/30 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 outline-none transition"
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
              <label className="text-xs font-semibold text-slate-300">Password (min 6 characters)</label>
              <div className="relative group">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-electric-blue hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_0_25px_rgba(0,153,255,0.4)] hover:shadow-[0_0_35px_rgba(0,153,255,0.6)] transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Provisioning Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account & Enter</span>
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
                  <label className="text-xs font-semibold text-slate-300">Institutional Email</label>
                  <div className="relative group">
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5 group-focus-within:text-electric-blue transition-colors" />
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="name@aura.edu"
                      className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 focus:ring-1 focus:ring-electric-blue/40 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition font-sans shadow-inner"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-electric-blue hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_0_25px_rgba(0,153,255,0.4)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  <span>{loading ? "Dispatching Code..." : "Send Verification Code"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {devResetHint && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-center justify-between gap-2">
                    <span>Simulated SMTP Code: <strong className="font-mono text-amber-300">{devResetHint}</strong></span>
                    <button
                      type="button"
                      onClick={() => setResetCode(devResetHint)}
                      className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-mono text-[10px] cursor-pointer"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-semibold text-slate-300">6-Digit Verification Code</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 rounded-xl px-4 py-3 text-xs sm:text-sm text-white font-mono tracking-widest placeholder-slate-500 outline-none transition"
                  />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-semibold text-slate-300">New Password (min 6 characters)</label>
                  <div className="relative group">
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#02050b] border border-white/15 focus:border-electric-blue/80 rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-electric-blue hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_0_25px_rgba(0,153,255,0.4)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
              className="w-full text-center text-xs text-slate-400 hover:text-white transition cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {/* Back to Home Overview Button */}
        <div className="mt-6 pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-slate-400 hover:text-white transition flex items-center justify-center gap-2 mx-auto cursor-pointer group"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-500 group-hover:text-white transition-colors" />
            <span>Return to Welcome Overview</span>
          </button>
        </div>
        </CardSpotlight>
      </motion.div>
    </div>
  );
};

