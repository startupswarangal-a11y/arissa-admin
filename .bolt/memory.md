# Project memory

## Product intent & audience

- "Northbound" — an e-commerce **admin dashboard** (Vite + React + TS) consuming a backend Admin API at `/api/v1`.
- Audience: internal admins; single-user-at-a-time sign-in via email one-time code (6 digits, 10-min expiry) → Firebase custom token → Firebase ID token used as `Authorization: Bearer` on all protected requests.
- Covered areas: Dashboard (summary stats, 7-day weekly graph, recent orders/transactions with fixed page size 5), Products CRUD with image uploads, Coupons CRUD, Orders (read-only, filters + detail drawer), Payments (read-only, tabs).
- Backend/Firebase config comes from `VITE_API_BASE_URL` and `VITE_FIREBASE_*` env vars or `src/lib/config.ts`; unconfigured state shows an explanatory screen instead of failing silently.

## Brand personality & voice

- Named "Northbound"; should feel human-crafted, polished, production-worthy — not cookie-cutter (per `.bolt/prompt` global instruction).
- UI copy: friendly, concise (e.g., friendly error states with retry, explanatory empty states).

## Visual design & UX direction

- Tailwind CSS + lucide-react icons only; custom design system in global styles/theme tokens (no extra UI/icon packages).
- Shared primitives built in-house: badges, buttons, cards, modal, toasts, pagination, and a hand-built SVG area/line chart with hover tooltips and animation.
- Patterns in use: skeleton loading states, toast notifications, error states with retry, confirm dialogs for deletes.
- Products: searchable table with stock badges; create/edit modal; image upload with type/size validation, previews, "clear images" kept separate from new uploads (API constraint).
- Coupons: dashed "ticket" code chips; percentage/fixed discount toggle; activate/deactivate toggle.
- Orders: filter pills (new, in progress, fulfilled, paid, COD, old) + status/paymentStatus/paymentMode dropdowns; detail drawer with customer, line items, total; "Updating" overlay requires relatively-positioned container.
- Payments: all/paid/unpaid tabs, running total on paid view.
- Mobile-responsive with slide-out sidebar menu; split-screen login; sidebar + topbar shell with avatar/account menu (sign out).
- Currency formatting is INR (₹).

## Decisions, constraints & rationale

- Auth flow: request-code → verify-code (returns `customToken`) → client-side Firebase exchange for ID token; token persisted so user stays signed in across reloads.
- API layer: typed HTTP client in `src/lib` with auth token handling; all admin endpoints require the ID token; orders/payments are read-only (no fulfillment-status change endpoint exists).
- Product create requires `name`, `amount` (INR string), `description`, `category`, `quantity`; availability derived from quantity (not editable). Images: repeated `images` multipart fields, ≤5, JPEG/PNG/WebP, 5 MB each; `clearImages=true` only for removals, never combined with new uploads.
- Coupons: `discountType` percentage/fixed; percentage ≤100; uppercase-normalized codes; optional ISO-8601 `startsAt`/`expiresAt` (`null` allowed); `usageLimit` nullable; `isActive` defaults true.
- Pagination uses `limit`/`offset` for products & coupons; `page`/`limit` for orders, payments, and dashboard recent lists.
- Known API nuance: `202` with generic message on request-code regardless of allowlist membership; error codes 400/401/403/404 handled.
- Build/typecheck verified passing; known past issue was a stray closing div and overlay positioning (fixed).

## Open questions & assumptions

- Exact API response shapes are inferred from docs; untested against live API — mappings may need adjustment.
- Firebase web config and backend URL not yet provided by user; sign-in blocked until set.
- COD orders can be filtered but current checkout doesn't create them, so COD views may be empty in practice.
- Dashboard/order-list/envelope pagination metadata shape assumed consistent across recent lists.