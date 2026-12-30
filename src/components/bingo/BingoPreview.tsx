import Link from "next/link";
import { BINGO_SEASON, BINGO_SQUARES, CORE_TEAM, type BingoCardEntry } from "@/lib/bingo";

const CUP = "M10 22h30v14a11 11 0 0 1-11 11h-8a11 11 0 0 1-11-11z";

/** A coffee cup that fills up as squares do: empty at 0, to the brim at a full card. */
function CoffeeCup({ filled }: { filled: number }) {
  // Starts a little above the rounded bottom, so even the first chat shows.
  const top = 44 - (filled / BINGO_SQUARES.length) * 18;
  return (
    <svg viewBox="7 6 44 44" fill="none" className="size-12 shrink-0 text-ink" aria-hidden>
      <clipPath id="bingo-cup">
        <path d={CUP} />
      </clipPath>
      <path d={CUP} className="fill-white" />
      {filled > 0 ? (
        <path
          clipPath="url(#bingo-cup)"
          d={`M8 ${top}q4.25-3 8.5 0t8.5 0 8.5 0 8.5 0V50H8z`}
          className="fill-accent-primary"
        />
      ) : null}
      <g stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        <path d={CUP} />
        <path d="M40 26h3a5.5 5.5 0 0 1 0 11h-3" />
        <path d="M17 15q-3-3 0-6M25 15q-3-3 0-6M33 15q-3-3 0-6" />
      </g>
    </svg>
  );
}

/** Portal Home card that opens the Bingo tab. Sits under the Slack card, so it stays the quieter of the two. */
export function BingoPreview({ entries }: { entries: BingoCardEntry[] }) {
  const filled = entries.filter((entry) => entry.status === "approved").length;
  return (
    <Link
      href="/portal/bingo"
      aria-labelledby="bingo-preview-title"
      className="group flex w-full flex-col items-start gap-6 rounded-[20px] bg-gray-100 p-6 text-left text-ink no-underline sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex min-w-0 items-center gap-4">
        <CoffeeCup filled={filled} />
        <span className="min-w-0">
          <span id="bingo-preview-title" className="block text-base font-bold">
            Coffee Chat Bingo
          </span>
          <span className="mt-1 block text-base text-subtle">
            {filled} of {BINGO_SQUARES.length} squares filled, {BINGO_SEASON.range}
          </span>
        </span>
      </span>
      <span className="inline-flex min-h-11 shrink-0 items-center self-end rounded-[10px] bg-white px-5 text-base text-ink ring-1 ring-gray-300 transition-colors ring-inset group-hover:bg-gray-200 sm:self-auto">
        Open your card
      </span>
    </Link>
  );
}

/** "On the DM team" links here, so members can see who counts. */
export function TeamSection() {
  return (
    <section id="team" aria-labelledby="team-title" className="mt-16 scroll-mt-6">
      <h2 id="team-title" className="m-0 mb-2 text-xl font-bold tracking-[-0.04em]">
        About Design Meetup
      </h2>
      <p className="m-0 mb-6 max-w-[60ch] text-base leading-[1.6] text-muted">
        Design Meetup is run by a small volunteer team. Say hi to any of us in Slack.
      </p>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {CORE_TEAM.map((person) => (
          <li key={person.name} className="rounded-[16px] bg-gray-100 px-5 py-4">
            <span className="block text-base font-bold">{person.name}</span>
            <span className="block text-sm text-muted">{person.role}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
