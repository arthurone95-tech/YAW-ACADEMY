# YAW Academy Portal

Multi-page public website plus a Firebase-backed role portal for **YAW Academy**, a
Crèche-to-JHS institution in Ghana. The platform centralizes school information,
announcements, and academic results for students, teachers, and administrators.

## Features

- **Public site** — Home, About, School Levels, History, Code of Ethics, Careers,
  Gallery, News & Announcements, and Contact pages. Responsive across desktop,
  tablet, and mobile.
- **Interactive academic calendar** — 2026/2027 term dates and key events.
- **Role portal** — Login routes to an admin, teacher, or student dashboard based
  on the user's Firebase Auth role.
- **Announcements** — Admin can create targeted announcements (public / student /
  teacher); the public archive on `news.html` shows only public ones.
- **Results** — Teachers enter results for their assigned classes; class positions
  are computed per class/academic year; admins view report cards; students see
  their latest results. Results export as CSV and print to A4 report cards.
- **User management** — Admins can view, edit, soft-deactivate, and reactivate
  students and teachers (records and result history are kept).
- **XSS hardening** — All Firestore/user text is escaped before being rendered.

## Tech Stack

- **HTML5 / CSS3 / JavaScript (vanilla)** — multi-page front end, no build step
- **Firebase** — Auth, Firestore (credentials via the compat SDK in `js/firebase-config.js`)
- **Firestore security rules** — versioned in `firestore.rules` (deploy to staging
  before production)

## Project Structure

```
├── index.html              # Home page (public)
├── about.html, levels.html, history.html, ethics.html,
│   careers.html, gallery.html, contact.html, news.html   # public pages
├── login.html              # Portal login (role-aware routing)
├── admin-dashboard.html    # Admin: users, announcements, results, report cards
├── teacher-dashboard.html  # Teacher: roster, enter/view results
├── student-dashboard.html  # Student: news, profile, latest results
├── view-results.html       # Full results / report-card view
├── enter-results.html      # Result entry
├── school-results.html     # School-wide results
├── js/
│   ├── firebase-config.js  # Firebase init + env/config
│   ├── school-data.js      # Single source of truth: classes, subjects, grading
│   ├── auth.js             # Login/session/role guards, showMessage helper
│   ├── utils.js            # AppUtils: sanitize, toast, confirm, error handling, sidebar
│   ├── announcements.js    # Announcement CRUD + public/student/teacher loaders
│   ├── admin.js, teacher.js, student.js          # dashboard logic
│   ├── admin-results.js, teacher-results.js, student-results.js  # results
├── css/                    # Styles (layout, announcements, report cards, etc.)
├── images/                 # Site images and media
├── scripts/
│   ├── check-syntax.mjs    # Syntax-check every file in js/ (Node only)
│   └── check-links.mjs     # Flag dead relative links / missing local assets
├── docs/
│   ├── TEST-MATRIX.md      # Manual test matrix (run before each release)
│   ├── DATA-SCHEMA.md      # Firestore collections and fields
│   └── DEPLOY.md           # Rules deploy + hosting guidance
├── footer.html             # Shared footer (privacy/terms modals)
├── firestore.rules         # Firestore security rules (review + stage before deploy)
├── firebase.json           # Firebase project config (points at firestore.rules)
└── .firebaserc             # Default Firebase project (nanayawacademy)
```

## Getting Started

The site is static; no install or build is required. Serve the repo root with any
static server (e.g. `npx serve .` or Firebase Hosting). The portal requires a
Firebase project with Auth and Firestore enabled; create a `js/firebase-config.js`
from the Firebase console values.

## Checks

```bash
node scripts/check-syntax.mjs   # syntax-check all JS
node scripts/check-links.mjs    # flag dead links / missing assets
```

See `docs/TEST-MATRIX.md` for the manual regression checklist.

## Security

- Passwords are never stored in Firestore; authentication is handled by Firebase
  Auth (email + password / reset flow).
- Deactivated accounts (`isActive: false`) are blocked from signing in.
- Firestore rules enforce server-side access. Review `firestore.rules`, test in a
  **staging** project, then deploy per `docs/DEPLOY.md`.
- Do not commit `.env` files or real credentials. Keep the Firebase config's
  public API key restricted (allowed apps/domains, quotas) since client bundles
  are never fully secret.

## Author

Built independently by **Tahil Arthur** — [Prime Edge Studio](https://prime-edge-studio.netlify.app/)

## Status

Live portal, actively maintained. See the implementation plan
(`IMPLEMENTATION_PLAN.txt`) for phase history and open confirmations.
