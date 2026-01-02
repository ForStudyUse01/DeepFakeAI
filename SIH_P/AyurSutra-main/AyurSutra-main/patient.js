// patient.js (hybrid Firebase Auth + MongoDB Atlas via backend)

// --- Firebase Auth (keep on client) ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

// Note: Firestore SDK imports are intentionally removed; all data access goes through the backend API with verified Firebase ID tokens. [web:54][web:60]

// --- Firebase Config ---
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
const auth = getAuth(app); // Client obtains ID tokens via Firebase Auth and sends them to backend. [web:54][web:60]

// --- Backend API base ---
const API_BASE = 'http://localhost:4000'; // change to deployed API origin in production. The backend must verify tokens server-side. [web:54][web:60]

// --- Authenticated fetch helper ---
async function authFetch(path, options = {}) {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : null; // ID token auto-refreshes as needed. [web:54]
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`; // Send Bearer token to backend for verification. [web:54][web:60]
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// --- Patient API wrappers (Atlas via backend) ---
async function apiGetMe() { return authFetch('/api/auth/me', { method: 'GET' }); } // Read MongoDB profile after token verification. [web:54]
async function apiGetProfile() { return authFetch('/api/users/profile', { method: 'GET' }); } // Returns user profile from Atlas. [web:54]
async function apiUpsertProfile(body) { return authFetch('/api/users/profile', { method: 'PUT', body: JSON.stringify(body) }); } // Upsert profile doc keyed by uid. [web:54]
async function apiAppointmentsList() { return authFetch('/api/patient/appointments', { method: 'GET' }); } // List appointments for uid. [web:54]
// async function apiAppointmentsCreate(payload) { return authFetch('/api/patient/appointments', { method: 'POST', body: JSON.stringify(payload) }); } // Create appointment and increment counter. [web:54]
async function apiAppointmentsCancel(id) { return authFetch(`/api/patient/appointments/${id}/cancel`, { method: 'POST' }); } // Cancel appointment with ownership check. [web:54]
async function apiFeedbackCreate(payload) { return authFetch('/api/patient/feedback', { method: 'POST', body: JSON.stringify(payload) }); } // Create feedback document. [web:54]
async function apiEmergencyCreate(payload) { return authFetch('/api/patient/emergencies', { method: 'POST', body: JSON.stringify(payload) }); } // Create emergency record. [web:54]

// --- GLOBALS ---
let scheduledAppointmentsCount = 0; // used for platform fee logic. [web:60]
let progressChart = null; // chart instance. [web:60]

// --- GLOBAL TOAST ---
let toastTimeout;
function showToast(key, type = 'success', replacements = {}) {
  const toast = document.getElementById('global-toast');
  const toastMessage = document.getElementById('toast-message');
  clearTimeout(toastTimeout);
  toastMessage.textContent = getTranslation(key, replacements);
  toast.classList.remove('bg-sage-600', 'bg-red-500');
  toast.classList.add(type === 'success' ? 'bg-sage-600' : 'bg-red-500');
  toast.classList.add('active');
  toastTimeout = setTimeout(() => { toast.classList.remove('active'); }, 4000);
} // Simple UI helper; no backend interaction. [web:60]

// --- MULTILINGUAL SETUP ---
const languageSwitcher = document.getElementById('language-switcher');
const getCurrentLanguage = () => localStorage.getItem('selectedLanguage') || 'en'; // Client-side preference only. [web:60]

const translatePage = () => {
  const lang = getCurrentLanguage();
  document.querySelectorAll('[data-translate-key]').forEach(element => {
    const key = element.dataset.translateKey;
    const translation = translations?.[lang]?.[key];
    if (translation) {
      if (element.placeholder) element.placeholder = translation;
      else element.innerText = translation;
    }
  });
}; // DOM translation updates; no backend calls. [web:60]

const getTranslation = (key, replacements = {}) => {
  const lang = getCurrentLanguage();
  let text = translations?.[lang]?.[key] || key;
  for (const placeholder in replacements) {
    text = text.replace(`{${placeholder}}`, replacements[placeholder]);
  }
  return text;
}; // Simple i18n interpolation on client. [web:60]

const handleLanguageChange = () => {
  speechSynthesis.cancel();
  const selectedLanguage = languageSwitcher.value;
  localStorage.setItem('selectedLanguage', selectedLanguage);
  translatePage();
  const activePage = document.querySelector('.page-content.active');
  if (activePage) {
    const pageId = activePage.id.replace('-section', '');
    const titleKey = `pageTitle_${pageId}`;
    document.getElementById('page-title').innerText = getTranslation(titleKey);
    if (pageId === 'cart') renderCart();
    if (pageId === 'appointments') fetchAndDisplayAppointments();
    if (pageId === 'profile') document.getElementById('profile-btn').click();
    if (pageId === 'plans') fetchAndDisplayPlan();
    if (pageId === 'charts') document.querySelector('.chart-btn.active').click();
  }
}; // Language changes refresh current section views client-side. [web:60]

languageSwitcher.addEventListener('change', handleLanguageChange); // Hook for language selection. [web:60]

// --- TEXT-TO-SPEECH (READ ALOUD) ---
const readAloudBtn = document.getElementById('read-aloud-btn');
const playIcon = document.getElementById('play-icon');
const stopIcon = document.getElementById('stop-icon');

const langCodeMap = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN', ta: 'ta-IN', bn: 'bn-IN' }; // Map i18n to speech locales. [web:60]

function toggleReadAloud() {
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
  const activePage = document.querySelector('.page-content.active');
  if (!activePage) return;
  const pageTitle = document.getElementById('page-title').innerText;
  const pageContent = activePage.innerText;
  const textToRead = `${pageTitle}. ${pageContent}`;
  const utterance = new SpeechSynthesisUtterance(textToRead);
  utterance.lang = langCodeMap[getCurrentLanguage()] || 'en-US';
  utterance.onstart = () => { playIcon.classList.add('hidden'); stopIcon.classList.remove('hidden'); };
  utterance.onend = () => { playIcon.classList.remove('hidden'); stopIcon.add('hidden'); };
  speechSynthesis.speak(utterance);
} // Client-only accessibility feature; no backend calls. [web:60]

readAloudBtn.addEventListener('click', toggleReadAloud); // Toggle TTS. [web:60]

// --- AUTH & PAGE SETUP ---
onAuthStateChanged(auth, async (user) => {
  if (user) {
    try {
      const { user: profile } = await apiGetMe(); // Get MongoDB profile after token verification. [web:54]
      if (profile && profile.profileCompleted) {
        scheduledAppointmentsCount = profile.appointmentCount || 0;
        setupDashboard(profile);
      } else {
        showPage('profile-completion-section');
      }
    } catch (error) {
      console.error("Error during authentication setup:", error);
      showToast("toast_profile_load_error", "error");
    }
  } else {
    window.location.href = 'loginup.html';
  }
}); // This pattern is standard for hybrid Firebase Auth + custom backend. [web:54][web:60]

function setupDashboard(userData) {
  const welcomeMessage = document.getElementById('welcome-message');
  if (welcomeMessage) {
    welcomeMessage.textContent = getTranslation('welcome_message_template', { name: userData.name });
    welcomeMessage.classList.remove('hidden');
  }
  showPage('dashboard-section');
} // Simple UI binding post profile load. [web:60]

// --- PROFILE FORM (first-time completion) ---
document.getElementById('new-user-profile-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;
  const profileData = {
    name: document.getElementById('new-user-name').value,
    dob: document.getElementById('new-user-dob').value,
    dosha: document.getElementById('new-user-dosha').value,
    allergy: document.getElementById('new-user-allergy').value,
    profileCompleted: true,
    appointmentCount: 0
  };
  try {
    await apiUpsertProfile(profileData); // Upsert in MongoDB mapped to Firebase uid on server. [web:54]
    const { user: updated } = await apiGetMe(); // Re-fetch profile for UI. [web:54]
    setupDashboard(updated);
  } catch (error) {
    console.error("Error updating profile: ", error);
    showToast("toast_profile_save_error", 'error');
  }
}); // Backend validates token, then writes to Atlas; client stays unchanged. [web:54][web:60]

// --- UI NAVIGATION ---
function showPage(pageId) {
  speechSynthesis.cancel();
  document.querySelectorAll('.page-content').forEach(page => {
    if (page.classList.contains('active')) {
      page.classList.remove('active');
      setTimeout(() => { page.style.display = 'none'; }, 400);
    } else {
      page.style.display = 'none';
    }
  });
  const newPage = document.getElementById(pageId);
  if (newPage) {
    newPage.style.display = 'block';
    setTimeout(() => newPage.classList.add('active'), 20);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const titleKey = `pageTitle_${pageId.replace('-section', '')}`;
  document.getElementById('page-title').innerText = getTranslation(titleKey) || '';
} // Frontend routing; no backend calls. [web:60]

document.getElementById('logout-button').addEventListener('click', () => {
  signOut(auth).then(() => { window.location.href = 'index.html'; }).catch((error) => console.error("Logout Error:", error));
}); // Local sign-out; token invalidation happens naturally via Firebase expiration. [web:54]

// --- DASHBOARD BUTTON LISTENERS ---
document.getElementById('logo-link').addEventListener('click', (e) => { e.preventDefault(); showPage('dashboard-section'); }); // UI only. [web:60]

// --- PROFILE & EDIT PROFILE ---
const profileDisplayView = document.getElementById('profile-display-view');
const profileEditForm = document.getElementById('profile-edit-form');
const editProfileBtn = document.getElementById('edit-profile-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

document.getElementById('profile-btn').addEventListener('click', async () => {
  const user = auth.currentUser; if (!user) return;
  const { user: data } = await apiGetProfile(); // Read from MongoDB via backend. [web:54]
  if (data) {
    document.getElementById('profile-name').textContent = data.name || 'N/A';
    const doshaText = data.dosha ? data.dosha + getTranslation('dosha_suffix') : getTranslation('dosha_not_set');
    document.getElementById('profile-dosha').textContent = doshaText;
    document.getElementById('profile-dob').textContent = data.dob || getTranslation('not_provided');
    document.getElementById('profile-allergies').textContent = data.allergy || getTranslation('none_reported');
  }
  profileEditForm.classList.add('hidden');
  profileDisplayView.classList.remove('hidden');
  showPage('profile-section');
}); // Token verified on server before reading profile doc. [web:54]

editProfileBtn.addEventListener('click', async () => {
  const user = auth.currentUser; if (!user) return;
  try {
    const { user: data } = await apiGetProfile(); // Pre-fill edit form from Atlas. [web:54]
    if (data) {
      document.getElementById('edit-user-name').value = data.name || '';
      document.getElementById('edit-user-dob').value = data.dob || '';
      document.getElementById('edit-user-dosha').value = data.dosha || 'Vata';
      document.getElementById('edit-user-allergy').value = data.allergy || '';
      profileDisplayView.classList.add('hidden');
      profileEditForm.classList.remove('hidden');
    }
  } catch (error) {
    console.error("Error fetching user data for edit:", error);
    showToast("toast_profile_edit_load_error", 'error');
  }
}); // Backend enforces auth; client keeps UX logic. [web:54]

cancelEditBtn.addEventListener('click', () => {
  profileEditForm.classList.add('hidden');
  profileDisplayView.classList.remove('hidden');
}); // Simple UI toggle. [web:60]

profileEditForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser; if (!user) return;
  const updatedProfileData = {
    name: document.getElementById('edit-user-name').value,
    dob: document.getElementById('edit-user-dob').value,
    dosha: document.getElementById('edit-user-dosha').value,
    allergy: document.getElementById('edit-user-allergy').value
  };
  try {
    await apiUpsertProfile(updatedProfileData); // Write to MongoDB via backend. [web:54]
    document.getElementById('profile-name').textContent = updatedProfileData.name || 'N/A';
    const doshaText = updatedProfileData.dosha ? updatedProfileData.dosha + getTranslation('dosha_suffix') : getTranslation('dosha_not_set');
    document.getElementById('profile-dosha').textContent = doshaText;
    document.getElementById('profile-dob').textContent = updatedProfileData.dob || getTranslation('not_provided');
    document.getElementById('profile-allergies').textContent = updatedProfileData.allergy || getTranslation('none_reported');
    profileEditForm.classList.add('hidden');
    profileDisplayView.classList.remove('hidden');
    showToast("toast_profile_update_success", 'success');
  } catch (error) {
    console.error("Error updating profile:", error);
    showToast("toast_profile_update_error", 'error');
  }
}); // Server validates fields and ownership, then persists in Atlas. [web:54]

// Back to dashboard from profile
document.getElementById('profile-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]

// --- TREATMENTS & CART LOGIC (client-side only) ---
const treatments = [
  { id: 1, nameKey: 'treatment_abhyanga_name', descriptionKey: 'treatment_abhyanga_desc', sessionsKey: 'treatment_abhyanga_sessions', instructionsKey: 'treatment_abhyanga_instructions', dosha: 'Pre', duration: '60 min', price: 3500, image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=500&q=80' },
  { id: 2, nameKey: 'treatment_shirodhara_name', descriptionKey: 'treatment_shirodhara_desc', sessionsKey: 'treatment_shirodhara_sessions', instructionsKey: 'treatment_shirodhara_instructions', dosha: 'Pro', duration: '45 min', price: 4000, image: 'https://cdn.sanity.io/images/n6vy78g9/production/839690c8eb01854cfdac14d4050105c3f03eae58-1920x1080.png' },
  { id: 3, nameKey: 'treatment_udvartana_name', descriptionKey: 'treatment_udvartana_desc', sessionsKey: 'treatment_udvartana_sessions', instructionsKey: 'treatment_udvartana_instructions', dosha: 'Main', duration: '50 min', price: 3200, image: 'https://www.ayurworld.co.uk/wp-content/uploads/2018/06/udwarthanam.jpg' },
  { id: 4, nameKey: 'treatment_pizhichil_name', descriptionKey: 'treatment_pizhichil_desc', sessionsKey: 'treatment_pizhichil_sessions', instructionsKey: 'treatment_pizhichil_instructions', dosha: 'Pre', duration: '75 min', price: 5500, image: 'https://www.ayurcentre.sg/img/therapies/pizhichil-ayurvedic-treatment-1.png' },
  { id: 5, nameKey: 'treatment_netra_tarpana_name', descriptionKey: 'treatment_netra_tarpana_desc', sessionsKey: 'treatment_netra_tarpana_sessions', instructionsKey: 'treatment_netra_tarpana_instructions', dosha: 'Pro', duration: '30 min', price: 2500, image: 'https://healingearth.co.in/wp-content/uploads/2025/04/1_638320850489249255111738.webp' },
  { id: 6, nameKey: 'treatment_swedana_name', descriptionKey: 'treatment_swedana_desc', sessionsKey: 'treatment_swedana_sessions', instructionsKey: 'treatment_swedana_instructions', dosha: 'Main', duration: '20 min', price: 1800, image: 'https://www.swasthyaayurveda.com/wp-content/uploads/2021/02/swasthya-steam-bath.jpg' },
]; // Static catalog rendered client-side; pricing and text shown in UI only. [web:60]

let cart = []; // In-memory cart until booking. [web:60]

function renderTreatments(filter = 'all') {
  const grid = document.getElementById('treatments-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const filteredTreatments = filter === 'all' ? treatments : treatments.filter(t => t.dosha === filter);
  const addToCartText = getTranslation('add_to_cart_btn');
  const recommendedText = getTranslation('recommended_label');
  const instructionsText = getTranslation('instructions_label');

  filteredTreatments.forEach(treatment => {
    const card = document.createElement('div');
    card.className = 'bg-cream-50 rounded-2xl shadow-md border border-sage-100 overflow-hidden flex flex-col transition transform hover:-translate-y-1 hover:shadow-lg';
    const treatmentName = getTranslation(treatment.nameKey);
    const treatmentDesc = getTranslation(treatment.descriptionKey);
    const treatmentSessions = getTranslation(treatment.sessionsKey);
    const treatmentInstructions = getTranslation(treatment.instructionsKey);

    card.innerHTML = `
      <img src="${treatment.image}" alt="${treatmentName}" class="w-full h-48 object-cover">
      <div class="p-6 flex flex-col flex-grow">
        <h3 class="text-2xl font-serif font-bold text-sage-900 mb-2">${treatmentName}</h3>
        <p class="text-sage-700 font-text mb-4 flex-grow">${treatmentDesc}</p>
        <div class="flex items-start text-sage-700 mb-4 text-base">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2 text-sage-500 flex-shrink-0 mt-1" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.414L11 10.586V6z" clip-rule="evenodd" /></svg>
          <span><strong class="font-semibold">${recommendedText}</strong><span class="font-normal ml-1">${treatmentSessions}</span></span>
        </div>
        <div class="border-t border-sage-200 pt-3 mb-5">
          <h4 class="font-semibold text-sage-800 mb-1">${instructionsText}</h4>
          <p class="text-sage-700 font-text text-base leading-relaxed">${treatmentInstructions}</p>
        </div>
        <div class="mt-auto flex justify-between items-center">
          <p class="text-2xl font-bold text-sage-800 font-serif">₹${treatment.price}</p>
          <button data-id="${treatment.id}" class="add-to-cart-btn px-6 py-2 bg-sage-600 text-white rounded-full font-semibold hover:bg-sage-700 transition text-base">${addToCartText}</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
} // Renders static treatments UI; no backend calls. [web:60]

