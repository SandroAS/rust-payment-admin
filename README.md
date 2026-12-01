# rust-payment-admin

Back-office for **rust-payment**, a small payment platform built as a portfolio project. Merchants use this
React app to manage products, follow payment intents and sales, decide on refund requests and audit the
reconciliation between their sales and the payment gateway (Pagar.me).

It is one of four repositories that share a single API contract:

| Repository | What it is |
| --- | --- |
| [rust-payment](https://github.com/SandroAS/rust-payment) | Rust (Axum) backend: auth, products, payment intents, sales, refunds, reconciliation, Pagar.me webhooks |
| **rust-payment-admin** (this repo) | React (Vite) back-office for merchants |
| [rust-payment-mobile](https://github.com/SandroAS/rust-payment-mobile) | React Native (Expo) version of the back-office |
| [rust-payment-checkout](https://github.com/SandroAS/rust-payment-checkout) | Next.js public checkout that customers pay through |

## Screens

- **Sign in / Create account**: email + password, merchant registration.
- **Dashboard**: sales count, gross sales, refunded total and pending refund requests.
- **Products**: paginated list with an active/inactive filter, a copyable checkout link per product
  (`${VITE_CHECKOUT_URL}/checkout/{productId}`), create/edit form with the price typed in BRL, archive with confirmation.
- **Sales**: paginated list filtered by status; the detail page has customer data, editable internal notes and a
  "Request refund" form (full remaining amount by default, or a partial amount).
- **Payment intents**: paginated list filtered by status; the detail page shows payment, Pix and customer data, lets you
  cancel (only `requires_confirmation` / `processing`) and edit the metadata key/value map.
- **Refund requests**: approve (sends a new `Idempotency-Key` on every click) or reject with a reason.
- **Refunds**: refunds executed on the gateway, filtered by status.
- **Reconciliation**: list of runs with matched/mismatched counters, "Run now" button and a detail page with every
  item checked (local vs gateway status and amount, action taken). Pages keep polling while a run is `running`.

## Architecture decisions

**Vite + React 18 + TypeScript (strict).** This is an authenticated single-page app, so SEO and server rendering
add nothing. Vite gives a fast dev server and a plain static build that any CDN can serve. TypeScript runs with
`strict`, `noUncheckedIndexedAccess` and `noUnusedLocals`.

**Typed client that mirrors the contract (`src/api/`).**
- `types.ts` has one interface per resource and request body from the shared [`API_CONTRACT.md`](https://github.com/SandroAS/rust-payment/blob/main/docs/API_CONTRACT.md), including
  the paginated envelope and the error codes.
- `client.ts` is a small `fetch` wrapper (`createApiClient`). It builds query strings, attaches the bearer
  token, serializes JSON and turns every non-2xx response into an `ApiError { status, code, message }`. The
  `code` comes from the contract's `{ error: { code, message } }` envelope, with the HTTP status as a fallback
  and `network_error` when the server cannot be reached.
- `endpoints.ts` groups the endpoints by resource (`productsApi.list`, `refundRequestsApi.approve`, ...), so pages
  never build URLs by hand.

There are no code generators or heavy HTTP libraries. The contract is small, and hand-written types are easy to
review against it.

**TanStack Query for server state.** Everything on screen is server state. TanStack Query handles caching,
loading and error states, pagination (`keepPreviousData`), polling (reconciliation runs) and invalidation after
mutations. For example, approving a refund invalidates refund requests, refunds, sales and the dashboard. Query
keys live in one factory (`lib/queryKeys.ts`). Only network errors and 5xx responses are retried, because 4xx
responses do not change on a retry. Pagination and filters live in the URL (`?page=2&status=pending`), so a
filtered list can be shared and survives a reload.

**Auth handling.** The JWT lives in a small subscribable store (`auth/tokenStore.ts`). The in-memory value is the
source of truth, and `localStorage` only keeps the session across reloads. React reads the store with
`useSyncExternalStore`. On a 401 from an authenticated request, the client clears the token. `RequireAuth`
re-renders and redirects to `/login`, keeping the page you were on so you return to it after signing in, and
the query cache is cleared so no merchant data is left behind. A failed login (no token yet) does not trigger
this flow. In a production system, an httpOnly cookie set by the backend would be safer against XSS. The
contract defines a bearer token, so this app uses one.

**Forms and validation.** react-hook-form handles the form state, and zod schemas hold the rules (`productSchema.ts`,
`refundRequestSchema.ts`, `authSchemas.ts`, `metadata.ts`). The schemas are plain modules, so they are unit-tested
without rendering. API validation errors (`422`) and state conflicts (`409`) are still shown to the user, because the
backend has the final say.

**Money in cents.** The API only uses integer cents, and the UI never does arithmetic on floats:
- `parseBrlToCents` reads what a person types (`199,90`, `1.234,56`, `R$ 10`, `199.90`) by splitting the integer and
  decimal parts as strings. It returns `null` for ambiguous input such as `1,234` or `10,999`.
- `formatMoney` displays amounts with `Intl.NumberFormat('pt-BR', { currency: 'BRL' })`.
- `centsToInput` fills the edit form with the stored price.

Refund amounts are checked against `amount_cents - refunded_cents` before the request is sent.

**Idempotent refund approval.** Each click on "Confirm refund" generates a new `crypto.randomUUID()` and sends it
as the `Idempotency-Key`. If the request is retried, it reuses the key and the backend returns the original
result. A new click after an error is a new intent and gets a new key.

**Testing with MSW.** Tests never need a backend. `src/test/handlers.ts` is a stateful in-memory mock of the
contract (same paths, envelopes, status codes and error bodies) built with MSW. Screen tests therefore run the
real client, React Query, router and forms, and only the network is mocked. The mock also records every request,
so tests can check the request bodies (prices in cents) and headers (`Authorization`, `Idempotency-Key`).

**Styling.** Tailwind CSS v4 with a handful of component classes (`.btn`, `.card`, `.table`, `.badge`) in
`src/index.css`. On small screens the sidebar collapses into a menu and tables scroll horizontally.

## Project layout

```
src/
  api/          typed client, contract types, endpoints, error mapping
  auth/         token store, AuthProvider/useAuth, route guard
  components/   layout, UI primitives, pagination, badges, toasts
  lib/          money, formatting, idempotency keys, query keys, URL list params
  pages/        one folder per resource (screens + zod schemas + tests)
  test/         MSW handlers/fixtures, test setup and render helpers
```

## Running locally

Requirements: Node 20+ (CI uses Node 22) and the [rust-payment](https://github.com/SandroAS/rust-payment)
backend running locally (`PAGARME_MODE=mock` works without a Pagar.me account).

```bash
npm install
cp .env.example .env      # optional; these are the defaults
npm run dev               # http://localhost:5173
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080/api/v1` | Base URL of the rust-payment API |
| `VITE_CHECKOUT_URL` | `http://localhost:3000` | rust-payment-checkout base URL, used for product checkout links |

Create an account on `/register`, add products, then buy one through the checkout to see sales, refunds and
reconciliation in action.

## Scripts

```bash
npm run dev         # dev server
npm run typecheck   # tsc -b (strict)
npm run lint        # ESLint (typescript-eslint, react-hooks)
npm test            # Vitest in watch mode
npm run test:run    # Vitest once (CI)
npm run build       # type-check + production build to dist/
```

CI (`.github/workflows/ci.yml`) runs install, lint, typecheck, test and build on every push and pull request.

## Known limitations

- The API has no aggregate endpoint, so the dashboard KPIs are computed in the browser from list endpoints, reading
  at most 10 pages of 100 records per resource. The page says when totals are truncated.
- The contract has no filter for refund requests by sale, so the sale detail page does not list that sale's
  refund requests.
- The JWT is stored in `localStorage` (see Auth handling). The app does not refresh tokens; when a token expires
  (24h), the user is sent back to login.
- The interface is in English and does not support other languages. Amounts and dates use the pt-BR format.
