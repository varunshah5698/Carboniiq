import type { CSSProperties } from "react";
import { useMemo } from "react";

type MoteKind = "text" | "dot" | "ring";

interface Mote {
  kind: MoteKind;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  rot: number;
  opacity: number;
}

/**
 * Floating CO2 backdrop.
 *
 * A handful of faint CO2 molecules / particles drifting upward behind the
 * page content. Pure CSS animation (see `co2-rise` in index.css), pointer-
 * events disabled, and disabled entirely under `prefers-reduced-motion`.
 * Positions come from a seeded generator so renders stay stable.
 */
export function Co2Backdrop({ count = 16 }: { count?: number }) {
  const motes = useMemo<Mote[]>(() => {
    // Pure deterministic pseudo-random — stable across renders, no mutable state.
    const rand = (n: number) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: count }, (_, i) => {
      const kind: MoteKind = i % 6 === 3 ? "ring" : i % 3 === 1 ? "dot" : "text";
      return {
        kind,
        left: 3 + rand(i + 1) * 94,
        size: kind === "text" ? 11 + Math.round(rand(i + 2) * 9) : 3 + Math.round(rand(i + 3) * 5),
        duration: 30 + rand(i + 4) * 34,
        delay: rand(i + 5) * 46,
        drift: (rand(i + 6) - 0.5) * 180,
        rot: (rand(i + 7) - 0.5) * 90,
        opacity:
          kind === "text" ? 0.05 + rand(i + 8) * 0.08 : 0.1 + rand(i + 9) * 0.12,
      };
    });
  }, [count]);

  return (
    <div aria-hidden="true" className="co2-layer">
      {motes.map((m, i) => {
        const style = {
          left: `${m.left}%`,
          animationDuration: `${m.duration}s`,
          animationDelay: `-${m.delay}s`,
          "--co2-drift": `${m.drift}px`,
          "--co2-rot": `${m.rot}deg`,
          "--co2-o": m.opacity,
        } as CSSProperties;

        return (
          <span key={i} className="co2-mote" style={style}>
            {m.kind === "text" ? (
              <span
                className="font-mono font-medium tracking-tight text-[var(--block-lime)]"
                style={{ fontSize: m.size }}
              >
                CO₂
              </span>
            ) : m.kind === "dot" ? (
              <span
                className="block rounded-full bg-[var(--block-lime)]"
                style={{ width: m.size, height: m.size }}
              />
            ) : (
              <span
                className="block rounded-full border border-[var(--block-cyan)]"
                style={{ width: m.size, height: m.size }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}
