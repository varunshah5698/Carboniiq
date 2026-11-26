/**
 * CarbonQi synthetic demo dataset.
 *
 * EVERY record in this file is fabricated for demonstration purposes.
 * Project names, operators, registries, prices, evidence records and market
 * statistics are NOT real registry or market data and must never be presented
 * as verified real-world facts.
 */

export type RiskBand = "LOW" | "MODERATE" | "ELEVATED" | "HIGH";
export type Recommendation = "BUY" | "HOLD" | "AVOID" | "NEGOTIATE";
export type EvidenceKind = "record" | "model estimate" | "assumption" | "inference";

export type ProjectType =
  | "Blue Carbon"
  | "REDD+ (Avoided Deforestation)"
  | "Cookstoves"
  | "Renewable Energy"
  | "Methane Capture"
  | "Reforestation"
  | "Biochar";

export interface EvidenceRecord {
  id: string;
  sourceName: string;
  sourceType:
    | "Registry record"
    | "Project document"
    | "Market data"
    | "Policy source"
    | "Operator disclosure";
  /** ISO date the evidence was retrieved/observed in the demo dataset. */
  retrievedAt: string;
  excerpt: string;
  kind: EvidenceKind;
  confidence: "high" | "medium" | "low";
}

export interface Credit {
  id: string;
  name: string;
  operator: string;
  country: string;
  projectType: ProjectType;
  vintage: number;
  /** Fictional registry name — synthetic demo record. */
  registry: string;
  registryId: string;
  /** Seller's quoted price, USD per tCO2e (synthetic). */
  quotedPrice: number;
  summary: string;
  liquidity: {
    tradesLast30d: number;
    depthT: number;
    spreadPct: number;
  };
  integrity: {
    verificationStatus: "current" | "overdue" | "lapsed";
    monthsSinceVerification: number;
    bufferReservePct: number;
    certificationLetter: boolean;
  };
  performance: {
    /** Actual issuance vs. credited projections, %. */
    issuanceVsCreditedPct: number;
    reversalEvents: number;
    complaintCount: number;
  };
  market: {
    /** 12 monthly price observations, USD/tCO2e (synthetic). */
    priceHistory: number[];
  };
  regulation: {
    eligibilityRisk: "low" | "medium" | "high";
    policyExposureNotes: string[];
  };
  counterparty: {
    trackRecordYears: number;
    priorDebarments: number;
    ownershipClear: boolean;
  };
  evidence: EvidenceRecord[];
}

/** Fixed analysis timestamp so demo outputs are deterministic. */
export const DEMO_AS_OF = "2026-10-04T00:00:00Z";

export const DATASET_PROVENANCE =
  "Synthetic demo dataset built for CarbonQi. All project names, operators, registries, prices and evidence records are fictional and are not real registry or market data.";

