/**
 * NotificationBell.jsx
 * ---------------------
 * Polls /notifications/unread-count every 10 seconds.
 * Click → dropdown showing all notifications.
 * "Mark all read" button clears the badge.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from "../services/api";

const POLL_INTERVAL = 10_000; // 10 seconds

/* ── Notification type icons ─────────────────────────────────────────── */
const TYPE_META = {
  new_donation:     { icon: "📦", color: "bg-sage-50  border-sage-200"  },
  new_requirement:  { icon: "🔔", color: "bg-amber-50 border-amber-200" },
  donation_claimed: { icon: "✅", color: "bg-blue-50  border-blue-200"  },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr + "Z").getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs  < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationBell() {
  const [unread,  setUnread]  = useState(0);
  const [notifs,  setNotifs]  = useState([]);
  const [open,    setOpen]    = useState(false);
  const [loading, setLoading] = useState(false);
  const dropRef = useRef(null);

  /* ── Poll unread count ───────────────────────────────────────────── */
  const pollUnread = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnread(data.unread ?? 0);
    } catch {
      /* backend offline — silently skip */
    }
  }, []);

  useEffect(() => {
    pollUnread();
    const timer = setInterval(pollUnread, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [pollUnread]);

  /* ── Close on outside click ──────────────────────────────────────── */
  useEffect(() => {
    function handleClick(e) {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  /* ── Load notifications when opened ─────────────────────────────── */
  async function handleOpen() {
    setOpen((o) => !o);
    if (!open) {
      setLoading(true);
      try {
        const data = await getNotifications();
        setNotifs(data.notifications ?? []);
      } catch {
        setNotifs([]);
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleMarkAll() {
    try {
      await markAllNotificationsRead();
      setNotifs((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnread(0);
    } catch {/* no-op */}
  }

  async function handleMarkOne(id) {
    try {
      await markNotificationRead(id);
      setNotifs((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
      setUnread((c) => Math.max(0, c - 1));
    } catch {/* no-op */}
  }

  return (
    <div className="relative" ref={dropRef}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        className="relative btn-ghost p-2"
        aria-label="Notifications"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24"
             stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11
               a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341
               C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436
               L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px]
                           bg-red-500 text-white text-[10px] font-bold
                           rounded-full flex items-center justify-center px-1">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96
                        bg-white rounded-3xl shadow-card-hover border
                        border-stone-100 z-50 animate-slide-down overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3
                          border-b border-stone-100">
            <h3 className="font-body font-semibold text-stone-800">
              Notifications
              {unread > 0 && (
                <span className="ml-2 badge-unsafe text-[10px]">
                  {unread} new
                </span>
              )}
            </h3>
            {notifs.length > 0 && (
              <button
                onClick={handleMarkAll}
                className="text-xs text-sage-600 hover:text-sage-700 font-medium"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {loading ? (
              <div className="flex items-center justify-center py-10 gap-2
                              text-stone-400 text-sm">
                <div className="w-4 h-4 border-2 border-sage-400
                                border-t-transparent rounded-full animate-spin"/>
                Loading…
              </div>
            ) : notifs.length === 0 ? (
              <div className="py-12 text-center text-stone-400 text-sm">
                <span className="text-3xl block mb-2">🔔</span>
                No notifications yet
              </div>
            ) : (
              notifs.map((n) => {
                const meta = TYPE_META[n.type] ?? TYPE_META.new_donation;
                return (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && handleMarkOne(n.id)}
                    className={`
                      flex gap-3 px-4 py-3 border-b border-stone-50
                      cursor-pointer transition-colors
                      ${n.is_read
                        ? "bg-white hover:bg-stone-50"
                        : "bg-sage-50/60 hover:bg-sage-50"}
                    `}
                  >
                    <span className="text-lg shrink-0 mt-0.5">{meta.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug
                                    ${n.is_read
                                      ? "text-stone-500"
                                      : "text-stone-800 font-medium"}`}>
                        {n.message}
                      </p>
                      <p className="text-[10px] text-stone-400 mt-0.5">
                        {n.sender_name && `From ${n.sender_name} · `}
                        {timeAgo(n.created_at)}
                      </p>
                    </div>
                    {!n.is_read && (
                      <div className="w-2 h-2 rounded-full bg-sage-500
                                      shrink-0 mt-1.5"/>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
