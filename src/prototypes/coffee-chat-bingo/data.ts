// Mock data for the Coffee Chat Bingo prototype. Every member here is made up;
// nothing reads from or writes to Supabase.

export type MemberId = string;

export type Member = {
  id: MemberId;
  name: string;
  city: string;
  country: string;
  school: string | null;
  year: string | null;
  position: string | null;
  company: string | null;
  cohort: number | null;
  /** YYYY-MM, used for "joined after you" and the card's "member since". */
  joined: string;
  student?: boolean;
  website?: string;
  tags?: Array<
    | "founder"
    | "startup"
    | "eng"
    | "pm"
    | "advisor"
    | "organizer"
    | "switched"
    | "side-project"
  >;
  /** Soft tint behind the initials avatar. */
  tint: string;
};

export const ME_ID = "emily";
export const APPROVER_ID = "maya";

export const MEMBERS: Member[] = [
  { id: "emily", name: "Emily Shen", city: "Los Angeles", country: "US", school: "UCLA", year: "2027", position: "Product designer", company: "Wellspoken", cohort: 0, joined: "2026-03", student: true, website: "shenemily.com", tags: ["organizer"], tint: "#ecf26d" },
  { id: "maya", name: "Maya Chen", city: "New York", country: "US", school: "RISD", year: "2025", position: "Product designer", company: "Fieldnote", cohort: 0, joined: "2026-02", website: "mayachen.design", tags: ["side-project"], tint: "#dbeafe" },
  { id: "daniel", name: "Daniel Park", city: "San Francisco", country: "US", school: "Stanford", year: "2024", position: "Design engineer", company: "Arc Labs", cohort: 1, joined: "2026-05", tags: ["startup", "eng"], tint: "#fde68a" },
  { id: "priya", name: "Priya Raman", city: "Los Angeles", country: "US", school: "USC", year: "2026", position: "Founder", company: "Tilde", cohort: 0, joined: "2026-03", tags: ["founder", "startup"], tint: "#fbcfe8" },
  { id: "marcus", name: "Marcus Lee", city: "New York", country: "US", school: "Cornell", year: "2023", position: "Product manager", company: "Halcyon", cohort: 0, joined: "2026-01", tags: ["pm"], tint: "#c7d2fe" },
  { id: "chloe", name: "Chloe Nguyen", city: "San Francisco", country: "US", school: "SJSU", year: "2024", position: "Product designer", company: "Cove", cohort: 0, joined: "2026-02", tags: ["startup"], tint: "#bbf7d0" },
  { id: "jordan", name: "Jordan Ellis", city: "Toronto", country: "CA", school: "OCAD", year: "2025", position: "Product designer", company: "Northbeam", cohort: 1, joined: "2026-06", tags: ["switched"], tint: "#fed7aa" },
  { id: "ethan", name: "Ethan Wu", city: "Los Angeles", country: "US", school: "ArtCenter", year: "2025", position: "Motion designer", company: "Kiln", cohort: 1, joined: "2026-07", tags: ["side-project"], tint: "#e9d5ff" },
  { id: "sofia", name: "Sofia Alvarez", city: "Los Angeles", country: "US", school: "UCLA", year: "2028", position: null, company: null, cohort: 1, joined: "2026-09", student: true, tint: "#fecaca" },
  { id: "hannah", name: "Hannah Kim", city: "Seattle", country: "US", school: "UW", year: "2025", position: "UX researcher", company: "Brightline", cohort: 1, joined: "2026-08", tint: "#a5f3fc" },
  { id: "leo", name: "Leo Martins", city: "London", country: "UK", school: "RCA", year: "2024", position: "Brand designer", company: "Studio Oro", cohort: 1, joined: "2026-10", tags: ["switched"], tint: "#d9f99d" },
  { id: "aisha", name: "Aisha Bello", city: "San Francisco", country: "US", school: "UC Berkeley", year: "2027", position: null, company: null, cohort: 1, joined: "2026-09", student: true, tint: "#fde68a" },
  { id: "grace", name: "Grace Liu", city: "New York", country: "US", school: "NYU", year: "2026", position: "Design engineer", company: "Paperplane", cohort: 0, joined: "2026-02", tags: ["eng", "side-project"], tint: "#fbcfe8" },
  { id: "noah", name: "Noah Fischer", city: "Berlin", country: "DE", school: null, year: null, position: "Founder", company: "Smallbatch", cohort: 1, joined: "2026-11", tags: ["founder", "startup"], tint: "#c7d2fe" },
  { id: "sam", name: "Sam Rivera", city: "Austin", country: "US", school: "UT Austin", year: "2025", position: "Software engineer", company: "Parcel", cohort: 1, joined: "2026-08", tags: ["eng"], tint: "#bbf7d0" },
  { id: "rachel", name: "Rachel Tan", city: "Los Angeles", country: "US", school: "Cal Poly", year: "2023", position: "Design lead", company: "Orbit", cohort: 0, joined: "2026-01", tags: ["advisor"], tint: "#fed7aa" },
  { id: "kevin", name: "Kevin Osei", city: "New York", country: "US", school: "Pratt", year: "2026", position: "Visual designer", company: "Loom & Co", cohort: 1, joined: "2026-10", tags: ["organizer"], tint: "#e9d5ff" },
  { id: "ines", name: "Inês Duarte", city: "Lisbon", country: "PT", school: "IADE", year: "2024", position: "Product designer", company: "Mar", cohort: 1, joined: "2026-11", tags: ["switched"], tint: "#a5f3fc" },
  { id: "tomas", name: "Tomás Reyes", city: "Los Angeles", country: "US", school: "Otis", year: "2026", position: "Illustrator", company: "Freelance", cohort: 1, joined: "2026-04", tint: "#fde68a" },
  { id: "julia", name: "Julia Novak", city: "New York", country: "US", school: "SVA", year: "2024", position: "Product designer", company: "Lumen", cohort: 0, joined: "2026-02", tint: "#bbf7d0" },
  { id: "arjun", name: "Arjun Mehta", city: "San Francisco", country: "US", school: "CMU", year: "2025", position: "Design engineer", company: "Relay", cohort: 1, joined: "2026-06", tags: ["eng", "startup"], tint: "#c7d2fe" },
  { id: "mei", name: "Mei Tanaka", city: "Los Angeles", country: "US", school: "UCLA", year: "2027", position: null, company: null, cohort: 1, joined: "2026-10", student: true, tint: "#fbcfe8" },
  { id: "david", name: "David Kim", city: "New York", country: "US", school: "Columbia", year: "2023", position: "Product manager", company: "Tandem", cohort: 0, joined: "2026-01", tags: ["pm"], tint: "#a5f3fc" },
  { id: "lena", name: "Lena Schmidt", city: "San Francisco", country: "US", school: "CCA", year: "2025", position: "Brand designer", company: "Juniper", cohort: 1, joined: "2026-07", tint: "#fed7aa" },
  { id: "omar", name: "Omar Haddad", city: "Los Angeles", country: "US", school: "UCI", year: "2024", position: "UX designer", company: "Brightside", cohort: 1, joined: "2026-05", tags: ["switched"], tint: "#d9f99d" },
  { id: "zoe", name: "Zoe Bennett", city: "New York", country: "US", school: "Parsons", year: "2026", position: null, company: null, cohort: 1, joined: "2026-09", student: true, tint: "#e9d5ff" },
  { id: "nina", name: "Nina Petrova", city: "San Francisco", country: "US", school: "Stanford", year: "2027", position: null, company: null, cohort: 1, joined: "2026-10", student: true, tint: "#fecaca" },
  { id: "chris", name: "Chris Adeyemi", city: "Los Angeles", country: "US", school: "Cal State LA", year: "2022", position: "Founder", company: "Hatch", cohort: 0, joined: "2026-02", tags: ["founder", "startup"], tint: "#dbeafe" },
  { id: "ava", name: "Ava Collins", city: "New York", country: "US", school: "Cooper Union", year: "2025", position: "Interaction designer", company: "Spindle", cohort: 1, joined: "2026-08", tags: ["side-project"], tint: "#fde68a" },
  { id: "ben", name: "Ben Ortiz", city: "San Francisco", country: "US", school: "UC Davis", year: "2023", position: "Software engineer", company: "Quill", cohort: 1, joined: "2026-11", tags: ["eng"], tint: "#bbf7d0" },
];

