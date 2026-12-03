"use client";

import { motion, useReducedMotion } from "motion/react";
import { SQUARES, completedLines, firstName, memberById, type Card } from "./data";
import { Avatar, CheckIcon, ClockIcon, PlusIcon } from "./ui";

/** Warm amber so "waiting on them" reads as its own state, not a disabled square. */
const PENDING_SQUARE = "border-[1.5px] border-[#f5c451] bg-[#fff6dc] sm:border-2";
const PENDING_PILL = "inline-flex w-fit items-center rounded-full bg-[#ffd66b] font-bold leading-none text-ink";

/**
 * The bingo card. States, from quiet to loud:
 *   open     → dotted outline, invites a tap
 *   pending  → warm amber, "Pending" pill under the name
 *   approved → neon lime, black text, big check
 *   bingo    → black, lime check (the winning line)
 */
export function BingoBoard({
  card,
  onSquare,
  celebrate = false,
}: {
  card: Card;
  onSquare?: (squareId: string) => void;
  celebrate?: boolean;
}) {
  const reduce = useReducedMotion();
  const winning = new Set(completedLines(card).flat());

  return (
    <div className="relative isolate overflow-hidden rounded-[22px] bg-white p-2 shadow-[0_20px_48px_rgb(18_24_38/0.1),inset_0_0_0_1px_rgb(18_24_38/0.07)] sm:rounded-[28px] sm:p-5">
      <img
        src="/design-meetup-stamp.png"
        alt=""
        aria-hidden
        width={420}
        height={420}
        className="pointer-events-none absolute -right-[8%] -bottom-[14%] -z-10 w-[55%] opacity-[0.035]"
      />
      <div role="grid" aria-label="Coffee chat bingo card" className="grid grid-cols-4 gap-1.5 sm:gap-3">
        {SQUARES.map((square, index) => {
          const fill = card[square.id];
          const member = fill ? memberById(fill.memberId) : null;
          const state = !fill ? "open" : fill.status === "pending" ? "pending" : winning.has(index) ? "bingo" : "approved";

          const label =
            state === "open"
              ? `${square.label}, open. Log a chat.`
              : state === "pending"
                ? `${square.label}, pending approval from ${member!.name}`
                : `${square.label}, done with ${member!.name} on ${fill!.date}`;

          return (
            <motion.button
              key={square.id}
              type="button"
              role="gridcell"
              aria-label={label}
              onClick={() => onSquare?.(square.id)}
              initial={false}
              animate={celebrate && state === "bingo" && !reduce ? { scale: [1, 1.07, 1] } : { scale: 1 }}
              transition={{ duration: 0.5, delay: celebrate ? (index % 4) * 0.09 : 0 }}
              className={[
                "relative flex aspect-square min-w-0 flex-col justify-between overflow-hidden rounded-[12px] p-1.5 text-left transition-[background-color,border-color,transform] duration-200 ease-out sm:rounded-[20px] sm:p-4",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                state === "open"
                  ? "cursor-pointer border-[1.5px] border-dashed border-gray-300 sm:border-2 bg-white hover:border-gray-400 hover:bg-surface-muted active:scale-[0.97]"
                  : state === "pending"
                    ? `cursor-default ${PENDING_SQUARE}`
                    : state === "approved"
                      ? "cursor-default border-0 bg-accent-primary"
                      : "cursor-default border-0 bg-ink",
              ].join(" ")}
            >
              <span
                className={[
                  "line-clamp-4 text-[10px] leading-[1.15] font-bold tracking-[-0.01em] [overflow-wrap:anywhere] hyphens-auto sm:line-clamp-3 sm:text-base sm:leading-tight sm:[overflow-wrap:normal]",
                  state === "bingo" ? "text-white" : "text-ink",
                  state === "approved" || state === "bingo" ? "pr-3.5 sm:pr-9" : "",
                ].join(" ")}
              >
                {square.label}
              </span>

              {state === "open" ? (
                <span className="grid size-8 place-items-center self-end rounded-full bg-surface-muted text-muted max-sm:hidden">
                  <PlusIcon />
                </span>
              ) : null}

              {state === "approved" || state === "bingo" ? (
                <span
                  aria-hidden
                  className={[
                    "absolute top-1 right-1 grid size-4 place-items-center rounded-full sm:top-3 sm:right-3 sm:size-8",
                    state === "bingo" ? "bg-accent-primary text-ink" : "bg-ink text-accent-primary",
                  ].join(" ")}
                >
                  <span className="sm:hidden">
                    <CheckIcon size={10} />
                  </span>
                  <span className="max-sm:hidden">
                    <CheckIcon size={18} />
                  </span>
                </span>
              ) : null}

              {member && fill ? (
                <span className="flex min-w-0 items-center gap-2">
                  {/* Phones: avatar for done squares, a small pill for pending ones. */}
                  {state === "pending" ? (
                    <span className={`${PENDING_PILL} px-1.5 py-1 text-[9px] sm:hidden`}>Pending</span>
                  ) : (
                    <Avatar member={member} size={20} className="sm:hidden" />
                  )}
                  <Avatar member={member} size={36} className="ring-2 ring-white/70 max-sm:hidden" />
                  <span className="grid min-w-0 justify-items-start gap-1 max-sm:hidden">
                    <span className={`block max-w-full truncate text-base font-bold leading-tight ${state === "bingo" ? "text-white" : "text-ink"}`}>
                      {firstName(member)}
                    </span>
                    {state === "pending" ? (
                      <span className={`${PENDING_PILL} gap-1 px-2.5 py-1 text-xs`}>
                        <ClockIcon />
                        Pending
                      </span>
                    ) : (
                      <span className={`block text-sm leading-tight ${state === "bingo" ? "text-white/60" : "text-ink/60"}`}>
                        {fill.date}
                      </span>
                    )}
                  </span>
                </span>
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/** Tiny 4×4 used on the Home preview. */
export function MiniBoard({ card }: { card: Card }) {
  const winning = new Set(completedLines(card).flat());
  return (
    <div className="grid w-fit shrink-0 grid-cols-4 gap-1.5" aria-hidden>
      {SQUARES.map((square, index) => {
        const fill = card[square.id];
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
