import Link from "next/link";
import { BINGO_SEASON, BINGO_SQUARES, CORE_TEAM, type BingoCardEntry } from "@/lib/bingo";
import { MiniBoard, cellsFromEntries } from "./BingoBoard";

/** Portal Home card that opens the Bingo tab. */
export function BingoPreview({ entries }: { entries: BingoCardEntry[] }) {
  const filled = entries.filter((entry) => entry.status === "approved").length;
  return (
    <Link
      href="/portal/bingo"
      aria-labelledby="bingo-preview-title"
      className="group mb-12 flex w-full flex-wrap items-center justify-between gap-6 rounded-[20px] bg-gray-100 p-6 text-left text-ink no-underline transition-colors hover:bg-gray-200/70 sm:p-8 lg:mb-16"
    >
      <span className="flex min-w-0 items-center gap-6">
        <MiniBoard cells={cellsFromEntries(entries)} />
        <span className="min-w-0">
          <span className="block text-sm text-muted">{BINGO_SEASON.range}</span>
          <span id="bingo-preview-title" className="mt-1 block text-2xl font-bold leading-tight tracking-[-0.04em]">
            Coffee Chat Bingo
          </span>
          <span className="mt-1 block text-base text-muted">
            {filled} of {BINGO_SQUARES.length} squares filled
          </span>
        </span>
      </span>
      <span className="inline-flex min-h-11 items-center rounded-[10px] bg-accent-primary px-4 text-base text-ink transition-colors group-hover:bg-accent-hover">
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
