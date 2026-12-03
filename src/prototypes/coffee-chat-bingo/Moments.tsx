"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo } from "react";
import { Primary } from "@/components/Primary";
import { CHANNEL, SQUARES, completedLines, firstName, memberById, type Card } from "./data";
import { BingoStamp } from "./Tabs";
import { Avatar, SlackHashIcon } from "./ui";

const CONFETTI_COLORS = ["#ecf26d", "#121c26", "#e3e95f", "#d1d5dc", "#ffffff"];

export function Celebration({
  card,
  onClose,
  onOpenChannel,
}: {
  card: Card;
  onClose: () => void;
  onOpenChannel: () => void;
}) {
  const reduce = useReducedMotion();
  const line = completedLines(card)[0] ?? [];
  const people = line
    .map((index) => card[SQUARES[index].id])
    .filter(Boolean)
    .map((fill) => memberById(fill.memberId));

  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        x: (i * 37) % 100,
        drift: ((i * 53) % 40) - 20,
        rotate: ((i * 97) % 720) - 360,
        delay: ((i * 13) % 30) / 100,
        duration: 1.8 + ((i * 7) % 12) / 10,
        size: 6 + ((i * 11) % 8),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      })),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-40 grid place-items-center overflow-hidden bg-ink/40 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduce ? 0 : 0.2 }}
      >
        {reduce
          ? null
          : pieces.map((p) => (
              <motion.span
                key={p.id}
                aria-hidden
                className="pointer-events-none absolute top-0"
                style={{
                  left: `${p.x}%`,
                  width: p.size,
                  height: p.round ? p.size : p.size * 0.45,
                  background: p.color,
                  borderRadius: p.round ? 999 : 2,
                  boxShadow: p.color === "#ffffff" ? "0 0 0 1px rgb(0 0 0 / 0.06)" : undefined,
                }}
                initial={{ y: -40, x: 0, rotate: 0, opacity: 1 }}
                animate={{ y: "105vh", x: p.drift * 4, rotate: p.rotate, opacity: [1, 1, 0.9, 0] }}
                transition={{ duration: p.duration, delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
              />
            ))}

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bingo-title"
          className="relative w-full max-w-[440px] rounded-[24px] bg-white px-6 pt-12 pb-6 text-center shadow-[0_24px_64px_rgb(18_24_38/0.24)] sm:px-8"
          initial={reduce ? false : { scale: 0.9, y: 16, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 24, delay: reduce ? 0 : 0.1 }}
        >
          <motion.span
            className="absolute -top-11 left-1/2 -translate-x-1/2"
            initial={reduce ? false : { scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: reduce ? 0 : 0.35 }}
          >
            <BingoStamp size={92} />
          </motion.span>

          <h2 id="bingo-title" className="m-0 mt-4 text-[clamp(3rem,10vw,4.5rem)] font-bold leading-none tracking-[-0.06em]">
            Bingo!
          </h2>
          <p className="m-0 mt-3 text-base leading-[1.5] text-muted">
            Yay! We just celebrated your coffee chat win in #{CHANNEL}. Congratulations!
          </p>

          <div className="mt-6 flex justify-center">
            {people.map((person, index) => (
              <Avatar
                key={person.id}
                member={person}
                size={44}
                className={`ring-[3px] ring-white ${index ? "-ml-2.5" : ""}`}
              />
            ))}
          </div>
          <p className="m-0 mt-2 text-sm text-muted">
            Four new connections: {people.map((person) => firstName(person)).join(", ")}
          </p>

          <div className="mt-8 grid gap-2">
            <Primary fullWidth className="justify-center! gap-2" onClick={onOpenChannel}>
              <SlackHashIcon />
              See it in #{CHANNEL}
            </Primary>
            <Primary fullWidth variant="ghost" className="justify-center!" onClick={onClose}>
              Go back
            </Primary>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
