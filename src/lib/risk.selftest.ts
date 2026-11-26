/**
 * Assertion-based checks for the CarbonQi risk engine.
 * Run with: bun run check:risk  (exits non-zero on failure)
 *
 * These checks validate determinism, score bounds, band mapping, monotonicity,
 * fair-value ordering, scenario directionality and recommendation validity —
 * they are unit checks on a synthetic dataset, not a validated backtest.
 */

import { CREDITS, type Credit } from "@/data/credits";
import {
  analyzeCredit,
  bandFor,
  median,
  scoreCategories,
  WEIGHTS,
} from "@/lib/risk";

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, detail = "") {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const clone = (c: Credit): Credit => JSON.parse(JSON.stringify(c)) as Credit;

console.log("CarbonQi risk engine checks\n");

// --- weights ---------------------------------------------------------------
const weightSum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
check("category weights sum to 1", Math.abs(weightSum - 1) < 1e-9, `got ${weightSum}`);

// --- band mapping ----------------------------------------------------------
check("bandFor(0) = LOW", bandFor(0) === "LOW");
check("bandFor(29) = LOW", bandFor(29) === "LOW");
check("bandFor(30) = MODERATE", bandFor(30) === "MODERATE");
check("bandFor(49) = MODERATE", bandFor(49) === "MODERATE");
check("bandFor(50) = ELEVATED", bandFor(50) === "ELEVATED");
check("bandFor(69) = ELEVATED", bandFor(69) === "ELEVATED");
check("bandFor(70) = HIGH", bandFor(70) === "HIGH");
check("bandFor(100) = HIGH", bandFor(100) === "HIGH");

// --- median ----------------------------------------------------------------
check("median([1,2,3]) = 2", median([1, 2, 3]) === 2);
check("median([1,2,3,4]) = 2.5", median([1, 2, 3, 4]) === 2.5);

// --- per-credit invariants -------------------------------------------------
const analyses = CREDITS.map((c) => analyzeCredit(c, CREDITS));

check("every credit produces an analysis", analyses.length === CREDITS.length);

for (let i = 0; i < CREDITS.length; i++) {
  const credit = CREDITS[i];
  const a = analyses[i];
  const label = credit.id;

  const again = analyzeCredit(credit, CREDITS);
  check(`${label}: deterministic`, JSON.stringify(a) === JSON.stringify(again));

  check(
    `${label}: risk score in [0,100] integer`,
    Number.isInteger(a.riskScore) && a.riskScore >= 0 && a.riskScore <= 100,
    `got ${a.riskScore}`,
  );

  check(`${label}: band matches score`, bandFor(a.riskScore) === a.band);

  check(
    `${label}: fair-value ordering low ≤ mid ≤ high`,
    a.fairValue.low <= a.fairValue.mid && a.fairValue.mid <= a.fairValue.high,
  );
  check(
    `${label}: fair-value midpoint below quote`,
    a.fairValue.mid < credit.quotedPrice,
    `mid ${a.fairValue.mid} vs quote ${credit.quotedPrice}`,
  );
  check(
    `${label}: haircut within (0, 50]%`,
    a.fairValue.discountPct > 0 && a.fairValue.discountPct <= 50,
  );

  check(`${label}: 6 risk categories`, a.categories.length === 6);
  const catSum = a.categories.reduce((s, c) => s + c.score * c.weight, 0);
  check(
    `${label}: blended score matches category math`,
    a.riskScore === Math.round(catSum),
    `got ${a.riskScore}, math ${Math.round(catSum)}`,
  );
  check(
    `${label}: every category scored in [0,100]`,
    a.categories.every((c) => c.score >= 0 && c.score <= 100),
  );
  check(
    `${label}: every category explains basis + limitation`,
    a.categories.every((c) => c.basis.length > 10 && c.limitation.length > 10),
  );

  check(`${label}: scenarios all adverse (≤ fair mid)`,
    a.scenarios.length === 5 &&
      a.scenarios.every((s) => s.shockPct <= 0 && s.postShockMid <= a.fairValue.mid),
  );

  check(
    `${label}: recommendation is a valid label`,
    ["BUY", "HOLD", "AVOID", "NEGOTIATE"].includes(a.recommendation),
  );
  check(
    `${label}: AVOID only when quote exceeds fair range`,
    a.recommendation !== "AVOID" || credit.quotedPrice > a.fairValue.high,
  );
  check(
    `${label}: negotiation ceiling = fair high`,
    a.negotiation.ceiling === a.fairValue.high &&
      a.negotiation.target === a.fairValue.low,
  );

  check(
    `${label}: evidence summary covers all kinds`,
    a.evidence.total === credit.evidence.length &&
      Object.values(a.evidence.byKind).reduce((s, n) => s + n, 0) ===
        credit.evidence.length,
  );
  check(
    `${label}: coverage in [0,1], confidence labelled`,
    a.evidence.coverage >= 0 &&
      a.evidence.coverage <= 1 &&
      ["Low", "Moderate", "High"].includes(a.evidence.confidence),
  );
  check(
    `${label}: comparables exclude self`,
    a.comparables.every((r) => r.creditId !== credit.id),
  );
  check(
    `${label}: rationale mixes labelled kinds`,
    a.rationale.length >= 4 &&
      a.rationale.every((r) =>
        ["record", "model estimate", "assumption", "inference"].includes(r.kind),
      ),
  );
  check(
    `${label}: method version recorded`,
    a.methodVersion.startsWith("carbonqi-risk-"),
  );
}

// --- monotonicity ----------------------------------------------------------
const goodIntegrity = clone(CREDITS[4]); // Sundarbans: current verification
const badIntegrity = clone(goodIntegrity);
badIntegrity.integrity.verificationStatus = "lapsed";
badIntegrity.integrity.monthsSinceVerification = 30;
badIntegrity.integrity.bufferReservePct = 5;
badIntegrity.integrity.certificationLetter = false;

const goodScore = analyzeCredit(goodIntegrity, CREDITS).riskScore;
const badScore = analyzeCredit(badIntegrity, CREDITS).riskScore;
check(
  "worsening integrity raises (never lowers) the risk score",
  badScore > goodScore,
  `good ${goodScore} → bad ${badScore}`,
);

const liquid = clone(CREDITS[6]); // Kalahari: liquid
const illiquid = clone(liquid);
illiquid.liquidity.tradesLast30d = 0;
illiquid.liquidity.depthT = 20;
illiquid.liquidity.spreadPct = 15;

const liqA = scoreCategories(liquid, liquid.quotedPrice).find(
  (c) => c.key === "liquidity",
)!.score;
const liqB = scoreCategories(illiquid, illiquid.quotedPrice).find(
  (c) => c.key === "liquidity",
)!.score;
check(
  "worsening liquidity raises the liquidity sub-score",
  liqB > liqA,
  `${liqA} → ${liqB}`,
);

// --- known-risk ordering (illustrative fixture expectation) ----------------
const borneo = analyses.find((a) => a.creditId === "cq-borneo-peat-23")!;
const sundarbans = analyses.find((a) => a.creditId === "cq-sundarbans-blue-22")!;
check(
  "lapsed-verification REDD+ fixture scores riskier than current blue-carbon fixture",
  borneo.riskScore > sundarbans.riskScore,
  `${borneo.riskScore} vs ${sundarbans.riskScore}`,
);
check(
  "high-risk fixture is not recommended BUY",
  borneo.recommendation !== "BUY",
  `got ${borneo.recommendation}`,
);

// --- stability -------------------------------------------------------------
check(
  "all risk scores are distinct enough to rank",
  new Set(analyses.map((a) => a.riskScore)).size >= CREDITS.length - 2,
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
