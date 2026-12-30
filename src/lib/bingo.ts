// Coffee Chat Bingo: season config, squares and rules. No imports, so tests can
// load it directly and the client and server share one source of truth.

export const BINGO_SEASON = {
  id: "2027-winter",
  name: "Winter ’27",
  startsOn: "2027-01-04",
  endsOn: "2027-03-31",
  range: "Jan 4 – Mar 31, 2027",
  /** Dates ("is the season open?", "was this chat in the future?") are judged in Pacific time. */
  timeZone: "America/Los_Angeles",
} as const;

export const BINGO_CHANNEL = { name: "coffee-chat-bingo", id: "C0CP289GEN6" } as const;

export type TeamMember = { name: string; role: string };

export const CORE_TEAM: TeamMember[] = [
  { name: "Ilyssa Yan", role: "Co-founder" },
  { name: "Brandon Lee", role: "Co-founder" },
  { name: "Joanna Chen", role: "Events & Partnerships" },
  { name: "Michelle Liu", role: "Events & Partnerships" },
  { name: "Yufei Wang", role: "Graphics" },
  { name: "Matthew Hope", role: "Graphics" },
  { name: "Emily Shen", role: "Head of Community" },
];

export type BingoSquare = {
  id: string;
  label: string;
  /** Phones only, where the full label won't fit in three lines. */
  shortLabel?: string;
  /** Shown when logging a chat, so people know what counts. */
  detail: string;
  /** Optional link under the detail (the team section on portal Home). */
  link?: { label: string; href: string };
  /** Extra context behind an ⓘ button on the square and in the log form. */
  info?: { title: string; items: TeamMember[] };
};

export const BINGO_SIZE = 4;

// 4×4: a row, column or diagonal is 4 chats, which is doable in one season.
// Square ids are stored in the database, so rename labels freely but keep ids.
export const BINGO_SQUARES: BingoSquare[] = [
  {
    id: "hometown",
    label: "Same hometown or home state",
    shortLabel: "Same hometown/state",
    detail: "Grew up in the same city, state or region as you.",
  },
  { id: "school", label: "Different school", detail: "Went to (or goes to) a different school than you." },
  { id: "cohort0", label: "Cohort 0", detail: "One of Design Meetup’s first members." },
  { id: "founder", label: "Startup founder", detail: "Started their own company, or is building one now." },

  { id: "designeng", label: "Design engineer", detail: "Designs and codes. Vibe coding counts." },
  { id: "startup", label: "Works at a startup", detail: "On a small, early team." },
  { id: "gradyear", label: "Same grad year", detail: "Graduated, or is graduating, the same year as you." },
  {
    id: "path",
    label: "Same path into design",
    detail: "Got into design the way you did: a design degree, self-taught, a bootcamp, or switching from something else.",
  },

  { id: "intro", label: "#intro-pairings match", detail: "Someone the bot paired you with this season." },
  { id: "irl", label: "IRL coffee chat", detail: "Meet up in person for this one. Video calls don’t count." },
  {
    id: "collab",
    label: "Has designed side project with a DM friend",
    shortLabel: "Built with a DM friend",
    detail: "Has worked on a side project with someone they know from Design Meetup.",
  },
  { id: "birthday", label: "Same birthday month", detail: "Born in the same month as you. Any year." },

  { id: "xwarrior", label: "X warrior", detail: "Posts on X (Twitter) more than they’d like to admit." },
  { id: "hobby", label: "Same hobby", detail: "Into something you’re into outside of work. Compare notes." },
  {
    id: "organizer",
    label: "On the DM team",
    detail: "Anyone who helps run Design Meetup, including the core team.",
    link: { label: "Meet the team", href: "/portal#team" },
    info: { title: "Design Meetup core team", items: CORE_TEAM },
  },
  {
    id: "metevent",
    label: "Met in-person through DM event",
    shortLabel: "Met at a DM event",
    detail: "Someone you first met in person at a Design Meetup event.",
  },
];

const SQUARE_IDS = new Set(BINGO_SQUARES.map((square) => square.id));

export const isSquareId = (value: unknown): value is string =>
  typeof value === "string" && SQUARE_IDS.has(value);

export const squareById = (id: string) => BINGO_SQUARES.find((square) => square.id === id) ?? null;

