# HwyRescue — Highway & Countryside Roadside Assistance Portal

A cross-platform (mobile, tablet, laptop, desktop) **React 18 + Mantine v7 + Node.js + Express + MongoDB + Zod** roadside emergency platform built for stranded motorists across rural highways in Canada & the USA.

## Key Capabilities

1. **Interactive Google Maps & Circumference Search (`50 km`, `100 km`, `200 km`)**
   - Tracks breakdown GPS on Google Maps road & satellite tiles with live circumference ring.
   - Displays nearest **Car Mechanics** (Canadian Tire Auto Service, Costco Tire Centre, Midas, Active Green+Ross, 24/7 rural garages) and **Tow Trucks / Roadside Assistance**.
2. **Cell-Phone Live GPS Roaming for Tow Trucks**
   - Tow operators can register their home depot **and** enable live cell-phone tracking so stranded drivers detect them even when they are roaming outside their home territory.
3. **Live Tow Truck Bidding & Atomic Commit/Lock**
   - Stranded drivers enter vehicle make, model, year, color, drivetrain, issue, pickup, and drop-off mechanic.
   - Nearby & roaming tow trucks bid competitively with price, ETA, heated cab seats, and winch availability.
   - Motorists compare bids side-by-side and atomically **commit & lock** one winning tow truck.
4. **Uber-Style Real-Time Tow Truck Tracking on Map**
   - Once locked, watch the live tow truck move across the Google Map with real-time distance remaining (`km`), live ETA (`mins` + arrival clock), speed, and 4-stage progress (`En Route` → `Arrived` → `Towing` → `Delivered`).
5. **Family with Small Kids & Harsh Winter Safety Hub**
   - One-tap **Uber ride-share deep link** from stranded GPS to the nearest warm motel or shelter.
   - Nearby **Motels/Hotels**, **Free Masjids/Mosques**, **Churches**, **Synagogues**, **24/7 Warming Centres**, **Hospitals**, and quick-dial **911 / OPP / 511 Winter Roads / CAA / AAA / Credit Card Roadside** lines.
6. **Online Payment + CAA / Credit Card Roadside Reimbursement Receipt + Reviews**
   - Secure online checkout with provincial/state tax, driver tip, printable **CAA/AAA/Visa Infinite/Amex/Triangle claim reference receipt**, and post-rescue multi-dimensional reviews.

## Clean Layered Architecture

- **Backend (`backend/src/`)**: Feature-sliced clean architecture across 7 domain modules (`auth`, `providers`, `safety-resources`, `sos`, `bidding`, `payments`, `reviews`), each strictly organized into:
  - `*.model.js` (Mongoose MongoDB schema)
  - `*.schema.js` (Zod request validation)
  - `*.dto.js` (Request/Response DTO builders)
  - `*.mapper.js` (Domain-to-DTO mappers)
  - `*.repository.js` (MongoDB persistence store)
  - `*.usecase.js` (Business rules & atomic lock orchestration)
  - `*.controller.js` & `*.routes.js` (Express HTTP layer)
- **Frontend (`frontend/src/`)**: Feature-sliced React + Mantine v7 (`features/auth`, `features/map`, `features/sos`, `features/providers`, `features/safety`, `api/`).

## Quick Start

```bash
# 1. Install dependencies
npm run install:all

# 2. Run automated backend + MongoDB E2E tests
npm run test:backend

# 3. Build React + Mantine production bundle
npm run build:frontend

# 4. Run full app (API + UI on http://127.0.0.1:5050)
npm start

# Or run separately in dev mode:
# Terminal 1: npm run dev:backend  (http://127.0.0.1:5050)
# Terminal 2: npm run dev:frontend (http://localhost:5173)
```

### Demo Accounts (Password: `Rescue123!`)
- **Motorist (CAA):** `motorist@hwyrescue.ca`
- **Tow Operator #1:** `tow1@hwyrescue.ca`
- **Tow Operator #2 (Roaming):** `tow2@hwyrescue.ca`
- **Mechanic Manager:** `mechanic@hwyrescue.ca`
