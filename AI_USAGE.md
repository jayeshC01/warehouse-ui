# AI usage

> Covers the backend (warehouse-api), the UI (warehouse-ui) and hosting.

## Tools

- **Claude Code** (Anthropic's coding agent in the terminal), running Claude Opus 5.5. For the UI, two
  Claude Code sessions worked in parallel: one built the login page, app shell, shared components and
  security changes; the other built the map, shuttle, users and dashboard pages.

## How the work was divided

**I gave the direction and the implementation ideas, and made every design decision.**
- I set the goals one step at a time and guided the project structure completely.
- For each feature I gave the implementation idea, discussed its pros and cons with Claude, and chose the
  approach; when Claude raised other options or risks, I decided which to take, changed them or rejected them.
- Once a feature was implemented, I made Claude run the code through multiple scenarios to find bugs, and had
  every bug it found fixed and re-checked before approving the feature.
- I reviewed each step and asked for changes before approving it.

**Claude implemented.** It wrote the code, SQL migrations, tests and drafts of these documents to my direction,
ran the tests and live checks, and reported the results back to me before I approved each commit.

Every point under "Decisions" below was decided this way: my direction, a discussion of the trade-offs,
Claude's implementation, then scenario runs and fixes.

## Decisions I made and directions I gave

### Backend

- **Structure**: implemented a layered layout (`model/{db,request,response,exception,constants}`, `security/`,
  `services/`, `resources/`, `config/`) with separate request and response classes. This gives every rule one
  obvious place and keeps internal fields from ever reaching the client.
- **Database**: implemented Flyway-style versioned SQL files instead of generated migrations: one file per
  table, a new version for each change, and applied files never edited. Fixed data (locations, shuttle) is
  inserted in SQL, while demo accounts and sample history come from the seed command. This makes the database
  easy to change, shows exactly how the schema changed over time, and lets the same files run on SQLite and
  PostgreSQL.
- **Authentication**: I decided on opaque tokens stored (hashed) in the database instead of JWTs. Reason: a JWT's
  strength is stateless checking, useful when many services verify tokens without a shared store. This is one
  API on one database that needs logout, blocking and password reset to take effect immediately. With JWTs
  that would need short-lived tokens plus refresh tokens, or a server-side denylist, so I avoided that extra
  machinery: one indexed token lookup per request covers expiry, logout, password reset, blocking and role
  changes, and meets every requirement more simply.
- **Global error handling**: implemented one global error handler that catches every exception and returns a
  standard error body `{code, message, requestId}`. This lets the UI show every failure the same way, keeps
  stack traces out of responses and keeps the details in the log.
- **Request tracing**: I directed that every request gets a request ID, returned in the response and error body
  and printed on every log line, and that the UI shows it as "Reference" on errors. Reason: a user can report
  that reference, and searching the logs for it shows every line of that one failing request.
- **Login protection**: implemented a 1-minute lockout after 3 failed attempts, counted per username and IP.
  This stops password guessing without letting a stranger lock a user out everywhere.
- **Users**: implemented admin creation of other admins with admin accounts protected from changes, separate
  block and unblock endpoints, case-insensitive usernames, password errors that name the rule broken, and
  pagination on every growing list. This stops admins locking each other out, avoids look-alike accounts
  (`RAVI` and `ravi`) and keeps lists fast as they grow.
- **Integrity**: implemented one transaction per write and fixed concurrency straight away rather than
  deferring it, including duplicate usernames and a password reset racing a login. This means a failure never
  leaves half-done changes and simultaneous users can't corrupt data.
- **Locking**: I directed both pessimistic and optimistic locking on user changes. The row lock
  (`SELECT … FOR UPDATE`) queues the second of two simultaneous changes until the first commits; the `version`
  check then refuses it (`409 USER_CHANGED`) because the version it loaded is now out of date. Reason: the lock
  alone would only make the second change wait and then overwrite the first; with the version check, when two
  admins change the same user at once, one succeeds and the other safely fails.
- **Idempotency**: I directed `Idempotency-Key` support on load, unload and create user. The key is saved in
  the same transaction as the operation; a duplicate gets the stored response back, and the same key with a
  different request gets `422 IDEMPOTENCY_KEY_REUSED`. The request is compared by a hash of its parsed body
  with sorted keys, so a retry with the same fields in another order is still the same request. Reason: a
  double click or a retry after a lost response must not load a pallet twice or create two users.
- **Historical chart**: I decided that history is calculated from the recorded pallet movements, not stored as
  separate daily numbers. Reason: the chart always matches what really happened in the warehouse, and the same
  data always gives the same values, so every point can be explained and reproduced.
- **Operations**: implemented a daily cleanup job, audit logs of admin actions, logging of failed logins, HTTP
  hardening and CI on every push. This keeps tables small, shows who did what and catches problems before they
  reach users.
- **Production readiness**: implemented a production Docker image (gunicorn, non-root), lockout and rate
  limits shared across server processes, request rate limits, and lint, a dependency audit, coverage and
  Dependabot in CI. This lets the API run safely with several workers and keeps its dependencies patched.
- **Sessions**: implemented fixed 1-hour sessions, with the UI returning to login, rather than sliding expiry.
  This keeps tokens short-lived and the logic simple.
- **Tests**: implemented tests only for behaviour that matters, one test file per feature; an early version
  with 23 tests for one feature was rejected as testing implementation details. This keeps the suite readable
  and lets the code change without rewriting tests.

### UI

- **Structure**: implemented pages under `app/`, reusable pieces in `components/common`, page-specific
  components in their own folders, API and auth code in `lib/` and kebab-case file names, on Vite, MUI and
  React Query. This keeps pages thin and makes every piece easy to find.
- **One page at a time**: implemented the login page first, then the app shell, then each page, with each
  design approved before the next, and a design that works on phones and desktops. This allowed each page to
  be reviewed properly and problems caught early.
- **Connected to the backend**: implemented an API client that follows the backend's error format, token
  header and `Idempotency-Key` support, and shows the API's own messages and request ID. This keeps the UI and
  API consistent and makes every error traceable.
- **Reusable components**: extracted common reusable components (`StatusPill`, `FormDialog`, `QueryContent`,
  `SectionCard`, `Legend`, `RefreshButton`) and shared test helpers. This makes every dialog and card behave
  the same, and a fix is made once.
- **Frontend security**: implemented a strict Content-Security-Policy, clickjacking protection, security
  headers, a bundled font and sign-out across tabs, then analysed the UI again for remaining risks such as XSS
  and implemented the fixes feasible for now. The header token stays in `localStorage`, protected by the CSP.
  This stops injected scripts from running or sending the token anywhere.
- **Hosting**: chose Cloudflare (UI), Render (API) and Neon (database) on free plans; I created the accounts
  and entered all secrets myself. This keeps hosting free and keeps the hosted passwords and database string
  out of Claude's hands.
- **Playwright traces off**: turned traces off entirely, because they record the auth header and typed
  passwords. This keeps passwords out of test logs.

## How the output was checked

After each feature, I had Claude run the code through a set of scenarios to find bugs and fix them, and I
approved the feature only after the fixes were re-checked.

### Backend

- **Scenario runs**: Claude ran a 117-check script against a fresh database set up the way the evaluator sets
  it up (`migrate`, then `seed_demo` twice). It covered every endpoint, role, validation rule and error code,
  plus a real 60-second lockout.
- **Concurrency scenarios**: Claude ran parallel requests on SQLite and PostgreSQL: simultaneous loads and
  unloads of one cell, parallel creates of `name` and `NAME`, a password reset racing a login, double-clicked
  requests with the same idempotency key, and two admins changing the same user at the same moment.
- **Automated tests**: I had Claude write 66 Django tests, including 7 threaded concurrency tests, and run them
  on SQLite and PostgreSQL 17 (in Docker). GitHub Actions runs both on every push, together with lint, a
  dependency vulnerability audit and a 90% coverage minimum.
- **Production mode**: Claude ran the server with `DJANGO_ENV=production` to confirm the HTTPS redirect and
  HSTS, and that the health check still answers over plain HTTP.
- **Review**: I reviewed the code, the structure and every commit message before approving.

### UI

- **Playwright**: 26 end-to-end tests cover login, map, shuttle, dashboard, users and screen sizes against the
  real UI and API. I had Claude run the suite twice on the same database, against both the dev server and the
  production build, to prove it is repeatable.
- **Every page, role and screen size**: Claude rendered every page for all three roles at phone (390 px),
  tablet (768 px) and desktop (1440 px) sizes, 45 renders in all. Each was checked for the right page or
  redirect, no horizontal scrolling and no console errors, and stock controls appeared only for admin and
  technician.
- **Phone flows**: Claude ran the side menu, the location drawer with unload confirmation, the load dialog
  with validation errors and the create-user dialog on a phone-sized screen, and I checked them from
  screenshots.
- **Screenshot comparison after refactors**: after the common components were extracted, Claude compared
  screenshots of every page and dialog with the previous ones to confirm nothing had changed visually.
- **Security checks on the production build**: Claude confirmed that the headers were present, that no page
  caused a CSP violation, that fonts were served from the app itself, that the app refused to render inside a
  foreign iframe, and that logging out in one tab signed out the others.
- **Before every commit**: Claude ran the type-check, lint and `npm audit`, which reported 0 vulnerabilities.

## Bugs detected in the scenario runs and fixed

Each bug, then how it was fixed.

### Backend

- **Lockout bypass with a fake `X-Forwarded-For` header**: a new fake IP on each attempt avoided the lockout.
  Fixed by reading the client IP through DRF's `NUM_PROXIES` setting: locally the header is ignored and the real
  connection address is used; when hosted, only the one trusted proxy's entry is used. Claude reproduced the
  bypass live, then re-tested it after the fix.
- **Duplicate usernames differing only in case**: two parallel requests created `race1` and `RACE1`, both
  `201`. Fixed with a unique index on `LOWER(username)`, so the database rejects the second insert, which the
  API turns into `409 USERNAME_TAKEN`; the re-test gave one `201` and one `409`.
- **Password reset beaten by a login in progress**: a login running at the same moment as a reset could keep
  a token the reset should have ended. Fixed by having both lock the user row (`SELECT … FOR UPDATE`), so they
  run one after the other and the reset always revokes the login's token; verified on PostgreSQL.
- **Unload from an out-of-date map**: a map a few seconds old could unload a different pallet. Fixed by sending
  the id of the pallet the user saw; the API compares it with the pallet in the locked row and answers
  `409 PALLET_CHANGED` if they differ.
- **`Idempotency-Key` blocked by the browser**: CORS didn't list the header, so browsers would have refused to
  send it. Fixed by adding it to `CORS_ALLOW_HEADERS`; checked with a preflight request.
- **Health checks failing behind the HTTPS redirect**: hosts probe `/health/` over plain HTTP and would have
  received a redirect. Fixed by exempting `/` and `/health/` from the redirect (`SECURE_REDIRECT_EXEMPT`);
  checked in production mode.
- **Sample history that changed with the time of day**: the first seed gave a flat line that depended on when
  it ran. Fixed by anchoring every sample event to "N days ago at a fixed hour" relative to the seed day, so
  every fresh setup shows the same chart (5, 8, 11, 8, 10, 12, 9).
- **Audit lines for changes that rolled back**: an audit line could be written before its transaction
  committed. Fixed by writing audit lines through `transaction.on_commit`, so they appear only once the change
  is saved.

### UI

- **Stale user after a sign-in in another tab**: the first tab kept showing the old user and role while sending
  the new user's token. Fixed by listening for the token changing in `localStorage` and reloading the current
  user from `/api/auth/me/`.
- **Dashboard test that needed a fresh database**: earlier runs' pallets pushed a seed pallet off the first
  page. Fixed by searching for the specific seed pallets instead of relying on page 1; it now passes on repeated
  runs.
- **Cramped recent activity on phones**: rows cut off usernames. Fixed by moving the time onto its own line on
  small screens and letting the description wrap.
- **Extra padding after the component refactor**: the users table and pagination bar gained padding because a
  responsive default couldn't be overridden. Caught by the screenshot comparison and fixed with a `padding`
  option on the shared card component.
- **Test helpers pointing at a different API address**: five test files had copied helpers that fell back to a
  different address than the UI. Fixed by moving them into one shared helper that reads the address the same
  way as the UI.
- **Users test that failed on a busy database**: earlier runs had filled the first page of the users list, so a
  new user landed on page 2. Fixed by naming test users so the newest sorts first; the suite then passed twice.
- **`.env.local` ignored**: `.env.example` said to copy it to `.env.local`, but nothing read that file. Fixed by
  loading it in the build and Playwright configs, with shell variables still taking priority.

### Frontend security fixes

- **No Content-Security-Policy**: Claude added a strict CSP (scripts only from the app, network calls only to the
  configured API) to prevent an injected script from running or sending the login token to another site.
- **Clickjacking**: Claude added `frame-ancestors 'none'` and `X-Frame-Options: DENY` to prevent another site from
  showing the app in a hidden frame and tricking an admin into clicking, for example, "Block".
- **Missing headers**: Claude added
  - `X-Content-Type-Options: nosniff` to prevent the browser from running a file as a script when it was sent
    as another type;
  - `Referrer-Policy: no-referrer` to prevent page addresses from leaking to other sites through links;
  - `Permissions-Policy` to prevent the page from using the camera, microphone, location, payment or USB;
  - HSTS (`Strict-Transport-Security`) to prevent the app from ever being loaded over plain HTTP, where
    traffic and the token could be intercepted.
- **Google Fonts**: Claude bundled the font with the app to prevent every visitor's IP address being sent to Google.
- **Playwright traces**: I had them turned off to prevent tokens and typed passwords being stored in test files.
- **Logout in one tab**: Claude made all tabs sign out together to prevent other tabs from still showing data after
  the user signed out.
- **Idempotency-key fallback**: Claude replaced `Math.random` with `crypto.getRandomValues` to prevent predictable
  keys.

## Remaining uncertainty

- **Hosted deployment**: headers, page routing, CORS and login were checked by hand on the live URLs, but the
  Playwright suite runs only against local servers, so the hosted app has no automated test.
- **Free-tier behaviour over time**: cold starts, the two server workers sharing lockout and rate-limit counts,
  and the daily cleanup running at start-up have not been observed over several days on the free host.
- **Distributed password guessing**: the lockout is per username and IP, so guessing spread across many IPs is
  slowed only by the per-IP rate limit; an account-wide lockout is listed as deferred work.
- **First load size**: the UI ships as one ~1.1 MB bundle (about 330 KB gzipped), so slow connections wait
  longer on first load; pages are not loaded on demand.
