# Mini Fleet Booking and Tracking Platform

A focused full-stack assignment implementing a ride booking and tracking system with three roles: Customer, Driver, and Admin.

## 1. Project Overview

Customers request rides, drivers accept and progress them through a fixed lifecycle, and admins monitor everything through a metrics dashboard. The project prioritizes correct business logic (state transitions, concurrency-safe ride acceptance, authorization) over UI polish or unnecessary technology.

## 2. Features

- JWT-based login with three roles (Customer, Driver, Admin)
- Customers: create a ride, view their bookings, view ride details + status history, cancel an eligible ride
- Drivers: view open ride requests, accept a ride (race-safe), view assigned rides, advance ride status
- Admins: view all rides with filters (status, driver, customer, date range), view operational metrics
- Backend-calculated fares — the frontend never sends a trusted price
- Centralized ride state machine enforcing valid transitions only
- Concurrency-safe ride acceptance guaranteeing only one driver ever wins a given ride
- Full status history recorded on every valid transition
- Centralized error handling with consistent JSON error responses

## 3. Technology Stack

**Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, Axios
**Backend:** Node.js, Express, JavaScript, raw parameterized SQL via `pg` (no ORM)
**Database:** PostgreSQL
**Auth:** JWT + bcrypt
**Testing:** Jest + Supertest (backend integration tests)

No ORM, no microservices, no message queues, no WebSockets, no Redis — these were deliberately left out as unnecessary for this scope (see "Real-time updates" and "Known limitations" below).

## 4. Architecture

```mermaid
flowchart TD
    A[React Frontend] -->|HTTPS + JWT| B[REST API]
    B --> C[Express Controllers]
    C --> D[Services / Business Logic]
    D --> E[Repositories / Data Access]
    E --> F[(PostgreSQL)]

    subgraph Auth
    G[JWT Middleware] --> C
    end
```

Request flow: **Controller** parses/validates the HTTP layer → **Service** applies business rules (state machine, fare calc, authorization checks) → **Repository** runs parameterized SQL. Each layer has one job, which keeps the code easy to navigate and easy to explain.

**External services:** None. This project intentionally does not integrate any third-party authentication provider, mapping/geolocation API, payment gateway, message queue, or notification service — authentication is self-contained (JWT + bcrypt), pickup/destination are free-text fields rather than geocoded addresses, and fares/status changes are computed and stored directly with no external dependency. This keeps the system runnable entirely offline with just Node.js and PostgreSQL, per the assignment's scope guidance.

## 5. Project Structure

```
backend/
  src/
    controllers/    HTTP request/response handling
    routes/          Route → controller wiring, middleware attachment
    services/        Business logic (state machine, fare calc, auth, ride ops)
    repositories/    All SQL lives here
    middleware/      JWT auth, role guard, centralized error handler
    validators/      Input validation
    config/          DB pool
  migrations/        SQL schema
  scripts/           migrate.js, seed.js
  tests/             Jest + Supertest integration tests

frontend/
  src/
    pages/{customer,driver,admin}/   Route-level pages per role
    components/                       Reusable UI (StatusBadge, etc.)
    layouts/                          DashboardLayout (nav + header)
    context/                          AuthContext (JWT/user state)
    services/                         apiClient, rideService (all HTTP calls)
    routes/                           ProtectedRoute (role-gated routing)
```

## 6. Database Design

**users** — id, name, email (unique), password_hash, role (CUSTOMER/DRIVER/ADMIN), timestamps
**rides** — id, customer_id (FK), driver_id (FK, nullable), pickup, destination, estimated_distance, estimated_fare, status, requested_time, notes, timestamps
**ride_status_history** — id, ride_id (FK), previous_status, new_status, changed_by (FK), timestamp

Every valid status change writes one row to `ride_status_history`, giving a full audit trail per ride.

## 7. Database Indexes and Reasons

| Index | Reason |
|---|---|
| `idx_rides_status` | Drivers repeatedly query `WHERE status = 'REQUESTED'` for the Available Rides page |
| `idx_rides_customer_id` | Customer's "My Bookings" page filters `WHERE customer_id = ?` |
| `idx_rides_driver_id` | Driver's "Assigned Rides" page filters `WHERE driver_id = ?` |
| `idx_rides_requested_time` | Admin date-range filtering sorts/filters on this column |
| `idx_ride_status_history_ride_id` | Ride details page always loads full history `WHERE ride_id = ? ORDER BY timestamp` |

## 8. Authentication Flow

1. `POST /api/auth/login` verifies email + bcrypt-compared password.
2. On success, the server signs a JWT containing `{ id, role, email }`, expiring per `JWT_EXPIRES_IN`.
3. The frontend stores the token in `localStorage` and attaches `Authorization: Bearer <token>` via an Axios interceptor on every request.
4. `authenticate` middleware verifies the token on every protected route and populates `req.user`.

