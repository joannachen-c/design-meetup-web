"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  BINGO_SQUARES,
  isFullCard,
  linesByDate,
  oneAway,
  shortDate,
  type BingoCardEntry,
  type BingoCells,
  type BingoPerson,
  type BingoSquare,
} from "@/lib/bingo";
import { MetStamp, SleepyCup } from "./moments";
import { CheckIcon, InfoIcon, PersonAvatar, PlusIcon } from "./ui";
import type { StampPhase } from "./useStamps";

/** Where the marker starts, passes and ends, on a 100×100 card. */
const GAP = 1.5;
const centerOf = (index: number) => {
  const step = (100 + GAP) / 4;
  const middle = (step - GAP) / 2;
  return { x: middle + (index % 4) * step, y: middle + Math.floor(index / 4) * step };
};

/** A slightly wobbly stroke through the middle of all four squares. */
function markerPath(line: number[]) {
  const from = centerOf(line[0]);
  const to = centerOf(line[3]);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const at = (distance: number, off: number) =>
    `${(from.x + along.x * distance - along.y * off).toFixed(2)} ${(from.y + along.y * distance + along.x * off).toFixed(2)}`;
  return `M${at(-8, 0.9)}C${at(length * 0.2, -1.5)} ${at(length * 0.35, 1.5)} ${at(length * 0.55, 0)}S${at(length * 0.9, -1.2)} ${at(length + 8, 0.5)}`;
}

/** Lime around the letters, so the marker never touches the words. */
const KNOCKOUT =
  "[text-shadow:3px_0_var(--color-accent-primary),-3px_0_var(--color-accent-primary),0_3px_var(--color-accent-primary),0_-3px_var(--color-accent-primary),2px_2px_var(--color-accent-primary),-2px_2px_var(--color-accent-primary),2px_-2px_var(--color-accent-primary),-2px_-2px_var(--color-accent-primary)]";

/** How far along the marker the finishing square sits, so the ink runs out from under the stamp. */
function inkFrom(line: number[], finisher: number) {
  const place = line.indexOf(finisher);
  if (place < 0) return 0;
  const from = centerOf(line[0]);
  const to = centerOf(line[3]);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return (8 + (length * place) / 3) / (length + 16);
}

export type LineMark = "hidden" | "draw" | "shown";

/** Warm amber so "waiting on them" reads as its own state, not a disabled square. */
const PENDING_SQUARE =
  "border-[1.5px] border-[#f5c451] bg-[#fff6dc] sm:border-2";
const PENDING_PILL = "items-center rounded-full bg-[#ffd66b] font-bold leading-none text-ink";
const BADGE =
  "grid size-[18px] shrink-0 place-items-center rounded-full bg-ink text-accent-primary sm:size-9";

/**
 * The bingo card. States, from quiet to loud:
 *   open     → dotted outline, invites a tap
 *   pending  → warm amber, a sleeping cup and who it's waiting on
 *   approved → pale lime, big check (bottom right); full lime while it's new
 *   bingo    → full meetup lime with a marker through the winning line
 *
 * One square away from a first bingo, the empty square says "One to go!".
 */
