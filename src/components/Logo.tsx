import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * CarbonQi brand mark — "the sprouting Q":
 * an open ring with a tail (Q monogram) and a leaf growing from the gap
 * (carbon / growth), on a lime→emerald gradient tile.
 *
 * Used at nav, footer and sidebars; `public/logo.svg` carries the same
 * artwork as the favicon / manifest icon.
 */
export function LogoMark({ className }: { className?: string }) {
  const raw = useId();
  const gradientId = `cq-gradient-${raw.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="CarbonQi"
      className={cn("block shrink-0", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D9FF6B" />
          <stop offset="0.5" stopColor="#C9F24D" />
          <stop offset="1" stopColor="#22C55E" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <g fill="none" stroke="#0B0C0E" strokeWidth="6" strokeLinecap="round">
        <path d="M43.5 23.7A14.5 14.5 0 1 0 43.5 40.3" />
        <path d="M43.5 40.3L51.5 48.3" />
      </g>
      <path
        d="M44 24C44.5 17.2 49 12.6 55.5 12C55 18.8 50.8 23.4 44 24Z"
        fill="#0B0C0E"
      />
    </svg>
  );
}
