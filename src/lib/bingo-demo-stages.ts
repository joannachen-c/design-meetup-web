// Every screen a coffee chat goes through, for the controls in `npm run dev:bingo`.
// Plain data with no imports: the demo database loads it on the server, the
// control bar lists it in the browser, and tests read it directly.

/**
 * What to do once the page is open. A string clicks the button with that name;
 * the others fill in a field.
 */
export type DemoStep = string | { search: string } | { photo: true };

/** [square id, demo person id, date, status] on the viewer's own card. */
export type DemoCardRow = [square: string, partner: string, on: string, status: "approved" | "pending" | "declined"];

export type DemoStage = {
  id: string;
  group: string;
  title: string;
  note: string;
  path?: string;
  /** The date the demo pretends it is. Feb 10 unless set. */
  today?: string;
  card: DemoCardRow[];
  /** Chats other people logged with the viewer, waiting on them. */
  requests?: Array<[square: string, from: string, on: string]>;
  /** Answers already in the viewer's bell, by square. */
  answered?: Array<{ square: string; reason?: string; read?: boolean }>;
  /** Bingos the viewer already celebrated. */
  celebrated?: Array<"bingo" | "full_card">;
  /** The other person answers every pending chat as the stage loads, through the real code. */
  thenAnswer?: "approve";
  /** Something goes wrong on purpose. */
  trouble?: "upload" | "answered" | "photo";
  steps?: DemoStep[];
};

const TOP_ROW_MINUS_ONE: DemoCardRow[] = [
  ["school", "daniel", "2027-01-14", "approved"],
  ["cohort0", "marcus", "2027-01-19", "approved"],
  ["founder", "priya", "2027-01-22", "approved"],
];
const SOME: DemoCardRow[] = [
  ...TOP_ROW_MINUS_ONE,
  ["startup", "chloe", "2027-01-27", "approved"],
  ["intro", "jordan", "2027-02-02", "approved"],
];
const TOP_ROW: DemoCardRow[] = [["hometown", "hannah", "2027-02-10", "approved"], ...SOME];
/** Everything but "Met in-person through DM event". */
const ALL_BUT_LAST: DemoCardRow[] = [
  ...TOP_ROW,
  ["designeng", "grace", "2027-01-29", "approved"],
  ["gradyear", "ethan", "2027-01-30", "approved"],
  ["path", "sofia", "2027-02-01", "approved"],
  ["irl", "rachel", "2027-02-03", "approved"],
  ["collab", "leo", "2027-02-04", "approved"],
  ["birthday", "aisha", "2027-02-05", "approved"],
  ["xwarrior", "noah", "2027-02-06", "approved"],
  ["hobby", "ines", "2027-02-07", "approved"],
  ["organizer", "alexandrina", "2027-02-08", "approved"],
];
const FROM_MAYA: DemoStage["requests"] = [["path", "maya", "2027-02-09"]];

const BELL = "Notifications";
const REVIEW = "Review and approve";
const FILL_FORM: DemoStep[] = ["Same birthday month", "Aisha Bello", { photo: true }];

export const DEMO_START = "one-away";