**Interview explainability:**
- *What was implemented:* Stateless JWT auth with bcrypt password hashing.
- *Why this approach:* Simple, stateless, no session store needed — appropriate for an assignment scope.
- *Alternatives considered:* Session cookies with server-side store (more secure logout semantics, but adds infrastructure).
- *Trade-off:* JWTs can't be revoked before expiry without a blocklist, which isn't implemented here.
- *Likely interview question:* "How would you log a user out server-side before token expiry?" → Answer: maintain a short-lived revoked-token blocklist keyed by token ID, checked in the auth middleware.

## 9. Authorization Strategy

Authorization is enforced **only** on the backend — the frontend's role-based routing is a UX convenience, not a security boundary.

- `requireRole(...)` middleware gates admin-only routes.
- Controllers check role for actions like "only customers can create rides."
- Services check **ownership**: a customer can only view/cancel their own rides; a driver can only update status on rides assigned to them.
- Correct HTTP status codes are used throughout: 401 (not authenticated), 403 (authenticated, not permitted), 404 (not found), 400 (validation/business rule), 409 (conflict).

**Interview explainability:**
- *Why check both role and ownership separately:* Role answers "can this kind of user ever do this?"; ownership answers "can this specific user do this to this specific resource?" Conflating them would let any customer view any ride.
- *Likely interview question:* "Why not just hide the buttons in the UI?" → Because hiding UI doesn't stop a direct API call; the backend must independently enforce the same rule.

## 10. Ride Lifecycle

```
REQUESTED → ACCEPTED → DRIVER_ARRIVING → STARTED → COMPLETED
REQUESTED / ACCEPTED / DRIVER_ARRIVING → CANCELLED
```

All transitions are validated against a single lookup table in `backend/src/services/rideStateMachine.js`. Both the accept endpoint and the status-update endpoint call the same `canTransition()` function, so there is exactly one place that defines "what's legal."

**Interview explainability:**
- *Why a lookup table instead of if/else chains:* One object is trivially auditable and testable — you can print the whole lifecycle by reading one file.
- *Trade-off:* Doesn't support role-specific transition rules (e.g. "only a driver can set STARTED") inside the table itself — that's layered on separately in the service.

## 11. Duplicate Acceptance Prevention

This is the most important concurrency requirement in the assignment.

```sql
UPDATE rides
SET driver_id = $1, status = 'ACCEPTED', updated_at = NOW()
WHERE id = $2 AND status = 'REQUESTED' AND driver_id IS NULL
RETURNING *;
```