function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  badge.textContent = cart.length;
  if (cart.length > 0) {
    badge.classList.add('cart-bounce');
    setTimeout(() => badge.classList.remove('cart-bounce'), 600);
  }
} // UI helper only. [web:60]

function calculateTotal() {
  let subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  let platformFee = (scheduledAppointmentsCount >= 2) ? 21 : 0;
  return { subtotal, platformFee, total: subtotal + platformFee };
} // Local pricing calculation; server should validate prices on create. [web:54]

function renderCart() {
  const container = document.getElementById('cart-items-container');
  const summaryContainer = document.getElementById('cart-summary');
  const checkoutBtn = document.getElementById('cart-checkout-btn');
  if (!container || !summaryContainer) return;

  container.innerHTML = '';
  summaryContainer.innerHTML = '';

  if (cart.length === 0) {
    container.innerHTML = `<p class="text-center text-sage-700">${getTranslation('cart_empty_message')}</p>`;
    if (checkoutBtn) checkoutBtn.classList.add('hidden');
    return;
  }

  if (checkoutBtn) checkoutBtn.classList.remove('hidden');

  cart.forEach(item => {
    const itemDiv = document.createElement('div');
    itemDiv.className = 'flex justify-between items-center border-b border-sage-200 py-3';
    itemDiv.innerHTML = `
      <div>
        <h4 class="font-semibold text-sage-900">${item.name}</h4>
        <p class="text-sm text-sage-600">${item.duration}</p>
      </div>
      <div class="flex items-center gap-4">
        <span class="font-semibold text-lg text-sage-900">₹${item.price}</span>
        <button data-id="${item.id}" class="remove-from-cart-btn text-red-500 hover:text-red-700 text-2xl font-bold">×</button>
      </div>
    `;
    container.appendChild(itemDiv);
  });

  const { subtotal, platformFee, total } = calculateTotal();
  const summaryHtml = `
    <div class="space-y-2 text-lg text-sage-800">
      <div class="flex justify-between">
        <span>${getTranslation('cart_subtotal')}</span>
        <span class="font-medium">₹${subtotal.toFixed(2)}</span>
      </div>
      <div class="flex justify-between">
        <span>${getTranslation('cart_platform_fee')}</span>
        ${platformFee > 0 ? `<span class="font-medium">₹${platformFee.toFixed(2)}</span>` : `<span class="font-medium text-green-600">${getTranslation('cart_no_platform_fee')}</span>`}
      </div>
      <div class="flex justify-between items-center font-bold text-sage-900 border-t border-sage-200 mt-4 pt-4 text-xl">
        <span>${getTranslation('cart_total')}</span>
        <span>₹${total.toFixed(2)}</span>
      </div>
    </div>
  `;
  summaryContainer.innerHTML = summaryHtml;
} // Pure front-end cart rendering. [web:60]

