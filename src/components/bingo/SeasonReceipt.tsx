"use client";

import { motion, useReducedMotion } from "motion/react";
import { BINGO_SEASON, completedLines, shortDate, squareById, type BingoCardEntry } from "@/lib/bingo";
import { Sheet } from "./ui";

const TEETH = 22;
/** Torn along the bottom edge. */
const TORN_EDGE = `polygon(0 0, 100% 0, ${Array.from(
  { length: TEETH + 1 },
  (_, i) => `${100 - (i * 100) / TEETH}% ${i % 2 ? "100%" : "calc(100% - 7px)"}`,
).join(", ")})`;

const BARS = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 3];

/** The season as a coffee shop receipt, to screenshot and share. */
export function SeasonReceipt({ entries, onClose }: { entries: BingoCardEntry[]; onClose: () => void }) {
  const reduce = useReducedMotion();
  const chats = entries
    .filter((entry) => entry.status === "approved")
    .sort((a, b) => a.chattedOn.localeCompare(b.chattedOn));
  const bingos = completedLines(chats.map((entry) => entry.squareId)).length;
  const total = (label: string, value: number) => (
    <p className="m-0 flex justify-between text-[15px] font-bold">
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );

  return (
    <Sheet open onClose={onClose} title="Your season">
      <div className="rounded-[16px] bg-accent-primary px-4 pt-5 pb-7 sm:px-8">
        <div aria-hidden className="h-3 rounded-full bg-ink" />
        <div className="-mt-1.5 overflow-hidden px-3">
          <motion.div
            className="bg-white px-5 pt-7 pb-8 font-mono text-[13px] leading-snug text-ink"
            style={{ clipPath: TORN_EDGE }}
            initial={reduce ? false : { y: "-100%" }}
            animate={{ y: 0 }}
            // Moves in small jerks, like a receipt printer.
            transition={{ duration: 2, delay: 0.3, ease: (t: number) => Math.ceil(t * 24) / 24 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small static logo */}
            <img src="/design-meetup-logo.png" alt="Design Meetup" width={56} height={56} className="mx-auto block" />
            <p className="m-0 mt-3 text-center text-[15px] font-bold">Coffee Chat Bingo</p>
            <p className="m-0 text-center">{BINGO_SEASON.name}</p>

            <ul className="m-0 mt-4 grid list-none gap-2 border-0 border-y border-dashed border-ink p-0 py-3">
              {chats.map((entry) => {
                const square = squareById(entry.squareId);
                return (
                  <li key={entry.logId} className="flex justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-bold">{entry.partner.name}</span>
                      <span className="block text-muted">{square?.shortLabel ?? square?.label}</span>
                    </span>
                    <span className="shrink-0">{shortDate(entry.chattedOn)}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 grid gap-1">
              {total(chats.length === 1 ? "Coffee chat" : "Coffee chats", chats.length)}
              {bingos ? total(bingos === 1 ? "Bingo" : "Bingos", bingos) : null}
            </div>

            <div aria-hidden className="mt-5 flex h-9 justify-center gap-[2px]">
              {BARS.map((width, index) => (
                <span key={index} className="bg-ink" style={{ width }} />
              ))}
            </div>
            <p className="m-0 mt-3 text-center">Thanks for every chat!</p>
          </motion.div>
        </div>
      </div>
      <p className="m-0 mt-4 text-center text-sm text-muted">Screenshot it to share.</p>
    </Sheet>
  );
}