export const memberById = (id: MemberId) =>
  MEMBERS.find((member) => member.id === id)!;

export const firstName = (member: Member) => member.name.split(" ")[0];

export const initials = (member: Member) =>
  member.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

export function memberSinceLabel(joined: string) {
  const [year, month] = joined.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

// People the pairing bot matched with Emily this season (#intro-pairings and
// regional). In the real build this comes from the bot's history.
const INTRO_PAIRED = new Set(["jordan", "sam", "maya"]);
const REGIONAL_PAIRED = new Set(["sofia", "ethan"]);

export type Square = {
  id: string;
  label: string;
  /** One line shown when logging, and as the directory filter's name. */
  detail: string;
  fits: (member: Member, me: Member) => boolean;
};

// 4×4: a row, column or diagonal is 4 chats, which is doable in one season.
export const SQUARES: Square[] = [
  { id: "city", label: "Different city", detail: "Lives somewhere other than you", fits: (m, me) => m.city !== me.city },
  { id: "school", label: "Different school", detail: "Went to a different school", fits: (m, me) => Boolean(m.school) && m.school !== me.school },
  { id: "cohort0", label: "Cohort 0", detail: "One of the first members", fits: (m) => m.cohort === 0 },
  { id: "founder", label: "A founder", detail: "Started their own company", fits: (m) => Boolean(m.tags?.includes("founder")) },

  { id: "after", label: "Joined after you", detail: "Newer to Design Meetup than you", fits: (m, me) => m.joined > me.joined },
  { id: "startup", label: "Works at a startup", detail: "On a small, early team", fits: (m) => Boolean(m.tags?.includes("startup")) },
  { id: "engpm", label: "Engineer or PM", detail: "Not a designer by title", fits: (m) => Boolean(m.tags?.some((tag) => tag === "eng" || tag === "pm")) },
  { id: "abroad", label: "Lives outside the US", detail: "Based in another country", fits: (m) => m.country !== "US" },

  { id: "intro", label: "Met via #intro-pairings", detail: "The bot paired you this season", fits: (m) => INTRO_PAIRED.has(m.id) },
  { id: "regional", label: "Met via regional pairing", detail: "An in-person group from your hub", fits: (m) => REGIONAL_PAIRED.has(m.id) },
  { id: "advisor", label: "A Board advisor", detail: "On the Board of Advisors", fits: (m) => Boolean(m.tags?.includes("advisor")) },
  { id: "switched", label: "Switched into design", detail: "Came to design from another field", fits: (m) => Boolean(m.tags?.includes("switched")) },

  { id: "student", label: "A student", detail: "Still in school", fits: (m) => Boolean(m.student) },
  { id: "side", label: "Shipped a side project", detail: "Built something on their own time", fits: (m) => Boolean(m.tags?.includes("side-project")) },
  { id: "organizer", label: "An organizer", detail: "Helps run Design Meetup", fits: (m) => Boolean(m.tags?.includes("organizer")) },
  { id: "wild", label: "Wildcard", detail: "Anyone you haven't met yet", fits: () => true },
];

export const squareById = (id: string) => SQUARES.find((square) => square.id === id)!;

export const SIZE = 4;

export type Fill = {
  memberId: MemberId;
  status: "pending" | "approved";
  date: string;
};

export type Card = Record<string, Fill>;

/** Every completed row, column and diagonal, as lists of square indexes. */
export function completedLines(card: Card): number[][] {
  const done = (index: number) => card[SQUARES[index].id]?.status === "approved";
  const lines: number[][] = [];
  for (let i = 0; i < SIZE; i += 1) {
    lines.push(Array.from({ length: SIZE }, (_, j) => i * SIZE + j));
    lines.push(Array.from({ length: SIZE }, (_, j) => j * SIZE + i));
  }
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + i));
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + (SIZE - 1 - i)));
  return lines.filter((line) => line.every(done));
}

