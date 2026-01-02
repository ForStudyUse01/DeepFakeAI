// admin.js — Admin dashboard using backend APIs (MongoDB Atlas). No Firestore.

// If another script already initializes Firebase Auth (e.g., a shared auth module), reuse it.
// Otherwise, minimally initialize Firebase here to obtain ID tokens for the backend.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

// Minimal config — replace with actual project if this page is standalone
const firebaseConfig = {
  apiKey: "AIzaSyC6gvn7RRTxlFLN9kqMzrn3hS26b9vCMYM",
  authDomain: "ayursutra-f90d2.firebaseapp.com",
  projectId: "ayursutra-f90d2",
  storageBucket: "ayursutra-f90d2.appspot.com",
  messagingSenderId: "1014791978312",
  appId: "1:1014791978312:web:938b6861c94f0a3a81477d",
  measurementId: "G-Y0CDSS5NWD"
};

// Initialize only if auth not already present
if (!window.auth) {
  const app = initializeApp(FIREBASE_CONFIG);
  window.auth = getAuth(app);
}

// Backend API base URL (must allow CORS and Authorization header on the server)
const API_BASE = 'http://localhost:4000';

// Authenticated fetch helper
async function getIdToken() {
  const user = window.auth?.currentUser;
  return user ? await user.getIdToken() : null; // Firebase ID token [web:54]
}

