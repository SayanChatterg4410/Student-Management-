import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStudentSystem } from "@/context/StudentContext";
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Award,
  CreditCard,
  Sparkles,
  Info,
  Trash2,
  ExternalLink,
  RefreshCw
} from "lucide-react";

export const NotificationDropdown = () => {
  const { authFetch, setActiveView, isAdmin, isTeacher, isLight } = useStudentSystem();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [isScanning, setIsScanning] = useState(false);
  const dropdownRef = useRef(null);

  const handleScanAlerts = async () => {
    setIsScanning(true);
    try {
      const res = await authFetch("/api/notifications/scan", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {} finally {
      setIsScanning(false);
    }
  };

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await authFetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error("Notifications fetch error:", err);
    }
  }, [authFetch]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await authFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await authFetch("/api/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch {}
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await authFetch(`/api/notifications/${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount((c) => {
        const notif = notifications.find((n) => n.id === id);
        return notif && notif.is_read === 0 ? Math.max(0, c - 1) : c;
      });
    } catch {}
  };

  const handleNotificationClick = (notif) => {
    if (notif.is_read === 0) {
      handleMarkAsRead(notif.id);
    }
    if (notif.link) {
      setActiveView(notif.link);
      setIsOpen(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-rose-400" />;
      case "academic":
        return <Award className="h-4 w-4 text-academic-gold" />;
      case "finance":
        return <CreditCard className="h-4 w-4 text-emerald-400" />;
      case "system":
        return <Sparkles className="h-4 w-4 text-blue-400" />;
      default:
        return <Info className="h-4 w-4 text-slate-400" />;
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return n.is_read === 0;
    if (filter === "warning") return n.type === "warning";
    if (filter === "academic") return n.type === "academic";
    if (filter === "finance") return n.type === "finance";
    return true;
  });

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button with Ping Badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl border transition flex items-center justify-center cursor-pointer ${
          isLight
            ? "text-slate-600 hover:text-slate-900 bg-white/75 hover:bg-white border-slate-900/[0.09]"
            : "text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08]"
        }`}
        title="Campus Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className={`absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow-sm ring-2 ${isLight ? "ring-white" : "ring-black"}`}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl backdrop-blur-2xl border shadow-2xl z-50 overflow-hidden ${
              isLight
                ? "bg-white/95 border-slate-900/[0.1] shadow-[0_20px_50px_rgba(15,23,42,0.16)]"
                : "bg-[#090d1e]/95 border-white/[0.12]"
            }`}
          >
            {/* Header */}
            <div className="p-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {(isAdmin || isTeacher) && (
                  <button
                    type="button"
                    onClick={handleScanAlerts}
                    disabled={isScanning}
                    title="Evaluate thresholds & overdue invoices"
                    className="text-[10px] font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${isScanning ? "animate-spin" : ""}`} />
                    <span>Scan</span>
                  </button>
                )}
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[10px] font-semibold text-slate-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
                  >
                    <CheckCheck className="h-3 w-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Filter Tabs */}
            <div className="flex items-center gap-1 px-3 py-2 border-b border-white/[0.05] bg-black/30 overflow-x-auto text-[10px]">
              {[
                { id: "all", label: "All" },
                { id: "unread", label: "Unread" },
                { id: "warning", label: "Warnings" },
                { id: "academic", label: "Academic" },
                { id: "finance", label: "Finance" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-2 py-1 rounded-lg transition font-medium whitespace-nowrap ${
                    filter === tab.id
                      ? "bg-white/[0.1] text-white font-bold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Notifications Scroll List */}
            <div className="max-h-[360px] overflow-y-auto divide-y divide-white/[0.04]">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">
                  <Bell className="h-6 w-6 mx-auto mb-2 opacity-30" />
                  <span>No notifications in this folder.</span>
                </div>
              ) : (
                filtered.map((n) => {
                  const isUnread = n.is_read === 0;
                  return (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n)}
                      className={`p-3.5 transition flex items-start gap-3 cursor-pointer group ${
                        isUnread ? "bg-white/[0.03] hover:bg-white/[0.06]" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] flex-shrink-0 mt-0.5">
                        {getIcon(n.type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span
                            className={`text-xs font-semibold truncate ${
                              isUnread ? "text-white font-bold" : "text-slate-300"
                            }`}
                          >
                            {n.title}
                          </span>
                          {isUnread && (
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                          )}
                        </div>

                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                          {n.message}
                        </p>

                        <div className="flex items-center justify-between mt-2 text-[9px] font-mono text-slate-500">
                          <span>
                            {n.created_at
                              ? new Date(n.created_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })
                              : "Recent"}
                          </span>
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                            {n.link && (
                              <span className="text-amber-400/80 flex items-center gap-0.5">
                                View <ExternalLink className="h-2.5 w-2.5" />
                              </span>
                            )}
                            <button
                              onClick={(e) => handleDelete(e, n.id)}
                              className="text-slate-400 hover:text-rose-400"
                              title="Delete notification"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
