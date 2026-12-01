# AI usage

> Status: covers the backend (warehouse-api). The UI and hosting sections will be added when that work
> is finished.

## Tools

- **Claude Code** (Anthropic's coding agent in the terminal), running Claude Opus 5.5.

## How the work was divided

**I directed the work and made every design decision.** I set the goals one step at a time, pointed
Claude at the structure and conventions to follow (my own Spring project, Sujalam Agro Foods), reviewed
each step and asked for changes. When Claude raised options or risks, I decided which to take, changed
them, or rejected them.

**Claude implemented.** It wrote the code, SQL migrations, tests, README and these drafts to my
direction, ran the tests and live checks, and reported results back to me before I approved each commit.
I approved every commit message, and nothing was pushed without my explicit go-ahead.

## Decisions I made and directions I gave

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
- **Sessions**: accepted fixed 1-hour sessions, with the UI returning to login, rather than sliding expiry.
- **Tests**: only tests for behaviour that matters, in one test file per feature. I rejected an
  early version with 23 tests for one feature as testing implementation details.
- **Style**: sparse, plain comments like my own code, no generated-looking explanations.

## How the output was checked

After each feature implementation I made Claude run the code on specified scenarios to detect bugs,
and had them fixed before approving the feature:

- **Scenario runs**: I made Claude run a 117-check script against a fresh database, set up the way the
  evaluator will set it up (`migrate`, then `seed_demo` twice), covering every endpoint, role, validation
  rule and error code, plus a real 60-second lockout.
- **Concurrency scenarios**: I made Claude run the code with parallel requests on SQLite and PostgreSQL:
  simultaneous loads and unloads of one cell, parallel creates of `name`/`NAME`, a password reset racing a
  login, double-clicked requests with the same idempotency key, and two admin sessions changing the same
  user at the same moment and from an out-of-date screen.
- **Automated tests**: I made Claude write and run 49 Django tests on SQLite and PostgreSQL 17 (in
  Docker); GitHub Actions now runs both on every push.
- **Production mode**: I made Claude run the server with `DJANGO_ENV=production` to confirm the HTTPS
  redirect, HSTS and that the health check still answers over plain HTTP.
- I reviewed the code, the structure and every commit message before approving.


## Bugs detected in the scenario runs and fixed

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

## Corrections to Claude's work

- I made Claude cut the test suite back to behaviour tests, with one test file per feature.
- I made Claude match the structure of my project and rewrite comments in my style.
- I made Claude replace a generic password error with messages naming the exact rule broken.
- I first deferred the concurrency fixes, then decided they belonged in the core work and made Claude
  do them immediately.
- Bugs in Claude's own test scripts were detected in the scenario runs and fixed: shell-quoting errors
  (the API correctly rejected the malformed JSON) and leftover rows from a manual database cleanup that
  broke a later local migration.

## Remaining uncertainty

- Behaviour on the free hosting platform (cold starts, one process, scheduler timing) is not verified yet.
- The lockout does not stop password guessing spread across many IPs (documented as deferred).
- UI, Playwright tests and hosting: to be completed.
