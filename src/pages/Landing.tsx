import { AppShell } from "@/components/shell";
import { SectionHeading } from "@/components/chips";
import { CREDITS, getCredit } from "@/data/credits";
import { analyzeCredit } from "@/lib/risk";
import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Gauge,
  GitCompareArrows,
  Radar,
  ShieldAlert,
  Terminal,
  Wallet,
} from "lucide-react";
import { Link } from "react-router";

/* ------------------------------------------------------------------ *
 * Entrance choreography
 *
 * 1. A standalone fullscreen video intro (fixed layer, z-60) plays once
 *    at 2× on the first visit of the session — skipped for reduced-motion
 *    users and on return visits. The site renders untouched underneath.
 * 2. Over the final ~1.15s a black veil fades in; the intro layer is then
 *    removed, revealing the site. Existing hero timeline (ms from mount):
 *      550  CQ mark pops in (spring)
 *      600  eyebrow chips fade up
 *      700  headline words rise one-by-one from masked wrappers
 *      1050 sub-copy / CTAs / disclaimer settle from a slight zoom
 * ------------------------------------------------------------------ */

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** The entrance plays once per browser session — only on first arrival. */
const INTRO_KEY = "carbonqi-entrance-played";

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.45, ease: "easeOut" as const },
};

const heroCredit = getCredit("cq-borneo-peat-23")!;
const hero = analyzeCredit(heroCredit, CREDITS);

const HEADLINE_WORDS = ["Is", "the", "asking", "price"];

const QUESTIONS = [
  {
    q: "What am I actually buying?",
    a: "Evidence and risk profile in one place: verification status, delivery history, liquidity, operator track record — with every claim tagged as a record, model estimate, assumption or inference.",
    accent: "border-[var(--block-cyan)]",
  },
  {
    q: "What is it reasonably worth?",
    a: "A risk-adjusted fair-value range instead of treating the seller's quote as intrinsic value — with the haircut, the uncertainty band and the method shown in plain sight.",
    accent: "border-[var(--block-lime)]",
  },
  {
    q: "What could make me regret this?",
    a: "Five adverse scenarios — policy loss, verification downgrade, liquidity drought, market shock, under-delivery — each with its assumption and dollar impact on fair value.",
    accent: "border-[var(--block-amber)]",
  },
];

const PIPELINE = [
  { n: "01", t: "Select", d: "Pick a credit, project, or portfolio and state the question." },
  { n: "02", t: "Ingest", d: "Pull structured fields from the project record: market, registry, project, policy." },
  { n: "03", t: "Retrieve", d: "Attach evidence records with source, date, excerpt and confidence." },
  { n: "04", t: "Investigate", d: "Category agents score integrity, performance, liquidity, market, policy, counterparty." },
  { n: "05", t: "Reconcile", d: "Missing and conflicting evidence is listed, never silently resolved." },
  { n: "06", t: "Quantify", d: "Deterministic math produces the risk score, fair-value range and scenarios." },
  { n: "07", t: "Decide", d: "A rule layer returns BUY / HOLD / AVOID / NEGOTIATE with rationale and caveats." },
  { n: "08", t: "Monitor", d: "Re-run the analysis when material information changes — status is always stamped." },
];

const CAPABILITIES = [
  { icon: BookOpenCheck, t: "Automated due diligence", d: "Structured evidence per asset with freshness, confidence, missing pieces and contradictions surfaced up front." },
  { icon: ShieldAlert, t: "Risk intelligence", d: "Six weighted risk categories, each with its basis and its limitation — no black-box score." },
  { icon: Gauge, t: "Risk-adjusted fair value", d: "Quote × (1 − modeled haircut), with an uncertainty range that widens as evidence coverage thins." },
  { icon: Radar, t: "Mispricing radar", d: "Premium or discount vs. peer-median pricing for the same project type and vintage window." },
  { icon: GitCompareArrows, t: "Financial stress testing", d: "Five defined adverse scenarios with explicit assumptions and post-shock fair value." },
  { icon: Wallet, t: "Negotiation intelligence", d: "A defensible open, target and walk-away ceiling derived from the fair-value range." },
  { icon: Terminal, t: "Explainable decisions", d: "Every recommendation links to records, model outputs, assumptions and its confidence level." },
  { icon: BarChart3, t: "Continuous monitoring", d: "Timestamped re-runs and a simulated watch feed — labelled as simulated, never as a live alert." },
];