/** Every row, column and diagonal, as lists of square indexes. */
export function bingoLines(size = BINGO_SIZE) {
  const lines: number[][] = [];
  for (let i = 0; i < size; i += 1) {
    lines.push(Array.from({ length: size }, (_, j) => i * size + j));
    lines.push(Array.from({ length: size }, (_, j) => j * size + i));
  }
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
  return lines;
}

/** Completed lines for a card, given the ids of its approved squares. */
export function completedLines(approvedSquareIds: Iterable<string>) {
  const done = new Set(approvedSquareIds);
  return bingoLines().filter((line) => line.every((index) => done.has(BINGO_SQUARES[index].id)));
}

/**
 * Completed lines, the first one finished first. Judged by each line's last
 * chat date, since that's the day it was completed.
 */
export function linesByDate(approved: Array<{ squareId: string; chattedOn: string }>) {
  const dates = new Map(approved.map((entry) => [entry.squareId, entry.chattedOn]));
  const finished = (line: number[]) =>
    line.map((index) => dates.get(BINGO_SQUARES[index].id) ?? "").sort().at(-1)!;
  return completedLines(dates.keys()).sort((a, b) => finished(a).localeCompare(finished(b)));
}

/** Before a first bingo: the index of the one square that would finish a line, if any. */
export function oneAway(approvedSquareIds: Iterable<string>) {
  const done = new Set(approvedSquareIds);
  if (completedLines(done).length) return null;
  for (const line of bingoLines()) {
    const missing = line.filter((index) => !done.has(BINGO_SQUARES[index].id));
    if (missing.length === 1) return missing[0];
  }
  return null;
}

export const isFullCard = (approvedSquareIds: Iterable<string>) => {
  const done = new Set(approvedSquareIds);
  return BINGO_SQUARES.every((square) => done.has(square.id));
};

// ---------------------------------------------------------------------------
// Dates

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date (YYYY-MM-DD) in the season's time zone. */
export function seasonToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BINGO_SEASON.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export type SeasonPhase = "before" | "open" | "after";

export function seasonPhase(today = seasonToday()): SeasonPhase {
  if (today < BINGO_SEASON.startsOn) return "before";
  if (today > BINGO_SEASON.endsOn) return "after";
  return "open";
}