/** How many more approvals the closest line needs. */
export function squaresToBingo(card: Card) {
  const done = (index: number) => card[SQUARES[index].id]?.status === "approved";
  let best = SIZE;
  for (let i = 0; i < SIZE; i += 1) {
    const row = Array.from({ length: SIZE }, (_, j) => i * SIZE + j);
    const col = Array.from({ length: SIZE }, (_, j) => j * SIZE + i);
    for (const line of [row, col]) best = Math.min(best, line.filter((x) => !done(x)).length);
  }
  for (const line of [
    Array.from({ length: SIZE }, (_, i) => i * SIZE + i),
    Array.from({ length: SIZE }, (_, i) => i * SIZE + (SIZE - 1 - i)),
  ]) {
    best = Math.min(best, line.filter((x) => !done(x)).length);
  }
  return best;
}

export const SEASON = { name: "Winter ’27", range: "Jan 4 – Mar 31, 2027" };

/** One place to rename the Slack channel. */
export const CHANNEL = "coffee-chat-bingo";

// Emily's card, one square ("Different city") away from a row-1 bingo.
export const EMILY_IN_PROGRESS: Card = {
  school: { memberId: "daniel", status: "approved", date: "Jan 14" },
  cohort0: { memberId: "marcus", status: "approved", date: "Jan 19" },
  founder: { memberId: "priya", status: "approved", date: "Jan 22" },
  startup: { memberId: "chloe", status: "approved", date: "Jan 27" },
  intro: { memberId: "jordan", status: "approved", date: "Feb 2" },
  side: { memberId: "ethan", status: "pending", date: "Feb 6" },
};

export const MAYA_CARD: Card = {
  cohort0: { memberId: "grace", status: "approved", date: "Jan 16" },
  engpm: { memberId: "marcus", status: "approved", date: "Jan 25" },
  abroad: { memberId: "leo", status: "approved", date: "Feb 1" },
};

export type Notification = {
  id: string;
  kind: "request" | "approved" | "declined" | "bingo";
  fromId: MemberId;
  squareId?: string;
  time: string;
  unread: boolean;
};

/** Prizes are TBD; these are the moments that will get one. */
export const PRIZES = [{ when: "Every bingo" }, { when: "Full card" }, { when: "End-of-season raffle" }];
