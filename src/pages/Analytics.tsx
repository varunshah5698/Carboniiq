import { PANEL, SectionHeading, StatusTag, BandChip } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { CREDITS } from "@/data/credits";
import { analyzeCredit } from "@/lib/risk";
import { BarChart3 } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const BAND_FILL: Record<string, string> = {
  LOW: "var(--block-lime)",
  MODERATE: "var(--block-cyan)",
  ELEVATED: "var(--block-amber)",
  HIGH: "var(--block-coral)",
};

const axisTick = {
  fill: "var(--muted-foreground)",
  fontSize: 11,
  fontFamily: "var(--font-mono)",
};
const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  fontSize: 12,
};

const shortName = (name: string) => name.split(" ").slice(0, 2).join(" ");

export default function Analytics() {
  const rows = useMemo(
    () => CREDITS.map((c) => ({ credit: c, a: analyzeCredit(c, CREDITS) })),
    [],
  );

  const bandData = useMemo(() => {
    const bands = ["LOW", "MODERATE", "ELEVATED", "HIGH"] as const;
    return bands.map((band) => ({
      band,
      count: rows.filter((r) => r.a.band === band).length,
    }));
  }, [rows]);

  const priceRows = useMemo(
    () =>
      rows.map((r) => ({
        name: shortName(r.credit.name),
        quoted: r.credit.quotedPrice,
        fair: r.a.fairValue.mid,
      })),
    [rows],
  );

  const indexSeries = useMemo(() => {
    const base = new Date("2026-10-04T00:00:00Z");
    const median = (xs: number[]) => {
      const s = [...xs].sort((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    };
    const raw = Array.from({ length: 12 }, (_, i) =>
      median(CREDITS.map((c) => c.market.priceHistory[i] ?? 0)),
    );
    const first = raw[0] || 1;
    return raw.map((v, i) => {
      const d = new Date(base);
      d.setUTCMonth(base.getUTCMonth() - (11 - i));
      return {
        month: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
        index: Number(((v / first) * 100).toFixed(2)),
      };
    });
  }, []);

  const categoryData = useMemo(() => {
    const keys = rows[0]?.a.categories ?? [];
    return keys.map((cat) => ({
      category: cat.label,
      avg: Number(
        (
          rows.reduce(
            (s, r) =>
              s + (r.a.categories.find((k) => k.key === cat.key)?.score ?? 0),
            0,
          ) / Math.max(1, rows.length)
        ).toFixed(1),
      ),
    }));
  }, [rows]);

  const leaderboard = useMemo(
    () =>
      [...rows].sort(
        (x, y) => y.a.premiumVsMedianPct - x.a.premiumVsMedianPct,
      ),
    [rows],
  );

  const avgRisk =
    rows.reduce((s, r) => s + r.a.riskScore, 0) / Math.max(1, rows.length);
  const stressed = rows.filter(
    (r) => r.a.band === "ELEVATED" || r.a.band === "HIGH",
  ).length;
  const depth = CREDITS.reduce((s, c) => s + c.liquidity.depthT, 0);
  const notional = CREDITS.reduce(
    (s, c) => s + c.liquidity.depthT * c.quotedPrice,
    0,
  );
  const widest = [...rows].sort(
    (x, y) =>
      Math.abs(y.a.premiumVsMedianPct) - Math.abs(x.a.premiumVsMedianPct),
  )[0];

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="border-b-2 border-border pb-5">
          <p className="mono-label text-muted-foreground">MARKET INTELLIGENCE</p>
          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
            <BarChart3 className="size-7 text-[var(--block-lime)]" />
            Analytics
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Cross-market view built from the same deterministic engine that
            scores each credit — distribution, fair-value gaps, the aggregate
            price index and where the catalog disagrees with itself.
          </p>
        </div>

        <div className="mt-8 space-y-10">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Catalog",
                value: String(CREDITS.length),
                note: "credits under coverage",
              },
              {
                label: "Average risk",
                value: avgRisk.toFixed(1),
                note: `${stressed} in elevated/high bands`,
              },
              {
                label: "Listed depth",
                value: `${depth.toLocaleString()} t`,
                note: `${(notional / 1_000_000).toFixed(2)}M USD notional at quote`,
              },
              {
                label: "Widest mispricing",
                value: `${widest ? Math.abs(widest.a.premiumVsMedianPct).toFixed(1) : "0"}%`,
                note: widest ? widest.credit.name : "—",
              },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
                <p className="mono-label text-muted-foreground">{s.label}</p>
                <p className="mt-1.5 font-mono text-2xl font-bold">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className={PANEL + " p-5"}>
              <SectionHeading
                kicker="DISTRIBUTION"
                title="Risk bands across the catalog"
              />
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={bandData} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="band" tick={axisTick} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent)" }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {bandData.map((d) => (
                      <Cell key={d.band} fill={BAND_FILL[d.band]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="mono-label mt-2 text-[10px] text-muted-foreground">
                ENGINE carbonqi-risk-v1.0.0 · HIGH ≥ 70 · ELEVATED ≥ 50 · MODERATE ≥ 30
              </p>
            </section>

            <section className={PANEL + " p-5"}>
              <SectionHeading
                kicker="FAIR VALUE"
                title="Quoted price vs risk-adjusted mid"
              />
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={priceRows}
                  layout="vertical"
                  margin={{ top: 4, right: 12, bottom: 0, left: 8 }}
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent)" }} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)" }} />
                  <Bar dataKey="quoted" name="Quoted" fill="var(--block-cyan)" radius={[0, 6, 6, 0]} />
                  <Bar dataKey="fair" name="Fair mid" fill="var(--block-lime)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <p className="mono-label mt-2 text-[10px] text-muted-foreground">
                USD PER tCO2e · FAIR MID IS RISK-ADJUSTED, NOT A TRADABLE BID
              </p>
            </section>

            <section className={PANEL + " p-5"}>
              <SectionHeading
                kicker="INDEX"
                title="Aggregate price index · 12 months"
              />
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={indexSeries} margin={{ top: 4, right: 12, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={axisTick} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
                  <YAxis
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    domain={["dataMin - 2", "dataMax + 2"]}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="index"
                    name="Index"
                    stroke="var(--block-lime)"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
              <p className="mono-label mt-2 text-[10px] text-muted-foreground">
                MEDIAN CATALOG PRICE, INDEXED TO 100 AT THE FIRST MONTH
              </p>
            </section>

            <section className={PANEL + " p-5"}>
              <SectionHeading
                kicker="CATEGORIES"
                title="Average risk by category"
              />
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={categoryData} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="category" tick={axisTick} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Radar
                    name="Avg risk"
                    dataKey="avg"
                    stroke="var(--block-lime)"
                    fill="var(--block-lime)"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
              <p className="mono-label mt-2 text-[10px] text-muted-foreground">
                0–100, HIGHER = RISKIER · MEAN ACROSS THE CATALOG
              </p>
            </section>
          </div>

          <section>
            <SectionHeading
              kicker="MISPRICING"
              title="Premium vs peer median"
              description="Positive = the seller is asking above what comparable credits trade at. Sorted widest premium first."
              action={<StatusTag label="RE-RUNS ON DATA CHANGE" tone="neutral" />}
            />
            <div className={PANEL + " divide-y divide-border"}>
              {leaderboard.map(({ credit, a }) => {
                const pct = a.premiumVsMedianPct;
                const width = Math.min(100, Math.abs(pct) * 4);
                return (
                  <div
                    key={credit.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[240px_1fr_auto]"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/credits/${credit.id}`}
                        className="truncate text-sm font-semibold underline-offset-4 hover:underline"
                      >
                        {credit.name}
                      </Link>
                      <p className="mono-label mt-0.5 text-[9px] text-muted-foreground">
                        QUOTE ${credit.quotedPrice.toFixed(2)} · PEER MEDIAN $
                        {a.peerMedianPrice.toFixed(2)}
                      </p>
                    </div>
                    <div className="hidden h-2 w-full overflow-hidden rounded-full bg-background sm:block">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${width}%`,
                          background:
                            pct >= 0 ? "var(--block-coral)" : "var(--block-lime)",
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold">
                        {pct >= 0 ? "+" : "−"}
                        {Math.abs(pct).toFixed(1)}%
                      </span>
                      <BandChip band={a.band} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mono-label mt-3 text-[10px] text-muted-foreground">
              DECISION SUPPORT ONLY · NOT ACCREDITED VERIFICATION · NO GUARANTEED RETURNS
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
