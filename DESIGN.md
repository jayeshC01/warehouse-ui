# Design

Warehouse management system: a React + TypeScript UI and a Django REST Framework API.
API setup and endpoint reference: [warehouse-api README](https://github.com/jayeshC01/warehouse-api#readme).

> Status: the backend sections are complete. UI and hosting sections are marked *to be completed*.

## 1. Interpretation of the brief

- The floor is a 5x5 grid, A1 to E5. **A1 is the transfer point** and never stores a pallet; the other
  24 locations each hold at most one pallet.
- **Load** = palletise at A1 and move to the chosen storage location, in one immediate operation.
  **Unload** = move the location's pallet back to A1, where it leaves stock. No hardware, no animation.
- **Three roles.** Admin can do everything. Auditor is read-only plus the dashboard. Technician loads and unloads.
  Every logged-in user can see the map, pallet details and the shuttle.
- **Shuttle status** is one shuttle (`SH-01`) whose id, status and battery live in the database. No status
  editing or battery simulation, as the brief allows.
- **History** must be reproducible and explainable, so it is derived from real pallet movements rather
  than stored as separate made-up numbers (section 6).

## 2. Architecture

```
Browser (React, MUI, React Query)
   │  HTTPS, JSON, Authorization: Token <token>
   ▼
Django REST Framework API
   request ID + access log → size / no-store filters → token filter → role check
   → resource (request class validates) → service (transaction) → response class
   │  any exception → global error handler → {code, message, requestId}
   ▼
SQLite (local, evaluation)  /  PostgreSQL (hosted)
```

The API mirrors the layered structure of a Spring project: `model/{db,request,response,exception,constants}`,
`security/` (the filter chain), `services/` (business logic and transactions), `resources/` (endpoints and
the global error handler). The schema is hand-written SQL, versioned Flyway style (`V1.1` … `V1.6`, `V2`), and
runs unchanged on both databases.

## 3. Data model

| Table | Key columns | Notes |
|---|---|---|
| `users` | id, username, password_hash, role, status, version | username unique ignoring case (`LOWER(username)` index); role ADMIN/AUDITOR/TECHNICIAN; status ACTIVE/BLOCKED; `version` for optimistic locking |
| `auth_tokens` | token_hash, user_id, expires_at | only the SHA-256 of the token is stored |
| `locations` | code, type | 25 rows inserted by the migration; A1 is TRANSFER, others STORAGE |
| `pallets` | pallet_number, barcode, product_name, quantity, location_code, status, loaded_at/by, unloaded_at/by | unloaded pallets are kept (status UNLOADED) as history |
| `shuttles` | id, status, battery_percent | one row inserted by the migration |
| `idempotency_keys` | user_id, idempotency_key, request_hash, response | stored responses for retried requests, kept 24 h |

Relationships: a pallet belongs to one location and records the user who loaded it and, if unloaded, the
user who unloaded it. Tokens and idempotency keys belong to a user.

Rules enforced **in the database**, not only in code:
- one in-stock pallet per location (partial unique index `WHERE status = 'IN_STOCK'`);
- unique pallet number and barcode among pallets in stock;
- quantity > 0; never A1; an unloaded pallet must have unload time and user.

## 4. Workflows and permissions

| | Admin | Auditor | Technician |
|---|---|---|---|
| View map, pallet details, shuttle | ✓ | ✓ | ✓ |
| Load, unload | ✓ | – | ✓ |
| Dashboard, pallet search | ✓ | ✓ | – |
| User administration | ✓ | – | – |

Permissions are enforced by the API on every request (`HasRole` with each endpoint's `allowed_roles`); the
UI only reflects them. Role and status are read from the database on every request, so a role change or a
block applies immediately, even to an existing session.

- **Login**: username + password returns a random token that expires after 1 hour. Logout,
  blocking or a password reset revokes tokens.
- **User administration**: create users (auditor or technician), change role, reset password, block and
  unblock. "Remove user access" is implemented as **block**, not delete, so the user's name stays on the
  pallets they moved, and access can be restored.
- **Load**: pallet number, barcode, product name, quantity and destination location. **Unload**: the user
  selects an occupied location; the request carries the id of the pallet they saw.
- **Map refresh**: *to be completed (UI)*. The plan is to poll `/api/locations/` every few seconds while
  the page is visible, so changes from other sessions appear within five seconds, and to refetch right
  after the user's own operations.

## 5. Assumptions

- There is **exactly one admin**, created at setup from the `EVAL_ADMIN_*` variables. The API cannot
  create admins or change admin accounts, so an admin can't lock themselves out or be locked out.
- Pallet numbers and barcodes identify pallets **in stock**. The same pallet can come back after
  it has been unloaded. Both are stored in upper case.
- An unloaded pallet keeps the code of the location it was taken from, as history. Physically it has left
  through A1.
- Warehouse time is Asia/Kolkata. "Day" in the history means a calendar day in that time zone.
- One shuttle. Its status and battery are reference data and don't change with operations.

## 6. Historical chart: what a daily value means

- For each of the 7 days ending today, **occupied = number of pallets in stock at the end of that day**
  (pallets with `loaded_at` before midnight and not unloaded before midnight, warehouse time).
- **Today's value is the live count**, so the last point always equals the map and the current counts.
- **free = 24 − occupied.**
- History is calculated from pallet load/unload times, not stored separately, so it can never disagree with
  the current state. Every real load and unload becomes part of it.
- **Sample data**: `seed_demo` adds 21 synthetic pallets whose events are anchored to the day the seed runs
  (N days ago at a fixed hour). Every fresh setup therefore shows the same shape: **5, 8, 11, 8, 10, 12, 9**,
  and today's 9 matches the 9 occupied cells on the map.

## 7. Validation

| Input | Rule |
|---|---|
| Username | 3-150 characters, letters, digits, `.`, `_`, `-`; unique ignoring case |
| Password | 12-128 characters, no spaces; the message names the exact rule broken |
| Pallet number | 1-30 letters, digits or `-` |
| Barcode | 4-64 letters or digits |
| Product name | 1-200 characters, single line |
| Quantity | whole number 1-100,000 |
| Location | A1-E5 (case-insensitive); A1 can't be loaded or unloaded |

Requests are validated by request classes. Invalid input returns `400 VALIDATION_FAILED` with
`field: message` for each bad field. Unknown JSON fields are ignored.

## 8. Failure handling

Every error has the same body `{code, message, requestId}` from one global error handler. Internal
details and stack traces never reach the client.

| Situation | Response |
|---|---|
| Wrong password or unknown user (same answer, same timing) | `401 INVALID_CREDENTIALS` |
| Blocked user logs in | `401 ACCOUNT_BLOCKED` |
| Token missing / expired / revoked | `401 NOT_AUTHENTICATED` / `SESSION_EXPIRED` |
| Wrong role | `403 ACCESS_DENIED` |
| 3 failed logins for a username from one IP | `429 LOGIN_LOCKED` for 60 s, with `Retry-After` |
| Load into an occupied location | `409 LOCATION_OCCUPIED` |
| Unload an empty location | `409 LOCATION_EMPTY` |
| Load or unload A1 | `409 NOT_A_STORAGE_LOCATION` |
| Pallet number or barcode already in stock | `409 PALLET_ALREADY_IN_STOCK` |
| Unload from a stale map (the pallet has changed) | `409 PALLET_CHANGED` |
| Admin changes a user from an out-of-date screen (version changed) | `409 USER_CHANGED` |
| Same idempotency key, different request | `422 IDEMPOTENCY_KEY_REUSED` |
| Body over 64 KB | `413 PAYLOAD_TOO_LARGE` |
| Database unavailable | `503 SERVICE_UNAVAILABLE`; `/health/` returns 503 |
| Anything unexpected | `500 SERVER_ERROR`, details only in the log |

**Simultaneous users.** Each write runs in one transaction. Database constraints and row locks decide
races: two loads into one cell → one `201`, one `LOCATION_OCCUPIED`; two unloads → one wins; a password
reset racing a login → the new token is revoked. Verified with parallel requests on SQLite and PostgreSQL.

**Two admins changing the same user.** Both pessimistic and optimistic locking are used. The user row is
locked while it is changed (`SELECT ... FOR UPDATE`), so changes run one at a time. Every change also
sends the `version` the admin saw; `users.version` goes up on each change, so the second admin, whose
screen is now out of date, gets `409 USER_CHANGED` instead of silently overwriting the first admin's
change. If both try the same operation, it is applied once. Pallets need no version: they are only
created and unloaded, and unload already checks the pallet id the user saw.

**Retries and double-clicks.** Create user, load and unload accept an `Idempotency-Key`. A repeated
request with the same key runs once and gets the original response. Without a key, the constraints above
still stop the operation from happening twice.

**Tracing.** Each request gets a request ID, returned in `X-Request-Id` and every error body and printed on
every log line. The log also has an access line per request and an audit trail of logins, user
administration and stock operations, plus failed logins and lockouts.

## 9. Security decisions

- **Opaque random tokens looked up in the database**, instead of JWT or encrypted tokens. Logout, block and
  password reset take effect immediately, and the role is always current. The cost is one indexed
  query per request.
- PBKDF2 password hashing; a dummy hash for unknown users keeps the timing equal.
- Login lockout per **username + IP**, so a stranger can't lock a user out everywhere. A forged
  `X-Forwarded-For` is ignored (only one trusted proxy when hosted).
- `Cache-Control: no-store` on API responses, 64 KB body limit, JSON only, CORS limited to the UI origin,
  HTTPS redirect and HSTS when hosted (except the health check).
- Demo passwords only from `EVAL_*` environment variables, never in the repository.
- UI token storage: *to be completed (UI)*.

## 10. Trade-offs

| Decision | Benefit | Cost |
|---|---|---|
| Fixed 1-hour sessions, no sliding expiry | simple, short-lived tokens | a user is sent back to login mid-shift; the UI handles this with a clear "Session expired" |
| Lockout counters in process memory | no extra infrastructure | reset on restart; with several server processes each has its own count, so the server runs one process |
| History derived from pallets, not snapshots | always consistent with current state | a query per day (7 small queries) |
| Block instead of delete | history keeps who did what; reversible | blocked users stay in the list |
| Polling instead of WebSockets | simple, works on free hosting | up to a few seconds' delay; small repeated requests |
| In-process daily scheduler | no separate worker | on sleeping free hosts it runs at each start-up instead of exactly daily |

## 11. Deferred work

- Account-wide lockout across many IPs (distributed password guessing).
- Sliding session expiry (idle timeout plus maximum lifetime).
- Common-password blocklist.
- More than one admin, and admin management through the API.
- Shuttle movement and status changes tied to operations.
- Pallet edits (quantity correction, moving between storage locations).
- OpenAPI specification; ETag caching for the polled map.

## 12. UI

*To be completed: component structure, routing and role-based navigation, polling, error display,
mobile layout, Playwright test approach and hosting.*