If two drivers call `POST /api/rides/:id/accept` at nearly the same instant, PostgreSQL serializes the two `UPDATE`s against the same row. The first to commit changes the row's status to `ACCEPTED`; the second `UPDATE`'s `WHERE` clause no longer matches (status isn't `REQUESTED` anymore), so it affects **zero rows**. The backend checks `rowCount` — if zero, it returns `409 Conflict` instead of silently overwriting the first driver's acceptance.

This was verified with an actual concurrency test (`tests/rides.test.js`, "two drivers cannot accept the same ride") that fires two `accept` requests in parallel with `Promise.all` and asserts exactly one returns `200` and one returns `409`.

**Interview explainability:**
- *Why not `SELECT` then `UPDATE`:* A plain "read status, then update" has a race window between the two operations where both requests could read `REQUESTED` before either writes.
- *Alternative considered:* `SELECT ... FOR UPDATE` row locking inside an explicit transaction. Also correct, but the conditional `UPDATE` is simpler to reason about and doesn't require holding a transaction open.
- *Likely interview question:* "What happens if the ride ID doesn't exist at all?" → The service checks separately and returns `404`, distinguishing "never existed" from "already taken" (`409`).

## 12. API Documentation

All endpoints except `/auth/login` require `Authorization: Bearer <token>`.

### POST /api/auth/login
- Auth: none
- Body: `{ email, password }`
- 200: `{ success: true, data: { token, user } }`
- 401: invalid credentials

### POST /api/rides
- Auth: CUSTOMER
- Body: `{ pickup, destination, estimatedDistance, requestedTime, notes? }`
- 201: created ride (fare computed server-side)
- 400: validation failure
- 403: non-customer attempting to create a ride

### GET /api/rides
- Auth: any role
- Customer → own rides. Driver → requested + assigned rides. Admin → all rides, with optional query filters `status`, `driverId`, `customerId`, `dateFrom`, `dateTo`.
- 200: array of rides (enriched with customer/driver names)

### GET /api/rides/:id
- Auth: any role, ownership enforced (customer/driver must own the ride; admin unrestricted)
- 200: ride + status history
- 403: not the owner and not admin
- 404: not found

### POST /api/rides/:id/accept
- Auth: DRIVER
- 200: accepted ride
- 403: non-driver
- 404: ride not found
- 409: ride already accepted by another driver / not in REQUESTED state

### PATCH /api/rides/:id/status
- Auth: DRIVER (must be the assigned driver) or ADMIN semantics reserved for future use — currently drivers only
- Body: `{ status }`
- 200: updated ride
- 400: invalid transition for current status
- 403: not the assigned driver
- 409: status changed concurrently before this update landed

### POST /api/rides/:id/cancel
- Auth: CUSTOMER (own ride) — cancellable only from REQUESTED/ACCEPTED/DRIVER_ARRIVING
- 200: cancelled ride
- 400: not cancellable from current status
- 403: not the owner
- 409: status changed concurrently

### GET /api/admin/metrics
- Auth: ADMIN
- 200: `{ total_rides, requested_rides, active_rides, completed_rides, cancelled_rides, total_completed_revenue }`

## 13. Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ running locally

## 14. Environment Variables

Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

**backend/.env**
```
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/fleet_booking
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
```

**frontend/.env**
```
VITE_API_URL=http://localhost:4000/api
```

## 15. Database Setup

```bash
createdb fleet_booking     # or: psql -c "CREATE DATABASE fleet_booking;"
cd backend
npm install
npm run migrate            # applies migrations/001_init.sql
npm run seed                # creates demo accounts
```

## 16. Backend Startup

```bash
cd backend
npm install
npm run migrate
npm run seed
npm run dev                 # http://localhost:4000
```

## 17. Frontend Startup

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## 18. Running Tests

**Backend (integration tests against a real database):**
```bash
cd backend
npm test
```

**Frontend (component render tests):**
```bash
cd frontend
npm test
```

Linting is also configured for both apps:

```bash
cd backend && npm run lint    # 0 problems
cd frontend && npm run lint   # 0 problems
```

### Backend tests implemented (`backend/tests/rides.test.js`) — 10/10 passing

Tests truncate and reseed data between cases via `tests/testUtils.js`, so a dedicated dev/test database is safe to point `DATABASE_URL` at.

1. Customer can create a valid booking
2. Missing required fields are rejected
3. Request with no auth token is rejected
4. Only a driver can accept a ride
5. Two drivers cannot accept the same ride — concurrency test using `Promise.all`
6. Invalid status transition (ACCEPTED → COMPLETED) is rejected
7. Valid transitions through the lifecycle succeed
8. A customer cannot access another customer's ride
9. Invalid/expired token is rejected
10. Completed-ride revenue is calculated correctly

**Interview explainability:**
- *Why integration tests over unit tests here:* The riskiest logic (concurrency, authorization, state transitions) only manifests through the full HTTP + DB stack — unit-testing the service in isolation with mocks would miss the actual race condition.

### Frontend tests implemented (Vitest + React Testing Library) — 13/13 passing

Every page across all three roles is mounted with React Testing Library against jsdom, with the API layer mocked, to catch real runtime errors (bad hook usage, undefined prop access, broken imports) that a production build alone won't catch:

- `LoginPage` — renders the form; submits credentials and stores a token
- `CreateRidePage` — renders the form; blocks submission with empty required fields; confirms the submit button actually disables while a request is in flight (duplicate-submission guard)
- `MyBookingsPage` — loading state, then renders fetched bookings
- `RideDetailsPage` — renders ride details and full status history; shows the cancel button only when the ride is in a cancellable state
- `AvailableRidesPage` (driver) — renders open requests with an Accept button
- `AssignedRidesPage` (driver) — correctly filters REQUESTED rides out of the assigned list
- `DriverRideStatusPage` — shows the correct next-action label for the current status; clicking it calls `updateRideStatus` with the correct next status
- `AdminDashboardPage` — renders metrics cards and the filterable ride table
- `AdminRideDetailsPage` — renders full ride + customer + driver + history detail

### Manual end-to-end verification performed during development

Beyond both automated suites, the full API was exercised manually with a running server and a fresh database to confirm real-world behavior, not just code review:

- Login for all four demo roles, plus wrong-password rejection
- Ride creation, including confirming a client-supplied `estimatedFare` is silently ignored and the server always recalculates it
- The full REQUESTED → ACCEPTED → DRIVER_ARRIVING → STARTED → COMPLETED lifecycle
- A genuine parallel-request race: two `accept` calls fired at the same instant against the same ride — one returned `200`, the other `409`, and the database ended up with exactly one driver assigned
- Cancelling a ride before it starts (succeeds) vs. after completion (rejected with `400`)
- An invalid transition (ACCEPTED → COMPLETED, skipping intermediate states) rejected with `400`
- Full status history correctly recorded for both a completed ride and a cancelled ride
- A customer blocked (`403`) from calling the driver-only status-update endpoint
- A driver blocked (`403`) from updating a ride assigned to a different driver
- An admin blocked (`403`) from creating a ride (customer-only action)
- 404s for operations against a non-existent ride
- Validation rejecting a past pickup time, a negative distance, and notes over 500 characters
- Malformed and expired JWTs both rejected with `401`
- CORS verified: the API only reflects the configured frontend origin, so a browser request from any other origin is blocked client-side
- Password hashes confirmed absent from every API response
- A genuine backend error (database temporarily unreachable) returned a clean `500` with a generic message — no stack trace or internal detail leaked

### What was not verified

Real browser rendering (visual layout, click-through UX) wasn't possible in this development environment — headless browser binaries couldn't be downloaded here. The component render tests above are the closest substitute: they mount every real page component and exercise real state/effect logic, which catches the same class of runtime bugs a browser would, just without visual rendering. Running `npm run dev` on both apps and clicking through once is still worth doing before relying on this in an interview.

## 19. Seed Data / Test Users

Run `npm run seed` (see §16 Backend Startup) to create four demo accounts, all with the same password below. These are safe to share — they are local development/demo accounts only, not production credentials, and only exist in your own local database after you run the seed script yourself.

| Role | Email | Password |
|---|---|---|
| **Customer** | customer@demo.com | Password123! |
| **Driver** | driver1@demo.com | Password123! |
| **Driver** (second, for concurrency testing) | driver2@demo.com | Password123! |
| **Administrator** | admin@demo.com | Password123! |

No production secrets are committed; `.env` is gitignored and `.env.example` documents required variables. These demo passwords are intentionally simple since they only ever exist in a local dev database seeded by the evaluator — never deploy this seed script or these credentials to a real production environment.

## 20. Assumptions

- A ride's distance/fare is fixed at creation time and does not change once the ride starts.
- A driver may only have one ride actively "in progress" at a time is **not** enforced (see Known Limitations).
- Cancellation is customer-initiated only; drivers/admins cancelling on a customer's behalf is out of scope.
- Timestamps are stored in UTC (`TIMESTAMPTZ`); display formatting is left to the browser's locale.

## 21. Known Limitations

- No WebSockets/SSE — the customer ride details page polls every 10 seconds instead of pushing live updates. WebSockets or Server-Sent Events could be introduced later if lower-latency updates are required.
- JWTs cannot be revoked before expiry (no blocklist).
- No rate limiting on the login endpoint.
- A driver can theoretically accept multiple rides concurrently — nothing currently caps "one active ride per driver."
- No pagination on ride lists; fine at assignment scale, would need to be added for production volume.
- No file/photo upload, no payment integration, no push notifications — out of scope per the assignment brief.

## 22. Features Not Implemented

- Driver location tracking / live map
- In-app messaging between customer and driver
- Ratings/reviews
- Password reset flow
- Multi-currency support

## 23. Future Improvements

- Add `SELECT ... FOR UPDATE` as an alternative concurrency strategy for comparison/benchmarking.
- Add pagination and server-side sorting to ride list endpoints.
- Introduce WebSockets for live ride tracking instead of polling.
- Add refresh tokens and a logout/blocklist mechanism.
- Enforce "one active ride per driver" as an explicit business rule.

## Demo

_Fill this in before submitting — pick one:_

- **Deployed application:** [add live URL here once deployed]
- **Recorded video demonstration:** [add video link here]
- **Live demonstration during the interview:** if choosing this option, no link is needed here — just be ready to run `npm run dev` on both apps beforehand.

## Presentation Notes: One Decision I'd Reconsider

_(Required talking point for the candidate presentation — answer this in your own words before the interview.)_

One reasonable answer: **raw parameterized SQL instead of an ORM.** It was the right call for demonstrating exactly how the concurrency-safe `UPDATE` and indexing work, since nothing is hidden behind an abstraction. But it means every new query is hand-written and there's no schema-migration tooling beyond a single flat `.sql` file — for a longer-lived project, I'd likely introduce a lightweight query builder (e.g. Knex) or a migration tool (e.g. node-pg-migrate) once the schema needs to evolve past this one-time setup, while keeping the concurrency-critical queries raw and explicit.

(Feel free to replace this with whichever decision you'd genuinely reconsider — the fare formula being hardcoded rather than configurable, or skipping React Query in favor of manual `useEffect` polling, are both defensible alternatives to mention instead.)

## Security Notes

Implemented: bcrypt password hashing, JWT auth, protected/role-gated routes, environment-variable secrets, backend input validation, CORS restricted to the frontend origin, password hashes never returned in API responses, ownership checks preventing cross-user data access.

This is assignment-grade security, not production-grade — see Known Limitations above for what's intentionally out of scope.
