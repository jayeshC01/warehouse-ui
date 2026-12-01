# AI usage

> Covers the backend (warehouse-api) and the UI (warehouse-ui). Hosting will be added when it is done.

## Tools

- **Claude Code** (Anthropic's coding agent in the terminal), running Claude Opus 5.5. For the UI, two
  Claude Code sessions worked in parallel: one built the login page, app shell, shared components and
  security changes; the other built the map, shuttle, users and dashboard pages.

## How the work was divided

**I directed the work and made every design decision.** I set the goals one step at a time, pointed
Claude at the structure and conventions to follow (my own Spring project, Sujalam Agro Foods), reviewed
each step and asked for changes. When Claude raised options or risks, I decided which to take, changed
them, or rejected them.

**Claude implemented.** It wrote the code, SQL migrations, tests, README and these drafts to my
direction, ran the tests and live checks, and reported results back to me before I approved each commit.
I approved every commit message, and nothing was pushed without my explicit go-ahead.

## Decisions I made and directions I gave

### Backend

- **Structure**: mirror my Spring project. `model/{db,request,response,exception,constants}`, everything for
  the filter chain under `security/`, `services/`, `resources/`, and a `config/` package. Separate request
  and response classes so internal fields never reach the client.
- **Database**: Flyway-style versioned SQL files instead of generated migrations: one file per table,
  new versions for changes, applied files never edited. Fixed data (locations, shuttle) inserted in SQL;
  demo accounts and sample history in the seed command.
- **Authentication**: after comparing it with encrypting user details into the token, I chose opaque
  tokens looked up in the database, with the user's role loaded into the security context on every request.
- **Errors**: one global error handler class and a standard error body `{code, message, requestId}`, as in
  my Spring project.
- **Request tracing**: my idea to add a request logging filter that gives every request an ID, returns it
  in the response and error body, and prints it on every log line, the same way I do it in my Spring
  project.
- **Login protection**: lock login for 1 minute after 3 failed attempts. Also asked how a different IP is
  treated, and accepted the per-username-and-IP design.
- **Users**: one admin only; explicit block/unblock endpoints; usernames case-insensitive (`RAVI` = `ravi`);
  password errors must say exactly what is wrong; pagination wherever lists can grow.
- **Integrity**: all update operations atomic (transactions, as with Spring's `@Transactional`), and
  concurrency fixed straight away rather than deferred, including duplicate usernames and the password
  reset vs login race.
- **Locking**: I asked for optimistic and pessimistic locking so that two admins updating the same record
  or performing the same operation can't overwrite each other's data. The user row is locked during a
  change and a `version` check refuses updates made from an out-of-date screen (`409 USER_CHANGED`).
- **Idempotency**: my idea. I asked whether duplicate requests from double-clicks or network retries could
  repeat an operation and had `Idempotency-Key` support added, following the idempotency approach of my
  Spring project's order endpoint.
- **Operations**: a daily scheduler to clear expired tokens; audit logs of admin actions; logging of
  failed logins; HTTP hardening; CI on every push.
- **Production readiness**: I asked what would make the API closer to production grade, then used Claude to
  build a production Docker image (gunicorn, non-root), make the lockout and rate limits work across
  several server processes, add request rate limits, and add lint, dependency audit, coverage and
  Dependabot to CI.
- **Sessions**: accepted fixed 1-hour sessions, with the UI returning to login, rather than sliding expiry.
- **Tests**: only tests for behaviour that matters, in one test file per feature. I rejected an
  early version with 23 tests for one feature as testing implementation details.
- **Style**: sparse, plain comments like my own code, no generated-looking explanations.

### UI

- **Structure**: follow my Next.js project (sujalam-agro-foods-web): pages under `app/`, reusable pieces in
  `components/common`, page-specific components in their own folders, API and auth code in `lib/`,
  kebab-case file names. Kept this repo's Vite + MUI + React Query setup rather than Next.js and
  Tailwind, copying only the folder structure.
- **One page at a time**: login first, then the app shell, then each page, with a design I could look at
  and approve before moving on. I asked for an attractive design that works on phones and desktops.
- **Configured against my backend**: the API client follows the backend's error format
  (`{code, message, requestId}`), the token header and the `Idempotency-Key` support, and shows the API's
  own messages and the request ID on errors.
- **Review against the brief**: Made Claude check every page against the brief, then split the parallel
  session's two large commits into one commit per page with clear messages.
- **Reusable components**: Used Claude to find repeated code and extract common components:
  `StatusPill`, `FormDialog`, `QueryContent` (loading / error with retry / content), `SectionCard`,
  `Legend`, `RefreshButton`, and a shared `tests/support.ts` for sign-in and API helpers.
- **Frontend security review**: Used Claude to review the UI as an architect and a frontend security
  developer (XSS and similar), list the risks, then fix the easy ones. I kept the header token in
  `localStorage` (my earlier decision against cookies) and had it protected by a strict CSP instead.
- **Playwright traces off**: traces record the auth header and typed passwords, and the brief says to keep
  passwords out of test logs. I chose to keep them off entirely rather than add a switch.

## How the output was checked

After each feature implementation, made Claude run the implemented code on multiple scenarios to detect
bugs and fix them, and approved the feature only after the fixes were re-checked.

### Backend

- **Scenario runs**: Made Claude run a 117-check script against a fresh database, set up the way the
  evaluator will set it up (`migrate`, then `seed_demo` twice), covering every endpoint, role, validation
  rule and error code, plus a real 60-second lockout.
- **Concurrency scenarios**: Made Claude run the implemented code with parallel requests on SQLite and PostgreSQL:
  simultaneous loads and unloads of one cell, parallel creates of `name`/`NAME`, a password reset racing a
  login, double-clicked requests with the same idempotency key, and two admin sessions changing the same
  user at the same moment and from an out-of-date screen.
- **Automated tests**: Used Claude to write 63 Django tests, including 7 threaded concurrency tests, and
  made it run them on SQLite and PostgreSQL 17 (in Docker); GitHub Actions runs both on every push, with
  lint, a dependency vulnerability audit and a 90% coverage minimum.
- **Production mode**: Made Claude run the server with `DJANGO_ENV=production` to confirm the HTTPS
  redirect, HSTS and that the health check still answers over plain HTTP.
- I reviewed the code, the structure and every commit message before approving.

### UI

- **Playwright**: 19 end-to-end tests across login, map, shuttle, dashboard and users, run against the
  real UI and API. Made Claude run the suite twice in a row on the same database to prove it is
  repeatable, against both the dev server and the production build.
- **Every page, role and screen size**: Made Claude render all pages for all three roles at phone
  (390 px), tablet (768 px) and desktop (1440 px) sizes, 45 renders, checking the right page or redirect,
  no horizontal scrolling, no console errors and that stock controls appear only for admin and technician.
- **Phone flows**: side menu, location drawer with unload confirmation, load dialog with validation
  errors, create-user dialog, checked from screenshots.
- **Screenshot comparison after refactors**: after extracting the common components, made Claude compare
  screenshots of every page and dialog with the previous ones to confirm nothing changed visually.
- **Security checks on the production build**: headers present, no CSP violations on any page, fonts
  served from the app itself, the app refuses to render inside a foreign iframe, and logout in one tab
  signs out the others.
- Type-check, lint and `npm audit` (0 vulnerabilities) before every commit.


## Bugs detected in the scenario runs and fixed

### Backend

- The login rate limit could be bypassed by sending a fake `X-Forwarded-For` header on each attempt.
  Reproduced live, fixed, re-tested.
- Two parallel requests could create `race1` and `RACE1` (both got 201). Fixed with a case-insensitive
  unique index; re-tested: 201 + 409.
- A password reset could be beaten by a login already in progress. Fixed with row locks; verified on
  PostgreSQL.
- Unloading from a map that was a few seconds out of date could remove a different pallet. Fixed by
  sending the id of the pallet the user saw (`409 PALLET_CHANGED`).
- The browser would have blocked the `Idempotency-Key` header (CORS). Fixed and checked with a preflight
  request.
- The HTTPS redirect would have made hosting health checks fail. Exempted `/health/`; checked in
  production mode.
- The first sample history was a flat line and depended on the time of day the seed ran. Re-anchored to
  fixed days so every setup gives the same chart.
- Audit lines could be written before a transaction committed. Moved to `on_commit`.

### UI

- If another tab signed in as a different user, the first tab kept showing the old user and role while
  sending the new user's token. Fixed by syncing tabs on the token change.
- A dashboard test only passed on a fresh database: earlier runs' pallets pushed a seed pallet off the first
  page. Rewritten to search for its pallets; now passes on repeated runs.
- On phones, recent-activity rows were cramped and cut off usernames. The time now sits on its own line.
- After the component refactor, the users table and pagination bar had extra padding (a responsive default
  couldn't be overridden). Caught by the screenshot comparison and fixed.
- Five test files had copied helpers that fell back to a different API address than the UI. Moved to one
  shared helper that reads the address the same way as the UI.
- `.env.example` said to copy it to `.env.local`, but neither the build nor Playwright read that file.
  Fixed; shell variables still take priority.

### Frontend security fixes

- No Content-Security-Policy: added a strict CSP (scripts only from the app, API calls only to the
  configured API) as a backstop against XSS and token theft.
- Clickjacking: the app can no longer be framed by another site (`frame-ancestors 'none'`,
  `X-Frame-Options: DENY`).
- Missing headers: added `nosniff`, `Referrer-Policy`, `Permissions-Policy` and HSTS.
- Google Fonts sent every visitor's IP to Google: font now bundled with the app.
- Playwright traces would have stored tokens and passwords: turned off.
- Logout in one tab left other tabs showing data: tabs now sign out together.
- The idempotency-key fallback used `Math.random`: now uses `crypto.getRandomValues`.

## Corrections to Claude's work

### Backend

- Made Claude cut the test suite back to behaviour tests, with one test file per feature.
- Made Claude match the structure of my project and rewrite comments in my style.
- Made Claude replace a generic password error with messages naming the exact rule broken.
- I first deferred the concurrency fixes, then decided they belonged in the core work and made Claude
  implement them immediately.
- Bugs in Claude's own test scripts were detected in the scenario runs and fixed: shell-quoting errors
  (the API correctly rejected the malformed JSON) and leftover rows from a manual database cleanup that
  broke a later local migration.

### UI

- Made Claude follow my project's folder structure and put shared components in `common`.
- Claude's first full test run after the parallel session's work pointed at the wrong API port; five
  tests failed in setup until the address was set the way the evaluator sets it.
- The first version of the component refactor changed the layout (padding); made Claude fix it before
  committing.
- I chose to keep Playwright traces off instead of the opt-in switch Claude suggested.

## Remaining uncertainty

- Behaviour on the free hosting platform (cold starts, several workers, scheduler timing) is not verified yet.
- The lockout does not stop password guessing spread across many IPs (documented as deferred).
- The UI loads as one ~1.1 MB bundle; pages are not loaded on demand.
- Hosting: not done yet, so cold starts and the hosted security headers are not verified.
