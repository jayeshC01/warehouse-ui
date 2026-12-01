# warehouse-ui

React + TypeScript UI for a small warehouse management system: a 5×5 floor (A1–E5) where technicians
load and unload pallets through transfer point A1, auditors inspect occupancy and history, and an admin
manages user access. The UI talks to a Django REST Framework API.

## Deployed version

| | |
|---|---|
| **UI (login page)** | https://warehouse-ui.jayesh01-edu.workers.dev/login |
| **API** | https://warehouse-api-lst6.onrender.com (health check: [`/health/`](https://warehouse-api-lst6.onrender.com/health/)) |
| Hosting | UI on Cloudflare Workers (static assets), API on Render (free web service, Docker), PostgreSQL on Neon (free) |
| Demo usernames | `demo_admin`, `demo_auditor`, `demo_technician`; passwords are submitted separately |

The free API instance sleeps after about 15 minutes without requests. The first request after that takes
30–60 seconds while it starts; if the login page shows "Cannot reach the server", wait a moment and try
again (opening the health check link wakes it).

| | |
|---|---|
| UI repository | https://github.com/jayeshC01/warehouse-ui |
| API repository | https://github.com/jayeshC01/warehouse-api ([setup README at the submitted commit](https://github.com/jayeshC01/warehouse-api/blob/42ff34eb649cf3ae4a36b73606d337d491a4eff2/README.md)) |
| Design and decisions | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

## Supported runtimes

- Node.js 20.19 or later (`engines` in `package.json`), npm 10+.
- Python 3.11 to 3.14 for the API (see the API README).
- Tests run in Chromium, installed through Playwright.

## Key features

**Pages and roles**

| Page | Admin | Auditor | Technician |
|---|---|---|---|
| Warehouse map, pallet details | ✓ | ✓ (read-only) | ✓ |
| Load / unload | ✓ | | ✓ |
| Shuttle status | ✓ | ✓ | ✓ |
| Dashboard | ✓ | ✓ | |
| Users | ✓ | | |

**Warehouse**

- **The warehouse map** shows the whole floor at a glance, readable without relying on colour. It has 25
  labelled cells and a legend: green "Free", red "Occupied" (with the pallet number from 600 px up), and A1
  amber with a dashed border. Selecting a cell shows its pallet, in a bottom drawer on phones.
- **Live updates** show another user's change within 5 seconds. React Query polls the map every 3 s, the
  dashboard every 5 s and the shuttle every 10 s while the tab is visible, and the user's own load or unload
  updates the screen immediately.
