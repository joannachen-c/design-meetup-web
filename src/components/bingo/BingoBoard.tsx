"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  BINGO_SQUARES,
  completedLines,
  shortDate,
  type BingoCardEntry,
  type BingoSquare,
} from "@/lib/bingo";
import { CheckIcon, ClockIcon, InfoIcon, PersonAvatar, PlusIcon } from "./ui";

/** A card keyed by square id; declined logs are left out by the server. */
export type BingoCells = Record<string, BingoCardEntry | undefined>;

export const cellsFromEntries = (entries: BingoCardEntry[]): BingoCells =>
  Object.fromEntries(entries.map((entry) => [entry.squareId, entry]));

const approvedIds = (cells: BingoCells) =>
  Object.values(cells)
    .filter((entry) => entry?.status === "approved")
    .map((entry) => entry!.squareId);

/** Warm amber so "waiting on them" reads as its own state, not a disabled square. */
const PENDING_SQUARE =
  "border-[1.5px] border-[#f5c451] bg-[#fff6dc] sm:border-2";
const PENDING_PILL =
  "inline-flex w-fit items-center rounded-full bg-[#ffd66b] font-bold leading-none text-ink";

/**
 * The bingo card. States, from quiet to loud:
 *   open     → dotted outline, invites a tap
 *   pending  → warm amber, "Pending" pill under the name
 *   approved → neon lime, black text, big check (bottom right)
 *   bingo    → black, lime check (the winning line)
 */
export function BingoBoard({
  cells,
  onSquare,
  celebrate = false,
}: {
  cells: BingoCells;
  onSquare?: (squareId: string) => void;
  celebrate?: boolean;
}) {
  const reduce = useReducedMotion();
  const winning = new Set(completedLines(approvedIds(cells)).flat());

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
          const dark = state === "bingo";

          const label =
            state === "open"
              ? `${square.label}, open. Log a chat.`
              : state === "pending"
                ? `${square.label}, pending approval from ${member!.name}`
                : `${square.label}, done with ${member!.name} on ${shortDate(fill!.chattedOn)}`;

          return (
            <div key={square.id} className="relative min-w-0">
              <motion.button
                type="button"
                role="gridcell"
                aria-label={label}
                title={square.detail}
                onClick={() => onSquare?.(square.id)}
                initial={false}
                animate={
                  celebrate && dark && !reduce
                    ? { scale: [1, 1.07, 1] }
                    : { scale: 1 }
                }
                transition={{
                  duration: 0.5,
                  delay: celebrate ? (index % 4) * 0.09 : 0,
                }}
                className={[
                  "relative flex aspect-square w-full min-w-0 flex-col justify-between overflow-hidden rounded-[12px] p-1.5 text-left transition-[background-color,border-color,transform] duration-200 ease-out sm:rounded-[20px] sm:p-4",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  state === "open"
                    ? "cursor-pointer border-[1.5px] border-dashed border-gray-300 bg-white hover:border-gray-400 hover:bg-surface-muted active:scale-[0.97] sm:border-2"
                    : state === "pending"
                      ? `cursor-default ${PENDING_SQUARE}`
                      : state === "approved"
                        ? "cursor-default border-0 bg-accent-primary"
                        : "cursor-default border-0 bg-ink",
                ].join(" ")}
              >
                {/* The prompt is the hero of each square. */}
                <span
                  className={[
                    "line-clamp-3 text-[12px] leading-[1.1] font-bold tracking-[-0.02em] [overflow-wrap:anywhere] text-balance",
                    "sm:text-[clamp(1rem,1.9vw,1.375rem)] sm:leading-[1.1] sm:tracking-[-0.035em] sm:[overflow-wrap:normal]",
                    dark ? "text-white" : "text-ink",
                    square.info ? "pr-4 sm:pr-9" : "",
                  ].join(" ")}
                >
                  {square.label}
                </span>

                {/* Footer: who (left) + status (right), so nothing crowds the prompt. */}
                <span className="flex min-w-0 items-end justify-between gap-1.5 sm:gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    {member && fill ? (
                      <>
                        {state === "pending" ? (
                          <span
                            className={`${PENDING_PILL} px-1.5 py-1 text-[9px] sm:hidden`}
                          >
                            Pending
                          </span>
                        ) : (
                          <PersonAvatar
                            person={member}
                            size={18}
                            className="sm:hidden"
                          />
                        )}
                        <PersonAvatar
                          person={member}
                          size={36}
                          className="ring-2 ring-white/70 max-sm:hidden"
                        />
                        <span className="grid min-w-0 justify-items-start gap-1 max-sm:hidden">
                          <span
                            className={`block max-w-full truncate text-base font-bold leading-tight ${dark ? "text-white" : "text-ink"}`}
                          >
                            {member.firstName}
                          </span>
                          {state === "pending" ? (
                            <span
                              className={`${PENDING_PILL} gap-1 px-2.5 py-1 text-xs`}
                            >
                              <ClockIcon />
                              Pending
                            </span>
                          ) : (
                            <span
                              className={`block text-sm leading-tight ${dark ? "text-white/60" : "text-ink/60"}`}
                            >
                              {shortDate(fill.chattedOn)}
                            </span>
                          )}
                        </span>
                      </>
                    ) : null}
                  </span>

                  {state === "approved" || state === "bingo" ? (
                    <span
                      aria-hidden
                      className={[
                        "grid size-[18px] shrink-0 place-items-center rounded-full sm:size-9",
                        dark
                          ? "bg-accent-primary text-ink"
                          : "bg-ink text-accent-primary",
                      ].join(" ")}
                    >
                      <span className="sm:hidden">
                        <CheckIcon size={11} />
                      </span>
                      <span className="max-sm:hidden">
                        <CheckIcon size={20} />
                      </span>
                    </span>
                  ) : state === "open" ? (
                    <span className="ml-auto grid size-8 shrink-0 place-items-center rounded-full bg-surface-muted text-muted max-sm:hidden">
                      <PlusIcon />
                    </span>
                  ) : null}
                </span>
              </motion.button>
              {square.info ? <SquareInfo square={square} dark={dark} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** ⓘ in the corner of a square, opening a small list (e.g. who's on the DM team). */
function SquareInfo({ square, dark }: { square: BingoSquare; dark: boolean }) {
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
    <span ref={ref} className="absolute top-1 right-1 z-10 sm:top-3 sm:right-3">
      <button
        type="button"
        aria-label={`${info.title}: who’s on it`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={[
          "grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-transparent transition-colors sm:size-8",
          dark ? "text-white/80 hover:bg-white/15 hover:text-white" : "text-muted hover:bg-ink/[0.06] hover:text-ink",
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

/** Tiny 4×4 used on the Home preview. */
export function MiniBoard({ cells }: { cells: BingoCells }) {
  const winning = new Set(completedLines(approvedIds(cells)).flat());
  return (
    <div className="grid w-fit shrink-0 grid-cols-4 gap-1.5" aria-hidden>
      {BINGO_SQUARES.map((square, index) => {
        const fill = cells[square.id];
        return (
          <span
            key={square.id}
            className={[
              "size-5 rounded-[5px] sm:size-6",
              !fill
                ? "border-[1.5px] border-dashed border-gray-300"
                : fill.status === "pending"
                  ? "bg-[#ffd66b]"
                  : winning.has(index)
                    ? "bg-ink"
                    : "bg-accent-primary",
            ].join(" ")}
          />
        );
      })}
    </div>
  );
}
