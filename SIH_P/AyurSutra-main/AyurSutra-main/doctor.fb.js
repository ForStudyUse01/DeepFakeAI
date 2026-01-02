// doctor.fb.js — Browser glue: Firebase Auth for ID token + secure backend for data (MongoDB Atlas)

// Keep only Firebase Auth on the client to mint ID tokens for the backend
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

// Replace with project config
const firebaseConfig = {
  apiKey: "AIzaSyC6gvn7RRTxlFLN9kqMzrn3hS26b9vCMYM",
  authDomain: "ayursutra-f90d2.firebaseapp.com",
  projectId: "ayursutra-f90d2",
  storageBucket: "ayursutra-f90d2.appspot.com",
  messagingSenderId: "1014791978312",
  appId: "1:1014791978312:web:938b6861c94f0a3a81477d",
  measurementId: "G-Y0CDSS5NWD"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Expose auth so other scripts (doctor.js) can reuse
window.DoctorFB = { auth };

// Backend base URL; backend verifies ID tokens server-side before DB access
const API_BASE = 'http://localhost:4000'; // change for production

async function getIdToken() {
  const user = auth.currentUser;
  return user ? await user.getIdToken() : null; // getIdToken refreshes as needed [web:41]
}

async function authFetch(path, options = {}) {
  const token = await getIdToken(); // Firebase ID token
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`; // Backend must verifyIdToken(token) [web:54][web:60]
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

/**
 * Upload combined doctor + patient local data snapshot to an admin area in MongoDB.
 * Mirrors previous uploadToAdminCollection but now goes via backend instead of Firestore.
 */
export async function uploadToAdminCollection(data) {
  try {
    const payload = {
      ...data,
      updatedAt: new Date().toISOString()
    };
    await authFetch('/api/doctor/admin-sync', {
      method: 'POST',
      body: JSON.stringify(payload)
    }); // Backend verifies token, attaches uid, stores in Atlas [web:54]
    console.log("✅ Synced data to admin collection (MongoDB)");
  } catch (err) {
    console.error("❌ Failed to upload admin data:", err);
  }
}

/**
 * Subscribe to doctor’s appointments.
 * This implementation polls the backend periodically. For realtime, replace with SSE/WebSocket on the backend.
 */
function subscribeAppointments(callback, statusFilter = null) {
  let stopped = false;
  let timer = null;

  async function tick() {
    if (stopped) return;
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const { items } = await authFetch(`/api/doctor/appointments${qs}`, { method: 'GET' }); // Backend: returns [{...}] for this doctor [web:54]
      // Optionally enrich on server; here we return as-is
      callback(items || []);
    } catch (e) {
      // Fail silent to avoid noisy UI
    } finally {
      timer = setTimeout(tick, 5000); // 5s poll; switch to SSE for production
    }
  }

  tick();
  return () => { stopped = true; if (timer) clearTimeout(timer); };
}

/**
 * Update an appointment (partial patch).
 * This proxies to specific endpoints (e.g., reschedule/cancel) in the backend.
 */
async function updateAppointment(apptId, patch) {
  // Map generic patch to supported endpoints
  if (patch?.status === 'Cancelled') {
    await authFetch(`/api/doctor/appointments/${apptId}/cancel`, { method: 'POST' }); // [web:54]
    return;
  }
  if (patch?.date && patch?.time) {
    await authFetch(`/api/doctor/appointments/${apptId}/reschedule`, {
      method: 'POST',
      body: JSON.stringify({ date: patch.date, time: patch.time })
    }); // Backend validates conflicts and ownership [web:54]
    return;
  }
  // Optional generic PATCH endpoint if you add one on backend:
  await authFetch(`/api/doctor/appointments/${apptId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  }); // Must still verify token and enforce allowed fields server-side [web:54]
}

/**
 * Upload profile photo: call a backend upload URL that returns a secure URL after storing in object storage.
 * Replace with your actual upload endpoint implementation (e.g., presigned URL + PUT, then return CDN URL).
 */
async function uploadProfilePhoto(uid, file) {
  // Request a presigned URL (or direct upload endpoint)
  const { uploadUrl, publicUrl, headers } = await authFetch('/api/doctor/profile/photo/upload-url', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, contentType: file.type || 'image/jpeg' })
  }); // Backend: verify token, generate presigned URL, return headers if needed [web:54]

  // Upload the file to object storage
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'image/jpeg', ...(headers || {}) },
    body: file
  });
  if (!putRes.ok) throw new Error('Upload failed');

  // Persist photo URL on profile in MongoDB
  await authFetch('/api/doctor/profile', {
    method: 'PUT',
    body: JSON.stringify({ photo: publicUrl })
  }); // Backend updates profile doc for this uid [web:54]

  return publicUrl;
}

/**
 * Save doctor profile fields in MongoDB via backend.
 */
async function saveDoctorProfile(uid, data) {
  await authFetch('/api/doctor/profile', {
    method: 'PUT',
    body: JSON.stringify(data)
  }); // Server attaches uid from verified token and upserts [web:54]
}

/**
 * Get doctor profile from MongoDB via backend.
 */
async function getDoctorProfile(uid) {
  const { profile } = await authFetch('/api/doctor/profile', { method: 'GET' }); // [web:54]
  return profile || null;
}

// Expose minimal API for other scripts
window.DoctorFB = {
  ...window.DoctorFB,
  subscribeAppointments,
  updateAppointment,
  uploadProfilePhoto,
  saveDoctorProfile,
  getDoctorProfile
};

// Keep a reference so other scripts can wait for auth user if needed
onAuthStateChanged(auth, () => {});

/**
 * Read local caches and push a consolidated snapshot to backend admin area (MongoDB).
 * Replaces previous Firestore "admin" collection write.
 */
export function syncAllDataToAdmin() {
  try {
    const load = (k) => {
      try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : (Array.isArray ? [] : null); }
      catch { return null; }
    };
    const combined = {
      profile: JSON.parse(localStorage.getItem("doc_profile_v1") || 'null') || {},
      patients: JSON.parse(localStorage.getItem("doc_patients_v1") || '[]') || [],
      appts: JSON.parse(localStorage.getItem("doc_appts_v1") || '[]') || [],
      treatments: JSON.parse(localStorage.getItem("doc_treatments_v1") || '[]') || [],
      cases: JSON.parse(localStorage.getItem("doc_cases_v1") || '[]') || [],
      feedback: JSON.parse(localStorage.getItem("doc_feedback_v1") || '[]') || [],
      incidents: JSON.parse(localStorage.getItem("doc_incidents_v1") || '[]') || [],
      progress: JSON.parse(localStorage.getItem("doc_progress_v1") || '{}') || {}
    };
    uploadToAdminCollection(combined); // Backend stores under doctor’s uid after token verification [web:54]
  } catch (e) {
    console.error("Sync error:", e);
  }
}