- **The load dialog** stops invalid loads before they are sent. It checks the same field rules as the API,
  lets the user pick only free storage cells (A1 isn't listed and occupied cells are disabled), and shows API
  errors inside the dialog.
- **Unload** guards against accidental or wrong unloads. It asks for confirmation and sends the id of the
  pallet the user saw; if the map was out of date, the API refuses with `409 PALLET_CHANGED` and the map
  refreshes.
- **The shuttle page** shows the shuttle's id, status and battery from the database.
- **The auditor dashboard** gives current and 7-day occupancy for inspection. It has summary cards, a chart of
  end-of-day values with today live (DESIGN.md §6), the last 10 loads and unloads, and a searchable,
  filterable, paginated pallet history.
- **User administration** lets admins manage access. An admin can create auditor, technician or admin
  accounts, change roles, reset passwords, and block or unblock accounts; admin accounts can't be changed or
  blocked, so admins can't lock each other out.

**Reliability**

- **Idempotency keys** stop a double click, or a retry after a lost response, from loading, unloading or
  creating a user twice. Each action sends a random `Idempotency-Key` and reuses it while the user retries the
  same input, so the API answers the repeat with the first response instead of running it again; changing the
  input creates a new key.
- **Conflict handling** shows the user why an action failed and what changed. Any `409` (occupied cell,
  changed pallet, user changed in another session) shows the API's message and refreshes that data.
- **Version checks on user changes** stop one admin (or an older tab) overwriting another's change. Role changes, blocks,
  unblocks and resets send the `version` the screen loaded, so an out-of-date screen gets `409 USER_CHANGED`.
- **One error display** makes every failure understandable and traceable. It shows the API's message with its
  request ID as "Reference: …" ([Tracing a failure](#tracing-a-failure)); failed reads are retried once, and a
  failed refresh keeps the last data on screen with a "Try again" button.
- **The unreachable-server message** avoids a blank page when the API is down or waking up: the user sees
  "Cannot reach the server…".

**Access and security**

- **Token login** keeps the user signed in across page reloads. The token is sent as `Authorization: Token …`,
  kept in `localStorage`, and checked on start through `/api/auth/me/`.
- **Session end** stops a signed-out, expired or blocked user from continuing. Any `401` on a signed-in request
  signs the user out, clears cached data and shows the reason on the login page.
- **Lockout and rate-limit messages** tell the user how long to wait. The API's `429` message (`LOGIN_LOCKED`
  or `RATE_LIMITED`) is shown as it is, including the seconds.
- **Role guards** show each role only what it can use. The menu lists only allowed pages and restricted routes
  redirect to the map, while the API enforces the same rules with `403`.
- **Cross-tab sync** stops a tab from showing data after the user signed out elsewhere. The app listens for the
  token changing in `localStorage`: signing out signs out every tab, and signing in as someone else updates the
  user in the other tabs.
- **Security headers** stop injected scripts from running or sending the token anywhere, and stop clickjacking.
  The build writes `dist/_headers` with a strict CSP (scripts only from the app, network calls only to the app
  and the API), `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy` and HSTS.
- **No third-party requests** means no visitor data goes to other companies. The font is bundled with the app,
  and there are no analytics or external scripts.
- **No raw HTML** prevents XSS through product names or usernames. All text is rendered by React, which escapes
  it, and `dangerouslySetInnerHTML` is never used.

**Layout**

- **Responsive design** makes the app usable on phones as well as desktops. Below 900 px it switches to a top
  bar with a side menu, bottom drawers for details and cards instead of tables; it is tested at 390, 768, 1280
  and 1440 px with no sideways scrolling.

## Tracing a failure

Every API response carries a request ID (`X-Request-Id`), and the API prints it on every log line for that
request. The UI shows it under each error, so a failure seen in the browser leads straight to its log lines.

1. **The user sees an error**, for example:
   > That location already holds a pallet. Choose a free location.
   > Reference: 9b1e4c2a-…
2. **Find every log line for that request** (API console locally, the Render log viewer when hosted):
   ```bash
   grep 9b1e4c2a <api log>
   ```
   ```
   WARNING [9b1e4c2a-…] warehouse.resources.error_handler - 409 LOCATION_OCCUPIED: That location already holds a pallet. ...
   WARNING [9b1e4c2a-…] warehouse.config.request_logging_filter - POST /api/locations/C5/load/ -> 409 (4 ms)
   ```
3. **Read the lines**: the error handler line gives the error code and message; the access line gives the
   endpoint, status and time taken; for a `500` the error handler line is followed by the stack trace,
   which the user never sees.

| To find | Filter the API log by |
|---|---|
| One failed request | its Reference (request ID) |
| Who did what (logins, loads, unloads, user changes) | `warehouse.audit` |
| Password guessing and lockouts | `Failed login` or `now locked` |
| Rate-limited or locked requests | `429` |
| Conflicts (stale map, occupied cell, user changed) | `409` |
| Server errors | ` ERROR ` |
| Retried requests answered from the stored response | `Replayed the response` |

The full log format and every log type are in the
[API README → Logging](https://github.com/jayeshC01/warehouse-api/blob/42ff34eb649cf3ae4a36b73606d337d491a4eff2/README.md#logging).

## Repository structure

```
src/
  main.tsx                 providers: theme, React Query, auth, router
  App.tsx                  routes and per-role guards
  app/                     one folder per page
    login/  map/  shuttle/  dashboard/  users/
  components/
    common/                reusable pieces: FormField, FormDialog, QueryContent, SectionCard,
                           StatusPill, Legend, PageHeader, ErrorAlert, PaginationBar, RequireAuth, icons
    layout/                app shell, desktop sidebar, mobile top bar and side panel, menu items
    map/  dashboard/  users/  login/   components used by one page
  lib/
    api-client.ts          fetch wrapper: base URL, token header, error mapping, idempotency keys
    auth-context.tsx       login, logout, session restore, cross-tab sync
    *-api.ts               typed calls per API area
    theme.ts               MUI theme, floor and status colours
tests/
  support.ts               shared sign-in, navigation and API helpers
  *.spec.ts                one Playwright file per feature
vite.config.ts             API URL, dev server HOST/PORT, security headers file for hosting
playwright.config.ts       Chromium, serial run, list + full JSON reporter
```

## Run locally

### Prerequisites

- Git
- Node.js 20.19 or later, with npm
- Docker with Docker Compose (runs the API)
- Three demo passwords of your choice: 12–128 characters, no spaces. Generate one with
  `python3 -c "import secrets; print(secrets.token_urlsafe(18))"`.

### 1. Start the API

```bash
git clone https://github.com/jayeshC01/warehouse-api.git
cd warehouse-api
cp .env.example .env          # edit .env: set the three EVAL_*_PASSWORD values
docker compose up --build     # creates the schema, seeds demo data, serves on http://127.0.0.1:8000
```

Check it: `curl http://127.0.0.1:8000/health/` returns `{"status": "ok"}`.

### 2. Install and start the UI

In a second terminal:

```bash
git clone https://github.com/jayeshC01/warehouse-ui.git
cd warehouse-ui
npm install
cp .env.example .env.local    # edit .env.local: the same EVAL_* values as the API (used by the tests)
npm start                     # http://127.0.0.1:5173
```

Open http://127.0.0.1:5173 and sign in with a demo username and the password you set.

### If the UI can't reach the API

The login page shows "Cannot reach the server" when the UI can't connect to the API.

1. Check the API is running: `curl http://127.0.0.1:8000/health/`.
2. Point the UI at the API's exact address. It defaults to `http://127.0.0.1:8000`; if your API runs elsewhere,
   set `VITE_API_BASE_URL` in `.env.local` (or the shell), for example:
   ```bash
   VITE_API_BASE_URL=http://localhost:8001 npm start
   ```
3. Restart `npm start` after changing it; the address is read when the UI starts.

Locally the API accepts requests from any `localhost` / `127.0.0.1` port, so no CORS setup is needed.

### Other commands

- `npm start` honours `HOST` and `PORT`; a busy port is an error rather than a silent switch.
- `npm run build` type-checks and builds into `dist/`; `npm run preview` serves that build with the security
  headers; `npm run lint` runs the linter.
- Automated evaluation needs no files: the evaluator sets the same variables in the environment, and shell
  variables override `.env.local`.

### Demo accounts

| Role | Username |
|---|---|
| Admin | `demo_admin` |
| Auditor | `demo_auditor` |
| Technician | `demo_technician` |

There is no default password. Locally, `seed_demo` sets each password from `EVAL_*_PASSWORD`; hosted
passwords are submitted separately and are not in this repository.

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL` | UI build, tests | API address; the first one set wins (default `http://127.0.0.1:8000`). Baked into the bundle at build time and allowed in the CSP |
| `HOST`, `PORT` | `npm start` | Dev server address (default `127.0.0.1:5173`) |
| `UI_BASE_URL` or `BASE_URL` | tests | UI the tests open (default `http://127.0.0.1:5173`) |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | tests | Demo admin, same values the API seed used |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | tests | Demo auditor |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | tests | Demo technician |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | tests | Where the full JSON report is written (default `test-results/results.json`) |

`.env.example` lists them with placeholders. `.env.local` is git-ignored; never commit real passwords.

## Tests

```bash
npx playwright install chromium   # once
npm test                          # API and UI must already be running
```

`npm test` runs Playwright in Chromium against the running UI and API. It does not start servers itself
(no `webServer` block), runs one test at a time because all tests share one database, writes a list report
to the terminal and a full JSON report (passes and failures) to `PLAYWRIGHT_JSON_OUTPUT_FILE`, and exits
non-zero on failure. Credentials come only from the `EVAL_*` variables.

| File | Covers |
|---|---|
| `login.spec.ts` | sign in, session kept after reload, sign out; wrong credentials; lockout after 3 wrong passwords with the retry time; rate-limit message (stubbed 429); ended session returns to login with a message; sign-out in one tab signs out the others; menu per role and redirect from forbidden URLs; mobile side panel |
| `map.spec.ts` | 25 locations, A1, legend, pallet details; technician load and unload with conflict errors, persisted after reload; auditor has no stock controls; another session's change appears within 5 s; mobile grid and details drawer |
| `shuttle.spec.ts` | identifier, status and battery for each role; error with retry, then recovery |
| `dashboard.spec.ts` | counts match the API, chart, recent activity, pallet search and filters; counts and activity update after a load and unload; technician can't open the dashboard |
| `users.spec.ts` | admin creates a user, changes role, resets password, blocks (user can't sign in) and unblocks; stale update shows a conflict; admin creates another admin, who is protected and can manage users; auditor can't open users |
| `responsive.spec.ts` | every page at tablet (768 px) and wide desktop (1440 px) sizes, each opened by the role that uses it, with no sideways scrolling |

**Test data**

- Uses the seeded demo accounts and pallets, plus records the tests create with unique names:
  `PW-…`, `SYNC-…`, `DASH-…` pallets and `aa_pw_…` users.
- Pallets a test loads are unloaded again in `finally` blocks, so the floor returns to its seeded state.
- Test users stay (users are blocked, never deleted). Their names sort newest-first, so repeated runs
  still find the new user on page 1.
- The wrong-password test uses an unknown username, so repeated runs never lock out a demo account.
- Traces are off (they would record tokens and passwords); failure screenshots are kept.

**Recorded results**

- Date: 1 December 2026; Chromium; local API on SQLite seeded with `seed_demo` (API at commit `991a5d8`
  plus the admin-creation change in this submission).
- Result: **26 passed, 0 failed, 0 skipped**, exit code 0.
- Run twice on the same database, a minute apart: both passed.
- Running the suite again **within the same minute** can fail a test: the technician account goes over the API's
  per-user rate limit (100 requests a minute) and gets `429`. Wait a minute between runs.
- Earlier runs on the same date had failures, all fixed in the tests (no application code changed):
  - the users test could not find its new user once earlier runs had filled page 1 (fixed by the naming above);
  - the lockout test clicked faster than the responses came back (now waits for each response);
  - the first responsive test opened every page as admin and hit the per-user rate limit (now each page uses
    its own role).

## Known limitations

### Deployment

- **Cold start**: the free Render instance sleeps after about 15 minutes idle; the first request then
  takes 30–60 seconds. Opening the API health link wakes it.
- **Free-tier limits**: Render 750 instance hours a month; Neon 0.5 GB storage and pauses when idle
  (about 1 second to wake). Both are well above this demo's needs.
- **Availability**: kept online for 14 days after the deadline as far as the free plans allow; no paid
  upgrades.
- **Daily cleanup** runs at each API start-up, because the free host sleeps instead of staying up all day.
- **Security headers** are sent only by a host that reads `dist/_headers` (Cloudflare, as deployed) or by
  `npm run preview`; the dev server does not send the CSP.

### Application

- The token is kept in `localStorage` so a reload keeps the session; the CSP limits the risk
  (DESIGN.md §9).
- Sessions last a fixed hour with no idle timeout; the UI then returns to login with a message.
- Live updates use polling (map 3 s, dashboard 5 s, shuttle 10 s), not push.
- The users list is sorted by name, 20 a page, with no search; a newly created user may be on a later
  page (the success message names it).
- The production bundle is one ~1.1 MB file (about 330 KB gzipped); pages are not loaded on demand.
- Admin accounts can't be changed or blocked once created; lockout is per username + IP only (see DESIGN.md).

### Test gaps

- The rate-limit test uses a stubbed 429 response: real rate limiting would block the suite's IP for a
  minute. The limit itself is covered by the API's Django tests.
- The ended-session test revokes the token instead of waiting an hour; an expired token takes the same
  path in the API (`401 SESSION_EXPIRED`).
- The hosted deployment is not in the suite; headers, page routing, CORS and login with the demo accounts
  were checked by hand.
- Tests leave the users they create in the database.

## Attribution and pre-existing work

- **Scaffold**: started from the Vite React + TypeScript template (`Basic setup` commit).
- **Libraries**: React, React Router, MUI (with Emotion), TanStack React Query, Recharts, Inter font via
  Fontsource (SIL Open Font License), Vite, TypeScript, Playwright, oxlint. All open source, used as npm
  dependencies without modification.
- **AI assistance**: Claude Code was used throughout; see [AI_USAGE.md](AI_USAGE.md).
- All application code, tests and documentation in this repository were written for this assessment.

## Submission details

- UI Playwright command: `npm test`
- Primary README: `README.md` (links to [DESIGN.md](DESIGN.md) and [AI_USAGE.md](AI_USAGE.md))
- Demo usernames: `demo_admin`, `demo_auditor`, `demo_technician`; passwords are given only in the
  submission form.
