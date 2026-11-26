import React, { useState, useRef } from "react";
import ReactDOM from "react-dom";
import { useStudentSystem } from "@/context/StudentContext";
import { Camera, Upload, Check, KeyRound, X, Shield, UserCheck, Mail, Loader2 } from "lucide-react";
import {
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";

export const DEFAULT_AVATARS = [
  {
    id: "av1",
    label: "Azure",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%231e3a5f'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%234a90d9'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%234a90d9'/%3E%3C/svg%3E",
  },
  {
    id: "av2",
    label: "Violet",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%232d1b4e'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%238b5cf6'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%238b5cf6'/%3E%3C/svg%3E",
  },
  {
    id: "av3",
    label: "Ember",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%233d1a0f'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23f97316'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%23f97316'/%3E%3C/svg%3E",
  },
  {
    id: "av4",
    label: "Jade",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%230d2e1e'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%2310b981'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%2310b981'/%3E%3C/svg%3E",
  },
  {
    id: "av5",
    label: "Rose",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%233d0e1f'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23f43f5e'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%23f43f5e'/%3E%3C/svg%3E",
  },
  {
    id: "av6",
    label: "Gold",
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%232e2000'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23f59e0b'/%3E%3Cellipse cx='50' cy='85' rx='28' ry='20' fill='%23f59e0b'/%3E%3C/svg%3E",
  },
];

export const ProfileModal = ({ isOpen: isOpenProp, onClose: onCloseProp } = {}) => {
  const {
    currentUser,
    updateUserAvatar,
    changePassword,
    profileModalOpen,
    setProfileModalOpen,
    isAdmin,
    isTeacher,
    isLight
  } = useStudentSystem();

  const isOpen = isOpenProp !== undefined ? isOpenProp : profileModalOpen;
  const onClose = onCloseProp || (() => setProfileModalOpen(false));

  const fileRef = useRef(null);
  const [activeTab, setActiveTab] = useState("avatar"); // 'avatar' | 'security'
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  useModalEscape(isOpen && !!currentUser, onClose, submitting);

  if (!isOpen || !currentUser) return null;

  const avatar = currentUser.avatar || DEFAULT_AVATARS[0].src;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      updateUserAvatar(ev.target.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrMsg("");
    if (newPassword.length < 6) {
      setErrMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrMsg("New passwords do not match.");
      return;
    }
    setSubmitting(true);
    const res = await changePassword(currentPassword, newPassword);
    setSubmitting(false);
    if (res.success) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onClose();
    } else if (res.error) {
      setErrMsg(res.error);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profile and Security"
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 backdrop-blur-md ${getModalBackdropClass(
        isLight
      )}`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-3xl border overflow-hidden backdrop-blur-2xl ${getModalSurfaceClass(
          isLight
        )}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with User Info */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={avatar}
              alt={currentUser.name}
              className="h-12 w-12 rounded-full object-cover border-2 border-white/20 flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">{currentUser.name}</div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                <Mail className="h-3 w-3 text-slate-500 flex-shrink-0" />
                <span className="truncate">{currentUser.email}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider border ${
                  isAdmin
                    ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                    : isTeacher
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                }`}
              >
                <Shield className="h-2.5 w-2.5" />
                {currentUser.role}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close profile modal"
            onClick={onClose}
            className={`${getModalCloseBtnClass(isLight)} rounded-full`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-2 p-1.5 mx-6 mt-4 rounded-2xl bg-black/40 border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveTab("avatar")}
            className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "avatar"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Profile & Avatar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("security");
              setErrMsg("");
            }}
            className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "security"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Change Password</span>
          </button>
        </div>

        <div className="p-6">
          {activeTab === "avatar" ? (
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] mb-3">
                  Default Avatars (Saved to Database)
                </div>
                <div className="grid grid-cols-6 gap-2.5">
                  {DEFAULT_AVATARS.map((av) => {
                    const active = avatar === av.src;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => updateUserAvatar(av.src)}
                        title={av.label}
                        className="relative group rounded-full focus:outline-none cursor-pointer"
                      >
                        <img
                          src={av.src}
                          alt={av.label}
                          className={`h-11 w-11 rounded-full object-cover transition-all duration-200 group-hover:scale-110 ${
                            active
                              ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-[#0b1020]"
                              : "ring-1 ring-white/10 group-hover:ring-white/30"
                          }`}
                        />
                        {active && (
                          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400">
                            <Check className="h-2.5 w-2.5 text-black" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium text-white/90 hover:text-white border border-white/[0.1] hover:border-amber-500/40 bg-white/[0.04] hover:bg-white/[0.08] transition cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-amber-400" />
                <span>Upload Custom Picture from Device</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
            </div>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              {errMsg && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                  {errMsg}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-[#02050b] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-electric-blue"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">New Password (min 6 characters)</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#02050b] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-electric-blue"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-[#02050b] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-electric-blue"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-electric-blue hover:bg-blue-600 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
                <span>{submitting ? "Updating Password..." : "Update Security Password"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return ReactDOM.createPortal(modalContent, document.body);
  }
  return modalContent;
};

