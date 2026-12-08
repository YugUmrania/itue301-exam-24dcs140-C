# SwiftParcel — Courier Booking & Tracking System

**ITUE301 Advanced Web Development Frameworks — Practical Exam (Set A)**
Individual work · React + Express + MongoDB + JWT

| Item | Value |
| --- | --- |
| Student | Yug Umrania |
| Roll number | 24DCS140 |
| Question set | **Set A — SwiftParcel** |
| Repository | `https://github.com/YugUmrania/itue301-exam-24dcs140-C` |
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:5000` |
| Database | `mongodb://127.0.0.1:27017/swiftparcel` |

SwiftParcel is a courier booking and tracking application. A customer logs in, books a parcel from an operational hub, sees an estimated charge, and tracks the parcel through `booked → in-transit → out-for-delivery → delivered`. An agent can manage hub availability and move parcels through the delivery workflow. The app is split into a React single-page frontend and an Express REST API using MongoDB/Mongoose.

---

## 1. Features mapped to the exam tasks

### Task 1 — React frontend

- **Vite + React 18** single-page application.
- Pages: `LoginPage`, `BookParcelPage`, `MyParcelsPage`, lazy-loaded `AgentPanel`, `NotFoundPage`.
- Components: `NavBar`, `ProtectedRoute`, `ParcelCard`, `Spinner`.
- `AuthContext` stores the JWT, role and customer profile in `localStorage` and exposes `login`, `logout`, `isAuthenticated`, `token`, `role`.
- React Router v6 routing:
  - `/` — login
  - `/book` — protected
  - `/my-parcels` — protected
  - `/agent` — protected + `role === 'agent'`
- Conditional navigation: customers see Book/My parcels; agents additionally see Agent panel.
- `MyParcelsPage` includes a **status filter** and parcel cards.showing tracking ID, destination, weight, service, status and charge.
- Booking form shows a live charge estimate, disables non-operational hubs, and shows the server-issued tracking ID after a successful booking.
- `AgentPanel` is route-level code-split with `React.lazy` + `Suspense`.

### Task 2 — API integration, lazy loading and performance

- Frontend calls the backend **directly** through `VITE_API_URL`; there is **no Vite proxy** and no `server.proxy` configuration.
- Express enables **CORS** for the frontend origin(s).
- The API client in `frontend/src/api/api.js` attaches the Bearer token, parses JSON, and converts non-2xx responses into errors carrying `status` and `payload`.
- Lazy loading evidence: production build emits a separate `AgentPanel-*.js` chunk; the browser only downloads it when `/agent` is opened.
- Build and network evidence are stored under `docs/evidence/` (`build-before-lazy.txt`, `build-after-lazy.txt`, `build-final.txt`, `browser-network.json`).

### Task 3 — Express middleware and JWT authentication

Middleware order in `backend/server.js`:

1. `requestLogger` — method, path, status, response time.
2. `cors` — allow-list from `CLIENT_ORIGIN`.
3. `express.json` — request body parsing.
4. Routes.
5. `notFound` — structured 404.
6. `errorHandler` — validation, duplicate-key, cast and fallback errors.

Authentication and authorisation:

- `authGuard.js` verifies `Authorization: Bearer <jwt>` and attaches `{ id, role }` to `req.user`.
- `authorize.js` implements role-based access (`customer`, `agent`).
- `validateParcel.js` validates the body **before** any database write.
- Passwords are hashed with `bcryptjs` (cost 10); the schema uses `select: false` so password hashes are never returned by default.
- JWT payload: `{ id, role }`; expiry from `JWT_EXPIRES_IN`.

### Task 4 — Mongoose schemas and business rules

| Model | Important fields |
| --- | --- |
| `Customer` | `name`, unique `email`, `password` (hash), `phone`, `role` (`customer`/`agent`/`admin`) |
| `Hub` | `name`, `city`, 6-digit `pincode`, `isOperational` |
| `Parcel` | unique `trackingId`, `customerId`, `originHubId`, `destinationCity`, `weightKg`, `serviceType`, `charge`, `status` |

Rules enforced by the backend:

- **Charge:** `₹50 + ₹20 × weightKg`; express multiplies by `1.5`; rounded to the nearest rupee.
  - Example: `3.5 kg express = round((50 + 20 × 3.5) × 1.5) = ₹180`.
- The server **recalculates** the charge and ignores any client-supplied charge.
- Weight must be `0.1–30 kg`; `serviceType` must be `standard` or `express`.
- The origin hub must exist and be operational.
- Status flow is strictly forward: `booked → in-transit → out-for-delivery → delivered`.
- Cancellation is allowed **only** from `booked`; ownership is checked.
- Tracking IDs are server-generated and uniquely checked.
- Public registration always creates a `customer`, even if the request body tries to set `role: 'agent'`.
- Duplicate email/tracking ID maps to **409**; malformed input maps to **400**.
- Parcels are scoped by `customerId`; a customer cannot cancel another customer's parcel.

