"use client";

import { MemberIdCard } from "@/components/portal/MemberIdCard";
import { Primary } from "@/components/Primary";
import { BingoBoard, MiniBoard } from "./BingoBoard";
import { SEASON, SQUARES, isDone, memberSinceLabel, type Card, type Member } from "./data";
import { GiftIcon, QuestionIcon } from "./ui";

const gutter = "w-full px-[clamp(20px,6vw,96px)] pt-[clamp(32px,5vw,64px)] pb-40";
const heading =
  "m-0 text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em] text-balance";

/** Crossed-off squares, free space included. */
export const filledCount = (card: Card) => SQUARES.filter((_, index) => isDone(card, index)).length;

/** Round "bingo" stamp, shown on member cards for the season. */
export function BingoStamp({ size = 76, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Coffee Chat Bingo winner, Jan – Mar 2027"
      className={`grid shrink-0 -rotate-12 place-items-center rounded-full bg-accent-primary text-center text-ink shadow-[0_6px_16px_rgb(18_24_38/0.16)] ring-[3px] ring-white ${className}`}
      style={{ width: size, height: size }}
    >
      <span className="grid justify-items-center gap-1 leading-none">
        <span className="font-bold tracking-[-0.02em]" style={{ fontSize: size * 0.22 }}>
          Bingo!
        </span>
        <span className="tracking-[0.02em] uppercase" style={{ fontSize: size * 0.1 }}>
          Jan–Mar ’27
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

      {/* New: the bingo preview sits above the existing Slack + membership blocks. */}
      <button
        type="button"
        onClick={onOpenBingo}
        aria-labelledby="bingo-preview-title"
        className="group mb-12 flex w-full cursor-pointer flex-wrap items-center justify-between gap-6 rounded-[20px] border-0 bg-gray-100 p-6 text-left transition-colors hover:bg-gray-200/70 sm:p-8 lg:mb-16"
      >
        <span className="flex min-w-0 items-center gap-6">
          <MiniBoard card={card} />
          <span className="min-w-0">
            <span className="block text-sm text-muted">{SEASON.range}</span>
            <span id="bingo-preview-title" className="mt-1 block text-2xl font-bold leading-tight tracking-[-0.04em]">
              Coffee Chat Bingo
            </span>
            <span className="mt-1 block text-base text-muted">
              {filledCount(card)} of {SQUARES.length} squares filled
            </span>
          </span>
        </span>
        <span className="inline-flex min-h-11 items-center rounded-[10px] bg-accent-primary px-4 text-base text-ink transition-colors group-hover:bg-accent-hover">
          Open your card
        </span>
      </button>

      <ExistingBlock label="Join the Slack (existing)" />
      <h2 className="m-0 mt-12 mb-6 text-xl font-bold tracking-[-0.04em]">Membership</h2>
      <ExistingBlock label="Membership plans + billing (existing)" tall />
      <section id="team" className="mt-12 scroll-mt-6">
        <h2 className="m-0 mb-6 text-xl font-bold tracking-[-0.04em]">About Design Meetup</h2>
        <ExistingBlock label="General Design Meetup info + the team (existing)" tall />
      </section>
    </main>
  );
}

function ExistingBlock({ label, tall = false }: { label: string; tall?: boolean }) {
  return (
    <div className={`grid place-items-center rounded-[20px] border border-dashed border-gray-300 ${tall ? "h-48" : "h-28"}`}>
      <p className="m-0 text-sm text-subtle">{label}</p>
    </div>
  );
}

export function BingoTab({
  card,
  celebrate,
  onSquare,
  onHowTo,
  onPrizes,
}: {
  card: Card;
  celebrate: boolean;
  onSquare: (squareId: string) => void;
  onHowTo: () => void;
  onPrizes: () => void;
}) {
  return (
    <main className={gutter}>
      <div className="mx-auto w-full max-w-[880px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-5 sm:mb-10">
          <div className="min-w-0">
            <p className="m-0 text-base text-muted">{SEASON.range}</p>
            <h1 className={`${heading} mt-2`}>Coffee Chat Bingo</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Primary variant="secondary" className="gap-2" onClick={onHowTo}>
              <QuestionIcon />
              How it works
            </Primary>
            <Primary variant="secondary" className="gap-2" onClick={onPrizes}>
              <GiftIcon />
              Prizes
            </Primary>
          </div>
        </div>

        <BingoBoard card={card} onSquare={onSquare} celebrate={celebrate} />
      </div>
    </main>
  );
}
