# YAW ACADEMY Portal — Manual Test Matrix

Automated (build-less) checks:
- `node scripts/check-syntax.mjs` — syntax-checks every file in `js/`.
- `node scripts/check-links.mjs` — flags dead relative links / missing local assets.

Run the sections below before each release. Mark each row after verifying on the
target device (desktop, tablet, and phone where noted).

## 1. Public Site

| Check | Pass |
|---|---|
| index.html loads; hero slideshow advances; no console errors | |
| Header nav + hamburger sidebar open/close on mobile | |
| Footer loads (footer.html) with current year; Privacy/Terms modals open | |
| "View All News & Archives" and "Read More" open news.html | |
| news.html lists only `audience: 'public'` announcements, newest first | |
| careers.html application deadlines shown; Apply Now / job-description mailto work | |
| Calendar modal on index.html shows 2026/2027 terms; term nav switches cards | |
| Gallery images lazy-load; lightbox opens/closes | |
| All public pages render with no broken images after `check-links.mjs` | |

## 2. Authentication & Session

| Check | Pass |
|---|---|
| Login with valid admin/teacher/student credentials routes to the right dashboard | |
| Invalid credentials show a friendly toast, not an alert | |
| "Remember me" checked keeps the session after browser restart (LOCAL); unchecked uses SESSION | |
| Deactivated account (isActive: false) is blocked at login with a clear message | |
| Logout signs out; back-button cannot re-enter a dashboard | |
| Firebase CDN blocked -> persistent warning toast appears | |

## 3. Admin

| Check | Pass |
|---|---|
| Student table filters by status (Active/Inactive/All) | |
| Add / edit student prefills and saves; email read-only when editing; optional reset email | |
| Deactivate student removes access but keeps records; reactivate restores | |
| Teacher create/edit/deactivate/reactivate behaves the same | |
| Announcement create/delete uses toasts/confirm and updates counts | |
| Enrollment totals match Firestore population count | |

## 4. Results

| Check | Pass |
|---|---|
| Teacher can enter results for own classes; inactive students excluded from roster | |
| Class positions computed within class/academic year | |
| Admin school-results table renders report cards with escaped free text | |
| Student dashboard "My Results" lists latest 10 and links to full results | |
| View-results page prints cleanly (A4) and downloads CSV (BOM opens in Excel) | |
| Admin results CSV export produces correct rows | |

## 5. Responsive (check on 768px and 360px)

| Check | Pass |
|---|---|
| Dashboards: collapsible sidebar + hamburger on mobile | |
| Tables scroll or wrap without breaking layout | |
| Modals fit the viewport; touch targets >= 44px | |
| Report-card print layout unaffected on desktop | |

## 6. Security spot-checks

| Check | Pass |
|---|---|
| Entering `<script>alert(1)</script>` in a name/announcement renders inert text | |
| Firestore rules (staging) reject unauthorized reads/writes per role | |
| No passwords or secrets appear in browser storage or network payloads | |