### Task 5 — Caching, asynchronous events and scaling

- **`node-cache`** caches `GET /api/v1/hubs` for 60 seconds using key `hubs:all`.
  - First request → `X-Cache: MISS`.
  - Subsequent requests within TTL → `X-Cache: HIT`.
  - Agent hub toggle → cache invalidated; the next request is a MISS.
- **Node.js `EventEmitter`** (`backend/events/parcelEvents.js`) emits `parcel-booked` after the 201 response is sent.
  - `notificationListener.js` simulates a 2-second external SMS provider.
  - The client is not blocked: the request completes before the listener logs `[NOTIFY] done`.
- Scaling analysis is in section 8.

---

## 2. Project structure

```text
Practical_Exam/
├── README.md
├── complete.txt                 # exam execution plan, evidence index and handoff
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   ├── seed.js
│   │   └── smoke-test.js
│   └── utils/
│       ├── cache.js
│       ├── charge.js
│       ├── parcelFlow.js
│       └── trackingId.js
├── docs/
│   ├── evidence/                # screenshots, logs, test outputs
│   └── postman/                 # importable collection + environment
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js            # deliberately no proxy
│   ├── public/
│   │   └── favicon.svg           # custom SwiftParcel tab icon
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/api.js
│       ├── context/AuthContext.jsx
│       ├── components/
│       │   ├── NavBar.jsx
│       │   ├── ParcelCard.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── Spinner.jsx
│       └── pages/
│           ├── LoginPage.jsx
│           ├── BookParcelPage.jsx
│           ├── MyParcelsPage.jsx
│           ├── AgentPanel.jsx
│           └── NotFoundPage.jsx
```

---

## 3. Setup and run

### Prerequisites

- Node.js 20+ (tested on Node 26)
- npm
- MongoDB running locally on port `27017`

### Backend

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env: set a long random JWT_SECRET and your MONGO_URI if different
npm install
npm run seed
npm run dev
```

`backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=1h
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

### Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

`frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Open `http://localhost:5173`.

### Seeded accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@swiftparcel.test` | `Customer@123` |
| Agent | `agent@swiftparcel.test` | `Agent@123` |

The agent account is created directly by the seed script with `role: 'agent'`. Public registration cannot create agents.

### Verification commands

```powershell
cd backend
npm run smoke        # full API + cache + auth/business-rule checks
```

```powershell
cd frontend
npm run build        # confirms the lazy AgentPanel chunk
```

---

## 4. API reference (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `POST` | `/auth/register` | Public | Create a customer account (role forced to `customer`) |
| `POST` | `/auth/login` | Public | Login; returns JWT + role + profile |
| `GET` | `/hubs` | Public | List hubs; cached with `X-Cache` |
| `PATCH` | `/hubs/:id` | Agent | Toggle `isOperational`; invalidates cache |
| `POST` | `/parcels` | Customer | Book a parcel; returns 201 + tracking ID |
| `GET` | `/parcels/my` | Customer | List the logged-in customer's parcels |
| `PATCH` | `/parcels/:id/cancel` | Customer (owner) | Cancel only a `booked` parcel |
| `PATCH` | `/parcels/:id/status` | Agent | Move status forward exactly one step |

### Example requests

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "customer@swiftparcel.test", "password": "Customer@123" }
```

```http
POST /api/v1/parcels
Authorization: Bearer <token>
Content-Type: application/json

{
  "originHubId": "<operational-hub-id>",
  "destinationCity": "Mumbai",
  "weightKg": 2,
  "serviceType": "express"
}
```

Response `201`:

```json
{
  "success": true,
  "message": "Parcel booked successfully",
  "parcel": {
    "trackingId": "SPMXEFXNL38213",
    "destinationCity": "Chennai",
    "weightKg": 3.5,
    "serviceType": "express",
    "charge": 180,
    "status": "booked"
  }
}
```

---

## 5. Error handling

All errors use a consistent shape:

```json
{
  "success": false,
  "message": "Invalid parcel details",
  "errors": ["Weight must be a number between 0.1 and 30 kg"]
}
```

| Status | When |
| --- | --- |
| `400` | Validation failure, non-operational hub, invalid status transition, invalid ID |
| `401` | Missing/malformed/expired JWT |
| `403` | Authenticated but wrong role or not the parcel owner |
| `404` | Unknown route/resource |
| `409` | Duplicate email or tracking ID |
| `500` | Unexpected server error (generic message; details only in server log) |

Captured evidence: `docs/evidence/task4-errors.txt`.

---

## 6. Charge formula

```js
// backend/utils/charge.js
function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * Number(weightKg);
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
}
```

The frontend shows the same formula as an estimate, but the backend is the source of truth.

---

## 7. Status and cancellation rules

```text
booked ──► in-transit ──► out-for-delivery ──► delivered
   │
   └──► cancelled        (only from booked)
