"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo } from "react";
import { Primary } from "@/components/Primary";
import {
  SQUARES,
  completedLines,
  firstName,
  memberById,
  type Card,
  type Member,
} from "./data";
import { BingoStamp } from "./Tabs";
import { Avatar, CloseIcon, SlackHashIcon } from "./ui";

/** Mock of the DM the bot sends the other person. */
export function SlackPreview({
  requester,
  onReview,
  onClose,
}: {
  requester: Member;
  onReview: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/30 p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Slack DM preview"
        className="w-full max-w-[520px] overflow-hidden rounded-[16px] bg-white shadow-[0_12px_32px_rgb(18_24_38/0.18)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
          <p className="m-0 flex items-center gap-2 text-sm font-bold text-muted">
            <SlackHashIcon />
            Slack · DM with Pairing Bot
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-surface-muted"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="flex gap-3 px-5 py-5">
          <img src="/design-meetup-logo.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-[8px]" />
          <div className="min-w-0 text-[15px] leading-[1.5] text-ink">
            <p className="m-0">
              <b>Pairing Bot</b>{" "}
              <span className="rounded-[3px] bg-gray-100 px-1 py-px text-[11px] font-bold text-muted">APP</span>{" "}
              <span className="text-xs text-subtle">10:42 AM</span>
            </p>
            <p className="m-0 mt-1">
              ☕ <b>@{requester.name}</b> logged a coffee chat with you for their <b>Different city</b> square
              (Feb 9).
            </p>
            <p className="m-0 mt-2">Was it your first real conversation? Approve it on the portal to cross it off.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onReview}
                className="cursor-pointer rounded-[6px] border border-gray-300 bg-white px-3 py-1.5 text-sm font-bold text-ink hover:bg-surface-muted"
              >
                Review on the portal
              </button>
            </div>
            <p className="m-0 mt-3 text-xs text-subtle">
              If it hasn&apos;t been approved in 3 days, the bot sends one reminder.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const CONFETTI_COLORS = ["#ecf26d", "#121c26", "#e3e95f", "#d1d5dc", "#ffffff"];

export function Celebration({
  card,
  onClose,
  onShare,
}: {
  card: Card;
  onClose: () => void;
  onShare: () => void;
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
            Four new connections in a row.
          </p>

          <div className="mt-5 flex justify-center">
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
            {people.map((person) => firstName(person)).join(", ")}
          </p>

          <ul className="m-0 mt-6 grid list-none gap-2 rounded-[16px] bg-surface-muted p-4 text-left text-base">
            {[
              ["☕", "Bingo stamp added to your member card"],
              ["🎁", "One free month of membership"],
              ["🎟️", "Entry in the grand prize raffle"],
            ].map(([emoji, text]) => (
              <li key={text} className="flex gap-3">
                <span aria-hidden>{emoji}</span>
                {text}
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-2">
            <Primary fullWidth className="justify-center! gap-2" onClick={onShare}>
              <SlackHashIcon />
              Share in #coffee-chat-bingo
            </Primary>
            <Primary fullWidth variant="ghost" className="justify-center!" onClick={onClose}>
              Keep playing
            </Primary>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
