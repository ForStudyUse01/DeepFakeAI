## 🔎 SafeReturn – City-wide Lost & Found (Prototype)

A responsive, accessible, role-based lost & found platform connecting Citizens, Institutions, and Police in one place.
✨ Includes landing content, login/signup portals, client-side session handling, and role dashboards.

### 📌 Contents
- Overview
- Project Explanation
- Tech Stack
- Project Structure
- Getting Started
- Usage Guide
- Implementation Details
- Troubleshooting
- Notes & Limitations

### 📝 Overview
- SafeReturn is a front-end UX prototype (no backend)
- All data is stored in the browser via localStorage
- Goal: demonstrate user flows, dashboards, and role interactions for reuniting people with lost items

### 🎯 Project Explanation
**Purpose** → Reduce friction in lost & found recovery with a single, shared platform.

**Audience**
- 👤 Citizens → Report / track lost & found items
- 🏢 Institutions → Manage on-premise lost & found
- 👮 Police → Verify claims, ensure secure returns

**Prototype Scope**
- Landing page w/ project value & features
- Role-based portals (User, Institution, Police)
- Client-side login/signup flows (stored locally)
- Dashboards showing role-specific content

**How It Works**
- Signup/Login → session stored in localStorage
- Redirect → role-based dashboard auto-loaded
- Logout → clears session & resets UI

**Future Enhancements**
- Real authentication & backend APIs
- Image + AI matching (object detection, similarity search)
- Geolocation + map integration for found items
- Push notifications + email alerts
- Admin tools, audit logs, and role-based authorization

### 🛠 Tech Stack
- HTML5 + CSS3 (custom design tokens)
- TailwindCSS (CDN) → used on forms for utility classes
- Vanilla JavaScript → session management + UI behavior

### 📂 Project Structure
```
.
├─ index.html                   # Landing page + dashboards
├─ login-user.html              # Citizen portal
├─ login-institution.html       # Institution portal
├─ login-police.html            # Police portal
└─ assets/
   ├─ css/style.css             # Custom design system
   ├─ js/app.js                 # Nav, session mgmt, dashboards
   └─ icons/favicon.svg         # App icon
```

### 🚀 Getting Started
**Prerequisites**
- Modern browser (Chrome/Edge/Firefox/Safari)
- Either:
  - Python 3 (simplest), or
  - Node.js (for `npx serve`)

**Run Locally**
- Windows (PowerShell):
```powershell
cd "C:\Users\ASUS\Projects\New folder (2)"
python -m http.server 5173 --bind 127.0.0.1
```

- macOS/Linux:
```bash
cd "/path/to/Projects/New folder (2)"
python3 -m http.server 5173 --bind 127.0.0.1
```

- Node.js:
```bash
cd "/path/to/Projects/New folder (2)"
npx --yes serve -s . -l 5173
```

Open in browser → http://127.0.0.1:5173

### 📖 Usage Guide
Login/Signup via portals:
- 👤 Citizens → `login-user.html`
- 🏢 Institutions → `login-institution.html`
- 👮 Police → `login-police.html`

Dashboards auto-render after login:
- `#user-dashboard`
- `#institution-dashboard`
- `#police-dashboard`

Logout clears session & returns to landing.

### ⚙️ Implementation Details
- Responsive UI → mobile-first + breakpoints
- Accessible nav → semantic `nav` + `aria-expanded`
- JavaScript → nav toggle, smooth scroll, session/dashboards

LocalStorage Keys:
- `safereturn.session` → active session
- `safereturn.user` → citizen data
- `safereturn.institution` → institution data
- `safereturn.police` → police data

### 🛠 Troubleshooting
- ❌ Site not loading → Use 127.0.0.1 instead of localhost
- ⚠️ Port conflict → Change 5173 to 8000/5500
- ❌ Login fails → Signup first before logging in
- 🧹 Wrong dashboard → Clear session or Logout

### ⚡ Notes & Limitations
- Prototype only → Not secure, no backend
- Password hashing, validations, APIs missing
- Future version → Cloud DB + AI matching + real auth

❤️ Made by Team ByteSize × AI