```

- Agent updates must be exactly the next step; skipped or backward moves return `400`.
- A cancelled parcel cannot re-enter the flow.
- Cancel endpoint checks both ownership (`403`) and current status (`400`).

---

## 8. Caching, async events and scaling analysis

### Cache design

- Library: `node-cache`.
- TTL: **60 seconds**; check period: 30 seconds.
- Key: `hubs:all`.
- On read: HIT → return cached payload with `X-Cache: HIT`; MISS → query MongoDB, set cache, return `X-Cache: MISS`.
- On agent hub toggle: delete `hubs:all`, so the next list read is fresh.
- Measured result: MISS average **4.81 ms**, HIT average **1.73 ms** (≈2.8× faster) — see `task5-cache.txt`. The longer smoke run measured 2.97 ms vs 0.76 ms (≈3.9×).

### Async notification design

`createParcel` sends the HTTP response first, then emits:

```js
parcelEvents.emit('parcel-booked', {
  trackingId,
  destinationCity,
  customerEmail
});
```

The listener waits 2 seconds (simulated SMS gateway) and logs completion. Because the event is emitted after `res.status(201).json(...)`, the customer is not blocked by the notification. Evidence: `task5-async-order.txt`.

### Scaling to multiple Node processes / servers

- **Stateless auth:** JWTs are self-contained, so any Node instance can verify a request without a session store. Keep the same `JWT_SECRET` across instances.
- **Load balancer:** put Nginx/HAProxy/ALB in front of multiple Node processes; use round-robin or least-connections.
- **Shared cache:** `node-cache` is process-local. With multiple instances, one instance may serve stale data or miss an invalidation. Move to **Redis** (or Memcached) so all instances share TTL and invalidation.
- **Event bus:** `EventEmitter` is in-process. A `parcel-booked` event in instance A is invisible to instance B. Use a shared broker (Redis Pub/Sub, RabbitMQ, Kafka, SQS) or a durable queue for notifications, retries and dead-letter handling.
- **Database:** add compound indexes for real query patterns (e.g. `{ customerId: 1, createdAt: -1 }` already present), paginate lists, and use a replica set for read scaling/HA. Enable connection pooling and monitor slow queries.
- **Idempotency:** external notifications should use an idempotency key (tracking ID + event type) so retries do not send duplicate SMS/email.
- **Observability:** centralised logs, request IDs, health/readiness endpoints, metrics for cache hit ratio and event lag.
- **Process management:** run under PM2/systemd or containers; restart on failure; separate worker processes for notification jobs.
- **Sticky sessions:** not required for JWT auth, but WebSocket-based live tracking would need sticky sessions or a shared adapter (e.g. Socket.IO Redis adapter).

---

## 9. Security notes

- Passwords are hashed with bcrypt (cost 10); hashes are excluded from queries by default and stripped from JSON.
- JWT is sent as `Authorization: Bearer`; the token is stored in `localStorage` for this exam demo. Production should consider HttpOnly secure cookies + CSRF protection.
- Public registration cannot choose `agent`/`admin`.
- Role and ownership checks happen on the server, not only in React.
- `CLIENT_ORIGIN` uses an explicit CORS allow-list.
- `.env` is git-ignored; only `.env.example` is committed.
- Error responses avoid leaking stack traces or password data.
- For production: rate-limit login, add helmet, enforce HTTPS, rotate secrets, add account lockout/audit logs.

---

## 10. Evidence index

All evidence is in `docs/evidence/`.

| File | Shows |
| --- | --- |
| `screenshots/01-login.png` | Login page |
| `screenshots/02-my-parcels.png` | My parcels cards |
| `screenshots/03-my-parcels-delivered-filter.png` | Status filter |
| `screenshots/04-book-parcel-form.png` | Booking form + live charge |
| `screenshots/05-book-parcel-success.png` | 201 booking success + tracking ID |
| `screenshots/06-agent-panel.png` | Agent panel/hub management |
| `browser-network.json` | POST `/parcels` → 201, lazy AgentPanel module request |
| `build-before-lazy.txt` / `build-after-lazy.txt` | Single bundle vs split `AgentPanel` chunk |
| `build-final.txt` | Final production build |
| `task4-errors.txt` | 400/401/403/409 validation and auth evidence |
| `task5-cache.txt` | `X-Cache: MISS` vs `HIT` timings |
| `api-smoke.txt` | Full API smoke test (all checks passed) |
| `cache-timings.json` | Cache timing summary |
| `task5-async-order.txt` | POST 201 before `[NOTIFY] done` |
| `task5-mongodb.txt` | Persisted parcels, charges, statuses, bcrypt hash |
| `backend-console.log` | Server request log |

---

## 11. Postman testing

A ready-to-import collection is included:

- `docs/postman/SwiftParcel.postman_collection.json`
- `docs/postman/SwiftParcel.postman_environment.json`

### Import

1. Open Postman → **Import**.
2. Import both JSON files.
3. Select the **SwiftParcel Local** environment in the top-right environment selector.
4. Run the requests in order, or open the collection menu → **Run collection**.

### The important request — `03 — Book parcel (POST /parcels → 201)`

| Field | Value |
| --- | --- |
| Method | `POST` |
| URL | `{{baseUrl}}/parcels` |
| Auth | `Bearer {{token}}` |
| Body | raw JSON |

```json
{
  "originHubId": "{{hubId}}",
  "destinationCity": "Mumbai",
  "weightKg": 2,
  "serviceType": "express"
}
```

Expected response: **`201 Created`**

```json
{
  "success": true,
  "message": "Parcel booked successfully",
  "parcel": {
    "trackingId": "SP...",
    "destinationCity": "Mumbai",
    "weightKg": 2,
    "serviceType": "express",
    "charge": 135,
    "status": "booked"
  }
}
```

Requests `01` and `02` save `token` and `hubId` automatically. If you prefer doing it manually:

1. `POST {{baseUrl}}/auth/login` with the customer credentials → copy `token`.
2. `GET {{baseUrl}}/hubs` → copy the `_id` of an operational hub.
3. `POST {{baseUrl}}/parcels` with the body above and header
   `Authorization: Bearer <token>`.

### What to capture for the exam

Take one screenshot showing all of these in Postman:

- Request method **POST** and URL ending in `/api/v1/parcels`
- **Authorization** tab showing `Bearer …` (you may blur the token)
- **Body** tab showing the JSON
- **Status: 201 Created**
- Response JSON containing `trackingId`, `"charge": 135`, `"status": "booked"`
- The **Test Results** tab showing all checks passed

The collection also demonstrates `400` validation, `401`/`403` auth failures,
`409` duplicate email, cache headers, and agent status transitions.

### Common Postman errors

| Result | Cause / fix |
| --- | --- |
| `401` | Run the login request again; the token expired or `{{token}}` is empty |
| `400` | `hubId` is missing/closed, weight outside 0.1–30, or service not standard/express |
| `404` | Wrong URL; it must start with `{{baseUrl}}` = `http://localhost:5000/api/v1` |
| `ECONNREFUSED` | Backend is not running on port 5000 |
| `409` | Expected only for request `06` (duplicate email) |

