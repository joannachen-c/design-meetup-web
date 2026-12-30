"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Primary } from "@/components/Primary";
import {
  BINGO_SEASON,
  BINGO_SQUARES,
  cellsFromEntries,
  linesByDate,
  shortDate,
  squareById,
  type BingoCardEntry,
  type BingoCelebration,
  type BingoPerson,
  type SeasonPhase,
} from "@/lib/bingo";
import { BingoBoard } from "./BingoBoard";
import { BingoWin } from "./BingoWin";
import { SleepyCup } from "./moments";
import { SeasonReceipt } from "./SeasonReceipt";
import { useStamps, whenUncovered } from "./useStamps";
import { HowToSheet, LogChatSheet, PrizesSheet } from "./BingoSheets";
import { GiftIcon, PersonAvatar, QuestionIcon, Sheet } from "./ui";

const heading =
  "m-0 text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em] text-balance";

type Overlay =
  | { kind: "log"; squareId: string }
  | { kind: "square"; entry: BingoCardEntry }
  | { kind: "howto" }
  | { kind: "prizes" }
  | { kind: "receipt" }
  | null;

export function BingoTab({
  viewerId,
  viewerFirst,
  entries,
  members,
  today,
  phase,
  celebration,
  freshLogIds,
}: {
  viewerId: string;
  viewerFirst: string | null;
  entries: BingoCardEntry[];
  members: BingoPerson[];
  /** YYYY-MM-DD in the season's time zone, from the server. */
  today: string;
  phase: SeasonPhase;
  celebration: BingoCelebration | null;
  /** Approvals you haven't seen yet, to stamp. */
  freshLogIds: string[];
}) {
  const router = useRouter();
  const cells = useMemo(() => cellsFromEntries(entries), [entries]);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const { phases, busy } = useStamps(entries, freshLogIds, Boolean(celebration));
  const reduce = useReducedMotion();
  const close = useCallback(() => setOverlay(null), []);

  // "playing" until the stamp hits the card, then "hit": see BingoWin.
  const [win, setWin] = useState<"waiting" | "playing" | "hit" | null>(celebration ? "waiting" : null);
  const winKind = celebration?.kind;
  useEffect(() => setWin(winKind ? "waiting" : null), [winKind]);
  useEffect(() => {
    if (win === "waiting" && !busy) return whenUncovered(() => setWin("playing"), 350);
  }, [win, busy]);

  // The square that finished it: the newest one in the winning line.
  const finisher = useMemo(() => {
    if (!winKind) return null;
    const approved = entries.filter((entry) => entry.status === "approved");
    const line = linesByDate(approved)[0]?.map((index) => BINGO_SQUARES[index].id) ?? [];
    const pool = winKind === "full_card" ? approved : approved.filter((entry) => line.includes(entry.squareId));
    const fresh = pool.filter((entry) => phases[entry.logId]);
    const newest = (fresh.length ? fresh : pool).toSorted((a, b) => a.chattedOn.localeCompare(b.chattedOn)).at(-1);
    return newest?.squareId ?? null;
  }, [entries, phases, winKind]);

  const closeCelebration = useCallback(() => {
    setWin(null);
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
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-surface-muted px-4 py-3 text-base text-ink">
            <p className="m-0">
              {phase === "before"
                ? `Bingo opens ${shortDate(BINGO_SEASON.startsOn)}. Have a look at the squares in the meantime.`
                : "This season has wrapped. Thanks for every chat."}
            </p>
            {phase === "after" && entries.some((entry) => entry.status === "approved") ? (
              <Primary onClick={() => setOverlay({ kind: "receipt" })}>Print my receipt</Primary>
            ) : null}
          </div>
        ) : null}

        <BingoBoard
          cells={cells}
          onSquare={onSquare}
          stamps={phases}
          lineMark={win === "hit" && !reduce ? "draw" : win && win !== "hit" ? "hidden" : "shown"}
          finisher={win ? finisher : null}
        />
      </div>

      {overlay?.kind === "log" ? (
        <LogChatSheet
          squareId={overlay.squareId}
          viewerId={viewerId}
          viewerFirst={viewerFirst}
          members={members}
          today={today}
          entries={entries}
          onClose={close}
          onSent={() => router.refresh()}
        />
      ) : null}
      {overlay?.kind === "square" ? (
        overlay.entry.status === "pending" ? (
          <PendingSheet entry={overlay.entry} onClose={close} />
        ) : (
          <SquareSheet entry={overlay.entry} onClose={close} />
        )
      ) : null}
      {overlay?.kind === "receipt" ? <SeasonReceipt entries={entries} onClose={close} /> : null}
      {overlay?.kind === "howto" ? <HowToSheet onClose={close} /> : null}
      {overlay?.kind === "prizes" ? <PrizesSheet onClose={close} /> : null}
      {(win === "playing" || win === "hit") && celebration && finisher ? (
        <BingoWin
          celebration={celebration}
          squareId={finisher}
          onImpact={() => setWin("hit")}
          onClose={closeCelebration}
        />
      ) : null}
    </main>
  );
}

/** Tapping a pending square. Tap the cup and it answers; it never nudges the other person. */
function PendingSheet({ entry, onClose }: { entry: BingoCardEntry; onClose: () => void }) {
  const first = entry.partner.firstName;
  const square = squareById(entry.squareId);
  const reduce = useReducedMotion();
  const [taps, setTaps] = useState(0);
  const lines = ["Good coffee takes time.", "Shhh, it’s resting.", `${first} has it. Hang tight!`, "Almost there. Probably."];
  return (
    <Sheet
      open
      onClose={onClose}
      title="Still brewing…"
      hero={
        <motion.button
          type="button"
          aria-label="Tap the sleepy cup"
          key={taps}
          initial={false}
          animate={taps && !reduce ? { rotate: [0, -9, 8, -4, 0] } : { rotate: 0 }}
          transition={{ duration: 0.6 }}
          onClick={() => setTaps(taps + 1)}
          className="mx-auto block w-fit cursor-pointer rounded-[20px] border-0 bg-transparent p-0"
        >
          <SleepyCup className="w-32" />
        </motion.button>
      }
    >
      <p className="m-0 mt-1 text-center text-base text-muted" aria-live="polite">
        {taps ? lines[(taps - 1) % lines.length] : `${square?.label}, ${shortDate(entry.chattedOn)}`}
      </p>
      <div className="mt-6 flex items-center gap-3 rounded-[14px] bg-[#fff6dc] p-4">
        <PersonAvatar person={entry.partner} size={40} />
        <p className="m-0 text-base leading-snug">
          <b>Waiting on {first} to approve it.</b>
          <br />
          Remind them to check their online portal.
        </p>
      </div>
    </Sheet>
  );
}

/** Tapping an approved square: who and when. */
function SquareSheet({ entry, onClose }: { entry: BingoCardEntry; onClose: () => void }) {
  const square = squareById(entry.squareId);
  return (
    <Sheet open onClose={onClose} title={square?.label ?? "Square"}>
      <div className="flex items-center gap-3">
        <PersonAvatar person={entry.partner} size={44} />
        <p className="m-0 text-base leading-snug">
          Coffee chat with <b>{entry.partner.name}</b> on {shortDate(entry.chattedOn)}.
          <br />
          <span className="text-muted">Approved. Nice one.</span>
        </p>
      </div>
    </Sheet>
  );
}