export function BingoBoard({
  cells,
  onSquare,
  stamps = {},
  lineMark = "shown",
  finisher = null,
}: {
  cells: BingoCells;
  onSquare?: (squareId: string) => void;
  /** Squares being stamped, by log id. */
  stamps?: Record<string, StampPhase>;
  lineMark?: LineMark;
  /** During a win, the square the stamp lands on. */
  finisher?: string | null;
}) {
  const reduce = useReducedMotion();
  const approved = Object.values(cells).filter((entry) => entry?.status === "approved") as BingoCardEntry[];
  const ids = approved.map((entry) => entry.squareId);
  const lines = lineMark === "hidden" ? [] : linesByDate(approved);
  const winning = new Set(lines.flat());
  // More than two and the card gets hard to read; a full card needs none.
  const marked = isFullCard(ids) ? [] : lines.slice(0, 2);
  const lastSquare = oneAway(ids);
  const drawing = lineMark === "draw";
  const hit = BINGO_SQUARES.findIndex((square) => square.id === finisher);
  /** Squares between this one and the stamp: the hop ripples outward from it. */
  const ripple = (index: number) =>
    hit < 0 ? 0 : Math.max(Math.abs((index % 4) - (hit % 4)), Math.abs(Math.floor(index / 4) - Math.floor(hit / 4)));

  return (
    <div className="relative isolate rounded-[22px] bg-white p-2 shadow-[0_20px_48px_rgb(18_24_38/0.1),inset_0_0_0_1px_rgb(18_24_38/0.07)] sm:rounded-[28px] sm:p-5">
      {/* Only the watermark is clipped, so popovers (team info) can spill past the card. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <img
          src="/design-meetup-stamp.png"
          alt=""
          width={420}
          height={420}
          className="absolute -right-[8%] -bottom-[14%] w-[55%] opacity-[0.035]"
        />
      </span>
      <div className="relative">
      <div
        role="grid"
        aria-label="Coffee chat bingo card"
        className="grid grid-cols-4 gap-1.5 sm:gap-3"
      >
        {BINGO_SQUARES.map((square, index) => {
          const fill = cells[square.id];
          const member = fill?.partner ?? null;
          const done = fill?.status === "approved";
          const state = done
            ? winning.has(index)
              ? "bingo"
              : "approved"
            : fill
              ? "pending"
              : "open";
          const won = state === "bingo";
          const landing = hit === index && lineMark === "hidden";
          const stamp = landing ? "queued" : fill && done ? stamps[fill.logId] : undefined;
          const lastOne = lastSquare === index && !fill;
          const move = reduce
            ? { scale: 1 }
            : stamp === "stamping"
              ? { scale: [1, 1, 0.95, 1.02, 1], rotate: [0, 0, 1.4, -0.5, 0] }
              : drawing && won
                ? hit === index
                  ? { scale: [1, 0.93, 1] }
                  : { y: [0, -10, 0] }
                : lastOne
                  ? { rotate: [0, -2.5, 2, -1, 0] }
                  : { scale: 1, rotate: 0, y: 0 };
          const timing =
            stamp === "stamping"
              ? { duration: 0.65, times: [0, 0.42, 0.55, 0.8, 1] }
              : drawing
                ? { duration: 0.34, delay: ripple(index) * 0.08 }
                : lastOne
                  ? { duration: 0.7, delay: 1.2, repeat: Infinity, repeatDelay: 4 }
                  : { duration: 0.2 };

          const label =
            state === "open"
              ? `${square.label}, open. Log a chat.`
              : state === "pending"
                ? `${square.label}, pending approval from ${member!.name}`
                : `${square.label}, done with ${member!.name} on ${shortDate(fill!.chattedOn)}`;

          return (
            <div key={square.id} data-square={square.id} className="relative min-w-0">
              {/* Winning squares split in two, so the marker runs over the lime but behind the words. */}
              {won ? (
                <motion.span
                  aria-hidden
                  initial={drawing && !reduce ? { opacity: 0.4 } : false}
                  animate={{ ...move, opacity: 1 }}
                  transition={{ ...timing, opacity: { duration: 0.2, delay: ripple(index) * 0.08 } }}
                  className="absolute inset-0 rounded-[12px] bg-accent-primary sm:rounded-[20px]"
                />
              ) : null}

              <motion.button
                type="button"
                role="gridcell"
                aria-label={label}
                title={square.detail}
                onClick={() => onSquare?.(square.id)}
                initial={false}
                animate={move}
                transition={timing}
                className={[
                  "relative flex aspect-square w-full min-w-0 flex-col justify-between overflow-hidden rounded-[12px] p-1.5 text-left transition-[background-color,border-color,transform,text-shadow] duration-200 ease-out sm:rounded-[20px] sm:p-4",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  state === "open"
                    ? "cursor-pointer border-[1.5px] border-dashed border-gray-300 bg-white hover:border-gray-400 hover:bg-surface-muted active:scale-[0.97] sm:border-2"
                    : state === "pending"
                      ? `cursor-default ${PENDING_SQUARE}`
                      : won
                        ? `z-20 cursor-default border-0 bg-transparent ${KNOCKOUT}`
                        : stamp === "stamping" || stamp === "stamped"
                          ? `cursor-default border-0 bg-accent-primary ${stamp === "stamping" ? "delay-300" : ""}`
                          : "cursor-default border-0 bg-accent-primary/40",
                ].join(" ")}
              >
                {/* The prompt is the hero of each square. */}
                <span
                  className={[
                    "line-clamp-3 text-[12px] leading-[1.1] font-bold tracking-[-0.02em] [overflow-wrap:anywhere] text-balance",
                    "sm:text-[clamp(1rem,1.9vw,1.375rem)] sm:leading-[1.1] sm:tracking-[-0.035em] sm:[overflow-wrap:normal]",
                    "text-ink",
                    square.info ? "pr-4 sm:pr-9" : "",
                  ].join(" ")}
                >
                  {square.shortLabel ? (
                    <>
                      <span className="sm:hidden">{square.shortLabel}</span>
                      <span className="max-sm:hidden">{square.label}</span>
                    </>
                  ) : (
                    square.label
                  )}
                </span>

                {state === "pending" ? (
                  <PendingFooter member={member!} />
                ) : (
                  /* Footer: who (left) + status (right), so nothing crowds the prompt. */
                  <span className="flex min-w-0 items-end justify-between gap-1.5 sm:gap-2">
                    {member && fill ? (
                      <span className="flex min-w-0 items-center gap-2">
                        <PersonAvatar person={member} size={18} className="sm:hidden" />
                        <PersonAvatar person={member} size={36} className="ring-2 ring-white/70 max-sm:hidden" />
                        <span className="grid min-w-0 justify-items-start gap-1 max-sm:hidden">
                          <span className="block max-w-full truncate text-base font-bold leading-tight text-ink">
                            {member.firstName}
                          </span>
                          <span className="block text-sm leading-tight text-ink/60">{shortDate(fill.chattedOn)}</span>
                        </span>
                      </span>
                    ) : null}

                    {state === "open" ? (
                      <>
                        {lastOne ? (
                          <span className="rounded-full bg-ink px-1.5 py-1 text-[9px] leading-none font-bold whitespace-nowrap text-accent-primary sm:px-2.5 sm:py-1.5 sm:text-xs">
                            One to go!
                          </span>
                        ) : null}
                        <span className="ml-auto grid size-8 shrink-0 place-items-center rounded-full bg-surface-muted text-muted max-sm:hidden">
                          <PlusIcon />
                        </span>
                      </>
                    ) : stamp === "queued" || stamp === "stamping" ? (
                      <span aria-hidden className="size-[18px] shrink-0 sm:size-9" />
                    ) : (
                      <motion.span
                        aria-hidden
                        className={BADGE}
                        initial={stamp === "stamped" && !reduce ? { scale: 0.3 } : false}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 18 }}
                      >
                        <span className="sm:hidden">
                          <CheckIcon size={11} />
                        </span>
                        <span className="max-sm:hidden">
                          <CheckIcon size={20} />
                        </span>
                      </motion.span>
                    )}
                  </span>
                )}
              </motion.button>
              {stamp === "stamping" ? <MetStamp date={shortDate(fill!.chattedOn)} /> : null}
              {square.info ? <SquareInfo square={square} /> : null}
            </div>
          );
        })}
      </div>
      {marked.length ? (
        <svg
          viewBox="0 0 100 100"
          aria-hidden
          fill="none"
          className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible text-ink"
        >
          {marked.map((line) => (
            <motion.path
              key={line.join()}
              d={markerPath(line)}
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinecap="round"
              initial={drawing && !reduce ? { pathLength: 0, pathOffset: inkFrom(line, hit) } : false}
              animate={{ pathLength: 1, pathOffset: 0 }}
              transition={{ duration: 0.5, ease: [0.3, 0, 0.2, 1] }}
            />
          ))}
        </svg>
      ) : null}
      </div>
    </div>
  );
}