document.getElementById('treatment-filters').addEventListener('click', (e) => {
  if (e.target.classList.contains('filter-btn')) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    renderTreatments(e.target.dataset.filter);
  }
}); // UI filtering only. [web:60]

document.getElementById('treatments-grid').addEventListener('click', (e) => {
  if (e.target.classList.contains('add-to-cart-btn')) {
    const treatmentId = parseInt(e.target.dataset.id);
    const treatmentToAdd = treatments.find(t => t.id === treatmentId);
    if (treatmentToAdd) {
      const itemForCart = { ...treatmentToAdd, name: getTranslation(treatmentToAdd.nameKey) };
      cart.push(itemForCart);
      updateCartBadge();
      showToast('toast_item_added_to_cart', 'success', { itemName: itemForCart.name });
    }
  }
}); // Local cart management; backend validates at booking time. [web:54]

// Remove from cart
document.getElementById('cart-items-container').addEventListener('click', (e) => {
  if (e.target.classList.contains('remove-from-cart-btn')) {
    const treatmentId = parseInt(e.target.dataset.id);
    const itemIndex = cart.findIndex(item => item.id === treatmentId);
    if (itemIndex > -1) { cart.splice(itemIndex, 1); }
    renderCart();
    updateCartBadge();
  }
}); // UI only. [web:60]

