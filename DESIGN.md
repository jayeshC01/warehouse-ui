# Design

Warehouse management system: a React + TypeScript UI ([warehouse-ui](https://github.com/jayeshC01/warehouse-ui))
and a Django REST Framework API ([warehouse-api](https://github.com/jayeshC01/warehouse-api/blob/42ff34eb649cf3ae4a36b73606d337d491a4eff2/README.md)).
Each point states the approach I chose and why it suits this case.

## 1. Interpretation of the brief

- **Floor**: a 5×5 grid, A1 to E5. **A1 is the transfer point** and never stores a pallet; the other 24
  locations hold at most one pallet each.
- **Load** = palletise at A1 and transfer to the chosen location in one immediate operation. **Unload** =
  return the location's pallet to A1, where it leaves stock. No hardware, no animation.
- **Roles**: admin does everything; auditor is read-only plus the dashboard; technician loads and unloads.
  Every signed-in user sees the map, pallet details and the shuttle.
- **Shuttle**: one shuttle (`SH-01`) with id, status and battery stored in the database; no status editing
  or battery simulation, as the brief allows.
- **History** is calculated from real pallet movements, not stored as separate numbers. *Why:* the brief asks
  for reproducible, explainable values (section 6).

## 2. Architecture

```
Browser: React + TypeScript, MUI, React Query, React Router
   │  HTTPS, JSON, Authorization: Token <token>, Idempotency-Key on writes
   ▼
Django REST Framework API (gunicorn, several workers when hosted)
   request ID + access log → size / no-store filters → token filter → role check → rate limit
   → resource (request class validates) → service (transaction) → response class
   │  any exception → global error handler → {code, message, requestId}
   ▼
SQLite (local, evaluation)  /  PostgreSQL (hosted)
```

- **Chose to enforce every business rule in the API and the database, with the UI only mirroring it**, so a
  tampered UI or a direct API call can't break the rules.
- **Chose a layered structure** (`model/{db,request,response,exception,constants}`, `security/`, `services/`,
  `resources/`), so validation, business rules and response shaping each have one place, and internal fields
  never reach the client.
- **Chose hand-written SQL migrations, versioned Flyway style** (`V1.1` … `V1.6`, `V2` … `V4`), over generated
  ones, as the schema is then reviewed as SQL, applied files are never edited (a change gets a new version)
  and the same files run on SQLite and PostgreSQL.
- **Chose SQLite locally and PostgreSQL when hosted**, as the brief requires SQLite for evaluation and free
  hosts don't keep files between restarts.

## 3. Data model

| Table | Key columns | Notes |
|---|---|---|
| `users` | id, username, password_hash, role, status, version | username unique ignoring case; role ADMIN/AUDITOR/TECHNICIAN; status ACTIVE/BLOCKED; `version` for optimistic locking |
| `auth_tokens` | token_hash, user_id, expires_at | only the SHA-256 of the token |
| `locations` | code, type | 25 rows inserted by the migration; A1 is TRANSFER |
| `pallets` | pallet_number, barcode, product_name, quantity, location_code, status, loaded_at/by, unloaded_at/by | unloaded pallets kept as history |
| `shuttles` | id, status, battery_percent | one row inserted by the migration |
| `idempotency_keys` | user_id, idempotency_key, request_hash, response | responses for retried requests, kept 24 h |
| `login_attempts` | attempt_key (username + IP), failures, last_failure_at, locked_until | login lockout counts |
| `cache_entries` | cache_key, value, expires | Django's database cache, holds rate-limit counts |

- **Chose to enforce integrity rules in the database, not only in code**: one in-stock pallet per location
  (partial unique index `WHERE status = 'IN_STOCK'`), unique pallet number and barcode among pallets in
  stock, quantity > 0, never A1, case-insensitive unique usernames. Two simultaneous requests can both pass a
  check in code; only the database can guarantee the rule.
- **Chose to keep unloaded pallets instead of deleting them**, as they are the history behind the dashboard
  and the pallet search.
- **Chose to store only a SHA-256 hash of each token**, so a leaked copy of the database can't be used to
  sign in.

## 4. Workflows and permissions

| | Admin | Auditor | Technician |
|---|---|---|---|
| View map, pallet details, shuttle | ✓ | ✓ | ✓ |
| Load, unload | ✓ | – | ✓ |
| Dashboard, pallet search | ✓ | ✓ | – |
| User administration | ✓ | – | – |

- **Chose to check the role in the API on every request, with the UI only hiding what a role can't use**,
  as hiding a button is not security: a tampered UI or a direct request still gets `403`.
- **Chose to read role and status from the database on every request instead of storing them in the
  token**, so a role change or a block applies immediately, even to a session that is already open.
- **Chose block over delete for "remove user access"**, as the user's name must stay on the pallets they
  moved and access can be restored.
- **Chose to make unload send the id of the pallet the user saw**, so an out-of-date map gets
  `409 PALLET_CHANGED` instead of unloading a different pallet.

## 5. Assumptions

- **Admins can add admins, but admin accounts can't be changed.** The first admin comes from `EVAL_ADMIN_*`;
  any admin can create another admin, but no admin account can be blocked, have its role changed or its
  password reset through the API, so admins can't lock each other out. A role change only moves between
  auditor and technician, so nobody becomes an admin by accident.
- **Pallet numbers and barcodes are unique among pallets in stock**, stored in upper case, as real pallets are
  reused after leaving and `p-100` and `P-100` are the same label.
- **An unloaded pallet keeps the code of the location it left from**, as history.
- **Warehouse time is Asia/Kolkata**; a history "day" is a calendar day there.
- **Shuttle status and battery are reference data** and don't change with operations.

## 6. Historical chart: what a daily value means

- **occupied = pallets in stock at the end of that day** (loaded before midnight and not unloaded before
  midnight, warehouse time), for the 7 days ending today. **free = 24 − occupied.**
- **Chose to show today's value as the live count**, so the last bar always equals the map and the summary
  cards.
- **Chose to calculate history from load/unload times instead of storing daily numbers**, so it can never
  disagree with the current state and every real operation becomes part of it.
- **Sample data**: `seed_demo` adds 21 pallets with events anchored to the setup day, so every fresh setup
  shows **5, 8, 11, 8, 10, 12, 9**, and today's 9 matches the 9 occupied cells on the map.

## 7. Validation

| Input | Rule |
|---|---|
| Username | 3–150 characters: letters, digits, `.`, `_`, `-`; unique ignoring case |
| Password | 12–128 characters, no spaces; the message names the exact rule broken |
| Pallet number | 1–30 letters, digits or `-` |
| Barcode | 4–64 letters or digits |
| Product name | 1–200 characters, single line |
| Quantity | whole number 1–100,000 |
| Location | A1–E5; A1 can't be loaded or unloaded |

- **Chose to validate every request in the API** (`400 VALIDATION_FAILED` with `field: message`) **and repeat
  the same rules in the UI**, so the user gets instant feedback at the field while the API stays the
  authority.
- **Chose bounded pagination**: `page` from 0 (capped at 100,000 so the database OFFSET can't overflow),
  `size` 1–100 (default 20), and a tie-breaker in every ordering (`username, id`; `-loaded_at, id`), so a
  page never repeats or skips a row.
- **The load dialog only allows free storage locations**: A1 is not listed, occupied cells are shown but
  disabled. *Why:* the user can't pick an invalid target and sees why a cell is unavailable; if a
  cell fills meanwhile, `409 LOCATION_OCCUPIED` is shown and the map refreshes.

## 8. Failure handling and concurrency

Every error has the same body `{code, message, requestId}` from one global error handler; stack traces never
reach the client.

| Situation | Response |
|---|---|
| Wrong password or unknown user (same answer, same timing) | `401 INVALID_CREDENTIALS` |
| Blocked user logs in | `401 ACCOUNT_BLOCKED` |
| Token missing / expired / revoked | `401 NOT_AUTHENTICATED` / `SESSION_EXPIRED` |
| Wrong role | `403 ACCESS_DENIED` |
| Admin account targeted by block, role change or password reset | `403 ADMIN_ACCOUNT_PROTECTED` |
| Unknown user, location or shuttle | `404 USER_NOT_FOUND` / `LOCATION_NOT_FOUND` / `SHUTTLE_NOT_FOUND` |
| Username already taken (ignoring case) | `409 USERNAME_TAKEN` |
| 3 failed logins for a username from one IP | `429 LOGIN_LOCKED` for 60 s, with `Retry-After` |
| Over 120 requests/min from one IP before login, or 100/min per user | `429 RATE_LIMITED`, with `Retry-After` |
| Load into an occupied location | `409 LOCATION_OCCUPIED` |
| Unload an empty location | `409 LOCATION_EMPTY` |
| Load or unload A1 | `409 NOT_A_STORAGE_LOCATION` |
| Pallet number or barcode already in stock | `409 PALLET_ALREADY_IN_STOCK` |
| Unload from a stale map | `409 PALLET_CHANGED` |
| Admin changes a user from an out-of-date screen | `409 USER_CHANGED` |
| Same idempotency key, different request | `422 IDEMPOTENCY_KEY_REUSED` |
| Body over 64 KB / chunked body without length | `413 PAYLOAD_TOO_LARGE` / `411 LENGTH_REQUIRED` |
| Database unavailable | `503 SERVICE_UNAVAILABLE`; `/health/` returns 503 |
| Anything unexpected | `500 SERVER_ERROR`, details only in the log |

- **Chose one transaction per write**, so a failure part-way leaves nothing half-done.
- **Chose to let database constraints and row locks decide races**, as only the database sees both requests.
  Two loads into one cell → one `201`, one `LOCATION_OCCUPIED`; two unloads → one wins; a login racing a
  password reset → the login's token never survives the reset. All of these, plus two admin sessions changing
  one user, `ravi` / `RAVI` created together, a double-clicked load and parallel wrong passwords, are covered by
  threaded tests that CI runs on SQLite and PostgreSQL.
- **Chose `BEGIN IMMEDIATE` transactions on SQLite (with a 20-second wait)**, as SQLite ignores
  `SELECT ... FOR UPDATE`: each write transaction takes the write lock at its start, so concurrent writes wait
  their turn instead of failing with "database is locked". The SQLite test database is a file, not in-memory,
  so the threaded tests exercise this real locking.
- **Chose both pessimistic and optimistic locking for user changes**, so when two admins (or one admin in two
  tabs) change the same user at once, one succeeds and the other safely fails instead of overwriting it:
  - each change sends the `version` its screen loaded;
  - the row lock (`SELECT ... FOR UPDATE`) makes the second request wait until the first commits;
  - the first change raises `users.version` by one, so the second request's version no longer matches and it
    gets `409 USER_CHANGED`; the UI shows "changed by someone else" and reloads the list.
  - Example: admin A blocks Ravi while admin B, looking at the same screen, changes Ravi's role. A's block is
    applied; B's change is refused, so Ravi isn't silently re-activated.
  - The row lock alone would only queue B's change, which would then overwrite A's; the version check is what
    refuses it.
- **Chose idempotency keys on create user, load and unload**, as a double click or a retry after a lost
  response must not load twice or create two users; the repeat returns the original response.
  - Keys are scoped per user, so one user's key can never replay another user's response.
  - Requests are compared by a hash of the method, path and parsed body with sorted keys, so a retry with the
    same fields in another order is the same request; different data with the same key gets `422`.
  - The key is written inside the operation's transaction, so a failed request stores nothing and can be
    retried with the same key.
  - Keys are kept 24 hours, long enough for any retry, then deleted by the daily cleanup.
  - User changes don't use keys: the `version` check already makes a repeated change fail safely.
- **Chose to write audit lines only after the transaction commits** (`transaction.on_commit`), so a
  rolled-back change never appears in the audit log.
- **One idempotency key per attempt in the UI**: kept while retrying the same form, renewed when an input
  changes. *Why:* a retry is recognised as the same request; a changed request is a new one.

### How the UI shows failures

- **The API's message is shown with the request ID as a reference.** *Why:* the API knows exactly what went
  wrong, and the ID finds the matching log lines.
- **401 with a token → back to login with the reason** ("Your session has expired…").
- **409 conflicts refresh the data** (map, or user list after `USER_CHANGED`). *Why:* the user sees the state
  that caused the conflict.
- **A failed background refresh keeps the last data** with an error banner and "Try again". *Why:* a network
  blip shouldn't blank the map.
- **Unreachable server** shows "Cannot reach the server…" instead of a blank page.

## 9. Security decisions

### API

- **Chose opaque random tokens looked up in the database over JWT**, as JWT suits many services verifying tokens
  without a shared store, while this is one API on one database that needs immediate logout, blocking and
  password reset. JWTs would need refresh tokens or a server-side denylist for that; one indexed token lookup
  per request meets every requirement more simply.
- **Chose a fixed 1-hour token lifetime**, to keep exposure short if a token leaks; the UI explains the
  sign-out.
- **Chose the `Authorization` header over a cookie**, as the UI and API are hosted separately: no CSRF risk and
  no cross-site cookie setup.
- **Chose PBKDF2 hashing with a dummy hash for unknown usernames**, so response timing doesn't reveal which
  usernames exist.
- **Chose a login lockout per username + IP (3 failures within 15 minutes → 60 s lock) over per username**, as
  it stops password guessing while a stranger can't lock a user out everywhere. A forged `X-Forwarded-For`
  is ignored.
- **Chose to keep lockout counts in a database table, updated under a row lock and recorded after the login
  transaction**, so every server process sees the same count, parallel guesses are all counted, and the
  rollback of a failed login can't undo the count.
- **Chose request rate limits of 120/min per IP before login and 100/min per user after**, to stop floods and
  runaway clients. The per-user limit stays well above the UI's polling (12–20 requests/min). The per-IP
  limit is higher because password guessing is already stopped by the per-username lockout, and a whole
  office, or the Playwright suite (about 30 logins in 30 seconds), signs in from one IP; 30/min made back-to-back
  test runs fail with `429`. Both are set by environment variable.
- **Chose `Cache-Control: no-store`, a 64 KB body limit, JSON only, CORS limited to the UI origin, and HTTPS +
  HSTS when hosted**, as responses carry tokens and stock data, and oversized bodies are refused before
  parsing.
- **Chose a plain health check outside the API stack** (`/` and `/health/`: no login, no rate limit, exempt
  from the HTTPS redirect), so hosting platforms' internal HTTP probes always get a real answer; it returns
  503 when the database is unreachable.
- **Chose to take demo passwords only from `EVAL_*` environment variables**, as the brief forbids committed
  secrets.

### UI

- **No raw HTML rendering** (no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, dynamic links). *Why:* React
  escapes all user text, which removes the usual XSS entry points.
- **Token in `localStorage`.** *Why:* the session survives a reload. Rejected: memory only (signed out on
  every reload) and an httpOnly cookie (CSRF protection and cross-site cookies between two hosts). The risk,
  a script reading it, is limited by the next point and the 1-hour expiry.
- **Strict Content-Security-Policy in the production build**: scripts only from the app, network calls only
  to the app and the API. *Why:* an injected script wouldn't run and couldn't send the token anywhere.
  Inline styles are allowed because MUI injects `<style>` tags.
- **`frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`, HSTS.** *Why:* the app can't be framed to trick an admin into clicking "Block".
- **Headers generated at build time into `dist/_headers`.** *Why:* the CSP must name the API origin, known
  only at build time; Cloudflare Pages and Netlify read this file.
- **Font bundled, not loaded from Google Fonts.** *Why:* visitors' IPs aren't sent to a third party.
- **Logout and user switches synced across tabs; cached data cleared on logout.** *Why:* no tab keeps showing
  a signed-out or previous user's data.
- **Playwright traces off.** *Why:* traces record the token and typed passwords.

## 10. UI design

```
src/app/<page>/            one folder per page: login, map, shuttle, dashboard, users
src/components/common/     reusable pieces (forms, dialogs, cards, status pills, loading/error states)
src/components/layout/     app shell, desktop sidebar, mobile top bar and side panel
src/components/<page>/     components used by one page
src/lib/                   API client, auth, typed API calls, theme
```

- **Pages, shared components and API code in separate folders.** *Why:* pages stay thin and each piece has
  one obvious place.
- **Shared building blocks** (`FormDialog`, `QueryContent`, `SectionCard`, `StatusPill`, …). *Why:* every
  dialog and badge behaves the same and a fix is made once.
- **MUI.** *Why:* accessible, responsive dialogs, drawers and tables out of the box, so time went into the
  warehouse features.
- **React Query.** *Why:* polling, caching, retries and refetch-after-change without hand-written timers.
- **Menu filtered by role, every restricted route behind a role guard; forbidden URLs redirect to the map.**
  *Why:* users see only what they can use, and typed URLs are checked too.
- **Polling while the page is visible: map 3 s, dashboard 5 s, shuttle 10 s; none in background tabs.** *Why:*
  meets "changes within five seconds" with plain HTTP on any free host. Rejected: WebSockets, which need
  extra server infrastructure.
- **Own operations update the screen immediately, then refetch.** *Why:* no waiting for the next poll.
- **Users page doesn't poll.** *Why:* user changes are rare; the list refreshes after each change, and a change
  made from an out-of-date list is refused by the version check.
- **Colour is never the only signal**: cells say "Free" / "Occupied" / "Transfer" (plus the pallet number
  from 600 px up), A1 has a
  dashed border, a legend is always visible. *Why:* required by the brief; works for colour-blind users.
- **Cells are labelled buttons; unload asks for confirmation.** *Why:* keyboard and screen-reader use; a
  mis-tap shouldn't remove stock.
- **Below 900 px**: top bar with side-panel menu, details in a bottom drawer, tables as cards. *Why:* the
  5×5 grid stays visible on a phone.
- **Below 600 px the pallet number is hidden on the tile** and shown in the drawer on tap. *Why:* all five
  columns fit a phone screen without overflow; the state text stays visible.
- **Tested sizes** (Playwright): phone 390×844 (map grid, details drawer, side menu), tablet 768×1024 and
  wide desktop 1440×900 (every page, no sideways scrolling), and desktop 1280×720 for all other tests.

## 11. Testing approach

- **Playwright tests drive the real UI against the real API** (26 tests, one file per feature). *Why:* each
  test checks what a user sees after a real round trip, so it proves the UI, API and database work together.
- **Covered**: every role's access including forbidden URLs; load and unload persisting after reload;
  conflict errors; another session's change appearing within 5 s; dashboard matching the API; full user
  administration; a stale-update conflict; login lockout and rate-limit messages; an ended session returning
  to login; sign-out across tabs; phone, tablet and wide-desktop layouts.
- **Rate limiting is tested with a stubbed 429**, and session expiry by revoking the token. *Why:* a real
  rate limit would block the suite's IP for a minute, and expiry takes an hour; both take the same code path
  in the UI, and the API behaviour itself is covered by the Django tests.
- **Changing data is compared against the API, not hard-coded** (dashboard counts, map cells, free
  locations). *Why:* correct whatever earlier runs left behind. The shuttle test asserts the seeded values
  (`SH-01`, Idle, 87%) directly, since no operation changes the shuttle.
- **Tests create records with unique suffixes and unload what they load.** *Why:* the suite can run twice on
  the same database; verified.
- **Wrong-password and lockout tests use unknown usernames.** *Why:* repeated runs never lock a demo account.
- **Tests run one at a time.** *Why:* they share one database and 24 cells.
- **API: chose 66 Django tests, 7 of them threaded concurrency tests, run on SQLite and PostgreSQL in CI**, as
  concurrency bugs only show with real parallel connections.
- **Chose to add lint, a dependency vulnerability audit and a 90% coverage minimum to CI**, so regressions and
  known-vulnerable packages are caught on every push.

## 12. Deployment and operations

- **Chose a production Docker image with gunicorn (several workers, non-root user), migrating once per deploy
  instead of on start**, as Django's development server isn't built for production and two instances
  starting together must not migrate at the same time.
- **Chose to keep all shared state in the database** (tokens, lockout counts, rate-limit counts, idempotency
  keys) **over Redis**, as at this scale an extra service adds cost and setup, while the database already
  makes any number of workers behave as one.
- **Chose a cleanup command (`manage.py daily_cleanup`) that a server thread also runs daily**, so hosts with
  cron schedule the command and free hosts without cron still get the cleanup.
- **Chose logs on standard output, one line per event with a request ID, with audit and security events as
  separate categories**, as every hosting platform collects standard output and a user can quote the request
  ID shown in the UI. An external monitoring platform was left out because reviewers can't see a dashboard
  behind my account; production would add error tracking and latency/error-rate alerts.

## 13. Trade-offs

| Choice | Benefit | Cost |
|---|---|---|
| Fixed 1-hour sessions | short-lived tokens, simple | users may be sent to login mid-shift; the UI explains why |
| Token in `localStorage` | survives reload; no CSRF | readable by injected script; limited by CSP and expiry |
| Polling, not WebSockets | works on any free host | a few seconds' delay; small repeated requests |
| History calculated from pallets | always consistent | 7 small queries per dashboard load |
| Block, not delete | keeps who did what; reversible | blocked users stay in the list |
| Shared state in the database, not Redis | no extra service | a small write per request and failed login |
| One JavaScript bundle | simple build | ~330 KB gzipped loaded up front |
| CSP allows inline styles | MUI works unchanged | weaker than a nonce-based style policy |

## 14. Deferred work

- Account-wide lockout across many IPs; common-password blocklist.
- Sliding session expiry with an idle timeout.
- Shuttle status changing with operations; pallet edits and moves.
- Error tracking and metrics with alerts; OpenAPI specification; ETag caching for the polled map.
- Loading pages on demand to shrink the first download; Server-Sent Events if polling gets costly.

## 15. Hosting

| Part | Provider (free) | URL |
|---|---|---|
| UI | Cloudflare Workers, static assets | https://warehouse-ui.jayesh01-edu.workers.dev |
| API | Render web service, this repo's Dockerfile | https://warehouse-api-lst6.onrender.com |
| Database | Neon PostgreSQL 17, Singapore | private |

- **Cloudflare for the UI.** *Why:* serves `dist/_headers`, so the CSP and other headers apply unchanged;
  unknown paths fall back to `index.html`; never sleeps. Cloudflare now creates new projects as Workers,
  which serve static files the same way as Pages.
- **Render for the API.** *Why:* builds the existing production Docker image straight from GitHub, with
  HTTPS, on the free plan.
- **Neon for the database.** *Why:* free PostgreSQL that doesn't expire (Render's free database is deleted
  after 30 days); same region as the API (Singapore) so queries stay fast.
- **No release step on the free plan**, so the API starts with `./start.sh`: `migrate`, `seed_demo`, then
  gunicorn. *Why:* both commands are safe to repeat, so every start leaves the database ready.
- **Configuration only through environment variables**: `DJANGO_ENV=production`, secret key, `DATABASE_URL`,
  allowed host, `CORS_ALLOWED_ORIGINS` (the UI URL), and new hosted `EVAL_*` passwords that are not in
  either repository. The UI is built with `VITE_API_BASE_URL` set to the API URL, which also goes into the
  CSP.
- **Limitations**: the API sleeps after about 15 minutes idle (30–60 s first request); Neon pauses when idle
  (about 1 s). Accepted by the brief; documented in both READMEs.
