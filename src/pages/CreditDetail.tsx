import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { KindChip, RecChip, SectionHeading, StatusTag } from "@/components/chips";
import { RiskScore } from "@/components/RiskScore";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { CREDITS, getCredit } from "@/data/credits";
import { analyzeCredit, METHOD_VERSION } from "@/lib/risk";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

const WATCH_MESSAGES = [
  "Re-checked 6 signal sources — no material change (simulated).",
  "Verification-age clock ticked +1 day — still inside current window (simulated).",
  "Peer-median quote sampled from the book — spread unchanged (simulated).",
  "Policy-note freshness window re-evaluated — nothing archived (simulated).",
  "Trade-count counter advanced — liquidity band unchanged (simulated).",
];

export default function CreditDetail() {
  const { creditId } = useParams();
  const credit = getCredit(creditId);
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();

  const comments = useQuery(api.comments.list, creditId ? { creditId } : "skip");
  const postComment = useMutation(api.comments.create);
  const deleteComment = useMutation(api.comments.remove);

  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [watchLog, setWatchLog] = useState<{ t: string; msg: string }[]>([]);

  const analysis = useMemo(
    () => (credit ? analyzeCredit(credit, CREDITS) : null),
    [credit],
  );

  if (!credit || !analysis) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-3xl px-4 py-24 text-center">
          <p className="font-mono text-6xl font-bold">404</p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            That credit is not in the catalog
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The id <span className="font-mono">{creditId}</span> does not match any
            listing.
          </p>
          <Link
            to="/catalog"
            className="mt-6 inline-block rounded-full bg-[var(--block-lime)] px-4 py-2 font-semibold text-black"
          >
            Back to catalog
          </Link>
        </div>
      </AppShell>
    );
  }

  const a = analysis;
  const quoted = credit.quotedPrice;
  const scaleLo = Math.min(quoted, a.fairValue.low) * 0.9;
  const scaleHi = Math.max(quoted, a.fairValue.high) * 1.1;
  const pos = (v: number) => ((v - scaleLo) / (scaleHi - scaleLo)) * 100;

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error("Sign in to post a comment.");
      return;
    }
    setPosting(true);
    try {
      await postComment({ creditId: credit.id, body });
      setBody("");
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not post comment."));
    } finally {
      setPosting(false);
    }
  };

  const runSimulatedRefresh = () => {
    const idx = watchLog.length % WATCH_MESSAGES.length;
    const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setWatchLog((prev) => [{ t, msg: WATCH_MESSAGES[idx] }, ...prev].slice(0, 5));
    toast("Simulated refresh complete", {
      description: "No live feed is connected — this run replays cached signals.",
    });
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <Link
          to="/catalog"
          className="mono-label inline-flex items-center gap-1.5 text-muted-foreground hover:text-[var(--block-lime)]"
        >
          <ArrowLeft className="size-3.5" /> ALL CREDITS
        </Link>

        {/* header */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b-2 border-border pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {credit.name}
              </h1>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {credit.operator} · {credit.country} · {credit.projectType} · vintage{" "}
              {credit.vintage}
            </p>
            <p className="mono-label mt-2 text-muted-foreground">
              {credit.registry} · {credit.registryId} · METHOD {METHOD_VERSION} ·
              ANALYZED {a.analyzedAt.slice(0, 10)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              className="rounded-full bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]/90"
            >
              <Link to={`/checkout/${credit.id}`}>
                <ShoppingCart className="size-4" /> Buy credits
              </Link>
            </Button>
            <Button
              asChild
              variant="secondary"
              className="border border-border font-semibold"
            >
              <Link to="/book">
                <CalendarClock className="size-4" /> Book an analyst
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* ---------------- main column ---------------- */}
          <div className="space-y-10">
            {/* 1 — risk score first */}
            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <RiskScore
                score={a.riskScore}
                band={a.band}
                confidence={a.evidence.confidence}
                className="hard-lime"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {a.drivers.map((d, i) => (
                  <div key={d.label} className="rounded-xl border border-border bg-card p-3">
                    <p className="mono-label text-muted-foreground">
                      DRIVER {i + 1} · +{d.contribution}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{d.label}</p>
                  </div>
                ))}
              </div>
            </motion.section>

            {/* 2 — price vs fair value + verdict */}
            <section>
              <SectionHeading
                kicker="QUOTED VS RISK-ADJUSTED FAIR VALUE"
                title="What is it reasonably worth?"
                action={<RecChip rec={a.recommendation} />}
              />
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border p-3">
                    <p className="mono-label text-muted-foreground">Quoted price</p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      ${quoted.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary p-3">
                    <p className="mono-label text-muted-foreground">Fair value (mid)</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[var(--block-cyan)]">
                      ${a.fairValue.mid.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="mono-label text-muted-foreground">Modeled haircut</p>
                    <p className="mt-1 font-mono text-2xl font-bold">
                      {a.fairValue.discountPct}%
                    </p>
                  </div>
                </div>

                {/* range visualization */}
                <div className="mt-6">
                  <div className="relative h-12 overflow-hidden rounded-xl border border-border bg-background">
                    <div
                      className="absolute top-0 h-full bg-[var(--block-cyan)]/70"
                      style={{
                        left: `${pos(a.fairValue.low)}%`,
                        width: `${Math.max(2, pos(a.fairValue.high) - pos(a.fairValue.low))}%`,
                      }}
                      title="Fair-value range"
                    />
                    <div
                      className="absolute top-0 h-full w-0.5 bg-[var(--block-bone)]"
                      style={{ left: `${pos(quoted)}%` }}
                      title="Quoted price"
                    />
                    <span
                      className="mono-label absolute -top-5 -translate-x-1/2 whitespace-nowrap text-[var(--block-bone)]"
                      style={{ left: `${pos(quoted)}%` }}
                    >
                      QUOTE
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-muted-foreground">
                    <span>${a.fairValue.low.toFixed(2)} LOW</span>
                    <span>${a.fairValue.mid.toFixed(2)} MID</span>
                    <span>${a.fairValue.high.toFixed(2)} HIGH</span>
                  </div>
                </div>

                <p className="mono-label mt-4 text-muted-foreground">
                  CONFIDENCE: {a.recommendationConfidence.toUpperCase()} (EVIDENCE
                  COVERAGE {Math.round(a.evidence.coverage * 100)}%)
                </p>

                <ul className="mt-4 space-y-2.5 border-t-2 border-border pt-4">
                  {a.rationale.map((r, i) => (
                    <li key={i} className="flex flex-wrap items-start gap-2 text-sm">
                      <KindChip kind={r.kind} className="mt-0.5" />
                      <span className="min-w-0 flex-1 leading-6 text-muted-foreground">
                        {r.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 border-t-2 border-border pt-4">
                  <p className="mono-label mb-2 text-muted-foreground">Caveats</p>
                  <ul className="space-y-1 text-xs leading-5 text-muted-foreground">
                    {a.caveats.map((c, i) => (
                      <li key={i}>— {c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* 3 — risk breakdown */}
            <section>
              <SectionHeading
                kicker="RISK INTELLIGENCE"
                title="Six weighted categories"
                description="Each sub-score states the basis it was computed from and the limitation it carries."
              />
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="mono-label border-b-2 border-border text-muted-foreground">
                      <th className="px-4 py-3 text-left">Category</th>
                      <th className="px-4 py-3 text-center">Score</th>
                      <th className="px-4 py-3 text-center">Weight</th>
                      <th className="px-4 py-3 text-left">Basis</th>
                      <th className="px-4 py-3 text-left">Limitation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.categories.map((c) => (
                      <tr
                        key={c.key}
                        className="border-b border-border align-top last:border-b-0"
                      >
                        <td className="px-4 py-3 font-semibold">{c.label}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-mono font-bold">{c.score}</span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-muted-foreground">
                          {(c.weight * 100).toFixed(0)}%
                        </td>
                        <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">
                          {c.basis}
                        </td>
                        <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">
                          {c.limitation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 4 — evidence */}
            <section>
              <SectionHeading
                kicker="EVIDENCE & SOURCES"
                title="What the analysis saw"
                action={<StatusTag label="PROVENANCE" tone="neutral" />}
              />
              <div className="mb-4 flex flex-wrap gap-2">
                {(["record", "model estimate", "assumption", "inference"] as const).map(
                  (k) => (
                    <span
                      key={k}
                      className="mono-label border border-border px-2 py-1 text-muted-foreground"
                    >
                      {k.toUpperCase()}: {a.evidence.byKind[k]}
                    </span>
                  ),
                )}
                <StatusTag
                  label={`CONFIDENCE ${a.evidence.confidence.toUpperCase()}`}
                  tone={
                    a.evidence.confidence === "High"
                      ? "positive"
                      : a.evidence.confidence === "Moderate"
                        ? "warn"
                        : "negative"
                  }
                />
              </div>

              <ul className="space-y-3">
                {credit.evidence.map((e) => (
                  <li key={e.id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <KindChip kind={e.kind} />
                      <span className="text-sm font-semibold">{e.sourceName}</span>
                      <span className="mono-label text-muted-foreground">
                        {e.sourceType} · RETRIEVED {e.retrievedAt}
                      </span>
                      <span className="mono-label ml-auto text-muted-foreground">
                        CONF: {e.confidence}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      “{e.excerpt}”
                    </p>
                  </li>
                ))}
              </ul>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="mono-label mb-2 flex items-center gap-1.5 text-[var(--block-amber)]">
                    <AlertTriangle className="size-3.5" /> MISSING EVIDENCE
                  </p>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    {a.evidence.missing.map((m, i) => (
                      <li key={i}>— {m}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="mono-label mb-2 flex items-center gap-1.5 text-[var(--block-coral)]">
                    <AlertTriangle className="size-3.5" /> CONFLICTS / TENSIONS
                  </p>
                  {a.evidence.conflicts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No conflicts detected in the available evidence.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {a.evidence.conflicts.map((c, i) => (
                        <li key={i}>— {c}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {/* 5 — scenarios */}
            <section>
              <SectionHeading
                kicker="SCENARIO ANALYSIS / STRESS TESTS"
                title="What could make me regret this?"
                description="Each scenario applies a defined adverse shock to the fair-value midpoint. Assumptions are stated; impacts are model estimates, not predictions."
              />
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="mono-label border-b-2 border-border text-muted-foreground">
                      <th className="px-4 py-3 text-left">Scenario</th>
                      <th className="px-4 py-3 text-left">Assumption</th>
                      <th className="px-4 py-3 text-center">Shock</th>
                      <th className="px-4 py-3 text-right">Post-shock fair</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.scenarios.map((s) => (
                      <tr key={s.id} className="border-b border-border align-top last:border-b-0">
                        <td className="px-4 py-3 font-semibold">{s.name}</td>
                        <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">
                          {s.assumption}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="mono-label rounded-full bg-[var(--block-coral)] px-2 py-0.5 text-black">
                            {s.shockPct}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          ${s.postShockMid.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 6 — comparables */}
            <section>
              <SectionHeading
                kicker="MARKET MISPRICING RADAR"
                title="Comparable assets"
                description="Same project type or ±2 vintages from the peer set, ranked by risk score."
              />
              <div className="mb-4 rounded-2xl border border-border bg-card p-4">
                <p className="mono-label text-muted-foreground">This credit vs. peers</p>
                <p className="mt-1.5 font-mono text-lg">
                  {Math.abs(a.premiumVsMedianPct)}%{" "}
                  <span className="text-sm text-muted-foreground">
                    {a.premiumVsMedianPct >= 0 ? "ABOVE" : "BELOW"} peer median of $
                    {a.peerMedianPrice.toFixed(2)} (peer set)
                  </span>
                </p>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="mono-label border-b-2 border-border text-muted-foreground">
                      <th className="px-4 py-3 text-left">Comparable</th>
                      <th className="px-4 py-3 text-center">Vintage</th>
                      <th className="px-4 py-3 text-right">Quoted</th>
                      <th className="px-4 py-3 text-center">Risk</th>
                      <th className="px-4 py-3 text-center">Band</th>
                      <th className="px-4 py-3 text-right">vs. own median</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.comparables.map((row) => (
                      <tr key={row.creditId} className="border-b border-border last:border-b-0 hover:bg-secondary/60">
                        <td className="px-4 py-3">
                          <Link
                            to={`/credits/${row.creditId}`}
                            className="underline-offset-4 hover:underline"
                          >
                            {row.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-center font-mono">{row.vintage}</td>
                        <td className="px-4 py-3 text-right font-mono">
                          ${row.quotedPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-bold">
                          {row.riskScore}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="mono-label">{row.band}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {row.premiumVsMedianPct >= 0 ? "+" : ""}
                          {row.premiumVsMedianPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 7 — monitoring (simulated) */}
            <section>
              <SectionHeading
                kicker="CONTINUOUS RISK MONITORING · SIMULATED"
                title="Watch status"
                action={
                  <Button
                    onClick={runSimulatedRefresh}
                    variant="secondary"
                    className="gap-2 border border-border font-semibold"
                  >
                    <RefreshCw className="size-4" /> Run simulated refresh
                  </Button>
                }
              />
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusTag label="SIMULATED — NO LIVE FEED" tone="warn" />
                  <span className="mono-label text-muted-foreground">
                    LAST ANALYSIS {a.analyzedAt.slice(0, 10)} · {METHOD_VERSION}
                  </span>
                </div>
                {watchLog.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No refreshes run in this session. The button replays cached
                    signals so you can see how reassessment would be logged — nothing
                    here queries an external feed.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-1.5 font-mono text-xs">
                    {watchLog.map((l, i) => (
                      <li key={i} className="text-muted-foreground">
                        <span className="text-[var(--block-lime)]">{l.t}</span> {l.msg}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* 8 — comments */}
            <section>
              <SectionHeading
                kicker="CUSTOMER DISCUSSION"
                title="Questions & comments"
                action={
                  <span className="mono-label inline-flex items-center gap-1.5 text-muted-foreground">
                    <MessageSquare className="size-3.5" />
                    {comments ? comments.length : "—"}
                  </span>
                }
              />
              <form onSubmit={submitComment} className="rounded-2xl border border-border bg-card p-4">
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder={
                    isAuthenticated
                      ? "Ask a diligence question or share context on this asset…"
                      : "Sign in to join the discussion."
                  }
                  disabled={!isAuthenticated || posting}
                  className="w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-[var(--block-lime)] disabled:opacity-60"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="mono-label text-muted-foreground">
                    {body.length}/1000
                  </span>
                  <div className="flex items-center gap-2">
                    {!authLoading && !isAuthenticated && (
                      <Link
                        to={`/auth?returnTo=${encodeURIComponent(`/credits/${credit.id}`)}`}
                        className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
                      >
                        Sign in to comment
                      </Link>
                    )}
                    <Button
                      type="submit"
                      disabled={!isAuthenticated || posting || body.trim().length < 2}
                      className="rounded-full bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]/90"
                    >
                      {posting ? <Loader2 className="size-4 animate-spin" /> : null}
                      Post comment
                    </Button>
                  </div>
                </div>
              </form>

              <div className="mt-4 space-y-3">
                {comments === undefined ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Loading comments…
                  </div>
                ) : comments.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                    No comments yet. Be the first to ask a diligence question.
                  </div>
                ) : (
                  comments.map((c) => (
                    <div key={c._id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{c.authorName}</span>
                        <span className="mono-label text-muted-foreground">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                        {c.body}
                      </p>
                      {(user && (user.role === "admin" || c.authorId === user._id)) && (
                        <button
                          onClick={async () => {
                            try {
                              await deleteComment({ id: c._id });
                              toast.success("Comment removed.");
                            } catch (err) {
                              toast.error(
                                errorMessage(err, "Could not remove."),
                              );
                            }
                          }}
                          className="mono-label mt-2 inline-flex items-center gap-1 text-muted-foreground hover:text-[var(--block-coral)]"
                        >
                          <Trash2 className="size-3" /> REMOVE
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* ---------------- aside ---------------- */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card">
              <div className="border-b border-border px-4 py-2.5">
                <span className="mono-label text-muted-foreground">Negotiation range</span>
              </div>
              <div className="space-y-3 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Open at</span>
                  <span className="font-mono font-bold">${a.negotiation.open.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Target</span>
                  <span className="font-mono font-bold text-[var(--block-lime)]">
                    ${a.negotiation.target.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Ceiling</span>
                  <span className="font-mono font-bold text-[var(--block-amber)]">
                    ${a.negotiation.ceiling.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t-2 border-border pt-3">
                  <span className="text-muted-foreground">Seller quote</span>
                  <span className="font-mono font-bold">${a.negotiation.quoted.toFixed(2)}</span>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Derived from the fair-value range (model output). A quote above
                  the ceiling is unsupported by modeled risk.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4">
              <span className="mono-label text-muted-foreground">Asset summary</span>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="text-right">{credit.projectType}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Vintage</dt>
                  <dd className="font-mono">{credit.vintage}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Registry</dt>
                  <dd className="text-right">{credit.registry}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Liquidity (30d)</dt>
                  <dd className="font-mono">{credit.liquidity.tradesLast30d} trades</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Evidence records</dt>
                  <dd className="font-mono">{a.evidence.total}</dd>
                </div>
              </dl>
              <p className="mt-3 border-t-2 border-border pt-3 text-xs leading-5 text-muted-foreground">
                {credit.summary}
              </p>
            </div>

            <div className={cn("rounded-2xl border border-border bg-card p-4")}>
              <span className="mono-label text-muted-foreground">Ready to act?</span>
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  to={`/checkout/${credit.id}`}
                  className="rounded-full bg-[var(--block-lime)] px-4 py-2.5 text-center font-semibold text-black transition-transform hover:-translate-y-0.5"
                >
                  Buy at ${quoted.toFixed(2)} / t
                </Link>
                <Link
                  to="/book"
                  className="rounded-full border border-border px-4 py-2.5 text-center font-semibold hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
                >
                  Book a 30-min review
                </Link>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Checkout is secured by Stripe. High-impact
                purchases should be reviewed by a human first.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
