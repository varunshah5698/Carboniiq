/**
 * CarbonQi deterministic risk & fair-value engine.
 *
 * Everything in this module is a pure, deterministic calculation over the
 * (synthetic demo) credit record. No LLM output is involved; narrative text
 * produced here is fixed template wording around computed numbers. The engine
 * is exercised by `src/lib/risk.selftest.ts` (run with `bun run check:risk`).
 *
 * Method version is recorded so analyses stay auditable.
 */

import type {
  Credit,
  EvidenceKind,
  Recommendation,
  RiskBand,
} from "@/data/credits";
import { DEMO_AS_OF } from "@/data/credits";

export const METHOD_VERSION = "carbonqi-risk-v1.0.0";

export type ConfidenceLabel = "Low" | "Moderate" | "High";

export interface CategoryScore {
  key: "integrity" | "performance" | "liquidity" | "market" | "regulation" | "counterparty";
  label: string;
  /** 0–100, higher = riskier. */
  score: number;
  /** Decimal weight in the blended risk score (sums to 1). */
  weight: number;
  /** What the number is built from. */
  basis: string;
  /** What the number cannot tell you. */
  limitation: string;
}

export interface FairValue {
  /** Risk-adjusted midpoint, USD/tCO2e. */
  mid: number;
  low: number;
  high: number;
  /** Modeled haircut vs. quoted price, %. */
  discountPct: number;
  /** Half-width of the range around mid, %. */
  halfWidthPct: number;
  method: string;
}

export interface RationaleItem {
  kind: EvidenceKind;
  text: string;
}

export interface ScenarioResult {
  id: string;
  name: string;
  assumption: string;
  /** Negative fractional shock applied to the fair-value midpoint. */
  shockPct: number;
  postShockMid: number;
}

export interface ComparableRow {
  creditId: string;
  name: string;
  vintage: number;
  quotedPrice: number;
  riskScore: number;
  band: RiskBand;
  premiumVsMedianPct: number;
}

export interface EvidenceSummary {
  total: number;
  byKind: Record<EvidenceKind, number>;
  freshCount: number;
  /** 0–1 coverage of evidence quantity × freshness. */
  coverage: number;
  confidence: ConfidenceLabel;
  missing: string[];
  conflicts: string[];
}

export interface NegotiationRange {
  /** Suggested opening price. */
  open: number;
  /** Fair-value low end — defend this. */
  target: number;
  /** Fair-value high end — walk above this. */
  ceiling: number;
  quoted: number;
}

