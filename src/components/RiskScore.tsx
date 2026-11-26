import type { RiskBand } from "@/data/credits";
import { cn } from "@/lib/utils";
import { BandChip } from "@/components/chips";

const FILL: Record<RiskBand, string> = {
  LOW: "bg-[var(--block-lime)]",
  MODERATE: "bg-[var(--block-cyan)]",
  ELEVATED: "bg-[var(--block-amber)]",
  HIGH: "bg-[var(--block-coral)]",
};

/**
 * Headline risk score — the first thing the detail screen shows.
 * Pure display of a deterministic engine output (0–100, higher = riskier).
 */
export function RiskScore({
  score,
  band,
  confidence,
  className,
}: {
  score: number;
  band: RiskBand;
  confidence: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mono-label text-muted-foreground">
            Risk score · 0–100 · higher = riskier
          </p>
          <div className="mt-2 flex items-end gap-3">
            <span className="font-mono text-6xl font-bold leading-none tracking-tight sm:text-7xl">
              {score}
            </span>
            <span className="mb-1.5 font-mono text-sm text-muted-foreground">/100</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <BandChip band={band} />
          <p className="mono-label text-muted-foreground">
            Evidence confidence: <span className="text-foreground">{confidence}</span>
          </p>
        </div>
      </div>

      <div
        className="mt-5 h-4 w-full overflow-hidden rounded-full border border-border bg-background"
        role="meter"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Risk score ${score} out of 100, ${band} band`}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-500", FILL[band])}
          style={{ width: `${Math.max(2, Math.min(100, score))}%` }}
        />
      </div>

      <div className="mt-2 flex justify-between font-mono text-[10px] tracking-widest text-muted-foreground">
        <span>0 LOW</span>
        <span>30 MOD</span>
        <span>50 ELEV</span>
        <span>70+ HIGH</span>
      </div>
    </div>
  );
}