export const CREDITS: Credit[] = [
  {
    id: "cq-atlas-reforest-21",
    name: "Atlas Reforestation Corridor",
    operator: "Verdant Ridge Partners",
    country: "Morocco",
    projectType: "Reforestation",
    vintage: 2021,
    registry: "TerraRegistry",
    registryId: "TR-REST-0042",
    quotedPrice: 14.8,
    summary:
      "Afforestation and assisted natural regeneration across a degraded Atlas foothill corridor. Long crediting period, mixed survival-rate history.",
    liquidity: { tradesLast30d: 18, depthT: 950, spreadPct: 5.2 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 7,
      bufferReservePct: 18,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 88,
      reversalEvents: 1,
      complaintCount: 0,
    },
    market: {
      priceHistory: [13.9, 14.2, 14.0, 14.6, 15.1, 14.9, 15.3, 15.0, 14.7, 14.5, 14.9, 14.8],
    },
    regulation: {
      eligibilityRisk: "low",
      policyExposureNotes: [
        "Domestic offset rules allow voluntary-market use.",
        "No announced phase-out affecting forestry credits.",
      ],
    },
    counterparty: {
      trackRecordYears: 9,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-atlas-1",
        sourceName: "TerraRegistry issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-08-14",
        excerpt: "412,000 tCO2e issued to date; 34,000 tCO2e held in buffer pool.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-atlas-2",
        sourceName: "Validation & verification report",
        sourceType: "Project document",
        retrievedAt: "2026-03-02",
        excerpt: "Third-party verification completed; two minor non-conformities raised on monitoring plots.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-atlas-3",
        sourceName: "Operator performance disclosure",
        sourceType: "Operator disclosure",
        retrievedAt: "2026-07-21",
        excerpt: "Seedling survival reported at 88% of projected establishment targets.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-atlas-4",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "18 trades in trailing 30 days; quoted-ask spread 5.2% of mid.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-atlas-5",
        sourceName: "CarbonQi liquidity model",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "Estimated round-trip cost of a 500 t exit at current depth: ~6.4% of notional (model estimate).",
        kind: "model estimate",
        confidence: "medium",
      },
    ],
  },
  {
    id: "cq-mekong-husk-22",
    name: "Mekong Rice Husk Biogas",
    operator: "Delta Grain Energy Co.",
    country: "Vietnam",
    projectType: "Methane Capture",
    vintage: 2022,
    registry: "Global Emissions Standard",
    registryId: "GES-METH-0219",
    quotedPrice: 6.4,
    summary:
      "Anaerobic digesters capturing rice-husk methane at mill clusters. Thin secondary-market trading and mixed delivery history.",
    liquidity: { tradesLast30d: 6, depthT: 340, spreadPct: 8.5 },
    integrity: {
      verificationStatus: "overdue",
      monthsSinceVerification: 21,
      bufferReservePct: 15,
      certificationLetter: false,
    },
    performance: {
      issuanceVsCreditedPct: 79,
      reversalEvents: 0,
      complaintCount: 1,
    },
    market: {
      priceHistory: [7.1, 6.9, 6.8, 7.0, 6.6, 6.5, 6.7, 6.3, 6.2, 6.5, 6.3, 6.4],
    },
    regulation: {
      eligibilityRisk: "medium",
      policyExposureNotes: [
        "Host-country authorization rules under revision.",
        "Corsia Phase II eligibility review pending for methane methodologies.",
      ],
    },
    counterparty: {
      trackRecordYears: 4,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-mekong-1",
        sourceName: "GES issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-06-11",
        excerpt: "196,500 tCO2e issued; no new issuances in the last two registry cycles.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-mekong-2",
        sourceName: "Verification statement",
        sourceType: "Project document",
        retrievedAt: "2025-01-19",
        excerpt: "Most recent verification statement is 21 months old; next audit not yet scheduled.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-mekong-3",
        sourceName: "Stakeholder complaint log",
        sourceType: "Project document",
        retrievedAt: "2026-05-04",
        excerpt: "One open complaint regarding metering at two mill sites; operator response pending.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-mekong-4",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "6 trades in trailing 30 days; observed spread 8.5% — effectively a thin, quote-driven market.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-mekong-5",
        sourceName: "CarbonQi regulatory scan",
        sourceType: "Policy source",
        retrievedAt: "2026-09-12",
        excerpt: "Draft host-country authorization guidance could restrict export of 2022-vintage units (assumption: draft is adopted unchanged).",
        kind: "assumption",
        confidence: "low",
      },
    ],
  },
  {
    id: "cq-sahel-biochar-23",
    name: "Sahel Biochar Field Trials",
    operator: "TerraLoop Removals",
    country: "Senegal",
    projectType: "Biochar",
    vintage: 2023,
    registry: "Verdant Accountability Network",
    registryId: "VAN-BIO-0031",
    quotedPrice: 46.0,
    summary:
      "Small-scale agricultural biochar with durable carbon removal claims. Premium pricing for a young, methodology-novel methodology.",
    liquidity: { tradesLast30d: 11, depthT: 420, spreadPct: 4.4 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 5,
      bufferReservePct: 22,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 96,
      reversalEvents: 0,
      complaintCount: 0,
    },
    market: {
      priceHistory: [49.0, 48.2, 47.5, 48.1, 46.9, 46.4, 45.8, 46.2, 45.5, 45.9, 46.3, 46.0],
    },
    regulation: {
      eligibilityRisk: "medium",
      policyExposureNotes: [
        "Removal methodologies under enhanced scrutiny in major demand markets.",
        "No approved compliance-market pathway yet.",
      ],
    },
    counterparty: {
      trackRecordYears: 3,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-sahel-1",
        sourceName: "VAN issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-08-30",
        excerpt: "58,200 tCO2e issued to date across two issuance batches.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-sahel-2",
        sourceName: "Verification statement",
        sourceType: "Project document",
        retrievedAt: "2026-05-09",
        excerpt: "Verification completed with no material findings; sampling density noted as limited.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-sahel-3",
        sourceName: "Methodology exposure note",
        sourceType: "Policy source",
        retrievedAt: "2026-09-12",
        excerpt: "Biochar crediting rules are under revision; grandfathering of 2023 units is an assumption, not a rule (assumption).",
        kind: "assumption",
        confidence: "low",
      },
      {
        id: "ev-sahel-4",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "11 trades in trailing 30 days at a 4.4% spread — improving but still small depth.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-sahel-5",
        sourceName: "CarbonQi valuation model",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "Removal premium of 3.1× vs. avoidance-type peers observed among peers (model estimate).",
        kind: "model estimate",
        confidence: "medium",
      },
    ],
  },
  {
    id: "cq-borneo-peat-23",
    name: "Borneo Peatland Avoided Deforestation",
    operator: "Hutan Lestari Group",
    country: "Indonesia",
    projectType: "REDD+ (Avoided Deforestation)",
    vintage: 2023,
    registry: "TerraRegistry",
    registryId: "TR-REDD-0187",
    quotedPrice: 11.9,
    summary:
      "Peatland protection credits with a headline avoidance story but a lapsed verification cycle and a saturated local credit supply.",
    liquidity: { tradesLast30d: 34, depthT: 2400, spreadPct: 3.1 },
    integrity: {
      verificationStatus: "lapsed",
      monthsSinceVerification: 30,
      bufferReservePct: 12,
      certificationLetter: false,
    },
    performance: {
      issuanceVsCreditedPct: 71,
      reversalEvents: 2,
      complaintCount: 2,
    },
    market: {
      priceHistory: [15.8, 15.2, 14.6, 14.1, 13.5, 13.0, 12.6, 12.9, 12.2, 12.0, 11.7, 11.9],
    },
    regulation: {
      eligibilityRisk: "high",
      policyExposureNotes: [
        "REDD+ methodologies under formal review in two major demand markets.",
        "Jurisdictional program may crowd out project-level units.",
        "Compliance-market use not approved.",
      ],
    },
    counterparty: {
      trackRecordYears: 6,
      priorDebarments: 1,
      ownershipClear: false,
    },
    evidence: [
      {
        id: "ev-borneo-1",
        sourceName: "TerraRegistry status page",
        sourceType: "Registry record",
        retrievedAt: "2026-09-01",
        excerpt: "Project status 'verification lapsed'; 210,000 tCO2e remain serialized but frozen for new issuance.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-borneo-2",
        sourceName: "Registry audit notice",
        sourceType: "Registry record",
        retrievedAt: "2026-04-17",
        excerpt: "One prior debarment recorded against a co-developer entity in 2024; scope limited.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-borneo-3",
        sourceName: "Community complaint log",
        sourceType: "Project document",
        retrievedAt: "2026-06-28",
        excerpt: "Two open complaints concerning land-tenure overlap with adjacent concessions.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-borneo-4",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "34 trades in trailing 30 days; price trend -24% over 12 months.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-borneo-5",
        sourceName: "CarbonQi regulatory scan",
        sourceType: "Policy source",
        retrievedAt: "2026-09-12",
        excerpt: "Methodology review could suspend new use of 2023 peatland units in target markets (assumption based on draft texts).",
        kind: "assumption",
        confidence: "low",
      },
      {
        id: "ev-borneo-6",
        sourceName: "Ownership review",
        sourceType: "Operator disclosure",
        retrievedAt: "2026-07-05",
        excerpt: "Chain-of-title documents incomplete for two plot clusters.",
        kind: "record",
        confidence: "medium",
      },
    ],
  },
  {
    id: "cq-sundarbans-blue-22",
    name: "Sundarbans Blue Carbon Belt",
    operator: "Delta Blue Carbon Collective",
    country: "Bangladesh",
    projectType: "Blue Carbon",
    vintage: 2022,
    registry: "Verdant Accountability Network",
    registryId: "VAN-BLU-0064",
    quotedPrice: 19.5,
    summary:
      "Mangrove restoration and conservation with strong community governance records and a fresh verification cycle.",
    liquidity: { tradesLast30d: 52, depthT: 3200, spreadPct: 2.2 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 4,
      bufferReservePct: 25,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 94,
      reversalEvents: 0,
      complaintCount: 0,
    },
    market: {
      priceHistory: [18.6, 18.9, 19.1, 18.8, 19.4, 19.7, 19.3, 19.6, 19.8, 19.4, 19.3, 19.5],
    },
    regulation: {
      eligibilityRisk: "low",
      policyExposureNotes: [
        "Blue-carbon units accepted in target corporate buyers' programs.",
        "No announced methodology changes.",
      ],
    },
    counterparty: {
      trackRecordYears: 11,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-sundarbans-1",
        sourceName: "VAN issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-09-08",
        excerpt: "268,000 tCO2e issued; 25% buffer reserve applied.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-sundarbans-2",
        sourceName: "Verification statement",
        sourceType: "Project document",
        retrievedAt: "2026-06-03",
        excerpt: "Verification completed with no material findings.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-sundarbans-3",
        sourceName: "Community governance review",
        sourceType: "Project document",
        retrievedAt: "2026-05-27",
        excerpt: "Benefit-sharing agreement renewed; no open grievances logged in the last cycle.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-sundarbans-4",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "52 trades in trailing 30 days; 2.2% spread — the most liquid record in the catalog.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-sundarbans-5",
        sourceName: "CarbonQi valuation model",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "Quote sits ~12% above blue-carbon peer median on vintage-adjusted basis (model estimate).",
        kind: "model estimate",
        confidence: "medium",
      },
    ],
  },
  {
    id: "cq-rift-cookstove-21",
    name: "Rift Valley Cookstove Collective",
    operator: "Hearthshare Initiative",
    country: "Kenya",
    projectType: "Cookstoves",
    vintage: 2021,
    registry: "Global Emissions Standard",
    registryId: "GES-CKST-0512",
    quotedPrice: 5.1,
    summary:
      "Distributed improved-cookstove distribution across household clusters. Cheap per-ton pricing with weak liquidity and grant-dependent economics.",
    liquidity: { tradesLast30d: 4, depthT: 210, spreadPct: 9.8 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 10,
      bufferReservePct: 20,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 83,
      reversalEvents: 0,
      complaintCount: 1,
    },
    market: {
      priceHistory: [5.8, 5.7, 5.6, 5.5, 5.4, 5.3, 5.5, 5.2, 5.0, 5.2, 5.0, 5.1],
    },
    regulation: {
      eligibilityRisk: "medium",
      policyExposureNotes: [
        "Cookstove methodologies face enhanced additionality scrutiny.",
        "Corsia eligibility limited to specified methodologies.",
      ],
    },
    counterparty: {
      trackRecordYears: 7,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-rift-1",
        sourceName: "GES issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-07-19",
        excerpt: "301,000 tCO2e issued since 2019; 20% buffer applied.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-rift-2",
        sourceName: "Monitoring report",
        sourceType: "Project document",
        retrievedAt: "2026-04-30",
        excerpt: "Stove usage surveys show 83% of projected utilization; attrition above baseline assumption.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-rift-3",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "4 trades in trailing 30 days; 9.8% spread — effectively illiquid at size.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-rift-4",
        sourceName: "Demand-side inquiry log",
        sourceType: "Market data",
        retrievedAt: "2026-08-22",
        excerpt: "Two of five inbound buyer inquiries in the quarter were withdrawn after diligence.",
        kind: "inference",
        confidence: "low",
      },
      {
        id: "ev-rift-5",
        sourceName: "CarbonQi regulatory scan",
        sourceType: "Policy source",
        retrievedAt: "2026-09-12",
        excerpt: "Additionality rules for distribution-based methodologies may tighten (assumption: draft guidance adopted).",
        kind: "assumption",
        confidence: "low",
      },
    ],
  },
  {
    id: "cq-kalahari-wind-20",
    name: "Kalahari Wind Repowering",
    operator: "Karoo Wind Holdings",
    country: "South Africa",
    projectType: "Renewable Energy",
    vintage: 2020,
    registry: "TerraRegistry",
    registryId: "TR-RE-0733",
    quotedPrice: 4.2,
    summary:
      "Grid-connected wind repowering with a vintage-2020 backlog. Abundant supply and compliance-market exclusion keep a persistent discount.",
    liquidity: { tradesLast30d: 41, depthT: 5200, spreadPct: 1.9 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 8,
      bufferReservePct: 20,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 97,
      reversalEvents: 0,
      complaintCount: 0,
    },
    market: {
      priceHistory: [4.9, 4.8, 4.7, 4.6, 4.5, 4.6, 4.4, 4.3, 4.4, 4.2, 4.3, 4.2],
    },
    regulation: {
      eligibilityRisk: "medium",
      policyExposureNotes: [
        "Renewable-energy credits face restricted use in several demand markets.",
        "Older vintages deprioritized by some corporate buyers.",
      ],
    },
    counterparty: {
      trackRecordYears: 14,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-kalahari-1",
        sourceName: "TerraRegistry issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-08-14",
        excerpt: "1,240,000 tCO2e issued; 300,000 tCO2e unsold inventory reported.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-kalahari-2",
        sourceName: "Verification statement",
        sourceType: "Project document",
        retrievedAt: "2026-02-26",
        excerpt: "Verification completed without material findings.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-kalahari-3",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "41 trades in trailing 30 days; 1.9% spread — the deepest book in the catalog.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-kalahari-4",
        sourceName: "CarbonQi regulatory scan",
        sourceType: "Policy source",
        retrievedAt: "2026-09-12",
        excerpt: "Compliance-market pathway for 2020-vintage renewables remains closed.",
        kind: "record",
        confidence: "medium",
      },
    ],
  },
  {
    id: "cq-andes-hydro-19",
    name: "Andes Micro-Hydro Run-of-River",
    operator: "Cordillera Energía",
    country: "Peru",
    projectType: "Renewable Energy",
    vintage: 2019,
    registry: "Global Emissions Standard",
    registryId: "GES-RE-0148",
    quotedPrice: 3.6,
    summary:
      "Small run-of-river hydro units serving remote grids. Stable delivery, older vintage, and structural oversupply relative to peers.",
    liquidity: { tradesLast30d: 27, depthT: 2800, spreadPct: 2.8 },
    integrity: {
      verificationStatus: "current",
      monthsSinceVerification: 14,
      bufferReservePct: 20,
      certificationLetter: true,
    },
    performance: {
      issuanceVsCreditedPct: 92,
      reversalEvents: 0,
      complaintCount: 0,
    },
    market: {
      priceHistory: [4.1, 4.0, 3.9, 4.0, 3.8, 3.9, 3.7, 3.8, 3.7, 3.6, 3.7, 3.6],
    },
    regulation: {
      eligibilityRisk: "low",
      policyExposureNotes: [
        "Small-hydro units accepted by target corporate buyers.",
        "Vintage-age preferences reduce buyer pool.",
      ],
    },
    counterparty: {
      trackRecordYears: 12,
      priorDebarments: 0,
      ownershipClear: true,
    },
    evidence: [
      {
        id: "ev-andes-1",
        sourceName: "GES issuance ledger",
        sourceType: "Registry record",
        retrievedAt: "2026-07-30",
        excerpt: "540,000 tCO2e issued; steady quarterly issuance pattern.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-andes-2",
        sourceName: "Verification statement",
        sourceType: "Project document",
        retrievedAt: "2025-08-08",
        excerpt: "Verification completed; 14-month age acceptable under registry rules.",
        kind: "record",
        confidence: "high",
      },
      {
        id: "ev-andes-3",
        sourceName: "CarbonQi market snapshot",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "27 trades in trailing 30 days at 2.8% spread.",
        kind: "record",
        confidence: "medium",
      },
      {
        id: "ev-andes-4",
        sourceName: "CarbonQi valuation model",
        sourceType: "Market data",
        retrievedAt: "2026-09-30",
        excerpt: "Vintage discount of ~9% applied vs. renewable peers with newer vintages (model estimate).",
        kind: "model estimate",
        confidence: "medium",
      },
    ],
  },
];

export function getCredit(id: string | undefined): Credit | undefined {
  if (!id) return undefined;
  return CREDITS.find((c) => c.id === id);
}