/** "2027-02-09" → "Feb 9" */
export function shortDate(iso: string) {
  if (!ISO_DATE.test(iso)) return iso;
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

// ---------------------------------------------------------------------------
// Shapes the server hands the portal UI

export type BingoPerson = {
  id: string;
  name: string;
  firstName: string;
  avatarUrl: string | null;
};

export type BingoCardEntry = {
  logId: string;
  squareId: string;
  status: "pending" | "approved";
  chattedOn: string;
  partner: BingoPerson;
};

/** A card keyed by square id; declined logs are left out by the server. */
export type BingoCells = Record<string, BingoCardEntry | undefined>;

export const cellsFromEntries = (entries: BingoCardEntry[]): BingoCells =>
  Object.fromEntries(entries.map((entry) => [entry.squareId, entry]));

export type BingoCelebration = { kind: "bingo" | "full_card"; partners: BingoPerson[] };

export type BingoNotification = {
  id: string;
  kind: "bingo_request" | "bingo_approved" | "bingo_declined";
  createdAt: string;
  unread: boolean;
  actor: BingoPerson | null;
  log: {
    id: string;
    squareId: string;
    chattedOn: string;
    status: "pending" | "approved" | "declined";
    declineReason: string | null;
    photoUrl: string;
  } | null;
  /** For a pending request: squares the approver could add the requester to. */
  addBackSquareIds: string[];
};

// ---------------------------------------------------------------------------
// Logging a chat

export type CardEntry = {
  squareId: string;
  partnerId: string;
  status: "pending" | "approved" | "declined";
};

/**
 * Why a new log is not allowed, or null if it is. `entries` is the logger's
 * card for this season; declined entries are ignored, so a declined square
 * (or person) can be logged again.
 */
export function newLogProblem(input: {
  loggerId: string;
  partnerId: string;
  squareId: string;
  chattedOn: string;
  entries: CardEntry[];
  today?: string;
}): string | null {
  const today = input.today ?? seasonToday();
  if (!isSquareId(input.squareId)) return "That square doesn’t exist.";
  if (!input.partnerId) return "Pick who you chatted with.";
  if (input.partnerId === input.loggerId) return "You can’t log a chat with yourself.";
  if (seasonPhase(today) === "before") return `Bingo starts ${shortDate(BINGO_SEASON.startsOn)}.`;
  if (seasonPhase(today) === "after") return "This season of bingo has ended.";
  if (!ISO_DATE.test(input.chattedOn)) return "Add the date of your chat.";
  if (input.chattedOn < BINGO_SEASON.startsOn) {
    return `Only chats from ${shortDate(BINGO_SEASON.startsOn)} on count.`;
  }
  if (input.chattedOn > today) return "That date is in the future.";

  const live = input.entries.filter((entry) => entry.status !== "declined");
  if (live.some((entry) => entry.squareId === input.squareId)) return "That square is already filled.";
  if (live.some((entry) => entry.partnerId === input.partnerId)) {
    return "They’re already on your card. Each person counts once per season.";
  }
  return null;
}

export const DECLINE_REASONS = [
  "We haven’t had this chat",
  "Wrong person",
] as const;

export const isDeclineReason = (value: unknown): value is (typeof DECLINE_REASONS)[number] =>
  typeof value === "string" && (DECLINE_REASONS as readonly string[]).includes(value);

/** Squares still open on a card (for "Add them to my card too"). */
export function openSquareIds(entries: CardEntry[], partnerId?: string) {
  const live = entries.filter((entry) => entry.status !== "declined");
  if (partnerId && live.some((entry) => entry.partnerId === partnerId)) return [];
  const taken = new Set(live.map((entry) => entry.squareId));
  return BINGO_SQUARES.filter((square) => !taken.has(square.id)).map((square) => square.id);
}

// ---------------------------------------------------------------------------
// Slack

/** `<@U123>` when we know their Slack id, otherwise their name. */
export function slackName(person: { name: string; slackUserId?: string | null }) {
  return person.slackUserId ? `<@${person.slackUserId}>` : person.name;
}

/** One post per approved chat, under the photo. */
export function chatAnnouncement(input: {
  logger: { name: string; slackUserId?: string | null };
  partner: { name: string; slackUserId?: string | null };
  square: string;
}) {
  return `:coffee: ${slackName(input.logger)} and ${slackName(input.partner)} had a coffee chat! *${input.square}*`;
}

export function bingoAnnouncement(input: {
  kind: "bingo" | "full_card";
  winner: { name: string; slackUserId?: string | null };
  partners: Array<{ name: string; slackUserId?: string | null }>;
}) {
  const winner = slackName(input.winner);
  if (input.kind === "full_card") {
    return `:trophy: ${winner} filled their *whole* Coffee Chat Bingo card. 16 coffee chats this season. Legend.`;
  }
  const people = input.partners.map(slackName);
  const list =
    people.length > 1 ? `${people.slice(0, -1).join(", ")} and ${people.at(-1)}` : (people[0] ?? "");
  return `:tada: ${winner} just got *BINGO*! Four coffee chats: ${list}. Congrats! Who’s next?`;
}

export type BingoReminder = { key: string; on: string; text: (stats: BingoStats) => string };
export type BingoStats = { chats: number; bingos: number };

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/**
 * Bot posts in the channel, on top of bingo announcements. Kept to two a
 * season on purpose: members already get #intro-pairings and regional
 * pairing messages. The kickoff post is written by organizers.
 */
export const BINGO_REMINDERS: BingoReminder[] = [
  {
    key: `${BINGO_SEASON.id}:midseason`,
    on: "2027-02-15",
    text: ({ chats, bingos }) =>
      `:coffee: Halfway through Coffee Chat Bingo! ${plural(chats, "chat")} logged and ${plural(bingos, "bingo")} so far. ` +
      `Need someone for a square? Ask here. Your card: https://designmeetup.info/portal/bingo`,
  },
  {
    key: `${BINGO_SEASON.id}:final-stretch`,
    on: "2027-03-17",
    text: ({ bingos }) =>
      `:hourglass_flowing_sand: Two weeks left in Coffee Chat Bingo (ends ${shortDate(BINGO_SEASON.endsOn)}). ` +
      `${plural(bingos, "bingo")} so far. Log any chats you’ve had and grab one more: https://designmeetup.info/portal/bingo`,
  },
];

/** The reminder to post today, if any and not posted yet. Late cron runs still post within 3 days. */
export function reminderDue(today: string, postedKeys: Set<string>) {
  return (
    BINGO_REMINDERS.find((reminder) => {
      if (postedKeys.has(reminder.key) || today < reminder.on) return false;
      const daysLate = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${reminder.on}T00:00:00Z`)) / 86_400_000;
      return daysLate <= 3;
    }) ?? null
  );
}
