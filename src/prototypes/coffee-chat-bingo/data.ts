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
  /** YYYY-MM, for the card's "member since". */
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

export type Square = {
  id: string;
  label: string;
  /** Shown when logging a chat, so people know what counts. */
  detail: string;
  /** Optional link under the detail (e.g. to the team section on Home). */
  link?: { label: string; to: "team" };
  /** Extra context behind an ⓘ button on the square and in the log form. */
  info?: { title: string; items: TeamMember[] };
};

export type TeamMember = { name: string; role: string };

/** Core team, for the "On the DM team" square. */
export const CORE_TEAM: TeamMember[] = [
  { name: "Ilyssa Yan", role: "Co-founder" },
  { name: "Brandon Lee", role: "Co-founder" },
  { name: "Joanna Chen", role: "Events & Partnerships" },
  { name: "Michelle Liu", role: "Events & Partnerships" },
  { name: "Yufei Wang", role: "Graphics" },
  { name: "Matthew Hope", role: "Graphics" },
  { name: "Emily Shen", role: "Head of Community" },
];

// 4×4: a row, column or diagonal is 4 chats, which is doable in one season.
// Squares should be findable by most members, whatever their stage or city.
export const SQUARES: Square[] = [
  { id: "city", label: "Different city", detail: "Lives somewhere other than you. Video calls count." },
  { id: "school", label: "Different school", detail: "Went to (or goes to) a different school than you." },
  { id: "cohort0", label: "Cohort 0", detail: "One of Design Meetup’s first members." },
  { id: "founder", label: "Startup founder", detail: "Started their own company, or is building one now." },

  { id: "designeng", label: "Design engineer", detail: "Designs and codes. Vibe coding counts." },
  { id: "startup", label: "Works at a startup", detail: "On a small, early team." },
  { id: "gradyear", label: "Same grad year", detail: "Graduated, or is graduating, the same year as you." },
  { id: "focus", label: "Different design focus", detail: "Works in another corner of design: brand, research, motion, product, visual, anything." },

  { id: "intro", label: "#intro-pairings match", detail: "Someone the bot paired you with this season." },
  { id: "background", label: "Not from design", detail: "Comes from an untraditional background: studied or worked in something other than design." },
  { id: "bigtech", label: "Big tech designer", detail: "Designs at a big tech company. Ask what it’s really like." },
  { id: "event", label: "Been to a DM event", detail: "Has come to a Design Meetup event, in person or online." },

  { id: "xwarrior", label: "X warrior", detail: "Posts on X (Twitter) more than they’d like to admit." },
  { id: "side", label: "Shipped a side project", detail: "Built and launched something on their own time." },
  {
    id: "organizer",
    label: "On the DM team",
    detail: "Anyone who helps run Design Meetup, including the core team.",
    link: { label: "Meet the team", to: "team" },
    info: { title: "Design Meetup core team", items: CORE_TEAM },
  },
  { id: "further", label: "Further along than you", detail: "Has more years in design than you. Ask what they’d do differently." },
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
export const isDone = (card: Card, index: number) => card[SQUARES[index].id]?.status === "approved";

export function completedLines(card: Card): number[][] {
  const done = (index: number) => isDone(card, index);
  const lines: number[][] = [];
  for (let i = 0; i < SIZE; i += 1) {
    lines.push(Array.from({ length: SIZE }, (_, j) => i * SIZE + j));
    lines.push(Array.from({ length: SIZE }, (_, j) => j * SIZE + i));
  }
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + i));
  lines.push(Array.from({ length: SIZE }, (_, i) => i * SIZE + (SIZE - 1 - i)));
  return lines.filter((line) => line.every(done));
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
  designeng: { memberId: "arjun", status: "approved", date: "Jan 25" },
  focus: { memberId: "leo", status: "approved", date: "Feb 1" },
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
