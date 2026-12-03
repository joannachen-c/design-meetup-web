"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  SQUARES,
  completedLines,
  firstName,
  memberById,
  type Card,
} from "./data";
import { Avatar, CheckIcon, ClockIcon, PlusIcon } from "./ui";

export function BingoBoard({
  card,
  onSquare,
  celebrate = false,
}: {
  card: Card;
  onSquare?: (squareId: string) => void;
  /** Animate the winning line in. */
  celebrate?: boolean;
}) {
  const reduce = useReducedMotion();
  const winning = new Set(completedLines(card).flat());

  return (
    <div
      role="grid"
      aria-label="Coffee chat bingo card"
      className="grid grid-cols-4 gap-1.5 sm:gap-2.5"
    >
      {SQUARES.map((square, index) => {
        const fill = card[square.id];
        const member = fill ? memberById(fill.memberId) : null;
        const inLine = winning.has(index);
        const state = !fill ? "empty" : fill.status;

        const label = !fill
          ? `${square.label}, empty. Log a chat.`
          : state === "pending"
            ? `${square.label}, waiting on ${member!.name} to approve`
            : `${square.label}, ${member!.name}, ${fill.date}`;

        return (
          <motion.button
            key={square.id}
            type="button"
            role="gridcell"
            aria-label={label}
            onClick={() => onSquare?.(square.id)}
            initial={false}
            animate={
              celebrate && inLine && !reduce
                ? { scale: [1, 1.06, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.5, delay: celebrate ? (index % 4) * 0.08 : 0 }}
            className={[
              "relative flex aspect-square min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-[12px] p-2 text-left transition-[background-color,box-shadow,transform] duration-200 ease-out active:scale-[0.97] sm:rounded-[16px] sm:p-3.5",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              state === "empty"
                ? "border-0 bg-surface-muted hover:bg-gray-200"
                : state === "pending"
                  ? "border border-dashed border-gray-300 bg-white"
                  : inLine
                    ? "border-0 bg-accent-primary"
                    : "border-0 bg-white shadow-[0_1px_2px_rgb(18_24_38/0.06)] ring-1 ring-black/5",
            ].join(" ")}
          >
            <span
              className={[
                "line-clamp-3 text-[11px] leading-[1.15] font-bold tracking-[-0.01em] sm:text-sm sm:leading-tight",
                state === "empty" || inLine ? "text-ink" : "text-muted",
                state === "approved" ? "pr-4 sm:pr-6" : "",
              ].join(" ")}
            >
              {square.label}
            </span>

            {state === "empty" ? (
              <span className="self-end text-subtle max-sm:hidden">
                <PlusIcon />
              </span>
            ) : null}

            {member && fill ? (
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <Avatar
                  member={member}
                  size={24}
                  className={`sm:hidden ${state === "pending" ? "opacity-60" : ""}`}
                />
                <Avatar
                  member={member}
                  size={30}
                  className={`max-sm:hidden ${state === "pending" ? "opacity-60" : ""}`}
                />
                <span className="min-w-0 max-sm:hidden">
                  {state === "pending" ? (
                    <span className="flex items-center gap-1 text-xs leading-tight text-muted">
                      <ClockIcon />
                      <span className="truncate">Waiting on {firstName(member)}</span>
                    </span>
                  ) : (
                    <>
                      <span className="block truncate text-sm font-bold leading-tight text-ink">
                        {firstName(member)}
                      </span>
                      <span className={`block text-xs leading-tight ${inLine ? "text-ink/60" : "text-subtle"}`}>
                        {fill.date}
                      </span>
                    </>
                  )}
                </span>
              </span>
            ) : null}

            {state === "approved" ? (
              <span
                className={[
                  "absolute top-2 right-2 grid size-4 place-items-center rounded-full sm:top-3 sm:right-3 sm:size-5",
                  inLine ? "bg-ink text-accent-primary" : "bg-accent-primary text-ink",
                ].join(" ")}
                aria-hidden
              >
                <CheckIcon size={12} />
              </span>
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}

/** Tiny 4×4 used on the Home teaser. */
export function MiniBoard({ card }: { card: Card }) {
  const winning = new Set(completedLines(card).flat());
  return (
    <div className="grid w-fit grid-cols-4 gap-1" aria-hidden>
      {SQUARES.map((square, index) => {
        const fill = card[square.id];
        return (
          <span
            key={square.id}
            className={[
              "size-4 rounded-[4px] sm:size-5",
              !fill
                ? "bg-gray-200"
                : fill.status === "pending"
                  ? "border border-dashed border-gray-400 bg-white"
                  : winning.has(index)
                    ? "bg-accent-primary ring-1 ring-black/10"
                    : "bg-ink",
            ].join(" ")}
          />
        );
      })}
    </div>
  );
}
