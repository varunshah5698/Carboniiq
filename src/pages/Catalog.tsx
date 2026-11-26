import { AppShell } from "@/components/shell";
import { BandChip, RecChip, SectionHeading, StatusTag } from "@/components/chips";
import { CREDITS, type ProjectType, type RiskBand } from "@/data/credits";
import { analyzeCredit } from "@/lib/risk";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";

type SortKey = "risk-asc" | "risk-desc" | "price-asc" | "price-desc" | "premium";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "risk-asc", label: "Risk: low → high" },
  { key: "risk-desc", label: "Risk: high → low" },
  { key: "price-asc", label: "Price: low → high" },
  { key: "price-desc", label: "Price: high → low" },
  { key: "premium", label: "Mispricing vs peers" },
];

const TYPES: (ProjectType | "all")[] = [
  "all",
  ...Array.from(new Set(CREDITS.map((c) => c.projectType))),
];
const BANDS: (RiskBand | "all")[] = ["all", "LOW", "MODERATE", "ELEVATED", "HIGH"];

export default function Catalog() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ProjectType | "all">("all");
  const [band, setBand] = useState<RiskBand | "all">("all");
  const [sort, setSort] = useState<SortKey>("risk-asc");

  const rows = useMemo(
    () => CREDITS.map((c) => ({ credit: c, analysis: analyzeCredit(c, CREDITS) })),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter(({ credit, analysis }) => {
      const matchesQuery =
        q === "" ||
        [credit.name, credit.operator, credit.country, credit.projectType, credit.registry]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesType = type === "all" || credit.projectType === type;
      const matchesBand = band === "all" || analysis.band === band;
      return matchesQuery && matchesType && matchesBand;
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sort) {
        case "risk-asc":
          return a.analysis.riskScore - b.analysis.riskScore;
        case "risk-desc":
          return b.analysis.riskScore - a.analysis.riskScore;
        case "price-asc":
          return a.credit.quotedPrice - b.credit.quotedPrice;
        case "price-desc":
          return b.credit.quotedPrice - a.credit.quotedPrice;
        case "premium":
          return b.analysis.premiumVsMedianPct - a.analysis.premiumVsMedianPct;
      }
    });
    return sorted;
  }, [rows, query, type, band, sort]);

  const hasFilters = query !== "" || type !== "all" || band !== "all";
  const reset = () => {
    setQuery("");
    setType("all");
    setBand("all");
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <SectionHeading
          kicker="CATALOG · CURATED LISTINGS"
          title="Browse and search carbon credits"
          description="Every listing is pre-scored by the deterministic engine: risk score, fair-value range, and a rule-based verdict you can open up and inspect."
          action={<StatusTag label={`${rows.length} LISTINGS`} tone="neutral" />}
        />

        {/* controls */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, operator, country, type…"
                aria-label="Search the catalog"
                className="h-11 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-[var(--block-lime)]"
              />
            </div>
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4">
              <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort catalog"
                className="h-11 bg-transparent text-sm outline-none"
              >
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key} className="bg-card">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mono-label mr-1 text-muted-foreground">Type</span>
            {TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`mono-label rounded-full border px-3 py-1.5 transition-colors ${
                  type === t
                    ? "border-transparent bg-[var(--block-lime)] text-black"
                    : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                {t === "all" ? "ALL" : t}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono-label mr-1 text-muted-foreground">Risk band</span>
            {BANDS.map((b) => (
              <button
                key={b}
                onClick={() => setBand(b)}
                className={`mono-label rounded-full border px-3 py-1.5 transition-colors ${
                  band === b
                    ? "border-transparent bg-[var(--block-lime)] text-black"
                    : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                {b}
              </button>
            ))}
            {hasFilters && (
              <button
                onClick={reset}
                className="mono-label ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-muted-foreground hover:border-[var(--block-coral)] hover:text-[var(--block-coral)]"
              >
                <X className="size-3" /> CLEAR
              </button>
            )}
          </div>
        </div>

        <p className="mono-label mb-4 text-muted-foreground">
          {filtered.length} OF {rows.length} RECORDS
        </p>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="font-bold tracking-tight">No credits match that search.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Try a broader term, or clear the active filters to see all listings.
            </p>
            <button
              onClick={reset}
              className="mt-5 rounded-full bg-[var(--block-lime)] px-4 py-2 text-sm font-semibold text-black"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(({ credit, analysis }, i) => (
              <motion.div
                key={credit.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.3) }}
              >
                <Link
                  to={`/credits/${credit.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-1 hover:border-[var(--block-lime)]/60 hover:shadow-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="mono-label text-muted-foreground">
                        {credit.projectType} · {credit.vintage}
                      </p>
                      <h3 className="mt-1.5 font-bold leading-snug tracking-tight group-hover:text-[var(--block-lime)]">
                        {credit.name}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {credit.operator} · {credit.country}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-xl border border-[var(--block-lime)]/30 bg-[var(--block-lime)]/10 px-2.5 py-1.5 text-center">
                      <p className="font-mono text-2xl font-bold leading-none">
                        {analysis.riskScore}
                      </p>
                      <p className="mono-label mt-1 text-muted-foreground">RISK</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <BandChip band={analysis.band} />
                    <RecChip
                      rec={analysis.recommendation}
                      className="text-sm! px-2! py-1! tracking-widest!"
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t-2 border-border pt-4 text-sm">
                    <div>
                      <p className="mono-label text-muted-foreground">Quoted</p>
                      <p className="mt-1 font-mono text-base">
                        ${credit.quotedPrice.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="mono-label text-muted-foreground">Fair range</p>
                      <p className="mt-1 font-mono text-base text-[var(--block-cyan)]">
                        ${analysis.fairValue.low.toFixed(2)}–
                        {analysis.fairValue.high.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <p className="mono-label mt-3 text-muted-foreground group-hover:text-[var(--block-lime)]">
                    OPEN ANALYSIS →
                  </p>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