const SAMPLE_ROWS = CREDITS.slice(0, 4).map((c) => ({
  credit: c,
  analysis: analyzeCredit(c, CREDITS),
}));

/** Fullscreen video entrance — plays once at 2×, black-veil exit, then unmounts. */
const INTRO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260922_195107_ed3f055a-3a13-4a71-b743-e10310454246.mp4";

const VEIL_MS = 1150;

function VideoIntro({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const beginClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(() => onDoneRef.current(), VEIL_MS + 50);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prime = () => {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("webkit-playsinline", "");
      video.playbackRate = 2;
      if (video.currentTime > 0.05) video.currentTime = 0;
      return video.play();
    };

    const onPlay = () => {
      video.playbackRate = 2;
    };
    const onTimeUpdate = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      const rate = video.playbackRate || 1;
      const remainingWall = (video.duration - video.currentTime) / rate;
      if (remainingWall <= 1.15) beginClose();
    };
    const onEnded = () => beginClose();
    const onError = () => beginClose();

    video.addEventListener("play", onPlay);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);

    let gestured = false;
    const onGesture = () => {
      if (gestured) return;
      gestured = true;
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      window.removeEventListener("touchstart", onGesture);
      prime().catch(() => {});
    };
    prime().catch(() => {
      window.addEventListener("pointerdown", onGesture);
      window.addEventListener("keydown", onGesture);
      window.addEventListener("touchstart", onGesture);
    });

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      window.removeEventListener("touchstart", onGesture);
    };
  }, [beginClose]);

  return (
    <div
      id="intro"
      className={`intro fixed inset-0 z-[60] bg-black${
        closing ? " closing" : ""
      }`}
    >
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
        src={INTRO_VIDEO_URL}
      />
      <div className="veil" />
      <button
        type="button"
        onClick={beginClose}
        className={`absolute bottom-6 right-6 z-10 inline-flex min-h-11 items-center rounded-full border border-white/40 bg-black/50 px-5 font-mono text-xs uppercase tracking-[0.2em] text-white transition-opacity hover:border-white hover:text-white${
          closing ? " pointer-events-none opacity-0" : ""
        }`}
      >
        Skip
      </button>
    </div>
  );
}

