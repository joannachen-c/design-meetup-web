"use client";

import { MemberIdCard } from "@/components/portal/MemberIdCard";
import { Primary } from "@/components/Primary";
import { BingoBoard, MiniBoard } from "./BingoBoard";
import {
  PRIZES,
  SEASON,
  SQUARES,
  completedLines,
  memberSinceLabel,
  squaresToBingo,
  type Card,
  type Member,
} from "./data";
import { SlackHashIcon } from "./ui";

const gutter = "w-full px-[clamp(20px,6vw,96px)] pt-[clamp(32px,5vw,64px)] pb-40";
const heading =
  "m-0 text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em] text-balance";

export function progressLabel(card: Card) {
  const approved = Object.values(card).filter((f) => f.status === "approved").length;
  const pending = Object.values(card).filter((f) => f.status === "pending").length;
  const bingos = completedLines(card).length;
  const away = squaresToBingo(card);
  const status =
    bingos > 0
      ? bingos === 1
        ? "Bingo!"
        : `${bingos} bingos`
      : approved === 0
        ? "Four in a row wins"
        : `${away} away from bingo`;
  return { approved, pending, bingos, status };
}

/** Round "bingo" stamp, shown on member cards for the season. */
export function BingoStamp({ size = 76, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Coffee Chat Bingo winner, ${SEASON.name}`}
      className={`grid shrink-0 -rotate-12 place-items-center rounded-full bg-accent-primary text-center text-ink shadow-[0_6px_16px_rgb(18_24_38/0.16)] ring-[3px] ring-white ${className}`}
      style={{ width: size, height: size }}
    >
      <span className="grid gap-0.5 leading-none">
        <span style={{ fontSize: size * 0.24 }} aria-hidden>
          ☕
        </span>
        <span className="font-bold tracking-[0.04em] uppercase" style={{ fontSize: size * 0.14 }}>
          Bingo
        </span>
        <span className="tracking-[0.02em]" style={{ fontSize: size * 0.11 }}>
          {SEASON.name}
        </span>
      </span>
    </span>
  );
}

export function HomeTab({
  viewer,
  card,
  stamped,
  onOpenBingo,
}: {
  viewer: Member;
  card: Card;
  stamped: boolean;
  onOpenBingo: () => void;
}) {
  const progress = progressLabel(card);
  const first = viewer.name.split(" ")[0];
  return (
    <main className={gutter}>
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 lg:mb-16 lg:flex-nowrap lg:items-start lg:gap-10">
        <div className="min-w-0 flex-1">
          <h1 className={`${heading} max-w-[14ch]`}>
            Welcome back,
            <br />
            {first}.
          </h1>
        </div>
        <div className="relative w-full shrink-0 lg:w-[540px]">
          <MemberIdCard
            displayName={viewer.name}
            location={viewer.city}
            school={viewer.school}
            year={viewer.year}
            company={viewer.company}
            position={viewer.position}
            website={viewer.website ?? null}
            memberSince={memberSinceLabel(viewer.joined)}
            cohort={viewer.cohort}
          />
          {stamped ? (
            <BingoStamp className="pointer-events-none absolute -top-5 -right-3 z-10 sm:-right-5" />
          ) : null}
        </div>
      </div>

      {/* New: the bingo teaser sits above the existing Slack + membership blocks. */}
      <section
        aria-labelledby="bingo-teaser-title"
        className="mb-12 flex flex-wrap items-center justify-between gap-6 rounded-[20px] bg-gray-100 p-6 sm:p-8 lg:mb-16"
      >
        <div className="flex min-w-0 items-center gap-6">
          <MiniBoard card={card} />
          <div className="min-w-0">
            <p className="m-0 text-sm text-muted">
              {SEASON.name} · ends Mar 31
            </p>
            <h2 id="bingo-teaser-title" className="m-0 mt-1 text-2xl font-bold leading-tight tracking-[-0.04em]">
              Coffee Chat Bingo
            </h2>
            <p className="m-0 mt-1 text-base text-muted">
              {progress.approved} of {SQUARES.length} squares · {progress.status}
            </p>
          </div>
        </div>
        <Primary onClick={onOpenBingo}>Open your card</Primary>
      </section>

      <ExistingBlock label="Join the Slack (existing)" />
      <h2 className="m-0 mt-12 mb-6 text-xl font-bold tracking-[-0.04em]">Membership</h2>
      <ExistingBlock label="Membership plans + billing (existing)" tall />
    </main>
  );
}

function ExistingBlock({ label, tall = false }: { label: string; tall?: boolean }) {
  return (
    <div
      className={`grid place-items-center rounded-[20px] border border-dashed border-gray-300 ${tall ? "h-48" : "h-28"}`}
    >
      <p className="m-0 text-sm text-subtle">{label}</p>
    </div>
  );
}

export function BingoTab({
  viewer,
  card,
  celebrate,
  onSquare,
  onRules,
  onBrowse,
}: {
  viewer: Member;
  card: Card;
  celebrate: boolean;
  onSquare: (squareId: string) => void;
  onRules: () => void;
  onBrowse: () => void;
}) {
  const progress = progressLabel(card);
  const fresh = progress.approved === 0 && progress.pending === 0;

  return (
    <main className={gutter}>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,600px)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
        <div className="min-w-0">
          <p className="m-0 text-base text-muted">
            {SEASON.name} · {SEASON.range}
          </p>
          <h1 className={`${heading} mt-2`}>Coffee Chat Bingo</h1>
          <p className="m-0 mt-4 max-w-[46ch] text-pretty text-base leading-[1.6] text-ink">
            {fresh
              ? "Fill a square by having a first coffee chat with a member who fits it. Four in a row wins."
              : "Tap an open square to log a chat. It's crossed off once they approve."}
          </p>

          <div className="mt-8 mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1.5 text-sm font-bold ${progress.bingos ? "bg-accent-primary text-ink" : "bg-ink text-white"}`}
            >
              {progress.status}
            </span>
            <span className="text-sm text-muted">
              {progress.approved} of {SQUARES.length} squares
              {progress.pending ? ` · ${progress.pending} waiting on approval` : ""}
            </span>
          </div>

          <BingoBoard card={card} onSquare={onSquare} celebrate={celebrate} />

          <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm text-muted" aria-label="Legend">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-[3px] bg-white ring-1 ring-black/10" /> Approved
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-[3px] border border-dashed border-gray-400" /> Waiting on them
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-[3px] bg-accent-primary" /> Bingo line
            </li>
          </ul>
        </div>

        <aside className="grid min-w-0 content-start gap-4 lg:pt-[118px]" aria-label="About bingo">
          <div className="rounded-[20px] bg-gray-100 p-6">
            <h2 className="m-0 mb-4 text-xl font-bold tracking-[-0.04em]">How it works</h2>
            <ol className="m-0 grid list-none gap-4 p-0">
              {[
                ["Find someone", "Ask in #coffee-chat-bingo or browse members who fit a square."],
                ["Have a first chat", "In person or on video, with someone you've never talked to."],
                ["Log it", "Add the date and a photo. They approve, and the square is yours."],
              ].map(([title, body], index) => (
                <li key={title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                  <span className="grid size-7 place-items-center rounded-full bg-white text-sm font-bold">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-base font-bold">{title}</span>
                    <span className="block text-base leading-[1.5] text-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2">
              <Primary variant="ink" className="gap-2" onClick={() => undefined}>
                <SlackHashIcon />
                coffee-chat-bingo
              </Primary>
              <Primary variant="secondary" onClick={onBrowse}>
                Browse members
              </Primary>
            </div>
          </div>

          <div className="rounded-[20px] bg-gray-100 p-6">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="m-0 text-xl font-bold tracking-[-0.04em]">Prizes</h2>
              <button
                type="button"
                onClick={onRules}
                className="cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Full rules
              </button>
            </div>
            <dl className="m-0 grid gap-4">
              {PRIZES.map((prize) => (
                <div key={prize.when}>
                  <dt className="text-base font-bold">{prize.when}</dt>
                  <dd className="m-0 text-base leading-[1.5] text-muted">{prize.what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </main>
  );
}
