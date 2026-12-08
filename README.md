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

SwiftParcel is a courier booking and tracking application. A customer logs in, books a parcel from an operational hub, sees an estimated charge, and tracks the parcel through `booked → in-transit → out-for-delivery → delivered`. An agent can manage hub availability and move parcels through the delivery workflow. The app is split into a React single-page frontend and an Express REST API backed by MongoDB/Mongoose.

---

## 1. Repository structure

Only the application source, this README and the environment templates are committed.

```text
.
├── README.md
├── .env.example
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── server.js
│   ├── package.json
│   ├── config/
│   ├── controllers/
│   ├── events/
│   ├── listeners/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   └── utils/
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        └── index.css
```

---

## 2. Setup and run

### Prerequisites

- Node.js 20+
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

The frontend calls the API **directly** through `VITE_API_URL`; there is no Vite proxy. Express enables CORS for the origins listed in `CLIENT_ORIGIN`.

### Seeded accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@swiftparcel.test` | `Customer@123` |
| Agent | `agent@swiftparcel.test` | `Agent@123` |

The agent account is created directly by the seed script with `role: 'agent'`. Public registration cannot create agents.

### Verification commands

```powershell
cd backend
npm run smoke        # API, auth, business-rule and cache checks
```

```powershell
cd frontend
npm run build        # production build; confirms the lazy AgentPanel chunk
```

---

## 3. API reference (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `POST` | `/auth/register` | Public | Create a customer account (role forced to `customer`) |
| `POST` | `/auth/login` | Public | Login; returns JWT + role + profile |
| `GET` | `/hubs` | Public | List hubs; cached with `X-Cache` |
| `PATCH` | `/hubs/:id` | Agent | Toggle `isOperational`; invalidates cache |
| `POST` | `/parcels` | Customer | Book a parcel; returns `201` + tracking ID |
| `GET` | `/parcels/my` | Customer | List the logged-in customer's parcels |
| `PATCH` | `/parcels/:id/cancel` | Customer (owner) | Cancel only a `booked` parcel |
| `PATCH` | `/parcels/:id/status` | Agent | Move status forward exactly one step |

All errors use a consistent JSON shape (`success`, `message`, `errors`) with `400`, `401`, `403`, `404` or `409` as appropriate.

---

## 4. Richardson Maturity Model — **Level 2**

The API is designed around resources and uses HTTP as the application protocol, which places it at **Level 2 (HTTP Verbs)** of the Richardson Maturity Model.