async function authFetch(path, options = {}) {
  const user = window.auth?.currentUser;
  if (!user) throw new Error('Not signed in');
  const token = await user.getIdToken(); // Firebase ID token [web:54]
  console.log('admin token present?', !!token); // should be true once after sign-in
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}), Authorization: `Bearer ${token}` };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed: ${res.status}`);
  return data;
}

// Example first call after onAuthStateChanged(user)
(async () => {
  try {
    const stats = await authFetch('/api/admin/stats', { method: 'GET' });
    console.log('stats', stats);
  } catch (e) { console.error(e); }
})();


// DOM helpers
function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value; }
function $(s) { return document.querySelector(s); }
function $$(s) { return Array.from(document.querySelectorAll(s)); }
function escapeHtml(s) { return String(s ?? "").replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#39;" }[m])); }

// Boot after auth
onAuthStateChanged(window.auth, async (user) => {
  if (!user) {
    return window.location.href = "loginup.html";
  }
  // Optional: debug token presence
  try {
    const hasToken = !!(await getIdToken());
    console.log('admin.js token present?', hasToken);
  } catch { }
  startDashboard();
});

// Logout
document.getElementById("logout-button")?.addEventListener("click", () => signOut(window.auth));

// Polling utility
function startPoll(fn, ms = 5000) {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try { await fn(); } catch (e) { /* silent */ }
    if (!stopped) setTimeout(tick, ms);
  };
  tick();
  return () => { stopped = true; };
}

// Start all sections
function startDashboard() {
  pollStats();
  pollAppointments();
  pollPatients();
  pollDoctors();
  pollEmergencies();
  pollFeedback();
}

// Stats cards
function pollStats() {
  startPoll(async () => {
    const stats = await authFetch('/api/admin/stats', { method: 'GET' }); // { appointments, patients, doctors, emergencies, feedback } [web:54]
    setText("stat-appointments", stats.appointments ?? 0);
    setText("stat-patients", stats.patients ?? 0);
    setText("stat-doctors", stats.doctors ?? 0);
    setText("stat-emergencies", stats.emergencies ?? 0);
  }, 7000);
}

// Appointments table
function pollAppointments() {
  startPoll(async () => {
    const { items } = await authFetch('/api/admin/appointments', { method: 'GET' }); // { items: [...] } [web:54]
    setText("stat-appointments", Array.isArray(items) ? items.length : 0);

    let html = "";
    (items || []).forEach(appt => {
      const therapyName = Array.isArray(appt.treatments) && appt.treatments.length
        ? appt.treatments.map(t => t.name).join(", ")
        : "N/A";
      const id = appt.id || appt._id;
      html += `
        <tr class="border-b border-sage-100 hover:bg-sage-50">
          <td class="px-4 py-2">${escapeHtml(appt.patientName || appt.patientDetails?.name || "Unknown")}</td>
          <td class="px-4 py-2">${escapeHtml(therapyName)}</td>
          <td class="px-4 py-2">${escapeHtml(appt.date || "")}</td>
          <td class="px-4 py-2">${escapeHtml(appt.time || "")}</td>
          <td class="px-4 py-2">${escapeHtml(appt.practitioner || "-")}</td>
          <td class="px-4 py-2 space-x-2">
            <button data-id="${id}" class="btn-approve px-3 py-1 text-xs rounded-full bg-green-500 text-white hover:bg-green-600">Approve</button>
            <button data-id="${id}" class="btn-cancel px-3 py-1 text-xs rounded-full bg-red-500 text-white hover:bg-red-600">Cancel</button>
          </td>
        </tr>
      `;
    });

    const container = document.getElementById("appointments-list");
    if (container) {
      container.innerHTML = html || `<tr><td colspan="6" class="text-center py-4 text-sage-600">No appointments available.</td></tr>`;
      container.querySelectorAll('.btn-approve').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          try {
            await authFetch(`/api/admin/appointments/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'Approved' }) }); // [web:54]
            alert('Appointment approved ✅');
          } catch (e) { alert('Approve failed'); }
        });
      });
      container.querySelectorAll('.btn-cancel').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          if (!confirm('Cancel this appointment?')) return;
          try {
            await authFetch(`/api/admin/appointments/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'Cancelled' }) }); // [web:54]
            alert('Appointment cancelled ❌');
          } catch (e) { alert('Cancel failed'); }
        });
      });
    }
  });
}

// Patients list
function pollPatients() {
  startPoll(async () => {
    const { items } = await authFetch('/api/admin/patients', { method: 'GET' }); // { items: [...] } [web:54]
    setText("stat-patients", Array.isArray(items) ? items.length : 0);

    const list = document.getElementById("patients-list");
    if (!list) return;
    let html = "";
    (items || []).forEach(p => {
      const id = p.id || p._id;
      html += `
        <div class="patient-item">
          <h4>${escapeHtml(p.name || "Unnamed Patient")}</h4>
          <p>${escapeHtml(p.email || "No email")} | ${escapeHtml(p.phone || "No phone")}</p>
          <p>Status: <span class="${p.active ? "text-green-600" : "text-red-600"}">${p.active ? "Active" : "Inactive"}</span></p>
          <div class="actions">
            <button data-id="${id}" data-active="${!p.active}" class="btn-patient-toggle ${p.active ? "deactivate-btn" : "activate-btn"}">
              ${p.active ? "Deactivate" : "Activate"}
            </button>
            <button data-id="${id}" class="btn-patient-remove remove-btn">Remove</button>
          </div>
        </div>
      `;
    });
    list.innerHTML = html || `<p class="text-sage-600">No patients available.</p>`;

    list.querySelectorAll('.btn-patient-toggle').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const active = btn.dataset.active === 'true';
        try {
          await authFetch(`/api/admin/patients/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }); // [web:54]
          alert(`Patient ${active ? "activated" : "deactivated"} ✅`);
        } catch (e) { alert('Update failed'); }
      });
    });
    list.querySelectorAll('.btn-patient-remove').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!confirm('Remove patient?')) return;
        try {
          await authFetch(`/api/admin/patients/${id}`, { method: 'DELETE' }); // [web:54]
          alert('Patient removed ❌');
        } catch (e) { alert('Remove failed'); }
      });
    });
  });
}

