import {
  BandChip,
  PANEL,
  RecChip,
  SectionHeading,
  StatusTag,
} from "@/components/chips";
import { RiskScore } from "@/components/RiskScore";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { CREDITS, DEMO_AS_OF, getCredit } from "@/data/credits";
import { analyzeCredit, METHOD_VERSION } from "@/lib/risk";
import { useReducedMotion } from "framer-motion";
import { CheckCircle2, Loader2, Radar, RefreshCw, ScanLine } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

const SCAN_STEPS = [
  "Pull registry record",
  "Integrity & verification checks",
  "Performance vs credited projections",
  "Liquidity & depth profile",
  "Market history · 12 months",
  "Policy & eligibility exposure",
  "Counterparty track record",
  "Risk-adjusted fair value",
  "Peer mispricing test",
  "Decision synthesis",
];

type Scope = "all" | string;
type Phase = "idle" | "scanning" | "done";

export default function Scan() {
  const reduced = useReducedMotion();
  const [scope, setScope] = useState<Scope>("all");
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (phase !== "scanning") return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setStep(i);
      if (i >= SCAN_STEPS.length) {
        window.clearInterval(timer);
        setPhase("done");
      }
    }, 280);
    return () => window.clearInterval(timer);
  }, [phase]);

  const catalog = useMemo(
    () => CREDITS.map((c) => ({ credit: c, a: analyzeCredit(c, CREDITS) })),
    [],
  );

  const single = useMemo(() => {
    if (scope === "all") return null;
    const credit = getCredit(scope);
    return credit ? { credit, a: analyzeCredit(credit, CREDITS) } : null;
  }, [scope]);

  const scannedLabel =
    scope === "all" ? `entire catalog · ${CREDITS.length} credits` : single?.credit.name ?? scope;

  const ranked = useMemo(
    () =>
      [...catalog].sort((x, y) => {
        const gx =
          (x.credit.quotedPrice - x.a.fairValue.mid) / x.credit.quotedPrice;
        const gy =
          (y.credit.quotedPrice - y.a.fairValue.mid) / y.credit.quotedPrice;
        return gx - gy;
      }),
    [catalog],
  );

  const scanning = phase === "scanning";
  const pct = Math.round((step / SCAN_STEPS.length) * 100);

  function start() {
    if (reduced) {
      // Reduced motion: skip the sweep animation, land straight on the report.
      setStep(SCAN_STEPS.length);
      setPhase("done");
      return;
    }
    setStep(0);
    setPhase("scanning");
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="border-b-2 border-border pb-5">
          <p className="mono-label text-muted-foreground">DEEP SCAN</p>
          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
            <Radar className="size-7 text-[var(--block-lime)]" />
            Scan
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Run the full stack — integrity, performance, liquidity, market,
            policy, counterparty, fair value and mispricing — across one credit
            or the entire catalog, in a single pass.
          </p>
        </div>

        {/* scope picker */}
        <section className="mt-8">
          <SectionHeading
            kicker="SCOPE"
            title="Choose what to scan"
            action={
              phase === "done" ? (
                <StatusTag label="SCAN COMPLETE" tone="positive" />
              ) : scanning ? (
                <StatusTag label="SCANNING" tone="warn" />
              ) : (
                <StatusTag label="READY" tone="neutral" />
              )
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setScope("all");
                setPhase("idle");
              }}
              disabled={scanning}
              className={
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 " +
                (scope === "all"
                  ? "border-[var(--block-lime)] bg-[var(--block-lime)] font-semibold text-black"
                  : "border-border bg-card text-muted-foreground hover:text-foreground")
              }
            >
              Whole catalog · {CREDITS.length}
            </button>
            {CREDITS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setScope(c.id);
                  setPhase("idle");
                }}
                disabled={scanning}
                className={
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 " +
                  (scope === c.id
                    ? "border-[var(--block-lime)] bg-[var(--block-lime)] font-semibold text-black"
                    : "border-border bg-card text-muted-foreground hover:text-foreground")
                }
              >
                {c.name.split(" ").slice(0, 2).join(" ")}
              </button>
            ))}
          </div>
        </section>

        {/* scanner */}
        <section className="mt-6">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
            <div className="absolute inset-0 grid-bg opacity-70" />
            {scanning && !reduced ? (
              <div className="scan-beam h-24 bg-gradient-to-b from-transparent via-[var(--block-lime)]/25 to-transparent" />
            ) : null}

            <div className="relative grid gap-6 p-6 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="mono-label text-muted-foreground">TARGET</p>
                <p className="mt-1 text-lg font-bold">{scannedLabel}</p>

                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-sm">
                      {scanning
                        ? SCAN_STEPS[Math.min(step, SCAN_STEPS.length - 1)]
                        : phase === "done"
                          ? "Scan complete"
                          : "Idle — awaiting target"}
                    </p>
                    <span className="font-mono text-sm text-muted-foreground">
                      {phase === "done" ? 100 : pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-border bg-background">
                    <div
                      className="h-full rounded-full bg-[var(--block-lime)] transition-all duration-300"
                      style={{ width: `${phase === "done" ? 100 : pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button
                    onClick={start}
                    disabled={scanning}
                    className="rounded-full bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]/90"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Scanning…
                      </>
                    ) : phase === "done" ? (
                      <>
                        <RefreshCw className="size-4" /> Scan again
                      </>
                    ) : (
                      <>
                        <ScanLine className="size-4" /> Run scan
                      </>
                    )}
                  </Button>
                  <span className="mono-label text-[10px] text-muted-foreground">
                    {scope === "all"
                      ? "10 MODULES × 8 CREDITS"
                      : "10 MODULES · SINGLE CREDIT"}{" "}
                    · METHOD {METHOD_VERSION}
                  </span>
                </div>
              </div>

              <div>
                <p className="mono-label mb-2 text-muted-foreground">MODULE LOG</p>
                <ul className="space-y-1.5">
                  {SCAN_STEPS.map((s, i) => {
                    const done = phase === "done" || i < step;
                    const active = scanning && i === step;
                    return (
                      <li
                        key={s}
                        className={
                          "flex items-center gap-2 font-mono text-xs " +
                          (done
                            ? "text-foreground"
                            : active
                              ? "text-[var(--block-lime)]"
                              : "text-muted-foreground/60")
                        }
                      >
                        {done ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-[var(--block-lime)]" />
                        ) : active ? (
                          <Loader2 className="size-3.5 shrink-0 animate-spin" />
                        ) : (
                          <span className="size-3.5 shrink-0 rounded-full border border-border" />
                        )}
                        <span className="truncate">{s}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* results */}
        {phase === "done" && single ? (
          <section className="mt-10 space-y-6">
            <SectionHeading
              kicker="RESULT"
              title={`Scan report · ${single.credit.name}`}
              action={<StatusTag label="EVIDENCE-LINKED" tone="positive" />}
            />

            <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
              <RiskScore
                score={single.a.riskScore}
                band={single.a.band}
                confidence={single.a.evidence.confidence}
              />
              <div className={PANEL + " p-5"}>
                <p className="mono-label text-muted-foreground">VERDICT</p>
                <div className="mt-3 flex items-center gap-3">
                  <RecChip rec={single.a.recommendation} />
                  <BandChip band={single.a.band} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-sm">
                  <div>
                    <dt className="mono-label text-muted-foreground">QUOTED</dt>
                    <dd className="mt-0.5 font-bold">
                      ${single.credit.quotedPrice.toFixed(2)}/t
                    </dd>
                  </div>
                  <div>
                    <dt className="mono-label text-muted-foreground">FAIR MID</dt>
                    <dd className="mt-0.5 font-bold text-[var(--block-lime)]">
                      ${single.a.fairValue.mid.toFixed(2)}/t
                    </dd>
                  </div>
                  <div>
                    <dt className="mono-label text-muted-foreground">FAIR RANGE</dt>
                    <dd className="mt-0.5">
                      ${single.a.fairValue.low.toFixed(2)} – $
                      {single.a.fairValue.high.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="mono-label text-muted-foreground">PEER PREMIUM</dt>
                    <dd className="mt-0.5">
                      {single.a.premiumVsMedianPct >= 0 ? "+" : "−"}
                      {Math.abs(single.a.premiumVsMedianPct).toFixed(1)}%
                    </dd>
                  </div>
                </dl>
                <p className="mono-label mt-4 text-[10px] text-muted-foreground">
                  NEGOTIATION · OPEN ${single.a.negotiation.open.toFixed(2)} · TARGET $
                  {single.a.negotiation.target.toFixed(2)} · CEILING $
                  {single.a.negotiation.ceiling.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className={PANEL + " p-5"}>
                <p className="mono-label text-muted-foreground">TOP DRIVERS</p>
                <ul className="mt-3 space-y-3">
                  {single.a.drivers.slice(0, 5).map((d) => (
                    <li key={d.label}>
                      <div className="flex items-center justify-between text-xs">
                        <span>{d.label}</span>
                        <span className="font-mono text-muted-foreground">
                          {d.contribution >= 0 ? "+" : "−"}
                          {Math.abs(d.contribution).toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-background">
                        <div
                          className={
                            "h-full rounded-full " +
                            (d.contribution >= 0
                              ? "bg-[var(--block-coral)]"
                              : "bg-[var(--block-lime)]")
                          }
                          style={{
                            width: `${Math.min(100, Math.abs(d.contribution) * 3)}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={PANEL + " p-5"}>
                <p className="mono-label text-muted-foreground">EVIDENCE</p>
                <p className="mt-3 font-mono text-2xl font-bold">
                  {single.a.evidence.total}{" "}
                  <span className="text-sm font-normal text-muted-foreground">items</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Coverage {(single.a.evidence.coverage * 100).toFixed(0)}% ·{" "}
                  {single.a.evidence.freshCount} fresh · confidence{" "}
                  {single.a.evidence.confidence}
                </p>
                <div className="mt-4 space-y-2 text-xs">
                  <p className="mono-label text-muted-foreground">MISSING</p>
                  <ul className="space-y-1 text-muted-foreground">
                    {(single.a.evidence.missing.length
                      ? single.a.evidence.missing
                      : ["none recorded"]
                    ).map((m) => (
                      <li key={m}>— {m}</li>
                    ))}
                  </ul>
                  {single.a.evidence.conflicts.length ? (
                    <>
                      <p className="mono-label pt-2 text-muted-foreground">CONFLICTS</p>
                      <ul className="space-y-1 text-[var(--block-amber)]">
                        {single.a.evidence.conflicts.map((c) => (
                          <li key={c}>— {c}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </div>

              <div className={PANEL + " p-5"}>
                <p className="mono-label text-muted-foreground">STRESS SCENARIOS</p>
                <ul className="mt-3 space-y-3">
                  {single.a.scenarios.map((s) => (
                    <li key={s.id} className="border-b border-border pb-2 last:border-b-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold">{s.name}</span>
                        <span className="font-mono text-[var(--block-coral)]">
                          −{(s.shockPct * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                        {s.assumption}
                      </p>
                      <p className="mono-label mt-1 text-[10px] text-muted-foreground">
                        POST-SHOCK MID ${s.postShockMid.toFixed(2)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={PANEL + " p-5"}>
              <p className="mono-label text-muted-foreground">
                CAVEATS — WHAT THIS SCAN CANNOT TELL YOU
              </p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {single.a.caveats.map((c) => (
                  <li key={c}>— {c}</li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button asChild variant="secondary" className="rounded-full border border-border font-semibold">
                  <Link to={`/credits/${single.credit.id}`}>Open full credit page</Link>
                </Button>
                <span className="mono-label text-[10px] text-muted-foreground">
                  SCANNED {DEMO_AS_OF.slice(0, 10)} · METHOD {METHOD_VERSION}
                </span>
              </div>
            </div>
          </section>
        ) : null}

        {phase === "done" && scope === "all" ? (
          <section className="mt-10">
            <SectionHeading
              kicker="RESULT"
              title={`Catalog scan · ${CREDITS.length} credits`}
              description="Ranked by gap between the quoted price and the risk-adjusted fair mid — cheapest versus fair value first."
              action={<StatusTag label="EVIDENCE-LINKED" tone="positive" />}
            />
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[880px] text-sm">
                <thead>
                  <tr className="mono-label border-b-2 border-border text-muted-foreground">
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Credit</th>
                    <th className="px-4 py-3 text-center">Band</th>
                    <th className="px-4 py-3 text-right">Risk</th>
                    <th className="px-4 py-3 text-right">Quote</th>
                    <th className="px-4 py-3 text-right">Fair mid</th>
                    <th className="px-4 py-3 text-right">Gap vs fair</th>
                    <th className="px-4 py-3 text-center">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map(({ credit, a }, i) => {
                    const gap =
                      ((credit.quotedPrice - a.fairValue.mid) /
                        credit.quotedPrice) *
                      100;
                    return (
                      <tr key={credit.id} className="border-b border-border last:border-b-0">
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {String(i + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/credits/${credit.id}`}
                            className="font-semibold underline-offset-4 hover:underline"
                          >
                            {credit.name}
                          </Link>
                          <p className="mono-label mt-0.5 text-[9px] text-muted-foreground">
                            {credit.country.toUpperCase()} · {credit.projectType.toUpperCase()} · VINTAGE{" "}
                            {credit.vintage}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <BandChip band={a.band} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{a.riskScore}</td>
                        <td className="px-4 py-3 text-right font-mono">
                          ${credit.quotedPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          ${a.fairValue.mid.toFixed(2)}
                        </td>
                        <td
                          className={
                            "px-4 py-3 text-right font-mono font-semibold " +
                            (gap <= 0
                              ? "text-[var(--block-lime)]"
                              : "text-[var(--block-coral)]")
                          }
                        >
                          {gap >= 0 ? "+" : "−"}
                          {Math.abs(gap).toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-center">
                          <RecChip rec={a.recommendation} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mono-label mt-3 text-[10px] text-muted-foreground">
              SCANNED {DEMO_AS_OF.slice(0, 10)} · METHOD {METHOD_VERSION} · DECISION SUPPORT
              ONLY — NOT ACCREDITED VERIFICATION
            </p>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
