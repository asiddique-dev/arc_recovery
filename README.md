# ARC Recovery — Field Recovery App

React Native CLI app (Android first) for ARC field recovery agents. Agents open an assigned
defaulter account and record each visit:

- They pin the doorstep location by GPS.
- They photograph the door.
- They record the outcome:
  - Promise to Pay
  - Installment Plan
  - Payment Collected
  - Already Paid
  - Refused
  - Dispute
  - Nobody Home
  - No House Found
  - Wrong Location
  - Shifted / Sold
  - Other
- For Promise to Pay, Installment Plan and Payment Collected, they capture the customer's signature.

Every visit is saved on the phone first and uploaded automatically when the phone is online.

## Demo login

| Email          | Password |
| -------------- | -------- |
| `demo@arc.com` | `123456` |

The app currently runs in **demo mode**. A built-in mock backend stands in for the real server: it
has about 30 seeded accounts around Okara and adds realistic latency. Uploads honour real connectivity,
so if you switch on airplane mode, visits queue up and then sync when you reconnect.
**Profile → Reset demo data** restores the seed.

## Going live

Edit `src/config/env.ts`:

```ts
API_MODE: 'live',
API_BASE_URL: 'https://your-server/api/v1',
```

No other change is required. Every network call goes through the `RecoveryApi` interface
(`src/services/api/types.ts`).

## Backend API contract (live mode)

The API uses JSON and snake_case. A Laravel-style `{ "data": … }` envelope is accepted. Every
request except login sends `Authorization: Bearer <token>`.

### Endpoints

| Method | Path | Body | Response |
| ------ | ---- | ---- | -------- |
| POST | `/auth/login` | `{ email, password, device }` | `{ access_token, expires_in (seconds), agent }` |
| POST | `/auth/logout` | – | `204` |
| GET | `/agent/me` | – | `agent` |
| GET | `/assignments` | – | `account[]` (accounts assigned to the agent) |
| POST | `/visits` | multipart: `payload` (JSON string of the visit), `photos[]` (JPEG files) | `{ id, received_at }` |

### Response shapes

`agent` has these fields: `id`, `name`, `email`, `employee_code`, `zone`, `phone`, `daily_target`.

`account` has these fields:
- Identity: `id`, `account_number`, `customer_name`, `guardian_name`, `phone`.
- Address and location: `address`, `area`, `category` (`Domestic|Commercial|Industrial`), `latitude`, `longitude`.
- Dues: `current_bill`, `arrears`, `surcharge`, `total_outstanding`, `months_overdue`, `due_date`.
- History:
  - `last_payment`: `{ date, amount }`.
  - `bill_history`: `[{ month: "YYYY-MM", amount, paid }]`.
  - `visits`: previously submitted visit payloads, echoed back.

### Uploading visits

- **Idempotency:** each visit has a client UUID (`payload.id`), which is also sent as an
  `Idempotency-Key` header. A retried upload must return the original result and must not
  create a duplicate.
- **Error codes:**
  - `401` signs the agent out.
  - `422` marks the visit as failed and does not retry it.
  - Network errors and `5xx` are retried with exponential backoff.
- **Pinned location:** the visit pin (`payload.location`) should replace the account's registered
  location in two cases: the account had no location, or the outcome is `wrong_location`.
- **Flags:** `payload.flags` can contain `location_mismatch`, `mock_location`,
  `needs_verification` and `pending_approval`, for back-office review.

## Run (development)

You need:
- Node 22 or later (`nvm use 22`).
- JDK 17.
- Android SDK with platform 37, build-tools 37 and NDK 27.1.

```bash
npm install
npm start                # Metro
npm run android          # build and install on emulator/device
npm run typecheck && npm run lint
```

## Release APK

```bash
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

The release build is signed with `android/app/arc-recovery-release.keystore`. Its passwords live in
`android/keystore.properties`, which is gitignored. Back up both files: you need the same key for
every Play Store update.

## Project structure

```
src/
  app/          App root, providers, navigation, query client
  config/       env + business rules (thresholds, limits)
  domain/       types, outcome catalog, status/follow-up rules, installment math (pure)
  services/     api (live + demo), location, camera, files, storage, keychain, haptics, logger
  features/     auth · today · accounts · visits (wizard) · followups · activity · profile · sync · map
  components/   design system (Apple HIG-style primitives)
  theme/        light/dark palettes, type scale, spacing, radii, shadows
```

Maps use Leaflet with Esri World Street Map tiles inside a WebView, so no API key is needed. For production volume, use a licensed tile key or Google Maps. To move
to Google Maps, reimplement `src/features/map/LeafletMap.tsx` with the same props.