// --- BOOKING LOGIC ---
function populateBookingSummary() {
  const list = document.getElementById('booking-treatments-list');
  if (!list) return;
  list.innerHTML = '';
  const submitButton = document.querySelector('#booking-form button[type="submit"]');

  if (cart.length === 0) {
    list.innerHTML = `<p class="text-sage-700">${getTranslation('booking_cart_empty')}</p>`;
    if (submitButton) submitButton.classList.add('hidden');
    return;
  }

  if (submitButton) submitButton.classList.remove('hidden');

  cart.forEach(item => {
    const itemDiv = document.createElement('div');
    itemDiv.className = 'flex justify-between items-center';
    itemDiv.innerHTML = `<span>${item.name}</span> <span class="font-medium">₹${item.price}</span>`;
    list.appendChild(itemDiv);
  });

  const { platformFee, total } = calculateTotal();
  if (platformFee > 0) {
    const feeDiv = document.createElement('div');
    feeDiv.className = 'flex justify-between items-center text-sm text-sage-700 pt-2';
    feeDiv.innerHTML = `<span>${getTranslation('cart_platform_fee')}</span> <span class="font-medium">₹${platformFee}</span>`;
    list.appendChild(feeDiv);
  }

  const totalDiv = document.createElement('div');
  totalDiv.className = 'flex justify-between items-center font-bold text-sage-900 border-t border-sage-200 mt-4 pt-2';
  totalDiv.innerHTML = `<span>${getTranslation('cart_total')}</span> <span>₹${total}</span>`;
  list.appendChild(totalDiv);

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('appointment-date').setAttribute('min', today);
} // Frontend summary before creating appointment; server will finalize. [web:54]

