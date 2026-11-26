# CarbonQi

**AI-powered carbon credit financial intelligence.**

CarbonQi answers one question for every credit: *is the asking price justified by
the risks, evidence, and expected value underlying the asset?* It scores risk,
estimates a risk-adjusted fair-value range, stress-tests the position, and links
every conclusion to labelled evidence — then lets customers browse a catalog,
post their own diligence content, discuss assets, book analyst time, and check
out.

Built as a customer-facing product: sign up / sign in, catalog browsing and
search, a detail page per credit (risk score first), comments, content posting
with file uploads, a personal dashboard, analyst bookings, Stripe checkout, and
a role-gated admin area.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui,
  Framer Motion, React Router v7
- **Backend/database:** Convex (queries, mutations, file storage) with Convex
  Auth (email OTP + guest)
- **Analytics:** deterministic TypeScript risk/fair-value engine
  (`src/lib/risk.ts`, method `carbonqi-risk-v1.0.0`) over a synthetic demo
  dataset (`src/data/credits.ts`)
- **Payments:** Stripe — PaymentIntents created and re-verified server-side
  (`src/convex/checkout.ts`), card entry via Stripe Elements. Orders record
  `paymentMode: "stripe"` + `status: "paid"` when the intent succeeds, or
  `"manual"` / `"pending"` when keys are absent.
- **Styling:** dark markets UI — near-black canvas, lifted cards, rounded
  corners / pill buttons, emerald `#22C55E` accent

## Run

```bash
bun install
bun run dev          # Vite dev server (platform-managed in Freebuff)
bun convex dev       # Convex dev backend (platform-managed in Freebuff)
```

Validation commands:

```bash
bunx convex dev --once && bunx tsc -b --noEmit   # backend codegen + typecheck
bun run check:risk                               # risk engine self-test (169 checks)
bun run lint                                     # eslint
```

## Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Landing page | public |
| `/auth` | Sign in / sign up (email OTP or guest) | public |
| `/catalog` | Browse & search the credit catalog | public |
| `/credits/:creditId` | Detail page: **risk score first**, fair value, evidence, scenarios, comparables, negotiation, monitoring, comments | public (commenting requires sign-in) |
| `/dashboard` | Orders, bookings, your posts | signed in |
| `/submit` | Post content / upload files (≤ 5 MB) | signed in |
| `/book` | Book a 30-minute analyst slot | signed in |
| `/checkout/:creditId` | Stripe checkout → paid order recorded | signed in |
| `/admin` | Review posts, bookings, orders, comments, users | signed in + admin role |

**Admin bootstrap:** the first signed-in customer to press *Claim admin* in
`/admin` becomes the admin (only while no admin exists).

## Live vs. demo — the honest boundary

**Actually connected and verified in this build:**

- Convex Auth (email OTP + anonymous sign-in) — live
- Convex database: comments, submissions, bookings, orders, roles — live
- Convex file storage: uploaded attachments (via `generateUploadUrl`) — live
- Stripe payments: PaymentIntent create/verify/record flow — live (test-mode
  keys set on the dev deployment)
- Deterministic risk/fair-value engine and its self-test — runs locally

**Curated / simulated (stated in docs and code, not sprinkled across the UI):**

- **Catalog & market data:** every project, registry, price, trade count,
  policy note and evidence record in `src/data/credits.ts` is **curated and
  fictional**. No registry, market-price, policy, satellite, or disclosure API
  is connected.
- **Payments:** Stripe is connected (`checkout.ts`); until
  `STRIPE_SECRET_KEY` + `STRIPE_PUBLISHABLE_KEY` are present in the Convex
  environment, checkout records orders as `pending` instead of charging.
- **Monitoring:** the "simulated refresh" button replays cached signals.
  No external feed is queried.
- **Scheduling:** bookings are stored in Convex; no calendar/video provider is
  integrated.

**Not claimed at all:** accredited carbon verification, environmental
certification, calibrated probabilities, backtested performance, autonomous
agents, or guaranteed returns. Agent-style stages in the workflow are
deterministic modules, not autonomous LLM agents. CarbonQi is decision support.

## How the analysis works

`src/lib/risk.ts` is pure and deterministic:

1. Six weighted category sub-scores (integrity 30%, performance 20%,
   liquidity 15%, market 15%, regulation 15%, counterparty 5%) → blended risk
   score 0–100 → band (LOW ≤ 29, MODERATE ≤ 49, ELEVATED ≤ 69, HIGH).
2. Fair value = quote × (1 − (5% + 0.40 × risk score)); range width ±12–22%
   from evidence coverage/freshness.
3. Rule layer returns BUY / HOLD / AVOID / NEGOTIATE with labelled rationale
   (record / model estimate / assumption / inference) and caveats.
4. Five adverse scenarios, negotiation range (open / target / ceiling), peer
   comparables and mispricing premium are derived from the same inputs.

Every analysis stamps `methodVersion` and `analyzedAt`. Money at checkout is
re-derived server-side from the dataset price.

## Evaluation status

Run (`bun run check:risk`, 169 assertions, all passing): determinism, score
bounds, band thresholds, weight sums, fair-value ordering, haircut bounds,
scenario directionality, recommendation validity, evidence-summary integrity,
known-risk fixture ordering (lapsed REDD+ scores riskier than current blue
carbon), and monotonicity (worsening integrity/liquidity raises risk).

**Not run / not claimed:** historical backtesting (no real historical data),
probability calibration (no ground truth), retrieval-accuracy benchmarks (no
RAG pipeline), and price-only baseline comparisons. These are test-plan items,
not results.

## Limitations

- Synthetic dataset; outputs are illustrative, not investment advice.
- No live feeds; staleness handling is timestamp-based only.
- No email or calendar provider connected.
- Comments/posts/bookings/orders persist per deployment; there is no data
  export or retention policy yet.
- Lint reports 3 pre-existing errors in untouched template files
  (`ui/carousel.tsx`, `ui/sidebar.tsx`, `hooks/use-mobile.ts`).

---

CarbonQi is decision support. It does not replace accredited carbon
verification, certify environmental claims, provide legal or regulatory advice,
or guarantee investment returns. Every recommendation is conditional on the
available evidence, assumptions, user constraints, and the analysis timestamp.
