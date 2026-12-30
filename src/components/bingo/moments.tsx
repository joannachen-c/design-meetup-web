"use client";

// The small, playful moments of a coffee chat: a sleepy cup while you wait, a
// stamp when it's approved, a clink and an instant photo. All of them hold still
// under "reduce motion".

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { CoffeeCup } from "./CoffeeCup";
import { PersonAvatar, type PersonLike } from "./ui";

const AMBER_LIQUID = "fill-[#ffd66b]";

/** Napping while someone else decides. */
export function SleepyCup({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const z = (delay: number) =>
    reduce
      ? {}
      : {
          animate: { opacity: [0.15, 1, 0.15], y: [2, 0, 2] },
          transition: { duration: 2.6, repeat: Infinity, delay },
        };
  return (
    <CoffeeCup level={0.6} liquid={AMBER_LIQUID} asleep className={className}>
      <g fill="currentColor" fontWeight="700">
        <motion.text x="25" y="18.5" fontSize="9" {...z(0)}>
          z
        </motion.text>
        <motion.text x="32" y="14.5" fontSize="12" {...z(0.5)}>
          z
        </motion.text>
      </g>
    </CoffeeCup>
  );
}

/** Two cups meet in the middle. */
export function Cheers() {
  const reduce = useReducedMotion();
  const timing = { duration: 0.9, delay: 0.25, times: [0, 0.25, 0.5, 0.68, 1], ease: "easeInOut" as const };
  return (
    <div className="relative mx-auto mt-2 flex w-fit" aria-hidden>
      <motion.span
        initial={reduce ? false : { x: -28 }}
        animate={reduce ? { x: 4 } : { x: [-28, -48, 12, -4, 4], rotate: [0, -10, 13, -3, 0] }}
        transition={timing}
      >
        <CoffeeCup level={0.7} className="w-28 -scale-x-100" />
      </motion.span>
      <motion.span
        initial={reduce ? false : { x: 28 }}
        animate={reduce ? { x: -4 } : { x: [28, 48, -12, 4, -4], rotate: [0, 10, -13, 3, 0] }}
        transition={timing}
      >
        <CoffeeCup level={0.7} liquid={AMBER_LIQUID} className="w-28" />
      </motion.span>
      <motion.svg
        viewBox="0 0 90 44"
        className="absolute top-0 left-1/2 -ml-9 w-18 text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        initial={reduce ? false : { opacity: 0, scale: 0.3, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 16, delay: reduce ? 0 : 0.7 }}
      >
        <path d="M45 36V8M28 38 14 18M62 38l14-20" />
      </motion.svg>
    </div>
  );
}

/** The chat's photo slides out of a slot and develops, like an instant camera. */
export function InstantPhoto({
  photoUrl,
  person,
  names,
  date,
  prompt,
}: {
  photoUrl: string | null;
  person: PersonLike;
  names: string;
  date: string;
  prompt: string;
}) {
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const late = (delay: number) => ({
    initial: reduce ? (false as const) : { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.4, delay: reduce ? 0 : delay },
  });
  return (
    <div className="mx-auto w-[264px]">
      <div aria-hidden className="relative z-10 h-2.5 rounded-full bg-ink" />
      <div className="-mt-2 overflow-hidden px-4 pb-4">
        <motion.div
          className="bg-white p-2.5 pb-4 text-left shadow-[0_4px_14px_rgb(18_24_38/0.18)]"
          initial={reduce ? false : { y: "-101%" }}
          animate={{ y: 0, rotate: reduce ? 0 : [0, 0, -2] }}
          transition={{
            y: { duration: 1.1, delay: 0.2, ease: [0.2, 0.7, 0.3, 1] },
            rotate: { duration: 1.6, times: [0, 0.8, 1] },
          }}
        >
          <div className="relative grid h-40 place-items-center overflow-hidden bg-surface-muted">
            {photoUrl && !failed ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL
              <img
                src={photoUrl}
                alt="Your chat photo"
                onError={() => setFailed(true)}
                className="block size-full object-cover"
              />
            ) : (
              <PersonAvatar person={person} size={88} />
            )}
            {reduce ? null : (
              <motion.span
                aria-hidden
                className="absolute inset-0 bg-ink"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 2, delay: 0.9 }}
              />
            )}
          </div>
          <motion.p {...late(2.1)} className="m-0 mt-3 truncate text-center text-lg leading-tight font-bold tracking-[-0.03em]">
            {names}
          </motion.p>
          <motion.p {...late(2.3)} className="m-0 mt-2 text-center">
            <span className="inline-block max-w-full rounded-full bg-accent-primary/40 px-2.5 py-1 text-xs leading-tight font-bold text-ink">
              {prompt}
            </span>
          </motion.p>
          <motion.p {...late(2.5)} className="m-0 mt-2 text-center text-sm text-subtle">
            {date}
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}

/** How long the stamp stays up before it shrinks into the check badge. */
export const STAMP_MS = 1500;

/** Slams down on a square that was just approved, then shrinks into its check badge. */
export function MetStamp({ date }: { date: string }) {
  return (
    <motion.svg
      viewBox="0 0 112 112"
      aria-hidden
      className="pointer-events-none absolute right-[5%] bottom-[5%] z-30 w-[62%] text-ink"
      style={{ originX: 0.85, originY: 0.85 }}
      initial={{ opacity: 0, scale: 2.4, rotate: 10 }}
      animate={{
        opacity: [0, 1, 1, 1, 0],
        scale: [2.4, 0.93, 1, 1, 0.28],
        rotate: [10, -14, -14, -14, 0],
      }}
      transition={{ duration: STAMP_MS / 1000, times: [0, 0.2, 0.27, 0.78, 1], ease: "easeInOut" }}
    >
      <circle cx="56" cy="56" r="52" className="fill-white" stroke="currentColor" strokeWidth="4" />
      <circle cx="56" cy="56" r="43" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4" />
      <g fill="currentColor" textAnchor="middle">
        <text x="56" y="61" fontSize="31" fontWeight="700" letterSpacing="-1">
          Met!
        </text>
        <text x="56" y="79" fontSize="14">
          {date}
        </text>
      </g>
    </motion.svg>
  );
}