/*
document.getElementById('booking-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) { showToast("toast_must_be_logged_in", 'error'); return; }

  const { total } = calculateTotal();
  const appointmentData = {
    date: document.getElementById('appointment-date').value,
    time: document.getElementById('appointment-time').value,
    center: document.getElementById('appointment-center').value,
    practitioner: document.getElementById('appointment-practitioner').value,
    treatments: cart.map(item => ({ id: item.id, name: item.name, price: item.price })),
    totalPrice: total
  };

  try {
    await apiAppointmentsCreate(appointmentData); // Backend verifies token, writes to Atlas, and increments counts. [web:54]
    scheduledAppointmentsCount++;
    document.getElementById('confirmation-details').innerText = getTranslation('confirmation_details_template', {
      practitioner: appointmentData.practitioner,
      center: appointmentData.center,
      date: appointmentData.date,
      time: appointmentData.time
    });
    cart = [];
    updateCartBadge();
    showPage('confirmation-section');
  } catch (error) {
    console.error("Error booking appointment: ", error);
    showToast("toast_booking_error", 'error');
  }
}); // The secure pattern is backend-verified creation tied to uid. [web:54][web:60]
*/

// --- MY APPOINTMENTS LOGIC ---
async function fetchAndDisplayAppointments() {
  const user = auth.currentUser;
  if (!user) return;
  const appointmentsList = document.getElementById('appointments-list');
  appointmentsList.innerHTML = `<p class="text-center text-sage-700">${getTranslation('appointments_loading')}</p>`;

  try {
    const { items } = await apiAppointmentsList(); // Token-verified list for current uid. [web:54]
    if (!items || items.length === 0) {
      appointmentsList.innerHTML = `
        <div class="text-center bg-cream-50 p-8 rounded-lg">
          <p class="text-xl text-sage-700 mb-4">${getTranslation('appointments_none')}</p>
          <button id="appt-book-now-btn" class="px-8 py-3 bg-sage-600 text-white rounded-full font-medium hover:bg-sage-700 transition">${getTranslation('book_a_treatment')}</button>
        </div>`;
      document.getElementById('appt-book-now-btn').addEventListener('click', () => {
        renderTreatments();
        showPage('treatments-section');
      });
      return;
    }

    const upcomingAppointments = [], pastAppointments = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);

    for (const appt of items) {
      const apptDate = new Date(appt.date);
      if (apptDate >= today && appt.status !== 'Cancelled') upcomingAppointments.push(appt);
      else pastAppointments.push(appt);
    }

    appointmentsList.innerHTML = '';
    if (upcomingAppointments.length > 0) {
      const upcomingHeader = `<h3 class="text-3xl font-serif font-light tracking-wide text-sage-900 mb-4 border-b border-sage-200 pb-2">${getTranslation('appointments_upcoming')}</h3>`;
      const upcomingHtml = upcomingAppointments.map(appt => renderAppointmentCard(appt)).join('');
      appointmentsList.innerHTML += `<div>${upcomingHeader}${upcomingHtml}</div>`;
    }
    if (pastAppointments.length > 0) {
      const pastHeader = `<h3 class="text-3xl font-serif font-light tracking-wide text-sage-900 mb-4 border-b border-sage-200 pb-2 mt-10">${getTranslation('appointments_past')}</h3>`;
      const pastHtml = pastAppointments.map(appt => renderAppointmentCard(appt, true)).join('');
      appointmentsList.innerHTML += `<div>${pastHeader}${pastHtml}</div>`;
    }
  } catch (error) {
    console.error("Error fetching appointments:", error);
    showToast("toast_appointments_load_error", 'error');
  }
} // Server handles filtering and security; client renders lists. [web:54]