export interface Analysis {
  creditId: string;
  analyzedAt: string;
  methodVersion: string;
  riskScore: number;
  band: RiskBand;
  categories: CategoryScore[];
  drivers: { label: string; contribution: number }[];
  peerMedianPrice: number;
  premiumVsMedianPct: number;
  fairValue: FairValue;
  recommendation: Recommendation;
  recommendationConfidence: ConfidenceLabel;
  rationale: RationaleItem[];
  caveats: string[];
  negotiation: NegotiationRange;
  scenarios: ScenarioResult[];
  comparables: ComparableRow[];
  evidence: EvidenceSummary;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

export const WEIGHTS = {
  integrity: 0.3,
  performance: 0.2,
  liquidity: 0.15,
  market: 0.15,
  regulation: 0.15,
  counterparty: 0.05,
} as const;

export function bandFor(score: number): RiskBand {
  if (score <= 29) return "LOW";
  if (score <= 49) return "MODERATE";
  if (score <= 69) return "ELEVATED";
  return "HIGH";
}

/** Median of a numeric list (used for peer pricing). */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function peerMedianFor(credit: Credit, all: Credit[]): number {
  const peers = all.filter(
    (c) => c.projectType === credit.projectType && c.id !== credit.id,
  );
  const pool = peers.length > 0 ? peers : all.filter((c) => c.id !== credit.id);
  return round2(median(pool.map((c) => c.quotedPrice)));
}

/** Annualized volatility of the synthetic price series (monthly observations). */
export function priceVolatility(history: number[]): number {
  if (history.length < 2) return 0;
  const returns: number[] = [];
  for (let i = 1; i < history.length; i++) {
    if (history[i - 1] <= 0) continue;
    returns.push(Math.log(history[i] / history[i - 1]));
  }
  if (returns.length < 2) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((a, r) => a + (r - mean) ** 2, 0) / (returns.length - 1);
  return Math.sqrt(variance) * Math.sqrt(12);
}

function scoreIntegrity(c: Credit): { score: number; basis: string } {
  const base =
    c.integrity.verificationStatus === "current"
      ? 12
      : c.integrity.verificationStatus === "overdue"
        ? 52
        : 82;
  const age = Math.max(0, c.integrity.monthsSinceVerification - 18);
  const ageAdd = Math.min(15, age * 0.8);
  const bufferAdd =
    c.integrity.bufferReservePct < 20 ? (20 - c.integrity.bufferReservePct) * 1.2 : 0;
  const letterAdd = c.integrity.certificationLetter ? 0 : 8;
  const score = clamp(Math.round(base + ageAdd + bufferAdd + letterAdd), 0, 100);
  return {
    score,
    basis: `Verification ${c.integrity.verificationStatus} (${c.integrity.monthsSinceVerification} months since last cycle), buffer reserve ${c.integrity.bufferReservePct}%, certification letter ${c.integrity.certificationLetter ? "on file" : "absent"}.`,
  };
}

function scorePerformance(c: Credit): { score: number; basis: string } {
  const gap = Math.max(0, 95 - c.performance.issuanceVsCreditedPct) * 2.2;
  const reversals = c.performance.reversalEvents * 12;
  const complaints = c.performance.complaintCount * 9;
  const score = clamp(Math.round(gap + reversals + complaints), 0, 100);
  return {
    score,
    basis: `Issuance vs. credited projections ${c.performance.issuanceVsCreditedPct}%, reversal events ${c.performance.reversalEvents}, open complaints ${c.performance.complaintCount}.`,
  };
}

function scoreLiquidity(c: Credit): { score: number; basis: string } {
  const t = c.liquidity.tradesLast30d;
  const d = c.liquidity.depthT;
  const s = c.liquidity.spreadPct;
  const tScore = t >= 75 ? 0 : t >= 40 ? 22 : t >= 15 ? 45 : t >= 5 ? 65 : 82;
  const dScore = d >= 5000 ? 0 : d >= 2000 ? 14 : d >= 800 ? 30 : d >= 300 ? 45 : 60;
  const sScore = s <= 1 ? 0 : s <= 2.5 ? 12 : s <= 5 ? 26 : s <= 8 ? 40 : 55;
  const score = clamp(Math.round(0.4 * tScore + 0.35 * dScore + 0.25 * sScore), 0, 100);
  return {
    score,
    basis: `${t} trades / 30 days, ~${d.toLocaleString()} t depth, ${s}% observed spread.`,
  };
}

function scoreMarket(c: Credit, peerMedian: number): { score: number; basis: string } {
  const vol = priceVolatility(c.market.priceHistory);
  const volScore =
    vol <= 0.04 ? 6 : vol <= 0.1 ? 18 : vol <= 0.2 ? 34 : vol <= 0.35 ? 52 : 66;
  const premium = peerMedian > 0 ? c.quotedPrice / peerMedian - 1 : 0;
  const premScore = premium > 0.5 ? 38 : premium > 0.3 ? 28 : premium > 0.15 ? 16 : 0;
  const score = clamp(volScore + premScore, 0, 100);
  return {
    score,
    basis: `Annualized price volatility ${(vol * 100).toFixed(1)}%; quote ${premium >= 0 ? "+" : ""}${(premium * 100).toFixed(0)}% vs. peer median $${peerMedian.toFixed(2)}.`,
  };
}

function scoreRegulation(c: Credit): { score: number; basis: string } {
  const base =
    c.regulation.eligibilityRisk === "low"
      ? 14
      : c.regulation.eligibilityRisk === "medium"
        ? 46
        : 78;
  const tags = Math.min(14, c.regulation.policyExposureNotes.length * 5);
  const score = clamp(base + tags, 0, 100);
  return {
    score,
    basis: `Eligibility risk ${c.regulation.eligibilityRisk}; ${c.regulation.policyExposureNotes.length} policy exposure note(s) in the project record.`,
  };
}

function scoreCounterparty(c: Credit): { score: number; basis: string } {
  const y = c.counterparty.trackRecordYears;
  const base = y < 2 ? 65 : y < 5 ? 38 : y < 10 ? 20 : 10;
  const debar = c.counterparty.priorDebarments * 25;
  const ownership = c.counterparty.ownershipClear ? 0 : 28;
  const score = clamp(base + debar + ownership, 0, 100);
  return {
    score,
    basis: `${y}-year operator track record, ${c.counterparty.priorDebarments} prior debarment(s), ownership clear: ${c.counterparty.ownershipClear ? "yes" : "no"}.`,
  };
}

const LIMITATIONS: Record<CategoryScore["key"], string> = {
  integrity:
    "Registry status reflects the project record only; CarbonQi does not perform accredited verification.",
  performance:
    "Delivery ratios are historical; they do not predict future issuance outcomes.",
  liquidity:
    "Trade counts may understate real book depth; no live order book is connected.",
  market:
    "Peer medians are directional, not a real market index.",
  regulation:
    "Policy notes are informational; this is not legal or regulatory advice.",
  counterparty:
    "Operator history is a project record; no sanctions or litigation screening is connected.",
};

/** Category sub-scores for one credit (0–100, higher = riskier). */
export function scoreCategories(
  credit: Credit,
  peerMedian: number,
): CategoryScore[] {
  const integrity = scoreIntegrity(credit);
  const performance = scorePerformance(credit);
  const liquidity = scoreLiquidity(credit);
  const market = scoreMarket(credit, peerMedian);
  const regulation = scoreRegulation(credit);
  const counterparty = scoreCounterparty(credit);
  return [
    {
      key: "integrity",
      label: "Integrity & verification",
      score: integrity.score,
      weight: WEIGHTS.integrity,
      basis: integrity.basis,
      limitation: LIMITATIONS.integrity,
    },
    {
      key: "performance",
      label: "Project performance",
      score: performance.score,
      weight: WEIGHTS.performance,
      basis: performance.basis,
      limitation: LIMITATIONS.performance,
    },
    {
      key: "liquidity",
      label: "Liquidity",
      score: liquidity.score,
      weight: WEIGHTS.liquidity,
      basis: liquidity.basis,
      limitation: LIMITATIONS.liquidity,
    },
    {
      key: "market",
      label: "Market & price behavior",
      score: market.score,
      weight: WEIGHTS.market,
      basis: market.basis,
      limitation: LIMITATIONS.market,
    },
    {
      key: "regulation",
      label: "Regulatory & eligibility",
      score: regulation.score,
      weight: WEIGHTS.regulation,
      basis: regulation.basis,
      limitation: LIMITATIONS.regulation,
    },
    {
      key: "counterparty",
      label: "Operator & counterparty",
      score: counterparty.score,
      weight: WEIGHTS.counterparty,
      basis: counterparty.basis,
      limitation: LIMITATIONS.counterparty,
    },
  ];
}

/** Blended risk score 0–100 (higher = riskier). */
export function blendedScore(categories: CategoryScore[]): number {
  const raw = categories.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round(raw);
}

function evidenceSummary(
  credit: Credit,
  analyzedAt: string,
): EvidenceSummary {
  const asOf = new Date(analyzedAt).getTime();
  const byKind: Record<EvidenceKind, number> = {
    record: 0,
    "model estimate": 0,
    assumption: 0,
    inference: 0,
  };
  let freshCount = 0;
  for (const e of credit.evidence) {
    byKind[e.kind] += 1;
    const ageDays = (asOf - new Date(e.retrievedAt).getTime()) / 86_400_000;
    if (ageDays <= 180) freshCount += 1;
  }
  const total = credit.evidence.length;
  const freshness = total > 0 ? freshCount / total : 0;
  const quantity = clamp(total / 6, 0, 1);
  const coverage = round2(quantity * (0.6 + 0.4 * freshness));
  const confidence: ConfidenceLabel =
    coverage >= 0.75 ? "High" : coverage >= 0.45 ? "Moderate" : "Low";

  const missing: string[] = [];
  if (credit.integrity.verificationStatus !== "current")
    missing.push(
      "A current third-party verification statement (last cycle is not current).",
    );
  if (!credit.integrity.certificationLetter)
    missing.push("Signed certification letter from the verifier.");
  if (credit.liquidity.tradesLast30d < 10)
    missing.push("Reliable recent trade prints — the market record is thin.");
  if (!credit.counterparty.ownershipClear)
    missing.push("Complete chain-of-title / ownership documentation.");
  if (total < 5) missing.push("Additional project documentation beyond the available set.");
  missing.push(
    "Live market, registry and policy feeds — figures come from curated project records.",
  );

  const conflicts: string[] = [];
  if (credit.performance.complaintCount > 0)
    conflicts.push(
      `${credit.performance.complaintCount} open complaint(s) conflict with the operator's performance claims.`,
    );
  if (credit.performance.issuanceVsCreditedPct < 85)
    conflicts.push(
      `Issuance is running at ${credit.performance.issuanceVsCreditedPct}% of credited projections — delivery conflicts with the issuance case.`,
    );
  if (
    credit.quotedPrice > 0 &&
    credit.market.priceHistory.length >= 2 &&
    credit.quotedPrice > credit.market.priceHistory[0] * 1.15
  )
    conflicts.push(
      "Current quote sits materially above the start of the 12-month modeled price series.",
    );

  return {
    total,
    byKind,
    freshCount,
    coverage,
    confidence,
    missing,
    conflicts,
  };
}

function fairValueFor(
  quoted: number,
  riskScore: number,
  coverage: number,
): FairValue {
  const discountPct = Math.round((0.05 + (riskScore / 100) * 0.4) * 1000) / 10;
  const mid = round2(quoted * (1 - discountPct / 100));
  const halfWidthPct = Math.round((0.22 - 0.1 * coverage) * 1000) / 10;
  const low = round2(mid * (1 - halfWidthPct / 100));
  const high = round2(mid * (1 + halfWidthPct / 100));
  return {
    mid,
    low,
    high,
    discountPct,
    halfWidthPct,
    method:
      "Quoted price × (1 − modeled risk haircut), haircut = 5% + 0.40 × risk score; range width from evidence coverage (±12%–22%). Deterministic model output, not an appraisal.",
  };
}

function recommendationFor(
  quoted: number,
  fv: FairValue,
  band: RiskBand,
): Recommendation {
  if (quoted > fv.high) return band === "HIGH" ? "AVOID" : "NEGOTIATE";
  if (quoted < fv.low) return band === "HIGH" ? "NEGOTIATE" : band === "ELEVATED" ? "HOLD" : "BUY";
  if (quoted >= fv.mid) return "HOLD";
  return band === "LOW" || band === "MODERATE" ? "BUY" : "HOLD";
}

function scenariosFor(credit: Credit, categories: CategoryScore[], fv: FairValue): ScenarioResult[] {
  const byKey = (k: CategoryScore["key"]) =>
    categories.find((c) => c.key === k)!.score;
  const vol = priceVolatility(credit.market.priceHistory);
  const policyShock =
    credit.regulation.eligibilityRisk === "high"
      ? 0.38
      : credit.regulation.eligibilityRisk === "medium"
        ? 0.24
        : 0.12;
  const marketShock = clamp(0.08 + vol * 0.9, 0.08, 0.45);

  const defs: Omit<ScenarioResult, "postShockMid">[] = [
    {
      id: "policy",
      name: "Regulatory eligibility removed",
      assumption:
        "Target demand markets restrict this asset's eligibility while the voluntary market absorbs only part of the supply.",
      shockPct: -Math.round(policyShock * 100),
    },
    {
      id: "verification",
      name: "Verification confidence downgraded",
      assumption:
        "The next verification cycle slips or returns material findings; buyers re-price on integrity risk.",
      shockPct: -Math.round((0.18 + (byKey("integrity") / 100) * 0.2) * 100),
    },
    {
      id: "liquidity",
      name: "Liquidity drought",
      assumption:
        "Bid depth contracts ~70% and spreads widen; exits happen at a materially worse print.",
      shockPct: -Math.round((0.08 + (byKey("liquidity") / 100) * 0.18) * 100),
    },
    {
      id: "market",
      name: "Broad market price shock",
      assumption:
        "Modeled price series re-rate by one annualized-volatility cycle of stress.",
      shockPct: -Math.round(marketShock * 100),
    },
    {
      id: "underdelivery",
      name: "Project under-delivery",
      assumption:
        "Issuance under-shoots credited projections and complaints accumulate over the next cycle.",
      shockPct: -Math.round((0.05 + (byKey("performance") / 100) * 0.25) * 100),
    },
  ];

  return defs.map((d) => ({
    ...d,
    postShockMid: round2(fv.mid * (1 + d.shockPct / 100)),
  }));
}

/** Full analysis for one credit. Pure and deterministic given inputs. */
export function analyzeCredit(
  credit: Credit,
  all: Credit[],
  opts: { analyzedAt?: string } = {},
): Analysis {
  const analyzedAt = opts.analyzedAt ?? DEMO_AS_OF;
  const peerMedianPrice = peerMedianFor(credit, all);
  const categories = scoreCategories(credit, peerMedianPrice);
  const riskScore = blendedScore(categories);
  const band = bandFor(riskScore);
  const ev = evidenceSummary(credit, analyzedAt);
  const fairValue = fairValueFor(credit.quotedPrice, riskScore, ev.coverage);
  const recommendation = recommendationFor(credit.quotedPrice, fairValue, band);
  const premiumVsMedianPct =
    peerMedianPrice > 0
      ? Math.round((credit.quotedPrice / peerMedianPrice - 1) * 1000) / 10
      : 0;

  const sorted = [...categories].sort(
    (a, b) => b.score * b.weight - a.score * a.weight,
  );
  const drivers = sorted.slice(0, 3).map((c) => ({
    label: c.label,
    contribution: round1(c.score * c.weight),
  }));

  const rationale: RationaleItem[] = [
    {
      kind: "record",
      text: `Quote $${credit.quotedPrice.toFixed(2)}/tCO2e, ${credit.projectType}, vintage ${credit.vintage}, ${credit.registry} (project record).`,
    },
    {
      kind: "model estimate",
      text: `Risk score ${riskScore}/100 (${band.toLowerCase()} band); top driver: ${sorted[0].label} at ${sorted[0].score}/100 with ${(sorted[0].weight * 100).toFixed(0)}% weight.`,
    },
    {
      kind: "model estimate",
      text: `Risk-adjusted fair value centers at $${fairValue.mid.toFixed(2)} (range $${fairValue.low.toFixed(2)}–$${fairValue.high.toFixed(2)}) — a ${fairValue.discountPct}% modeled haircut to the quote.`,
    },
    {
      kind: "inference",
      text: `Quote is ${Math.abs(premiumVsMedianPct)}% ${premiumVsMedianPct >= 0 ? "above" : "below"} the peer-median price of $${peerMedianPrice.toFixed(2)} for this project type among the peer set.`,
    },
    {
      kind: "inference",
      text:
        recommendation === "BUY"
          ? "Quote sits below the risk-adjusted range for a band where modeled downside stays contained — the rule engine returns BUY."
          : recommendation === "HOLD"
            ? "Quote sits inside the risk-adjusted range — no edge either way, so the rule engine returns HOLD."
            : recommendation === "NEGOTIATE"
              ? "Quote exceeds what the modeled risk supports — the rule engine returns NEGOTIATE with a defensible ceiling."
              : "Modeled risk and price together fail the rule engine's threshold — the rule engine returns AVOID.",
    },
  ];

  const caveats: string[] = [
    "Decision support only — not accredited carbon verification, legal advice, or a guarantee of returns.",
    `Conditional on available evidence, documented assumptions, and the analysis timestamp ${analyzedAt}.`,
    "Inputs are curated project records; no live registry, market, or policy feed is connected.",
    "High-impact purchases should be reviewed by a human before any capital is committed.",
  ];

  const negotiation: NegotiationRange = {
    open: round2(fairValue.low * 0.96),
    target: fairValue.low,
    ceiling: fairValue.high,
    quoted: credit.quotedPrice,
  };

  const comparables: ComparableRow[] = all
    .filter(
      (c) =>
        c.id !== credit.id &&
        (c.projectType === credit.projectType ||
          Math.abs(c.vintage - credit.vintage) <= 2),
    )
    .map((c) => {
      const medianC = peerMedianFor(c, all);
      const cat = scoreCategories(c, medianC);
      const score = blendedScore(cat);
      return {
        creditId: c.id,
        name: c.name,
        vintage: c.vintage,
        quotedPrice: c.quotedPrice,
        riskScore: score,
        band: bandFor(score),
        premiumVsMedianPct:
          medianC > 0
            ? Math.round((c.quotedPrice / medianC - 1) * 1000) / 10
            : 0,
      };
    })
    .sort((a, b) => a.riskScore - b.riskScore);

  return {
    creditId: credit.id,
    analyzedAt,
    methodVersion: METHOD_VERSION,
    riskScore,
    band,
    categories,
    drivers,
    peerMedianPrice,
    premiumVsMedianPct,
    fairValue,
    recommendation,
    recommendationConfidence: ev.confidence,
    rationale,
    caveats,
    negotiation,
    scenarios: scenariosFor(credit, categories, fairValue),
    comparables,
    evidence: ev,
  };
}
