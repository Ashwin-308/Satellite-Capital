# satcap-able

A working crop-credit platform. Farmers map a plot, share income, and get a score and loan offer built from satellite crop-health history. Lenders review the evidence and decide. Field agents verify plots that need a visit. Admins manage staff and read the audit log.

**What is simulated:** satellite data (a deterministic generator stands in for Sentinel-2), OTP delivery in the local demo (a fixed code, no SMS sent), income (typed in, not read from bank statements), and money movement (approval is recorded, nothing is disbursed). The login flow can use Firebase Phone Authentication when configured.

## Run it (about 2 minutes)

You need Node.js 20 or newer.

```bash
npm run install:all
npm run dev:server      # API on http://localhost:4000 (in-memory database, resets on restart)
npm run dev:client      # app on http://localhost:5173 (in a second terminal)
```

Open http://localhost:5173. Log in with a mobile number and the code `123456`.

| Role | Number | Notes |
|---|---|---|
| Farmer | any new 10-digit number | Signs up with a name on first login |
| Lender | 9000000001 | Reviews and decides applications |
| Field agent | 9000000002 | Claims and completes field checks |
| Admin | 9000000003 | Adds staff, reads the audit log |

Try it: log in as a farmer and apply (draw a plot, enter income). Open a second browser profile as the lender and approve it. Draw a plot over 5 hectares to trigger a field check, then clear it as the agent.

### Use PostgreSQL with PostGIS

```bash
docker compose up -d
cp server/.env.example server/.env     # set DATABASE_URL=postgres://satcap:satcap@localhost:5432/satcap
npm --prefix server run migrate && npm --prefix server run seed
```

The database image includes PostGIS. Plot boundaries are stored as WGS84 polygons, with PostGIS calculating area and checking overlaps.

### Use Firebase phone OTP and optional email verification

The local demo keeps its fixed `123456` code and does not send SMS. To enable Firebase:

1. Create a Firebase project, add a web app, enable **Phone** in Authentication providers, and add your app's host to Authentication's authorized domains. Enable email authentication if you want to associate and verify email addresses.
2. Copy `client/.env.example` to `client/.env`. Set `VITE_AUTH_PROVIDER=firebase` and copy the web app's API key, auth domain, project ID, and app ID from Firebase project settings.
3. Copy `server/.env.example` to `server/.env`. Set `AUTH_PROVIDER=firebase` and the same `FIREBASE_PROJECT_ID`. Configure Firebase Admin Application Default Credentials for the server; for local development, set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON file stored outside this repository. Do not commit the service-account key.
4. Restart the client and server. Phone OTPs are sent by Firebase, and the optional email field sends a Firebase verification link. Users can continue signing in with phone OTP without verifying an email.

The server verifies the Firebase ID token before creating or signing into its local account and issuing the app's API token. Phone sign-in currently accepts Indian 10-digit numbers. Firebase may require billing, abuse checks, and authorized domains for SMS delivery.

### Run one server for everything

`npm run build` then `npm start`. The API serves the built client from `client/dist`.

### Tests

`npm test` runs API tests covering the farmer to lender flow, overlap blocking, field verification, permissions and admin.

## How it is organised

```
server/src
  core/        roles.js (WHO can do what), auth, audit log, geometry, http helpers
  modules/     one file per feature, mounted at /api/<name> (list in modules/index.js)
  scoring/     policy.js (credit rules as data), engine.js (pure scoring function)
  providers/   satellite.js, firebase.js: external service adapters
  db/          migrations/*.sql, seed
client/src
  roles.jsx    WHO sees which pages (the client role registry)
  pages/<role>/  screens for each kind of user
  components/  PlotMap, NdviChart, AnalysisView
```

## Add a new kind of user (example: an FPO or trader)

1. **Server role.** In `server/src/core/roles.js` add:
   `fpo: { label: 'Farmer organisation', permissions: ['member:read'] }`
   Set `selfSignup: true` only if people may create these accounts themselves. Otherwise an admin adds them on the People page.
2. **Server features.** Copy `server/src/modules/tasks.js` to `members.js`, protect routes with `auth.requirePerm('member:read')`, and add it to `modules/index.js`. Add a migration file `002_members.sql` if you need tables. Call `audit(...)` on every change.
3. **Client pages.** Create `client/src/pages/fpo/Members.jsx`.
4. **Register the screens.** In `client/src/roles.jsx` add `fpo: { home: '/members', pages: [{ path: '/members', label: 'Members', element: <Members />, nav: true }] }`.

That is all: login, menu, route protection and the People dropdown pick the new role up automatically.

## Add a new feature (module)

A module exports `{ name, create(ctx) }` and returns an Express router. `ctx` gives you `db`, `auth`, `audit`, `providers`, `policy` and `config`. Add it to `server/src/modules/index.js`. Put new SQL in a new numbered file under `db/migrations` (never edit an applied one).

## Going from demo to real

| Today | Replace with | Where |
|---|---|---|
| Simulated satellite data | Sentinel-2 NDVI computed inside the plot polygon (a Python service reading STAC catalogues is a good fit) | Implement `getObservations` in `providers/satellite.js` |
| OpenStreetMap tiles and real latitude/longitude plot drawing | A licensed satellite basemap for farm-boundary verification, if required | `client/src/components/PlotMap.jsx` |
| PostGIS polygon storage, area measurement, and overlap checks | Spatial search and territory-level analysis | `db/migrations/002_plot_geometry.postgis.sql`, `modules/plots.js` |
| Demo OTP | Firebase Phone Authentication and optional email verification | `client/src/pages/Login.jsx`, `providers/firebase.js` |
| Typed-in income | Account Aggregator or statement parsing | New provider, feed `inflow` and `emi` into `applications.js` |
| Approval only | Identity verification, e-sign, disbursal and repayment tracking through your lending partner | New modules and statuses |
| Demo credit policy | A signed-off policy owned by the lender, versioned in the database | `scoring/policy.js` |

## Before real users

This is a solid base, not a finished lender. At minimum: set `JWT_SECRET`, add rate limiting on `/api/auth`, real SMS, HTTPS, backups, a legal and compliance review of consent text and loan disclosures, and a penetration test. Section 24 and 25 of the PRD list what to cover.
