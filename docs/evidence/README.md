# SwiftParcel — Evidence Index

All outputs were produced locally against the running Express API (`http://localhost:5000`) and React app (`http://127.0.0.1:5173`) on 2026-12-08.

| File | What it proves |
| --- | --- |
| `screenshots/01-login.png` | Login screen with seeded demo credentials |
| `screenshots/02-my-parcels.png` | My Parcels page: cards show tracking ID, destination, weight, service, status, charge |
| `screenshots/03-my-parcels-delivered-filter.png` | Status filter working (Delivered only) |
| `screenshots/04-book-parcel-form.png` | Booking form with hub selection, express option and live estimated charge |
| `screenshots/05-book-parcel-success.png` | Successful booking: server tracking ID + ₹180 charge |
| `screenshots/06-agent-panel.png` | Agent-only page with hub availability controls |
| `browser-network.json` | Browser POST `/api/v1/parcels` returned **201**; lazy `AgentPanel.jsx` module was requested over the network |
| `build-before-lazy.txt` | Baseline production build: one main JS bundle, no Agent panel chunk |
| `build-after-lazy.txt` | Lazy build: separate `AgentPanel-*.js` chunk |
| `build-final.txt` | Final production build, 43 modules, lazy chunk present |
| `task4-errors.txt` | 400 validation, 401 missing/bad JWT, 403 role guard, 409 duplicate email, non-operational hub, invalid status move |
| `task5-cache.txt` | Real `X-Cache: MISS` then `HIT` responses and measured timings |
| `cache-timings.json` | Cache timing summary produced by the smoke test |
| `task5-async-order.txt` | `[POST] /api/v1/parcels [201]` logged before `[NOTIFY] done` (2 s later) |
| `task5-mongodb.txt` | Persisted parcels, server-calculated charges, status counts, bcrypt password prefix |
| `api-smoke.txt` | Full API smoke suite: auth, roles, validation, booking, status flow, cancellation, cache, 404 |
| `backend-console.log` | Express request logger + EventEmitter listener output |

## Reproduce

```powershell
# Terminal 1
cd backend
npm run seed
npm run dev

# Terminal 2
cd backend
npm run smoke

# Terminal 3
cd frontend
npm run dev
```

Browser evidence was captured with Playwright + installed Google Chrome at a 1440×1000 viewport.
