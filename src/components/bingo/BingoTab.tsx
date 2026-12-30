"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Primary } from "@/components/Primary";
import {
  BINGO_CHANNEL,
  BINGO_SEASON,
  cellsFromEntries,
  shortDate,
  squareById,
  type BingoCardEntry,
  type BingoCelebration,
  type BingoPerson,
  type SeasonPhase,
} from "@/lib/bingo";
import { BingoBoard } from "./BingoBoard";
import { BINGO_CHANNEL_URL, HowToSheet, LogChatSheet, PrizesSheet } from "./BingoSheets";
import { GiftIcon, PersonAvatar, QuestionIcon, Sheet, SlackHashIcon } from "./ui";

const heading =
  "m-0 text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em] text-balance";

/** Round "bingo" stamp, shown on member cards for the season. */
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

type Overlay =
  | { kind: "log"; squareId: string }
  | { kind: "square"; entry: BingoCardEntry }
  | { kind: "howto" }
  | { kind: "prizes" }
  | null;

export function BingoTab({
  viewerId,
  entries,
  members,
  today,
  phase,
  celebration,
}: {
  viewerId: string;
  entries: BingoCardEntry[];
  members: BingoPerson[];
  /** YYYY-MM-DD in the season's time zone, from the server. */
  today: string;
  phase: SeasonPhase;
  celebration: BingoCelebration | null;
}) {
  const router = useRouter();
  const cells = useMemo(() => cellsFromEntries(entries), [entries]);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [celebrating, setCelebrating] = useState(Boolean(celebration));
  const close = useCallback(() => setOverlay(null), []);

  useEffect(() => setCelebrating(Boolean(celebration)), [celebration]);

  const closeCelebration = useCallback(() => {
    setCelebrating(false);
    void fetch("/api/portal/bingo/celebrated", { method: "POST" }).catch(() => undefined);
  }, []);

  function onSquare(squareId: string) {
    const entry = cells[squareId];
    if (entry) setOverlay({ kind: "square", entry });
    else if (phase === "open") setOverlay({ kind: "log", squareId });
  }

  return (
    <main className="w-full px-[clamp(20px,6vw,96px)] pt-[clamp(32px,5vw,64px)] pb-40">
      <div className="mx-auto w-full max-w-[880px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-5 sm:mb-10">
          <div className="min-w-0">
            <p className="m-0 text-base text-muted">{BINGO_SEASON.range}</p>
            <h1 className={`${heading} mt-2`}>Coffee Chat Bingo</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Primary variant="secondary" className="gap-2" onClick={() => setOverlay({ kind: "howto" })}>
              <QuestionIcon />
              How it works
            </Primary>
            <Primary variant="secondary" className="gap-2" onClick={() => setOverlay({ kind: "prizes" })}>
              <GiftIcon />
              Prizes
            </Primary>
          </div>
        </div>

        {phase !== "open" ? (
          <p className="m-0 mb-6 rounded-[14px] bg-surface-muted px-4 py-3 text-base text-ink">
            {phase === "before"
              ? `Bingo opens ${shortDate(BINGO_SEASON.startsOn)}. Have a look at the squares in the meantime.`
              : "This season has wrapped. Thanks for every chat."}
          </p>
        ) : null}

        <BingoBoard cells={cells} onSquare={onSquare} celebrate={celebrating} />
      </div>

      {overlay?.kind === "log" ? (
        <LogChatSheet
          squareId={overlay.squareId}
          viewerId={viewerId}
          members={members}
          today={today}
          entries={entries}
          onClose={close}
          onSent={() => router.refresh()}
        />
      ) : null}
      {overlay?.kind === "square" ? <SquareSheet entry={overlay.entry} onClose={close} /> : null}
      {overlay?.kind === "howto" ? <HowToSheet onClose={close} /> : null}
      {overlay?.kind === "prizes" ? <PrizesSheet onClose={close} /> : null}
      {celebrating && celebration ? <Celebration celebration={celebration} onClose={closeCelebration} /> : null}
    </main>
  );
}

/** Tapping a filled square: who, when, and whether it's still waiting on them. */
function SquareSheet({ entry, onClose }: { entry: BingoCardEntry; onClose: () => void }) {
  const square = squareById(entry.squareId);
  return (
    <Sheet open onClose={onClose} title={square?.label ?? "Square"}>
      <div className="flex items-center gap-3">
        <PersonAvatar person={entry.partner} size={44} />
        <p className="m-0 text-base leading-snug">
          Coffee chat with <b>{entry.partner.name}</b> on {shortDate(entry.chattedOn)}.
          <br />
          <span className="text-muted">
            {entry.status === "pending"
              ? `Waiting on ${entry.partner.firstName} to approve it.`
              : "Approved. Nice one."}
          </span>
        </p>
      </div>
    </Sheet>
  );
}

const CONFETTI_COLORS = [
  "var(--color-accent-primary)",
  "var(--color-ink)",
  "var(--color-accent-hover)",
  "#d1d5dc",
  "#ffffff",
];

export function Celebration({ celebration, onClose }: { celebration: BingoCelebration; onClose: () => void }) {
  const reduce = useReducedMotion();
  const people = celebration.partners;
  const fullCard = celebration.kind === "full_card";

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
                  ? `${people.length} new connections this season`
                  : `Four new connections: ${people.map((person) => person.firstName).join(", ")}`}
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
      </motion.div>
    </AnimatePresence>
  );
}