export default function Landing() {
  const prefersReduced = useReducedMotion();
  const [playEntrance] = useState(() => {
    try {
      return sessionStorage.getItem(INTRO_KEY) !== "1";
    } catch {
      /* storage unavailable — play the entrance */
      return true;
    }
  });
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* storage unavailable — entrance replays next visit */
    }
  }, []);

  // Entrance-only: skipped for reduced-motion users and on every return visit
  // within the session — content renders at its final state instead.
  const reduced = (prefersReduced ?? false) || !playEntrance;

  return (
    <AppShell variant="marketing">
      {!reduced && !introDone && (
        <VideoIntro onDone={() => setIntroDone(true)} />
      )}

      {/* ---------------- hero ---------------- */}
      <section className="relative overflow-hidden border-b-2 border-border">
        {/* fullscreen background video — sits behind all existing hero content & animations */}
        <video
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260518_003132_8b7edcb6-c64d-4a52-a9ca-879942e122ad.mp4"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            {/* logo mark — pop-in */}
            <motion.div
              initial={reduced ? false : { scale: 0.2, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 340, damping: 13, delay: 0.55 }}
              className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-[var(--block-lime)] font-mono text-xl font-bold text-black shadow-lg"
            >
              CQ
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.6, ease: "easeOut" }}
              className="mb-5 flex flex-wrap items-center gap-2"
            >
              <span className="mono-label rounded-full border border-border bg-card px-3 py-1">
                FINANCE &amp; COMMERCE
              </span>
              <span className="mono-label rounded-full border border-[var(--block-lime)]/40 bg-[var(--block-lime)]/10 px-3 py-1 text-[var(--block-lime)]">
                RISK-SCORED · FAIR-VALUED
              </span>
            </motion.div>

            {/* headline — staggered word reveal */}
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {HEADLINE_WORDS.map((word, i) => (
                <span key={word} className="mr-3 inline-block overflow-hidden align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={reduced ? false : { y: "115%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 0.55, delay: 0.7 + i * 0.07, ease: EASE_OUT }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
              <span className="inline-block overflow-hidden align-bottom">
                <motion.span
                  className="inline-block bg-[var(--block-lime)] px-2 text-black"
                  initial={reduced ? false : { y: "115%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: 0.55,
                    delay: 0.7 + HEADLINE_WORDS.length * 0.07,
                    ease: EASE_OUT,
                  }}
                >
                  justified?
                </motion.span>
              </span>
            </h1>

            {/* sub-copy — scale-settle */}
            <motion.p
              initial={reduced ? false : { opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.05, ease: EASE_OUT }}
              className="mt-6 max-w-xl origin-left text-base leading-7 text-white/80 sm:text-lg"
            >
              CarbonQi is the financial-intelligence layer for carbon credits.
              It scores the risk behind an asset, estimates a risk-adjusted
              fair-value range, and links every conclusion back to labelled
              evidence — so a quoted price is never mistaken for intrinsic
              value.
            </motion.p>

            {/* CTAs — scale-settle */}
            <motion.div
              initial={reduced ? false : { opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.2, ease: EASE_OUT }}
              className="mt-8 flex origin-left flex-wrap items-center gap-3"
            >
              <motion.div whileHover={{ y: -2 }} whileTap={{ y: 2 }}>
                <Link
                  to="/catalog"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--block-lime)] px-6 py-3 font-semibold text-black hard-sm"
                >
                  Browse the catalog <ArrowRight className="size-4" />
                </Link>
              </motion.div>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 font-semibold transition-colors hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
              >
                Create an account
              </Link>
            </motion.div>

            <motion.p
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 1.35 }}
              className="mono-label mt-6 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]"
            >
              DECISION SUPPORT ONLY · NOT ACCREDITED VERIFICATION · NO GUARANTEED
              RETURNS
            </motion.p>
          </div>

        </div>
      </section>

      {/* ---------------- method strip ---------------- */}
      <section className="border-b-2 border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-3 font-mono text-xs tracking-wider text-muted-foreground">
          <span>6 WEIGHTED RISK CATEGORIES</span>
          <span className="text-[var(--block-lime)]">5 ADVERSE SCENARIOS</span>
          <span>DETERMINISTIC METHOD · carbonqi-risk-v1.0.0</span>
          <span className="text-[var(--block-cyan)]">169 UNIT CHECKS PASSING</span>
        </div>
      </section>

      {/* ---------------- three questions ---------------- */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <SectionHeading
          kicker="THE THREE QUESTIONS BEFORE CAPITAL MOVES"
          title="Price alone does not communicate risk."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {QUESTIONS.map((item, i) => (
            <motion.div
              key={item.q}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.08 }}
              className={`rounded-2xl border ${item.accent} bg-card p-5`}
            >
              <span className="mono-label text-muted-foreground">
                0{i + 1}
              </span>
              <h3 className="mt-2 text-lg font-bold tracking-tight">{item.q}</h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.a}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------------- pipeline ---------------- */}
      <section className="border-y-2 border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <SectionHeading
            kicker="MULTI-STAGE ANALYTICAL WORKFLOW"
            title="One prompt never sees the whole file."
            description="Structured stages keep deterministic math separate from narrative, and keep evidence attached to every conclusion."
          />
          <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE.map((step, i) => (
              <motion.div
                key={step.n}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: (i % 4) * 0.06 }}
                className="bg-background p-5"
              >
                <span className="font-mono text-sm font-bold text-[var(--block-lime)]">
                  {step.n}
                </span>
                <h3 className="mt-1.5 font-bold tracking-tight">{step.t}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- capabilities ---------------- */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <SectionHeading
          kicker="WHAT THE PRODUCT DOES"
          title="Eight capabilities, one decision layer."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((c, i) => (
            <motion.div
              key={c.t}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 4) * 0.05 }}
              className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-[var(--block-lime)]/60"
            >
              <c.icon className="size-5 text-[var(--block-lime)]" />
              <h3 className="mt-3 font-bold tracking-tight">{c.t}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------------- catalog teaser ---------------- */}
      <section className="border-y-2 border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <SectionHeading
            kicker="INSIDE THE CATALOG"
            title="Every asset arrives pre-scored."
            action={
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
              >
                Full catalog <ArrowRight className="size-4" />
              </Link>
            }
          />
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="mono-label border-b-2 border-border text-muted-foreground">
                  <th className="px-4 py-3 text-left">Credit</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-right">Quoted</th>
                  <th className="px-4 py-3 text-right">Fair range</th>
                  <th className="px-4 py-3 text-center">Risk</th>
                  <th className="px-4 py-3 text-center">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_ROWS.map(({ credit, analysis }) => (
                  <tr
                    key={credit.id}
                    className="border-b border-border last:border-b-0 hover:bg-secondary/60"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/credits/${credit.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {credit.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {credit.projectType} · {credit.vintage}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      ${credit.quotedPrice.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[var(--block-cyan)]">
                      ${analysis.fairValue.low.toFixed(2)}–{analysis.fairValue.high.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-bold">
                      {analysis.riskScore}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="mono-label border border-border px-1.5 py-0.5">
                        {analysis.recommendation}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------------- developer panel ---------------- */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <motion.div {...fadeUp}>
            <SectionHeading
              kicker="BUILT FOR TECHNICAL TEAMS"
              title="Every score has a shape you can diff."
              description="Analyses are stamped with the method version, the analysis timestamp, labelled rationale entries and per-category basis and limitation strings — auditable inputs and outputs, not vibes."
            />
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span className="text-[var(--block-lime)]">▪</span> Deterministic calculations kept separate from narrative text
              </li>
              <li className="flex gap-2">
                <span className="text-[var(--block-lime)]">▪</span> Facts, estimates, assumptions and inferences tagged per statement
              </li>
              <li className="flex gap-2">
                <span className="text-[var(--block-lime)]">▪</span> Missing and conflicting evidence listed, never silently resolved
              </li>
            </ul>
          </motion.div>
          <motion.pre
            {...fadeUp}
            className="overflow-x-auto rounded-2xl border border-border bg-card p-5 font-mono text-[11px] leading-5 text-muted-foreground sm:text-xs"
          >
{`{
  "creditId": "cq-borneo-peat-23",
  "method": "carbonqi-risk-v1.0.0",
  "analyzedAt": "${hero.analyzedAt}",
  "riskScore": ${hero.riskScore},
  "band": "${hero.band}",
  "quoted": ${heroCredit.quotedPrice},
  "fairValue": {
    "low": ${hero.fairValue.low},
    "mid": ${hero.fairValue.mid},
    "high": ${hero.fairValue.high},
    "haircutPct": ${hero.fairValue.discountPct}
  },
  "recommendation": "${hero.recommendation}",
  "confidence": "${hero.recommendationConfidence}",
  "provenance": "registry-record"
}`}
          </motion.pre>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="border-t-2 border-border bg-[var(--block-lime)] text-black">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Score your first credit in under a minute.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-black/70">
              Create an account to comment on assets, post your own diligence
              content, book analyst time, and check out — all in one workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/catalog"
              className="rounded-full bg-black px-6 py-3 font-semibold text-[var(--block-lime)] transition-transform hover:-translate-y-0.5"
            >
              Browse the catalog
            </Link>
            <Link
              to="/auth"
              className="rounded-full border border-black bg-transparent px-6 py-3 font-semibold transition-colors hover:bg-black hover:text-[var(--block-lime)]"
            >
              Get started
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
