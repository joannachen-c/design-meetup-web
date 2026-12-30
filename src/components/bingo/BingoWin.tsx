"use client";

// Winning, as one move: a "Bingo!" stamp slams onto the square that finished
// the line, the marker shoots out from under it, then that same stamp lifts off
// and becomes the badge on the window that rises to meet it.

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Primary } from "@/components/Primary";
import { BINGO_CHANNEL, BINGO_SEASON, type BingoCelebration } from "@/lib/bingo";
import { BINGO_CHANNEL_URL } from "./BingoSheets";
import { PersonAvatar, SlackHashIcon } from "./ui";

/** Seconds, from the moment the stamp starts to fall. */
const IMPACT = 0.2;
const LIFT = 0.95;
const FLIGHT = 0.6;
const LAND = LIFT + FLIGHT;

const BADGE = 92;

const CONFETTI_COLORS = [
  "var(--color-accent-primary)",
  "var(--color-ink)",
  "var(--color-accent-hover)",
  "#d1d5dc",
  "#ffffff",
];

/** Round "bingo" stamp, also shown on member cards for the season. */
export function BingoStamp({ size = 76, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Coffee Chat Bingo winner, ${BINGO_SEASON.name}`}
      className={`grid shrink-0 -rotate-12 place-items-center rounded-full bg-accent-primary text-center text-ink shadow-[0_6px_16px_rgb(18_24_38/0.16)] ring-[3px] ring-white ${className}`}
      style={{ width: size, height: size }}
    >
      <span className="grid justify-items-center gap-1 leading-none">
        <span className="font-bold tracking-[-0.02em]" style={{ fontSize: size * 0.22 }}>
          Bingo!
        </span>
        <span className="tracking-[0.02em] uppercase" style={{ fontSize: size * 0.1 }}>
          {BINGO_SEASON.name}
        </span>
      </span>
    </span>
  );
}

/** Where the badge has to start so it sits on the square: offset and scale from its final spot. */
type Start = { x: number; y: number; scale: number };

export function BingoWin({
  celebration,
  squareId,
  onImpact,
  onClose,
}: {
  celebration: BingoCelebration;
  /** The square the stamp lands on. */
  squareId: string;
  onImpact: () => void;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<Start | null>(null);
  const [lifted, setLifted] = useState(false);
  const people = celebration.partners;
  const fullCard = celebration.kind === "full_card";
  const open = reduce || lifted;

  useLayoutEffect(() => {
    if (reduce) return;
    const square = document.querySelector<HTMLElement>(`[data-square="${squareId}"]`);
    if (!square || !frame.current) {
      setLifted(true);
      return;
    }
    const measure = () => {
      const from = square.getBoundingClientRect();
      const to = frame.current!.getBoundingClientRect();
      setStart({
        x: from.left + from.width / 2 - (to.left + to.width / 2),
        // The badge is centered on the window's top edge.
        y: from.top + from.height / 2 - to.top,
        scale: (from.width * 0.72) / BADGE,
      });
    };
    const { top, bottom } = square.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return measure();
    square.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = window.setTimeout(measure, 500);
    return () => window.clearTimeout(timer);
  }, [squareId, reduce]);

  const impact = useRef(onImpact);
  impact.current = onImpact;
  const falling = start !== null;
  useEffect(() => {
    if (reduce) impact.current();
    if (!falling) return;
    const timers = [
      window.setTimeout(() => impact.current(), IMPACT * 1000),
      window.setTimeout(() => setLifted(true), LIFT * 1000),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [falling, reduce]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Thrown up and out from the badge as it lands, then falling away.
  const pieces = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => {
        const angle = Math.PI * (1.08 + (((i * 37) % 100) / 100) * 0.84);
        const force = 130 + ((i * 53) % 230);
        return {
          id: i,
          x: Math.cos(angle) * force * 1.25,
          up: Math.sin(angle) * force,
          rotate: ((i * 97) % 720) - 360,
          duration: 1.5 + ((i * 7) % 9) / 10,
          size: 6 + ((i * 11) % 7),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          round: i % 3 === 0,
        };
      }),
    [],
  );

  const at = (time: number) => time / LAND;

  return (
    <div className={`fixed inset-0 z-40 grid place-items-center overflow-hidden p-4 ${open ? "" : "pointer-events-none"}`}>
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-ink/40"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: open ? 1 : 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />

      {/* Never transformed, so the badge can be measured against it. */}
      <div ref={frame} className="relative w-full max-w-[440px]">
        {!reduce && lifted
          ? pieces.map((p) => (
              <motion.span
                key={p.id}
                aria-hidden
                className="pointer-events-none absolute top-0 left-1/2"
                style={{
                  width: p.size,
                  height: p.round ? p.size : p.size * 0.45,
                  background: p.color,
                  borderRadius: p.round ? 999 : 2,
                }}
                initial={{ x: 0, y: 0, rotate: 0, opacity: 0 }}
                animate={{ x: p.x, y: [0, p.up, p.up + 620], rotate: p.rotate, opacity: [0, 1, 1, 0] }}
                transition={{
                  duration: p.duration,
                  delay: FLIGHT - 0.12,
                  x: { duration: p.duration, delay: FLIGHT - 0.12, ease: [0.1, 0.7, 0.4, 1] },
                  y: { duration: p.duration, delay: FLIGHT - 0.12, times: [0, 0.3, 1], ease: ["easeOut", "easeIn"] },
                  opacity: { duration: p.duration, delay: FLIGHT - 0.12, times: [0, 0.03, 0.75, 1] },
                }}
              />
            ))
          : null}

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bingo-title"
          className="relative rounded-[24px] bg-white px-6 pt-12 pb-6 text-center shadow-[0_24px_64px_rgb(18_24_38/0.24)] sm:px-8"
          style={{ originY: 0 }}
          initial={reduce ? false : { opacity: 0, y: 56, scale: 0.94 }}
          animate={open ? { opacity: 1, y: 0, scale: 1 } : undefined}
          transition={{
            type: "spring",
            duration: 0.55,
            bounce: 0.18,
            delay: reduce ? 0 : 0.2,
            opacity: { duration: 0.22, delay: reduce ? 0 : 0.2 },
          }}
        >
          <h2 id="bingo-title" className="m-0 mt-4 text-[clamp(3rem,10vw,4.5rem)] font-bold leading-none tracking-[-0.06em]">
            {fullCard ? "Full card!" : "Bingo!"}
          </h2>
          <p className="m-0 mt-3 text-base leading-[1.5] text-muted">
            Yay! We just celebrated your coffee chat win in #{BINGO_CHANNEL.name}. Congratulations!
          </p>

          {people.length ? (
            <>
              <div className="mt-6 flex justify-center">
                {people.slice(0, 8).map((person, index) => (
                  <PersonAvatar
                    key={person.id}
                    person={person}
                    size={44}
                    className={`ring-[3px] ring-white ${index ? "-ml-2.5" : ""}`}
                  />
                ))}
              </div>
              <p className="m-0 mt-2 text-sm text-muted">
                {fullCard
                  ? `${people.length} coffee chats this season`
                  : `Four coffee chats: ${people.map((person) => person.firstName).join(", ")}`}
              </p>
            </>
          ) : null}

          <div className="mt-8 grid gap-2">
            <Primary fullWidth className="justify-center! gap-2" href={BINGO_CHANNEL_URL} target="_blank" rel="noreferrer">
              <SlackHashIcon />
              See it in #{BINGO_CHANNEL.name}
            </Primary>
            <Primary fullWidth variant="ghost" className="justify-center!" onClick={onClose}>
              Go back
            </Primary>
          </div>
        </motion.div>

        {/* One stamp for the whole thing: falls, holds while the line is drawn, flies here. */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {reduce || (lifted && !start) ? (
            <BingoStamp size={BADGE} />
          ) : start ? (
            <motion.div
              initial={{ x: start.x, y: start.y, scale: start.scale * 2.1, rotate: 16, opacity: 0 }}
              animate={{
                x: [start.x, start.x, 0],
                y: [start.y, start.y, 0],
                scale: [start.scale * 2.1, start.scale * 0.92, start.scale, start.scale, Math.max(start.scale, 1) * 1.06, 1],
                rotate: [16, 0, 0, -10, 0],
                opacity: [0, 1, 1],
              }}
              transition={{
                duration: LAND,
                // Sideways leads and upward trails, so the flight curves.
                x: { duration: LAND, times: [0, at(LIFT), 1], ease: ["linear", [0.45, 0, 0.2, 1]] },
                y: { duration: LAND, times: [0, at(LIFT), 1], ease: ["linear", [0.6, 0, 0.15, 1]] },
                scale: {
                  duration: LAND,
                  times: [0, at(IMPACT), at(IMPACT + 0.14), at(LIFT), at(LIFT + FLIGHT * 0.45), 1],
                  ease: ["easeIn", "easeOut", "linear", "easeInOut", "easeInOut"],
                },
                rotate: {
                  duration: LAND,
                  times: [0, at(IMPACT), at(LIFT), at(LIFT + FLIGHT * 0.45), 1],
                  ease: ["easeIn", "linear", "easeInOut", "easeInOut"],
                },
                opacity: { duration: LAND, times: [0, at(IMPACT * 0.6), 1] },
              }}
            >
              <BingoStamp size={BADGE} />
            </motion.div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
