# ParkSmart: Campus Parking Availability and Management System

Team 5 — Final submission (Milestone 5). Mobile-first web app for UAlbany
commuter students: register a license plate, compare commuter lot availability,
reserve a spot after safely parking, and release it when leaving.

**Stack:** React (Vite) · JavaScript · Node.js · Express · MongoDB (transactions)

## Demo version

The Final demo video was recorded against release tag
[`v1.0-final`](https://github.com/zoeSuen77/ParkSmart/releases/tag/v1.0-final).
To run exactly that version:

```bash
git checkout v1.0-final
```

## Prerequisites

- Node.js 20+ and npm
- No other services are required for the default setup: when `MONGODB_URI` is
  not configured, the server starts an embedded single-node MongoDB replica set
  (first run downloads a `mongod` binary, ~100 MB). To use a persistent
  database instead, point `MONGODB_URI` at any transaction-capable MongoDB
  (replica set or Atlas).

## Setup

```bash
npm install                 # server dependencies (also creates package-lock.json)
npm --prefix client install # client dependencies
cp .env.example .env        # optional; defaults work out of the box
```

## Environment variables

All variables are optional — the defaults work out of the box. Copy
`.env.example` to `.env` to override any of them.

| Variable      | Default                                  | Purpose |
| ------------- | ---------------------------------------- | ------- |
| `MONGODB_URI` | *(unset → embedded in-memory replica set)* | Persistent database connection; must support transactions (replica set or Atlas). Atlas example: `mongodb+srv://<username>:<password>@<cluster-url>/parksmart?retryWrites=true` |
| `MONGODB_DB`  | `parksmart`                              | Database name |
| `PORT`        | `4000`                                   | Express server port |
| `NODE_ENV`    | `development`                            | Set to `production` when serving the built client |

No real secrets are needed for the default setup. Replace the
`<username>` / `<password>` / `<cluster-url>` placeholders only if you point
the app at your own MongoDB deployment.

## Run (single port — recommended for demo)

```bash
npm run build   # once, to produce client/dist
npm run dev     # serves API + built client on http://localhost:4000
```

`npm run dev -- --port 7100` overrides the port. The embedded database is
auto-seeded on first start.

## Run (hot-reload development)

```bash
npm run dev:hot
```

- API: http://localhost:4000
- Client: http://localhost:5173 (Vite dev server proxies `/api` to the API)

## Demo user roles

There is a single user role: **commuter student**. No account or login is
required — identity is the server-side session cookie created on first visit.

- Any license plate of 2–8 letters/digits (e.g. `ABC123`) works; plates are
  normalized (trimmed, uppercased) but not verified against real registrations.
- To simulate **two students** (e.g. the two-person race for one spot, or the
  ownership check), use two different browsers — or one normal window and one
  incognito window — each gets its own independent session.

## Try the core workflow

1. Enter a license plate (e.g. `ABC123`) — invalid formats are rejected with a
   correction hint.
2. Compare the three commuter lots and their reported availability.
3. Open a lot, pick an Available spot, and confirm that you are safely parked.
4. View the reservation confirmation; refresh the page — the reservation
   persists.
5. Release the spot from your reservation page; the lot's available count goes
   back up.

Failure cases worth trying:

- Enter an invalid plate format and watch the validation message.
- In two browsers, reserve the same spot at the same time — only one succeeds,
  and the count drops by exactly one.
- From the second browser, call the release endpoint for the first session's
  reservation — it is rejected and nothing changes.

## Tests

```bash
npm test
```

Runs the integration suite (`node --test`) against a throwaway embedded
replica set with transaction support. Coverage: plate validation, lot/spot
reads, two-session race for one spot, idempotent create replay, replay after
release, cross-session release rejection, duplicate/stale release, rollback
invariants (`available_count` == number of Available spots; every Reserved
spot has exactly one Active reservation), and the NFR-01 timing check.

## Seed data (demo only — not real Parking Services records)

Three lots with 20 spots each, matching the course demo state:

| Lot           | Available | Status label |
| ------------- | --------- | ------------ |
| Dutch Quad    | 12 / 20   | Available    |
| State Quad    | 5 / 20    | Limited      |
| Colonial Quad | 0 / 20    | Full         |

Every Reserved spot is backed by a demo Active reservation so the data
invariant holds. `npm run seed` seeds a persistent `MONGODB_URI` database when
empty; the embedded dev database seeds itself on server start. The seed never
overwrites a non-empty database.

## API summary

| Method & path                      | Behavior |
| ---------------------------------- | -------- |
| `PUT /api/session/plate`           | Validate + save plate to the server session (400 on bad format, 409 while a reservation is active) |
| `GET /api/session`                 | Current session plate (refresh recovery) |
| `GET /api/lots`                    | All lots: name, capacity, available count, status label |
| `GET /api/lots/:lotId/spots`       | Lot metadata + every spot with text status |
| `POST /api/reservations`           | Body `{spotId, safelyParked:true}` + `Idempotency-Key` header; 201 on create, 200 on replay |
| `GET /api/reservations/current`    | This session's active reservation or `null` |
| `POST /api/reservations/:id/release` | Owner-only conditional release; idempotent |

Errors use `{ "error": { "code", "message" } }`. Ownership is enforced by the
server-side session cookie — plates and reservation IDs never grant access.

## Consistency design

- Unique indexes: Active reservation per spot, Active reservation per session,
  and `(owner_session_id, request_key)` for idempotency.
- Create and release run inside MongoDB transactions with conditional writes
  (`Available → Reserved`, `Active → Released`); any failure aborts the whole
  transaction, so partial writes are impossible.
- A retried create with the same key returns the original reservation — even
  after it was released — so late retries never create duplicates.

## Team

Team 5: Leigha Schilling, Kanza Fatima, Denise Ortiz, Nelson Hudgins, Yuhan Sun.
