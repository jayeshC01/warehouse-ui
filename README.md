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
| API repository | https://github.com/jayeshC01/warehouse-api ([setup README](https://github.com/jayeshC01/warehouse-api#readme)) |
| Design and decisions | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

## Supported runtimes

- Node.js 20.19 or later (`engines` in `package.json`), npm 10+.
- Python 3.11 to 3.14 for the API (see the API README).
- Tests run in Chromium, installed through Playwright.

## Features

- **Login** with token authentication. The session survives a page reload, and the user is sent back to
  the login page with a clear message when the token expires, is revoked or the account is blocked. Wrong
  password, blocked account and lockout (`Retry-After`) messages come from the API.
- **Role-based navigation.** A desktop sidebar or a mobile side panel shows only the pages the role may
  open; typing a forbidden URL redirects to the map. The API enforces the same rules (403).

  | Page | Admin | Auditor | Technician |
  |---|---|---|---|
  | Warehouse map, pallet details | ✓ | ✓ (read-only) | ✓ |
  | Load / unload | ✓ | | ✓ |
  | Shuttle status | ✓ | ✓ | ✓ |
  | Dashboard | ✓ | ✓ | |
  | Users | ✓ | | |

- **Warehouse map.** All 25 locations with labels and a legend: green with "Free" text, red with
  "Occupied" (plus the pallet number from 600 px up), A1 amber and dashed as the transfer point, so
  colour is never the only signal. Selecting a location shows its pallet details (a bottom drawer on mobile). The map refreshes
  every 3 seconds, so changes made in another session appear within the 5 seconds the brief asks for.
- **Load.** A dialog for pallet number, barcode, product, quantity and a destination (A1 not listed,
  occupied cells disabled). Validation
  matches the API; success and API errors (occupied location, duplicate pallet) are shown clearly.
- **Unload.** Confirmation before the pallet returns to A1. The id of the pallet the user saw is sent, so
  an out-of-date map can't unload a different pallet (`PALLET_CHANGED`, map refreshes).
- **Retries are safe.** Load, unload and create user send an `Idempotency-Key`, so a double click or a
  network retry can't repeat the operation.
- **Shuttle.** Identifier, status and battery from the database, refreshed every 10 seconds.
- **Auditor dashboard.** Occupied / free / occupancy / capacity cards, a seven-day occupancy and
  free-capacity chart (end-of-day values in IST, today live; see DESIGN.md §6), the last 10 loads and
  unloads, and a searchable, filterable, paginated pallet history. Refreshes every 5 seconds.
- **User administration.** Create auditor or technician accounts, change role, reset password, block and
  unblock. The admin account is protected. A change made from an out-of-date screen is refused
  (`USER_CHANGED`) and the list refreshes.
- **Responsive.** Tables become cards and pallet details open in a bottom drawer on small screens. Tests
  cover phone (390 px) and desktop (1280 px); 768 px and 1440 px were checked with a one-off scripted run
  over every page and role, with no horizontal scrolling.
- **Security.** Strict Content-Security-Policy and other security headers in the production build,
  self-hosted font, logout and user switches synced across tabs (DESIGN.md §9).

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

The UI needs the API. Start the API first (step 2), then the UI (step 3).

### 1. What you need

- **Installed**: Git, Node.js 20.19+ (UI) and Docker with Docker Compose (API).
- **Values you provide** (no defaults; nothing secret is in the repositories):

  | Value | Where it goes | Example |
  |---|---|---|
  | Three demo usernames and passwords (`EVAL_ADMIN_*`, `EVAL_AUDITOR_*`, `EVAL_TECHNICIAN_*`) | API `.env` (creates the accounts) and UI `.env.local` (used by the tests) | `demo_admin` / a password of 12–128 characters, no spaces |
  | API address (`VITE_API_BASE_URL`) | UI `.env.local` or shell | `http://127.0.0.1:8000` (the default, so optional) |

  Generate a password with `python3 -c "import secrets; print(secrets.token_urlsafe(18))"`. Use the same
  values in both repositories. Both files are git-ignored.
