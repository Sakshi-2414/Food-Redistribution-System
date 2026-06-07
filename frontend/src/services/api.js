/**
 * api.js
 * -------
 * Axios instance wired to the real Flask backend.
 * NO mock data — every call hits a real SQLite-backed endpoint.
 * Token format: "Bearer <user_id>_<role>"
 */

import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

/* ── Attach token from localStorage ──────────────────────────────────── */
api.interceptors.request.use((config) => {
  try {
    const session = JSON.parse(
      localStorage.getItem("foodbridge_v2_user") ?? "{}"
    );
    if (session?.token) {
      config.headers.Authorization = `Bearer ${session.token}`;
    }
  } catch {
    /* no-op */
  }
  return config;
});

/* ── Unwrap response / normalise errors ──────────────────────────────── */
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg =
      err.response?.data?.error ??
      err.response?.data?.message ??
      err.message ??
      "An unexpected error occurred.";
    return Promise.reject(new Error(msg));
  }
);

// ═══════════════════════════════════════════════════════════════
//  AUTH  — real backend endpoints
// ═══════════════════════════════════════════════════════════════
export async function apiSignup({ name, email, password, role,
                                   contact, location }) {
  return api.post("/auth/signup",
                  { name, email, password, role, contact, location });
}

export async function apiLogin({ email, password }) {
  return api.post("/auth/login", { email, password });
}

// ═══════════════════════════════════════════════════════════════
//  DONATIONS
// ═══════════════════════════════════════════════════════════════
/** Donor: submit a new food donation */
export async function createDonation(payload) {
  return api.post("/donations", payload);
}

/** NGO: get all available donations (with optional match scoring) */
export async function getDonations(status = null) {
  const params = status ? { status } : {};
  return api.get("/donations", { params });
}

/** Donor: get my own donations */
export async function getMyDonations() {
  return api.get("/donations/my");
}

/** Get single donation detail */
export async function getDonationById(id) {
  return api.get(`/donations/${id}`);
}

/** NGO: claim a donation */
export async function claimDonation(id) {
  return api.patch(`/donations/${id}/claim`);
}

// ═══════════════════════════════════════════════════════════════
//  NGO REQUIREMENTS
// ═══════════════════════════════════════════════════════════════
export async function saveNgoRequirements(payload) {
  return api.post("/ngo/requirements", payload);
}

export async function getMyRequirements() {
  return api.get("/ngo/requirements/my");
}

// ═══════════════════════════════════════════════════════════════
//  NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════
export async function getNotifications() {
  return api.get("/notifications");
}

export async function getUnreadCount() {
  return api.get("/notifications/unread-count");
}

export async function markNotificationRead(id) {
  return api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  return api.post("/notifications/mark-all-read");
}

export default api;
