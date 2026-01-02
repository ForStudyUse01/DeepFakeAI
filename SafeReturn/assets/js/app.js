// Mobile nav toggle
const navToggleButton = document.getElementById('navToggle');
const siteNav = document.getElementById('siteNav');
if (navToggleButton && siteNav) {
  navToggleButton.addEventListener('click', () => {
    const expanded = navToggleButton.getAttribute('aria-expanded') === 'true';
    navToggleButton.setAttribute('aria-expanded', String(!expanded));
    siteNav.style.display = expanded ? 'none' : 'flex';
  });

  // Ensure nav is visible on desktop after resize
  const syncNavOnResize = () => {
    if (window.innerWidth >= 920) {
      siteNav.style.display = 'flex';
      navToggleButton.setAttribute('aria-expanded', 'false');
    } else if (navToggleButton.getAttribute('aria-expanded') === 'false') {
      siteNav.style.display = 'none';
    }
  };
  window.addEventListener('resize', syncNavOnResize);
  // Initialize state on load
  syncNavOnResize();
}

// Set current year
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

// Smooth scroll for internal links
document.addEventListener('click', (e) => {
  const target = e.target;
  if (target instanceof Element && target.matches('a[href^="#"]')) {
    const id = target.getAttribute('href');
    if (id && id.length > 1) {
      const el = document.querySelector(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }
});

// Simple session handling and dashboards
(function () {
  const storageKey = 'safereturn.session';

  function saveSession(session) {
    localStorage.setItem(storageKey, JSON.stringify(session));
  }
  function loadSession() {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  }
  function clearSession() {
    localStorage.removeItem(storageKey);
  }

  function show(element) { element.classList.remove('hidden'); }
  function hide(element) { element.classList.add('hidden'); }

  const userSection = document.getElementById('user-dashboard');
  const instSection = document.getElementById('institution-dashboard');
  const policeSection = document.getElementById('police-dashboard');

  function renderDashboard(session) {
    if (!session) return;
    // Hide all
    [userSection, instSection, policeSection].forEach(s => s && hide(s));

    if (session.role === 'user' && userSection) {
      document.getElementById('dashUserName').textContent = session.name;
      document.getElementById('dashUserAge').textContent = String(session.age);
      document.getElementById('dashUserGender').textContent = session.gender;
      show(userSection);
      userSection.scrollIntoView({ behavior: 'smooth' });
    }
    if (session.role === 'institution' && instSection) {
      document.getElementById('dashInstName').textContent = session.name;
      document.getElementById('dashInstAge').textContent = String(session.age);
      document.getElementById('dashInstGender').textContent = session.gender;
      show(instSection);
      instSection.scrollIntoView({ behavior: 'smooth' });
    }
    if (session.role === 'police' && policeSection) {
      document.getElementById('dashPoliceName').textContent = session.name;
      document.getElementById('dashPoliceAge').textContent = String(session.age);
      document.getElementById('dashPoliceGender').textContent = session.gender;
      show(policeSection);
      policeSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleForm(formId, role) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const age = Number(data.get('age') || 0);
      const gender = String(data.get('gender') || '');
      if (!name || !age || !gender) { alert('Please fill all fields'); return; }
      const session = { role, name, age, gender };
      saveSession(session);
      renderDashboard(session);
    });
  }

  function bindLogout(buttonId) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      clearSession();
      [userSection, instSection, policeSection].forEach(s => s && hide(s));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  handleForm('userLoginForm', 'user');
  handleForm('instLoginForm', 'institution');
  handleForm('policeLoginForm', 'police');
  bindLogout('logoutBtnUser');
  bindLogout('logoutBtnInst');
  bindLogout('logoutBtnPolice');

  // Auto-render if session exists
  const existing = loadSession();
  if (existing) renderDashboard(existing);
})();