function renderAppointmentCard(appt, isPast = false) {
  const treatmentsHtml = appt.treatments.map(t => `<li class="ml-4 font-text">${t.name} (₹${t.price})</li>`).join('');
  const date = new Date(appt.date);
  const lang = getCurrentLanguage();
  const formattedDate = date.toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric' });

  let actionButtons = '';
  if (appt.status === 'Cancelled' || isPast) {
    actionButtons = `<button data-treatments='${JSON.stringify(appt.treatments)}' class="book-again-btn px-4 py-2 text-sm bg-sage-600 text-white rounded-full font-medium hover:bg-sage-700 transition">${getTranslation('book_again_btn')}</button>`;
  } else {
    actionButtons = `<button data-id="${appt.id}" data-treatments='${JSON.stringify(appt.treatments)}' class="reschedule-btn px-4 py-2 text-sm bg-white border border-sage-300 text-sage-800 rounded-full font-medium hover:bg-sage-50 transition mr-2">${getTranslation('reschedule_btn')}</button>
                     <button data-id="${appt.id}" class="cancel-btn px-4 py-2 text-sm bg-red-100 border border-red-200 text-red-700 rounded-full font-medium hover:bg-red-200 transition">${getTranslation('cancel_btn')}</button>`;
  }

  return `
    <div class="bg-cream-50 p-6 rounded-2xl shadow-md border border-sage-100 mb-4 ${isPast || appt.status === 'Cancelled' ? 'opacity-60' : ''}">
      <div class="flex flex-col sm:flex-row justify-between sm:items-start">
        <div>
          <h3 class="text-2xl font-serif font-bold text-sage-900">${formattedDate} at ${appt.time}</h3>
          <p class="text-base text-sage-700 mt-1">${getTranslation('appointment_details_template', {practitioner: appt.practitioner, center: appt.center})}</p>
          <p class="text-base text-sage-600 mt-2 font-medium">${getTranslation('appointment_status_label')}: <span class="font-bold">${appt.status}</span></p>
        </div>
        <p class="text-2xl font-serif font-bold text-sage-800 mt-2 sm:mt-0">₹${appt.totalPrice}</p>
      </div>
      <div class="border-t border-sage-200 mt-4 pt-4">
        <h4 class="font-semibold text-sage-700 mb-2">${getTranslation('appointment_treatments_booked')}:</h4>
        <ul class="list-disc list-inside text-sage-800 space-y-1">${treatmentsHtml}</ul>
      </div>
      <div class="border-t border-sage-200 mt-4 pt-4 text-right">
        ${actionButtons}
      </div>
    </div>`;
} // UI templating for appointments; no backend here. [web:60]