/** Says who has to act, so nobody wonders if they missed a step. */
function PendingFooter({ member }: { member: BingoPerson }) {
  return (
    <span className="@container block w-full">
      <span className="hidden gap-3 @min-[155px]:grid">
        <SleepyCup className="mx-auto w-11" />
        <span className={`${PENDING_PILL} flex w-full min-w-0 justify-center gap-1.5 p-1 pr-2 text-[13px]`}>
          <PersonAvatar person={member} size={22} />
          <span className="truncate leading-tight">Waiting on {member.firstName}</span>
        </span>
      </span>
      <span className="flex items-end justify-between @min-[155px]:hidden">
        <span className={`${PENDING_PILL} inline-flex px-1 py-1 text-[9px] tracking-[-0.02em] sm:px-2 sm:text-xs`}>
          Waiting
        </span>
        <SleepyCup className="w-5 sm:w-9" />
      </span>
    </span>
  );
}

/** ⓘ in the corner of a square, opening a small list (e.g. who's on the DM team). */
function SquareInfo({ square }: { square: BingoSquare }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const info = square.info!;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="absolute top-1 right-1 z-30 sm:top-3 sm:right-3">
      <button
        type="button"
        aria-label={`${info.title}: who’s on it`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={[
          "grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-transparent transition-colors sm:size-8",
          "text-muted hover:bg-ink/[0.06] hover:text-ink",
        ].join(" ")}
      >
        <span className="sm:hidden">
          <InfoIcon size={14} />
        </span>
        <span className="max-sm:hidden">
          <InfoIcon size={20} />
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.span
            role="dialog"
            aria-label={info.title}
            className="absolute right-0 bottom-full mb-2 block w-[248px] origin-bottom-right rounded-[14px] bg-white p-4 text-left shadow-[0_12px_32px_rgb(18_24_38/0.16)] ring-1 ring-black/5"
            initial={reduce ? false : { opacity: 0, scale: 0.96, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 4 }}
            transition={{
              duration: reduce ? 0 : 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <span className="block text-sm font-bold text-muted">
              {info.title}
            </span>
            <span className="mt-3 grid gap-2.5">
              {info.items.map((person) => (
                <span key={person.name} className="block leading-tight">
                  <span className="block text-base font-bold text-ink">{person.name}</span>
                  <span className="block text-sm text-muted">{person.role}</span>
                </span>
              ))}
            </span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