- **Automated evaluation** needs no files: the evaluator sets the same variables in the environment, and
  shell variables override the files.

### 2. Start the API (Docker Compose)

```bash
git clone https://github.com/jayeshC01/warehouse-api.git
cd warehouse-api
cp .env.example .env            # then edit .env: set the six EVAL_* values
docker compose up --build       # migrates, seeds demo data and serves with gunicorn
```

The API runs on http://127.0.0.1:8000, with its SQLite database in a Docker volume. Check it:
`curl http://127.0.0.1:8000/health/` returns `{"status": "ok"}`. Locally the API accepts requests from any
`localhost` / `127.0.0.1` port, so no CORS setup is needed. Restarting Compose is safe: migrate and seed
never duplicate data. To run the API without Docker, see the
[API README](https://github.com/jayeshC01/warehouse-api#first-time-local-setup).

### 3. Start the UI

In a second terminal:

```bash
git clone https://github.com/jayeshC01/warehouse-ui.git
cd warehouse-ui
npm install
cp .env.example .env.local      # then edit: same EVAL_* values; VITE_API_BASE_URL if the API isn't on :8000
npm start                       # http://127.0.0.1:5173
```

Open http://127.0.0.1:5173 and sign in with one of the demo usernames and the password you set.
`npm start` honours `HOST` and `PORT`; a busy port is an error rather than a silent switch.

Other scripts: `npm run build` (type-check and production build into `dist/`), `npm run preview` (serve
the build with the security headers), `npm run lint`.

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
| `login.spec.ts` | sign in, session kept after reload, sign out; wrong credentials; menu per role and redirect from forbidden URLs; mobile side panel |
| `map.spec.ts` | 25 locations, A1, legend, pallet details; technician load and unload with conflict errors, persisted after reload; auditor has no stock controls; another session's change appears within 5 s; mobile grid and details drawer |
| `shuttle.spec.ts` | identifier, status and battery for each role; error with retry, then recovery |
| `dashboard.spec.ts` | counts match the API, chart, recent activity, pallet search and filters; counts and activity update after a load and unload; technician can't open the dashboard |
| `users.spec.ts` | admin creates a user, changes role, resets password, blocks (user can't sign in) and unblocks; stale update shows a conflict; auditor can't open users |

**Test data.** The tests use the seeded demo accounts and pallets and create their own records with unique
suffixes (`PW-…`, `SYNC-…`, `DASH-…` pallets; `pw_user_…`, `pw_stale_…` users). Loaded pallets are
unloaded again in `finally` blocks, so the floor returns to its seeded state. Users can't be deleted
(blocking keeps history), so test users remain. The wrong-password test uses an unknown username so
repeated runs never lock out a demo account. Traces are off because they would record tokens and
passwords; failure screenshots are kept.

**Recorded results** (1 December 2026, Chromium, local API on SQLite seeded with `seed_demo`):

```
19 passed
```

The suite passed twice in a row on the same database, against both `npm start` and the production build
served by `npm run preview` with the security headers on.

## Known limitations

- The free API host sleeps when idle; the first request afterwards takes 30–60 seconds.
- The token is kept in `localStorage` so a reload keeps the session. The CSP limits scripts and API
  connections to the app's own origins to reduce the risk; see DESIGN.md.
- Sessions last a fixed hour with no idle timeout; the UI then returns to login.
- Updates use polling (map 3 s, dashboard 5 s, shuttle 10 s), not push; free-tier hosts may add delay
  after a cold start.
- The security headers are sent only when the build is served by a host that reads `dist/_headers`
  (Cloudflare Workers / Pages, Netlify) or by `npm run preview`; the dev server does not send the CSP.
- The production bundle is a single ~1.1 MB file (about 330 KB gzipped); pages are not loaded on demand.
- Tests leave the users they create in the database (see Test data).
- API limitations (lockout across many IPs, single admin) are listed in the API README and DESIGN.md.