document.getElementById('appointments-list').addEventListener('click', async (e) => {
  const user = auth.currentUser; if (!user) return;

  if (e.target.classList.contains('cancel-btn')) {
    const docId = e.target.dataset.id;
    if (confirm(getTranslation('confirm_cancel_appointment'))) {
      try {
        await apiAppointmentsCancel(docId); // Backend checks ownership and updates status. [web:54]
        showToast('toast_appointment_cancelled', 'success');
        fetchAndDisplayAppointments();
      } catch (error) {
        console.error("Error cancelling appointment:", error);
        showToast("toast_appointment_cancel_error", 'error');
      }
    }
  }

  /*
  if (e.target.classList.contains('reschedule-btn') || e.target.classList.contains('book-again-btn')) {
    const treatmentsToBook = JSON.parse(e.target.dataset.treatments);
    const confirmationKey = e.target.classList.contains('reschedule-btn') ? 'confirm_reschedule' : 'confirm_book_again';
    if (confirm(getTranslation(confirmationKey))) {
      if (e.target.classList.contains('reschedule-btn')) {
        const docId = e.target.dataset.id;
        try {
          await apiAppointmentsCancel(docId); // Mark old appointment as Cancelled on server. [web:54]
        } catch (error) {
          console.error("Error cancelling for reschedule:", error);
          showToast("toast_reschedule_error", 'error');
          return;
        }
      }
      cart = treatmentsToBook.map(t => {
        const originalTreatment = treatments.find(ot => ot.id === t.id);
        return { ...originalTreatment, name: t.name };
      });
      updateCartBadge();
      populateBookingSummary();
      showPage('booking-section');
    }
  }
  */
}); // Client delegates state changes to backend securely by token. [web:54]

// --- MY WELLNESS PLAN LOGIC ---
async function fetchAndDisplayPlan() {
  const container = document.getElementById('wellness-plan-content');
  const user = auth.currentUser; if (!user) return;

  container.innerHTML = `<p class="text-center text-sage-700">${getTranslation('plan_loading')}</p>`;

  try {
    const { user: data } = await apiGetProfile(); // Read dosha from MongoDB profile. [web:54]
    if (!data || !data.dosha) {
      container.innerHTML = `<div class="bg-cream-50 p-8 rounded-2xl shadow-md border border-sage-100 text-center">
        <h3 class="text-3xl font-serif text-sage-900 mb-4">${getTranslation('plan_none_title')}</h3>
        <p class="text-sage-800">${getTranslation('plan_none_prompt')}</p>
      </div>`;
      return;
    }

    const userDosha = data.dosha;
    const allPlans = getTranslation('plan_recommendations');
    const plan = allPlans[userDosha];

    const dietHtml = plan.diet.map(item => `<li class="flex items-start">
      <svg class="w-6 h-6 text-sage-500 mr-3 flex-shrink-0 mt-1" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>
      <span class="font-text text-sage-800">${item}</span>
    </li>`).join('');

    const lifestyleHtml = plan.lifestyle.map(item => `<li class="flex items-start">
      <svg class="w-6 h-6 text-sage-500 mr-3 flex-shrink-0 mt-1" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>
      <span class="font-text text-sage-800">${item}</span>
    </li>`).join('');

    container.innerHTML = `
      <div class="bg-cream-50 p-8 rounded-2xl shadow-md border border-sage-100">
        <div class="text-center border-b border-sage-200 pb-6 mb-6">
          <h3 class="text-4xl font-serif font-bold text-sage-900">${plan.title}</h3>
        </div>
        <p class="font-text text-center text-xl text-sage-800 italic mb-6">"${plan.focus}"</p>
        <div class="mb-6">
          <h4 class="text-2xl font-serif text-sage-800 mb-3">${getTranslation('plan_diet_advice')}</h4>
          <ul class="space-y-2">${dietHtml}</ul>
        </div>
        <div>
          <h4 class="text-2xl font-serif text-sage-800 mb-3">${getTranslation('plan_lifestyle_advice')}</h4>
          <ul class="space-y-2">${lifestyleHtml}</ul>
        </div>
      </div>
    `;
  } catch (error) {
    console.error("Error fetching user profile for plan:", error);
    showToast("toast_plan_load_error", 'error');
  }
} // Reads profile via backend to derive plan content client-side. [web:54]

// --- PROGRESS CHART LOGIC (client-only sample data) ---
const sampleChartData = {
  weight: { labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'], data: [75, 74.5, 74, 73, 72.5, 72] },
  sleep: { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], data: [6, 7, 6.5, 8, 7.5, 8.5, 8] },
  bp: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], data: [130, 128, 125, 126, 124, 122] }
}; // Demo data; replace with backend data later if needed. [web:60]

const chartStyleConfig = {
  weight: { borderColor: '#456334', backgroundColor: 'rgba(69, 99, 52, 0.1)' },
  sleep: { borderColor: '#8faa76', backgroundColor: 'rgba(143, 170, 118, 0.1)' },
  bp: { borderColor: '#b3c49c', backgroundColor: 'rgba(179, 196, 156, 0.1)' }
}; // Style tokens for charts; client-only. [web:60]

