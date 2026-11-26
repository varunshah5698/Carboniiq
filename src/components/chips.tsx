import type { Recommendation, RiskBand, EvidenceKind } from "@/data/credits";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const BAND_TONE: Record<RiskBand, string> = {
  LOW: "border-[var(--block-lime)]/40 bg-[var(--block-lime)]/15 text-[var(--block-lime)]",
  MODERATE:
    "border-[var(--block-cyan)]/40 bg-[var(--block-cyan)]/15 text-[var(--block-cyan)]",
  ELEVATED:
    "border-[var(--block-amber)]/40 bg-[var(--block-amber)]/15 text-[var(--block-amber)]",
  HIGH: "border-[var(--block-coral)]/40 bg-[var(--block-coral)]/15 text-[var(--block-coral)]",
};

export const BAND_TEXT: Record<RiskBand, string> = {
  LOW: "text-[var(--block-lime)]",
  MODERATE: "text-[var(--block-cyan)]",
  ELEVATED: "text-[var(--block-amber)]",
  HIGH: "text-[var(--block-coral)]",
};

export function BandChip({
  band,
  className,
}: {
  band: RiskBand;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "mono-label inline-flex items-center rounded-full border px-3 py-1 font-semibold",
        BAND_TONE[band],
        className,
      )}
    >
      {band} RISK
    </span>
  );
}

const REC_STYLE: Record<Recommendation, string> = {
  BUY: "bg-[var(--block-lime)] text-black",
  HOLD: "bg-[var(--block-cyan)] text-white",
  NEGOTIATE: "bg-[var(--block-amber)] text-black",
  AVOID: "bg-[var(--block-coral)] text-white",
};

export function RecChip({
  rec,
  className,
}: {
  rec: Recommendation;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold tracking-wide",
        REC_STYLE[rec],
        className,
      )}
      title="Rule-based decision support output — conditional on evidence and assumptions"
    >
      {rec}
    </span>
  );
}

const KIND_STYLE: Record<EvidenceKind, string> = {
  record: "border-[var(--block-lime)]/40 text-[var(--block-lime)]",
  "model estimate": "border-[var(--block-cyan)]/40 text-[var(--block-cyan)]",
  assumption: "border-[var(--block-amber)]/40 text-[var(--block-amber)]",
  inference: "border-[var(--block-bone)]/40 text-[var(--block-bone)]",
};

const KIND_LABEL: Record<EvidenceKind, string> = {
  record: "RECORD",
  "model estimate": "MODEL ESTIMATE",
  assumption: "ASSUMPTION",
  inference: "INFERENCE",
};

export function KindChip({
  kind,
  className,
}: {
  kind: EvidenceKind;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "mono-label inline-flex items-center rounded-full border px-2 py-0.5 font-semibold",
        KIND_STYLE[kind] ?? "border-border text-muted-foreground",
        className,
      )}
    >
      {KIND_LABEL[kind] ?? kind}
    </span>
  );
}

/** Tinted status pill used for order / review states. */
export function StatusTag({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: "positive" | "warn" | "negative" | "neutral";
  className?: string;
}) {
  const tones = {
    positive:
      "border-[var(--block-lime)]/40 bg-[var(--block-lime)]/15 text-[var(--block-lime)]",
    warn: "border-[var(--block-amber)]/40 bg-[var(--block-amber)]/15 text-[var(--block-amber)]",
    negative:
      "border-[var(--block-coral)]/40 bg-[var(--block-coral)]/15 text-[var(--block-coral)]",
    neutral: "border-border bg-secondary text-secondary-foreground",
  } as const;
  return (
    <span
      className={cn(
        "mono-label inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold uppercase",
        tones[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}

/** Mono micro-label above a section title. */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="mono-label text-muted-foreground">{children}</p>;
}

export function SectionHeading({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
      <div className="space-y-1.5">
        {kicker ? <Kicker>{kicker}</Kicker> : null}
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {description ? (
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** Standard panel surface — rounded card, quiet border. */
export const PANEL = "rounded-2xl border border-border bg-card";
export const PANEL_EMPHASIS = "rounded-2xl border border-border bg-card hard-lime";