// Doctors list
function pollDoctors() {
  startPoll(async () => {
    const { items } = await authFetch('/api/admin/doctors', { method: 'GET' }); // { items: [...] } [web:54]
    setText("stat-doctors", Array.isArray(items) ? items.length : 0);

    const list = document.getElementById("doctors-list");
    if (!list) return;
    let html = "";
    (items || []).forEach(d => {
      const id = d.id || d._id;
      html += `
        <div class="doctor-card">
          <div class="doctor-avatar">
            ${d.photo ? `<img src="${escapeHtml(d.photo)}" class="w-full h-full object-cover">` : (escapeHtml(d.name?.charAt(0) || "D"))}
          </div>
          <div class="doctor-info flex-1">
            <h4>${escapeHtml(d.name || "Unnamed Doctor")}</h4>
            <p>${escapeHtml(d.email || "")}</p>
            <p>${escapeHtml(d.phone || "")}</p>
            <span class="badge badge-specialization">${escapeHtml(d.specialization || "General")}</span>
            <span class="badge badge-status ${d.active ? "active" : "inactive"}">${d.active ? "Active" : "Inactive"}</span>
            <div class="doctor-actions">
              <button data-id="${id}" data-active="${!d.active}" class="${d.active ? "btn-deactivate" : "btn-activate"} btn-doctor-toggle">
                ${d.active ? "Deactivate" : "Activate"}
              </button>
              <button data-id="${id}" class="btn-remove btn-doctor-remove">Remove</button>
            </div>
          </div>
        </div>
      `;
    });
    list.innerHTML = html || "No doctors available.";

    list.querySelectorAll('.btn-doctor-toggle').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const active = btn.dataset.active === 'true';
        try {
          await authFetch(`/api/admin/doctors/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }); // [web:54]
        } catch (e) { alert('Update failed'); }
      });
    });
    list.querySelectorAll('.btn-doctor-remove').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!confirm('Remove doctor?')) return;
        try {
          await authFetch(`/api/admin/doctors/${id}`, { method: 'DELETE' }); // [web:54]
        } catch (e) { alert('Remove failed'); }
      });
    });
  });
}

// Emergencies table
function pollEmergencies() {
  startPoll(async () => {
    const { items } = await authFetch('/api/admin/emergencies', { method: 'GET' }); // { items: [...] } [web:54]
    setText("stat-emergencies", Array.isArray(items) ? items.length : 0);

    let html = "";
    (items || []).forEach(e => {
      const id = e.id || e._id;
      html += `
        <tr>
          <td>${escapeHtml(e.patientName || e.patient?.name || "Unknown")}</td>
          <td>${escapeHtml(e.symptoms || "N/A")}</td>
          <td>${escapeHtml(e.submittedAt ? new Date(e.submittedAt).toLocaleString() : "N/A")}</td>
          <td>${escapeHtml(e.status || "Pending")}</td>
          <td>
            ${e.status === "New"
          ? `<button data-id="${id}" class="btn-em-resolve btn-resolve">Resolve</button>`
          : `<span class="text-green-600">Resolved</span>`}
          </td>
        </tr>
      `;
    });
    const container = document.getElementById("emergencies-list");
    if (container) {
      container.innerHTML = html || "<tr><td colspan='5'>No emergencies.</td></tr>";
      container.querySelectorAll('.btn-em-resolve').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          try {
            await authFetch(`/api/admin/emergencies/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'Resolved' }) }); // [web:54]
          } catch (e) { alert('Resolve failed'); }
        });
      });
    }
  });
}

// Feedback table
function pollFeedback() {
  startPoll(async () => {
    const { items } = await authFetch('/api/admin/feedback', { method: 'GET' }); // { items: [...] } [web:54]
    let html = "";
    (items || []).forEach(f => {
      const id = f.id || f._id;
      html += `
        <tr>
          <td>${escapeHtml(f.name || f.user?.name || "Unknown Patient")}</td>
          <td>${escapeHtml(String(f.rating ?? "N/A"))}</td>
          <td>${escapeHtml(f.comments || "No comments")}</td>
          <td>${escapeHtml(f.submittedAt ? new Date(f.submittedAt).toLocaleString() : "N/A")}</td>
          <td><button class="btn-feedback-del btn-delete" data-id="${id}">Delete</button></td>
        </tr>
      `;
    });
    const container = document.getElementById("feedback-list");
    if (container) {
      container.innerHTML = html || "<tr><td colspan='5'>No feedback.</td></tr>";
      container.querySelectorAll('.btn-feedback-del').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.id;
          try {
            await authFetch(`/api/admin/feedback/${id}`, { method: 'DELETE' }); // [web:54]
          } catch (e) { alert('Delete failed'); }
        });
      });
    }
  });
}
