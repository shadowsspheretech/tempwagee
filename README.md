# TempWage

A marketplace for short-term work — one-day shifts, short-term placements and
month-long roles. Workers find local work, employers hire and manage shifts, and
an operations team keeps the marketplace fair.

One codebase runs on **iOS, Android and the web**, with layouts that adapt from a
phone to a desktop browser.

---

## Quick start

```bash
npm run setup     # installs app + server dependencies and seeds the database
npm run dev       # starts the API (:4000) and the Expo dev server together
```

Then press `w` for the browser, `i` for iOS or `a` for Android.

To run the two halves separately:

```bash
npm run api       # API only, on http://localhost:4000
npm start         # Expo only
```

### Demo accounts

The verification code in development is always **2468**.

| Role     | Mobile        | Lands on            |
| -------- | ------------- | ------------------- |
| Worker   | `9876543210`  | Job feed            |
| Employer | `9845012346`  | Employer dashboard  |
| Admin    | `9000000000`  | Operations console  |

---

## Architecture

```
TempWage/
├── src/
│   ├── app/            Screens — every file is a route (Expo Router)
│   ├── components/     Shared UI: Button, Field, Shell, JobCard, …
│   ├── store/          Auth + session context
│   ├── hooks/          useQuery, useBreakpoint, useRequireAuth
│   ├── lib/            API client, config, storage, validation
│   └── theme/          Design tokens — the single source of colour and type
└── server/
    └── src/
        ├── index.js    Express app
        ├── schema.sql  Database schema
        ├── seed.js     Sample marketplace data
        ├── routes/     auth, jobs, worker, employer, applications,
        │               conversations, admin
        └── lib/        auth helpers, response serializers
```

**Frontend** — React Native 0.88 + Expo SDK 58, TypeScript in strict mode,
Expo Router for file-based routing, `react-native-svg` for icons. No UI
framework: components are built against the token file in `src/theme`.

**Backend** — Node + Express 5, SQLite via `better-sqlite3`. Bearer-token
sessions, OTP sign-in, role-based authorisation on every protected route.

**Database** — 13 tables with foreign keys and cascading deletes: users,
worker profiles, businesses, jobs, applications, conversations, messages,
reports, disputes, dispute events, shift completions, sessions, OTP codes.

---

## Responsive behaviour

`useBreakpoint()` drives the layout from a single codebase:

| Width     | Layout                                                        |
| --------- | ------------------------------------------------------------- |
| `< 768`   | Mobile: bottom tab bar, single-column cards, stacked filters   |
| `≥ 768`   | Tablet: sidebar navigation, two-column grids and master/detail |
| `≥ 1100`  | Desktop: three-column grids, wider content column              |

`Shell` renders the sidebar and top bar on wide screens and the tab bar on
narrow ones, so each screen is written once.

---

## API

All routes are under `/api`. Protected routes take `Authorization: Bearer <token>`.

### Auth
```
POST   /auth/register        create a worker or employer account
POST   /auth/request-otp     send a code to an existing number
POST   /auth/verify-otp      exchange a code for a session token
POST   /auth/logout
GET    /auth/me              current user + profile or business
```

### Jobs and applications
```
GET    /jobs                 ?duration&maxDistance&minPay&category&q
GET    /jobs/:id
POST   /jobs                 employer creates a listing
POST   /jobs/:id/apply       worker applies, opens a conversation
GET    /jobs/:id/applications
PATCH  /applications/:id     shortlist, accept or decline
```

### Worker and employer
```
GET    /worker/profile       PUT /worker/profile
GET    /worker/applications
GET    /employer/business    PUT /employer/business
GET    /employer/dashboard   stats and listings
```

### Messaging
```
GET    /conversations
GET    /conversations/:id/messages
POST   /conversations/:id/messages
```

### Operations (admin only)
```
GET    /admin/stats
GET    /admin/users              PATCH /admin/users/:id
GET    /admin/verifications      PATCH /admin/verifications/:id
GET    /admin/reports            PATCH /admin/reports/:id
GET    /admin/disputes           PATCH /admin/disputes/:id
GET    /admin/moderation         PATCH /admin/jobs/:id
GET    /admin/analytics          ?period=7d|30d
```

---

## How the pieces connect

- An employer's listings stay in **moderation** until an admin verifies the
  business; approving the business releases every queued listing at once.
- Applying for a shift opens a **conversation** between the worker and the
  employer automatically.
- Suspending an account from the admin console **destroys its sessions**, so
  the user is signed out immediately.
- Analytics are computed from the database — application-to-hire, completion
  rate, repeat employers and the category mix all move as you use the app.

---

## Working on it

```bash
npm run typecheck    # TypeScript, strict
npm run api:reset    # wipe and re-seed the database
npm run build:web    # static web build into dist/
```

### Running on a phone

`npm run dev`, then scan the QR code. The app finds the API on your machine's
LAN address automatically. If your network blocks that, set `EXPO_PUBLIC_API_URL`
in `.env` to your machine's address (see `.env.example`).

---

## Notes

Verification documents, disputes and payments are demonstrations — no documents
are uploaded, no legal checks run and no money moves. The OTP is fixed at `2468`
in development; set `TEMPWAGE_RANDOM_OTP=1` on the server for random codes, and
wire a real SMS gateway in `server/src/lib/auth.js` for production.
