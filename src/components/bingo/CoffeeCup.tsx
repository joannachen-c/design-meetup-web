import { useId, type ReactNode } from "react";

const CUP = "M10 22h30v14a11 11 0 0 1-11 11h-8a11 11 0 0 1-11-11z";

/** The bingo coffee cup. `level` runs from 0 (empty) to 1 (to the brim). */
export function CoffeeCup({
  level,
  liquid = "fill-accent-primary",
  steam = false,
  asleep = false,
  className = "",
  children,
}: {
  level: number;
  liquid?: string;
  steam?: boolean;
  asleep?: boolean;
  className?: string;
  /** Extra SVG drawn over the cup. */
  children?: ReactNode;
}) {
  const clip = useId();
  // Starts a little above the rounded bottom, so even the first chat shows.
  const top = 44 - level * 18;
  return (
    <svg viewBox="7 6 44 44" fill="none" className={`block shrink-0 text-ink ${className}`} aria-hidden>
      <clipPath id={clip}>
        <path d={CUP} />
      </clipPath>
      <path d={CUP} className="fill-white" />
      {level > 0 ? (
        <path clipPath={`url(#${clip})`} d={`M8 ${top}q4.25-3 8.5 0t8.5 0 8.5 0 8.5 0V50H8z`} className={liquid} />
      ) : null}
      <g stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        <path d={CUP} />
        <path d="M40 26h3a5.5 5.5 0 0 1 0 11h-3" />
        {steam ? <path d="M17 15q-3-3 0-6M25 15q-3-3 0-6M33 15q-3-3 0-6" /> : null}
        {asleep ? <path d="M17 36q2 2 4 0M29 36q2 2 4 0" /> : null}
      </g>
      {children}
    </svg>
  );
}
