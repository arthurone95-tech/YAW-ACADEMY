# YAW Academy Portal — Deploy & Hosting

## Firestore Rules (server-side security)

Rules live in `firestore.rules` and are referenced by `firebase.json`. They are
**not yet deployed**.

Important (as of this writing): the rules represent the intended security model
and must be tested in a **staging** Firebase project before they touch the live
`nanayawacademy` project. Deploying overly strict rules can break the running app,
so stage first.

Steps:

```bash
# 1. Optional: set the target project (staging!).
firebase use <staging-project-id>

# 2. Stage: deploy rules to the staging project and test per docs/TEST-MATRIX.md.
firebase deploy --only firestore:rules

# 3. Only after staging passes: switch to live and deploy.
firebase use nanayawacademy
firebase deploy --only firestore:rules
```

Review each matcher in `firestore.rules` against the documented schema
(`docs/DATA-SCHEMA.md`) and the manual access cases in `docs/TEST-MATRIX.md`
section 6 before deploying.

### Decisions encoded in the current rules
- Announcements are readable by signed-in roles only (Confirmed: not public-authored).
- Students may self-create their `users`, `students`, and `teachers` docs only
  with a non-admin role (the client SDK signs the newly created user in, so their
  own records are written under their session).
- No destructive deletes on `users`, `students`, `teachers`, or `results`; admins
  deactivate accounts instead (`isActive: false`).
- Results: admins full access; teachers for their own created results or students
  in their assigned classes; students read only their own.

## Hosting the static site

The front end is pure static HTML/CSS/JS and needs no build step. Serve the repo
root from:

- **Firebase Hosting** — add a `hosting` block to `firebase.json`, then
  `firebase deploy --only hosting`.
- **Netlify** — connect the repo; `netlify.toml` (now included) sets cache and
  security headers: long/immutable for `images/**`, `css/**`, `js/**`; revalidate
  for `*.html`.

### Header suggestions (static hosts)
```toml
# netlify.toml (committed to the repo)
[[headers]]
  for = "/images/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/css/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/js/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/*.html"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
```

Image re-encoding (WebP/AVIF) to reduce the ~120 MB asset size is a pending Phase 9
item and requires confirming the hosting provider first.

## Firebase config / secrets

- `js/firebase-config.js` holds the public web config. Keep the API key
  **restricted** in the Firebase console (authorized domains/apps, quotas); values
  in a client bundle are never truly secret.
- Never commit real secrets, `.env`, signing keys, or admin credentials.
- Keep `.env.example` documented with placeholders only.

## Pre-release checklist

1. `node scripts/check-syntax.mjs`
2. `node scripts/check-links.mjs`
3. Run `docs/TEST-MATRIX.md` on desktop, tablet, and phone.
4. Verify no `alert()`/`confirm()` remain (toasts and the `AppUtils.confirm` modal
   are used instead).
5. Confirm Firestore rules deployed to staging first, then live.