export const DEMO_STAGES: DemoStage[] = [
  // Getting started
  { id: "before", group: "Getting started", title: "Before the season", note: "Squares can be read, but not logged yet.", today: "2026-12-29", card: [] },
  { id: "empty", group: "Getting started", title: "First visit", note: "An empty card and an empty bell.", card: [] },
  { id: "how", group: "Getting started", title: "How it works", note: "The three steps and the rules.", card: [], steps: ["How it works"] },
  { id: "prizes", group: "Getting started", title: "Prizes", note: "What each winner gets.", card: [], steps: ["Prizes"] },

  // Logging a chat
  { id: "log", group: "Logging a chat", title: "Log form", note: "Opens from an empty square. People already on your card are grayed out.", card: SOME, steps: ["Same birthday month"] },
  { id: "log-search", group: "Logging a chat", title: "Search finds nobody", note: "The name isn’t a member, or is spelled another way.", card: SOME, steps: ["Same birthday month", { search: "Zzz" }] },
  { id: "log-ready", group: "Logging a chat", title: "Form filled in", note: "Person, date and photo added. The button now names the person.", card: SOME, steps: FILL_FORM },
  { id: "log-failed", group: "Logging a chat", title: "Photo won’t upload", note: "Nothing is lost, so they can try again.", card: SOME, trouble: "upload", steps: [...FILL_FORM, "Send to Aisha"] },
  { id: "log-sent", group: "Logging a chat", title: "Sent", note: "The photo develops. Close it to see the square turn amber.", card: SOME, steps: [...FILL_FORM, "Send to Aisha"] },

  // Waiting for their answer
  { id: "waiting", group: "Waiting for their answer", title: "Pending square", note: "Tap the sleepy cup. It talks back, and never pings the other person.", card: [...SOME, ["hobby", "ethan", "2027-02-06", "pending"]], steps: ["Same hobby"] },
  { id: "stamp", group: "Waiting for their answer", title: "Stamp lands", note: "The first time you open your card after an approval. It plays once.", card: SOME, answered: [{ square: "intro" }] },
  { id: "approved", group: "Waiting for their answer", title: "They approved", note: "A new notification, and the square is filled.", card: SOME, answered: [{ square: "intro" }], steps: [BELL] },
  { id: "approved-square", group: "Waiting for their answer", title: "Approved square", note: "What you see if you tap a filled square.", card: SOME, steps: ["#intro-pairings match"] },
  { id: "declined", group: "Waiting for their answer", title: "They declined", note: "You see why, and the square is open again.", card: [...SOME, ["hobby", "ethan", "2027-02-06", "declined"]], answered: [{ square: "hobby", reason: "Wrong person" }], steps: [BELL] },

  // Someone logged a chat with you
  { id: "request", group: "Someone logged you", title: "New request", note: "It stays unread until you answer it.", card: SOME, requests: FROM_MAYA, steps: [BELL] },
  { id: "review", group: "Someone logged you", title: "Review and approve", note: "Approve, and add them to your own card in one go.", card: SOME, requests: FROM_MAYA, steps: [BELL, REVIEW] },
  { id: "review-one-left", group: "Someone logged you", title: "One open square left", note: "There’s nothing to choose, so the dropdown is hidden.", card: ALL_BUT_LAST, celebrated: ["bingo"], requests: FROM_MAYA, steps: [BELL, REVIEW] },
  { id: "review-on-card", group: "Someone logged you", title: "Already on your card", note: "Each person counts once, so you can only approve or decline.", card: [...SOME, ["hobby", "maya", "2027-02-04", "approved"]], requests: FROM_MAYA, steps: [BELL, REVIEW] },
  { id: "review-no-photo", group: "Someone logged you", title: "Photo won’t show", note: "Some phone photos (HEIC) don’t open in every browser.", card: SOME, requests: FROM_MAYA, trouble: "photo", steps: [BELL, REVIEW] },
  { id: "review-decline", group: "Someone logged you", title: "Decline", note: "You have to pick a reason first.", card: SOME, requests: FROM_MAYA, steps: [BELL, REVIEW, "Decline"] },
  { id: "review-answered", group: "Someone logged you", title: "Already answered", note: "You answered on your phone, then again on your laptop.", card: SOME, requests: FROM_MAYA, trouble: "answered", steps: [BELL, REVIEW, "Approve"] },
  { id: "review-done", group: "Someone logged you", title: "You approved", note: "Two cups clink. Close it to see the stamp land on your card.", card: SOME, requests: FROM_MAYA, steps: [BELL, REVIEW, "Approve"] },
  { id: "requests", group: "Someone logged you", title: "Lots at once", note: "Several requests, one with a very long name and square.", card: SOME, requests: [["collab", "alexandrina", "2027-02-08"], ["path", "maya", "2027-02-09"], ["birthday", "noah", "2027-02-09"], ["irl", "rachel", "2027-02-10"]], answered: [{ square: "intro", read: true }], steps: [BELL] },

  // Winning
  { id: DEMO_START, group: "Winning", title: "One square away", note: "The last square says “One to go!”. Log “Same hometown”, then press Approve below.", card: [...SOME, ["hobby", "ethan", "2027-02-06", "pending"]], requests: FROM_MAYA, answered: [{ square: "intro", read: true }] },
  { id: "bingo", group: "Winning", title: "Bingo!", note: "One move: the stamp lands, the line shoots out, and the stamp becomes the badge.", card: [["hometown", "hannah", "2027-02-10", "pending"], ...SOME], thenAnswer: "approve" },
  { id: "bingo-after", group: "Winning", title: "Card after a bingo", note: "The winning row is bright, with the line through it.", card: TOP_ROW, celebrated: ["bingo"] },
  { id: "two-lines", group: "Winning", title: "Two lines", note: "A row and a column. Only the first bingo gets the party.", card: [...TOP_ROW, ["designeng", "grace", "2027-01-29", "approved"], ["xwarrior", "noah", "2027-02-06", "approved"]], celebrated: ["bingo"] },
  { id: "full", group: "Winning", title: "Full card!", note: "The last of 16 squares is approved.", card: [...ALL_BUT_LAST, ["metevent", "maya", "2027-02-10", "pending"]], celebrated: ["bingo"], thenAnswer: "approve" },
  { id: "home", group: "Winning", title: "Home with a bingo", note: "The stamp is on the member card, and the mini card is up to date.", path: "/portal", card: TOP_ROW, celebrated: ["bingo"] },

  // After the season
  { id: "ended", group: "After the season", title: "Season over", note: "The card stays up, but open squares can’t be logged.", today: "2027-04-02", card: TOP_ROW, celebrated: ["bingo"] },
  { id: "receipt", group: "After the season", title: "Season receipt", note: "Every chat from the season, printed out.", today: "2027-04-02", card: TOP_ROW, celebrated: ["bingo"], steps: ["Print my receipt"] },
  { id: "ended-request", group: "After the season", title: "Late approval", note: "Chats logged in time can still be approved after the season.", today: "2027-04-02", card: SOME, requests: [["path", "maya", "2027-03-30"]], steps: [BELL, REVIEW] },
];