## 12. Troubleshooting

### `EADDRINUSE: address already in use :::5000`

Another backend process is already listening on port 5000. Find and stop it:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen | Select-Object LocalPort,OwningProcess
Stop-Process -Id <OwningProcess> -Force
npm run dev
```

`server.js` now prints a clear message and exits instead of crashing with an unhandled `error` event. The same check helps for `5173`:

```powershell
Get-NetTCPConnection -LocalPort 5173 -State Listen | Select-Object LocalPort,OwningProcess
```

### MongoDB connection failure

Confirm MongoDB is running and reachable:

```powershell
mongosh --eval "db.runCommand({ ping: 1 })"
```

Check `MONGO_URI` in `backend/.env`.

### CORS error in the browser

Make sure the exact frontend origin is listed in `CLIENT_ORIGIN`:

```env
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

Restart the backend after changing `.env`.

## 13. Known limitations

- Notifications are simulated with `setTimeout`; no real SMS/email provider.
- Caching and events are in-process (`node-cache`, `EventEmitter`), which is appropriate for a single-instance exam demo but not multi-instance production.
- No refresh-token rotation; the JWT expires after the configured duration.
- Agent status updates are exposed by the API and illustrated in the Agent panel, but the panel UI focuses on hub management; status changes can be demonstrated with the documented `PATCH /parcels/:id/status` endpoint.
- No automated React unit tests; verification is through the API smoke suite, production build, and browser screenshots.

---

## 14. Author

**Yug Umrania (24DCS140)**
ITUE301 — Advanced Web Development Frameworks
Practical Exam — Set A: SwiftParcel