- **Resources (Level 1):** every domain object is exposed as a URI — `/hubs`, `/parcels`, `/parcels/my`, `/parcels/:id/status`, `/auth/login`.
- **HTTP verbs (Level 2):** the method expresses the operation — `GET` to read, `POST` to create (`201 Created`), `PATCH` for partial updates, and the appropriate status codes for success and failure (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
- **Not Level 3:** responses do not include hypermedia controls (HATEOAS), so clients still construct URLs from documentation rather than following links returned by the server.

Examples that demonstrate Level 2 semantics:

| Request | Semantics | Response |
| --- | --- | --- |
| `GET /api/v1/hubs` | Read the hub collection | `200 OK` + `X-Cache: MISS/HIT` |
| `POST /api/v1/parcels` | Create a parcel resource | `201 Created` + tracking ID |
| `PATCH /api/v1/parcels/:id/status` | Partial update of status | `200 OK` |
| `PATCH /api/v1/parcels/:id/cancel` | Invalid transition | `400 Bad Request` |
| Any protected route without a JWT | Unauthorised | `401 Unauthorized` |

---

## 5. Production bundle size

Measured with `npm run build` (Vite 7.3.8): **43 modules transformed**, build completed in **877 ms**.

| Asset | Size | Gzip | Notes |
| --- | ---: | ---: | --- |
| `dist/index.html` | 0.55 kB | 0.34 kB | Entry HTML |
| `dist/assets/index-CtSHJZ8v.css` | 14.64 kB | 3.87 kB | Global styles |
| `dist/assets/index-CuFG0NZG.js` | 183.46 kB | 59.40 kB | Main application bundle |
| `dist/assets/AgentPanel-ChAcNWJZ.js` | **3.01 kB** | **1.25 kB** | **Lazy agent chunk (loaded on demand)** |
| **Initial load (HTML + CSS + main JS)** | **198.65 kB** | **63.61 kB** | Excludes the agent chunk |
| **Agent route (additional)** | **3.01 kB** | **1.25 kB** | Fetched only when `/agent` is opened |

`AgentPanel` is route-level code-split with `React.lazy` + `Suspense`. The dedicated `AgentPanel-*.js` chunk proves the agent page is **not** part of the initial bundle; a static import would fold it into the main bundle and no separate chunk would be emitted.

---

## 6. Cache timing (`X-Cache`)

`GET /api/v1/hubs` is cached with `node-cache` for **60 seconds** under the key `hubs:all`. The response sets `X-Cache` to `MISS` when MongoDB is read and `HIT` when the cached value is served. Toggling a hub with `PATCH /hubs/:id` clears the cache, so the next read is a `MISS`.

| Measurement | `X-Cache` | Time |
| --- | --- | ---: |
| First `GET /hubs` after invalidation (cold) | `MISS` | 4.66–4.98 ms (avg **4.81 ms**) |
| Subsequent `GET /hubs` within the 60 s TTL | `HIT` | 1.01–2.55 ms (avg **1.73 ms**) |
| Speed-up | — | **2.78× faster on HIT** |
| Longer smoke run | `MISS` 2.97 ms vs `HIT` 0.76 ms | **≈3.9× faster** |

Because the cached payload is served from memory, repeated reads avoid a MongoDB round-trip while staleness is bounded by the 60-second TTL.

---

## 7. Asynchronous notification ordering

`createParcel` sends the HTTP response first and then emits the event:

```js
res.status(201).json({ success: true, message: 'Parcel booked successfully', parcel });
parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail });
```

`backend/listeners/notificationListener.js` simulates a 2-second SMS provider. A real booking log shows:

```text
[NOTIFY] start 2026-12-08T08:31:58.129Z -> SPMXEFXNL38213 to Chennai (customer@swiftparcel.test)
[POST] /api/v1/parcels [201] [17.11 ms]
[NOTIFY] done 2026-12-08T08:32:00.129Z -> SMS queued for customer@swiftparcel.test
```

The `201` is logged **before** `[NOTIFY] done`, about two seconds earlier. This proves the customer is not blocked by the notification work — the event listener runs asynchronously after the response has been sent.

---

## 8. Scaling analysis

The current build targets a single Node process, but the design extends cleanly:

- **Stateless authentication:** JWTs are self-contained, so any instance can verify a request without a session store. All instances must share the same `JWT_SECRET`.
- **Load balancer:** place Nginx, HAProxy or an ALB in front of multiple Node processes using round-robin or least-connections.
- **Shared cache:** `node-cache` is process-local. With several instances, a toggle on one instance would not invalidate another instance's cache. Move to **Redis** or Memcached so TTL and invalidation are shared.
- **Event bus:** `EventEmitter` is in-process, so a `parcel-booked` event raised in one instance is invisible to the others. Use Redis Pub/Sub, RabbitMQ, Kafka or SQS for cross-instance delivery, retries and dead-letter handling.
- **Database:** the `Parcel` schema already indexes the customer timeline (`{ customerId: 1, createdAt: -1 }`). For scale, paginate list endpoints, use a replica set for read scaling/HA, and monitor slow queries and connection-pool usage.
- **Idempotency:** external notifications should carry an idempotency key (tracking ID + event type) so a retry does not send a duplicate SMS/email.
- **Observability:** centralised logs, request IDs, health/readiness endpoints, and metrics for cache hit ratio and event lag.
- **Process management:** run under PM2, systemd or containers; restart on failure and move notification work to dedicated worker processes.
- **Sticky sessions:** not required for JWT auth; they would only be needed for WebSocket-based live tracking, which could instead use a shared adapter such as the Socket.IO Redis adapter.

---

## 9. Business rules and security

- **Charge:** `₹50 + ₹20 × weightKg`; express multiplies by `1.5`; rounded to the nearest rupee. The server recalculates the charge and ignores any client-supplied value (e.g. `3.5 kg express = ₹180`).
- **Validation:** weight `0.1–30 kg`; `serviceType` is `standard` or `express`; the origin hub must exist and be operational.
- **Status flow:** strictly forward (`booked → in-transit → out-for-delivery → delivered`). Cancellation is allowed only from `booked` and only by the owner.
- **Auth:** passwords are hashed with bcrypt (cost 10) and excluded from queries by default; JWTs are verified by `authGuard` and roles by `authorize`.
- **Errors:** duplicate email/tracking ID → `409`; malformed input → `400`; missing/invalid JWT → `401`; wrong role or owner → `403`.
- **Secrets:** `.env` is git-ignored; only `.env.example` is committed.

---

## 10. Author

**Yug Umrania (24DCS140)**  
ITUE301 — Advanced Web Development Frameworks  
Practical Exam — Set A: SwiftParcel