function renderProgressChart(metric = 'weight') {
  const ctx = document.getElementById('progressChart').getContext('2d');
  const chartData = sampleChartData[metric];
  const style = chartStyleConfig[metric];

  if (progressChart) progressChart.destroy();

  progressChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: chartData.labels,
      datasets: [{
        label: getTranslation(`chart_label_${metric}`),
        data: chartData.data,
        borderColor: style.borderColor,
        backgroundColor: style.backgroundColor,
        borderWidth: 3,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: false, grid: { color: '#e8ede0' }, ticks: { font: { size: 14, family: "'Inter', sans-serif" }, color: '#39502c' } },
        x: { grid: { display: false }, ticks: { font: { size: 14, family: "'Inter', sans-serif" }, color: '#39502c' } }
      },
      plugins: { legend: { labels: { font: { size: 16, family: "'Crimson Text', serif" }, color: '#39502c' } } }
    }
  });
} // Frontend-only visualization; no backend dependency. [web:60]

document.getElementById('chart-filters').addEventListener('click', (e) => {
  if (e.target.classList.contains('chart-btn')) {
    document.querySelectorAll('.chart-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    renderProgressChart(e.target.dataset.chart);
  }
}); // Chart tab switching; client-only. [web:60]

// --- FEEDBACK & EMERGENCY FORMS ---
document.getElementById('feedback-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser; if (!user) { showToast("toast_must_be_logged_in", 'error'); return; }

  const ratingInput = document.querySelector('input[name="rating"]:checked');
  if (!ratingInput) { showToast("toast_rating_required", 'error'); return; }

  try {
    await apiFeedbackCreate({
      rating: parseInt(ratingInput.value),
      comments: document.getElementById('feedback-comments').value
    }); // Backend uses verified uid to attribute feedback safely. [web:54]
    showToast('toast_feedback_success', 'success');
    document.getElementById('feedback-form').reset();
    showPage('dashboard-section');
  } catch (error) {
    console.error("Error submitting feedback:", error);
    showToast("toast_feedback_error", 'error');
  }
}); // Secure create via backend after token verification. [web:54]

document.getElementById('emergency-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser; if (!user) { showToast("toast_must_be_logged_in", 'error'); return; }

  try {
    await apiEmergencyCreate({
      symptoms: document.getElementById('emergency-comments').value
    }); // Backend sets status and timestamp with verified uid. [web:54]
    showToast('toast_emergency_success', 'success');
    document.getElementById('emergency-form').reset();
    showPage('dashboard-section');
  } catch (error) {
    console.error("Error submitting emergency form:", error);
    showToast("toast_emergency_error", 'error');
  }
}); // Secure write via backend; no client-side DB credentials. [web:54]

// --- ALL BUTTON EVENT LISTENERS & INITIAL LOAD ---
document.addEventListener('DOMContentLoaded', () => {
  const savedLanguage = localStorage.getItem('selectedLanguage') || 'en';
  languageSwitcher.value = savedLanguage;
  translatePage();

  document.getElementById('treatments-btn').addEventListener('click', () => { renderTreatments(); showPage('treatments-section'); }); // UI flow only. [web:60]
  // document.getElementById('book-appointment-btn').addEventListener('click', () => {
  //   if (cart.length === 0) { renderTreatments(); showPage('treatments-section'); }
  //   else { populateBookingSummary(); showPage('booking-section'); }
  // }); // Client prep before hitting backend on submit. [web:54]
  document.getElementById('appointments-btn').addEventListener('click', () => { fetchAndDisplayAppointments(); showPage('appointments-section'); }); // Loads from backend upon open. [web:54]
  document.getElementById('plans-btn').addEventListener('click', () => { fetchAndDisplayPlan(); showPage('plans-section'); }); // Reads profile via backend. [web:54]
  document.getElementById('charts-btn').addEventListener('click', () => { showPage('charts-section'); renderProgressChart(); }); // Client-only charts. [web:60]
  document.getElementById('feedback-btn').addEventListener('click', () => showPage('feedback-section')); // UI only. [web:60]
  document.getElementById('emergency-btn').addEventListener('click', () => showPage('emergency-section')); // UI only. [web:60]
  document.getElementById('cart-icon').addEventListener('click', () => { renderCart(); showPage('cart-section'); }); // UI only. [web:60]

  document.getElementById('confirmation-done-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  // document.getElementById('cart-checkout-btn').addEventListener('click', () => { populateBookingSummary(); showPage('booking-section'); }); // Client prep for backend submit. [web:54]

  // Back buttons
  document.getElementById('treatments-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  document.getElementById('cart-back-btn').addEventListener('click', () => showPage('treatments-section')); // UI only. [web:60]
  document.getElementById('booking-back-btn').addEventListener('click', () => showPage('cart-section')); // UI only. [web:60]
  document.getElementById('appointments-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  document.getElementById('plans-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  document.getElementById('charts-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  document.getElementById('feedback-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
  document.getElementById('emergency-back-btn').addEventListener('click', () => showPage('dashboard-section')); // UI only. [web:60]
}); // Standard DOM bootstrap; backend used only on data actions. [web:60]