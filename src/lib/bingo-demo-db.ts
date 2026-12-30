// Sample data for `npm run dev:bingo`, in memory, behind just enough of the
// Supabase query API that src/lib/bingo-service.ts runs unchanged on top of it.
// No imports, so tests can load it directly. See src/lib/bingo-db.ts for when
// it is used (never in production).

type Row = Record<string, unknown>;
type DbError = { code: string; message: string };
type Result = { data: Row[] | null; error: DbError | null; count: number | null };

export const DEMO_VIEWER_ID = "0dc29875-5afe-4501-ac59-4b46ef1c242f";
const DEMO_SEASON = "2027-winter";
/** The demo pretends it's mid-season, so chats can be logged at any time of year. */
export const DEMO_TODAY = "2027-02-10";

const duplicate: DbError = { code: "23505", message: "duplicate key value violates unique constraint" };

/** The unique indexes the bingo rules lean on. */
const UNIQUE: Record<string, Array<(row: Row) => string | null>> = {
  coffee_chat_logs: [
    (r) => (r.status === "declined" ? null : `${r.season}|${r.logger_id}|${r.square_id}`),
    (r) => (r.status === "declined" ? null : `${r.season}|${r.logger_id}|${r.partner_id}`),
  ],
  coffee_chat_bingo_wins: [(r) => `${r.season}|${r.user_id}|${r.kind}`],
  slack_posts: [(r) => String(r.key)],
};

const DEFAULTS: Record<string, () => Row> = {
  coffee_chat_logs: () => ({
    id: crypto.randomUUID(),
    status: "pending",
    decline_reason: null,
    source_log_id: null,
    created_at: new Date().toISOString(),
    decided_at: null,
  }),
  coffee_chat_bingo_wins: () => ({ celebrated_at: null, slack_posted_at: null }),
  portal_notifications: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), read_at: null }),
  slack_posts: () => ({ posted_at: new Date().toISOString() }),
};

class Query implements PromiseLike<Result> {
  private filters: Array<(row: Row) => boolean> = [];
  private sort: { column: string; ascending: boolean } | null = null;
  private max = Infinity;
  private action: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private payload: Row = {};
  private tables: Record<string, Row[]>;
  private table: string;

  constructor(tables: Record<string, Row[]>, table: string) {
    this.tables = tables;
    this.table = table;
  }

  // Rows always come back whole; callers only read the columns they asked for.
  select() {
    return this;
  }
  insert(row: Row) {
    return this.write("insert", row);
  }
  upsert(row: Row) {
    return this.write("upsert", row);
  }
  update(row: Row) {
    return this.write("update", row);
  }
  delete() {
    return this.write("delete", {});
  }
  eq(column: string, value: unknown) {
    return this.where((row) => row[column] === value);
  }
  neq(column: string, value: unknown) {
    return this.where((row) => row[column] !== value);
  }
  is(column: string, value: null) {
    return this.where((row) => (row[column] ?? null) === value);
  }
  in(column: string, values: unknown[]) {
    return this.where((row) => values.includes(row[column]));
  }
  like(column: string, pattern: string) {
    return this.where((row) => String(row[column]).startsWith(pattern.replace(/%$/, "")));
  }
  match(values: Row) {
    return this.where((row) => Object.entries(values).every(([key, value]) => row[key] === value));
  }
  order(column: string, options: { ascending: boolean }) {
    this.sort = { column, ascending: options.ascending };
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  async maybeSingle() {
    const { data, error } = this.run();
    return { data: data?.[0] ?? null, error };
  }
  then<A = Result, B = never>(
    resolve?: ((value: Result) => A | PromiseLike<A>) | null,
    reject?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ) {
    return Promise.resolve(this.run()).then(resolve, reject);
  }

  private where(test: (row: Row) => boolean) {
    this.filters.push(test);
    return this;
  }
  private write(action: Query["action"], payload: Row) {
    this.action = action;
    this.payload = payload;
    return this;
  }
  private run(): Result {
    const rows = (this.tables[this.table] ??= []);
    if (this.action === "insert" || this.action === "upsert") {
      const row = { ...DEFAULTS[this.table]?.(), ...this.payload };
      const taken = (UNIQUE[this.table] ?? []).some((keyOf) => {
        const key = keyOf(row);
        return key !== null && rows.some((other) => keyOf(other) === key);
      });
      if (taken) {
        return this.action === "upsert"
          ? { data: [], error: null, count: 0 }
          : { data: null, error: duplicate, count: null };
      }
      rows.push(row);
      return { data: [{ ...row }], error: null, count: 1 };
    }

    let hits = rows.filter((row) => this.filters.every((test) => test(row)));
    if (this.action === "update") hits.forEach((row) => Object.assign(row, this.payload));
    if (this.action === "delete") this.tables[this.table] = rows.filter((row) => !hits.includes(row));
    const count = hits.length;
    if (this.sort) {
      const { column, ascending } = this.sort;
      hits = [...hits].sort((a, b) => String(a[column]).localeCompare(String(b[column])) * (ascending ? 1 : -1));
    }
    return { data: hits.slice(0, this.max).map((row) => ({ ...row })), error: null, count };
  }
}

// ---------------------------------------------------------------------------
// Sample people and chats. Everyone here is made up.

type Person = [id: string, name: string, location: string, school: string | null, year: string | null, position: string | null, company: string | null, joined: string];

const PEOPLE: Person[] = [
  ["maya", "Maya Okafor", "New York", "RISD", "2025", "Product designer", "Fernway", "2026-04"],
  ["daniel", "Daniel Park", "San Francisco", "Stanford", "2024", "Design engineer", "Arc Labs", "2026-05"],
  ["priya", "Priya Raman", "Los Angeles", "USC", "2026", "Founder", "Tilde", "2026-03"],
  ["marcus", "Marcus Lee", "New York", "Cornell", "2023", "Product manager", "Halcyon", "2026-03"],
  ["chloe", "Chloe Nguyen", "San Francisco", "SJSU", "2024", "Product designer", "Cove", "2026-04"],
  ["jordan", "Jordan Ellis", "Toronto", "OCAD", "2025", "Product designer", "Northbeam", "2026-06"],
  ["ethan", "Ethan Wu", "Los Angeles", "ArtCenter", "2025", "Motion designer", "Kiln", "2026-07"],
  ["sofia", "Sofia Alvarez", "Los Angeles", "UCLA", "2028", null, null, "2026-09"],
  ["hannah", "Hannah Kim", "Seattle", "UW", "2025", "UX researcher", "Brightline", "2026-08"],
  ["leo", "Leo Martins", "London", "RCA", "2024", "Brand designer", "Studio Oro", "2026-10"],
  ["aisha", "Aisha Bello", "San Francisco", "UC Berkeley", "2027", null, null, "2026-09"],
  ["grace", "Grace Liu", "New York", "NYU", "2026", "Design engineer", "Paperplane", "2026-03"],
  ["noah", "Noah Fischer", "Berlin", null, null, "Founder", "Smallbatch", "2026-11"],
  ["rachel", "Rachel Tan", "Los Angeles", "Cal Poly", "2023", "Design lead", "Orbit", "2026-03"],
  ["ines", "Inês Duarte", "Lisbon", "IADE", "2024", "Product designer", "Mar", "2026-11"],
];

const DEMO_PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><rect width="960" height="540" fill="#e8ebf0"/><rect y="400" width="960" height="140" fill="#d5dae2"/><g fill="#9aa4b2"><circle cx="350" cy="230" r="72"/><path d="M220 460c0-90 58-140 130-140s130 50 130 140z"/></g><g fill="#7b8696"><circle cx="610" cy="230" r="72"/><path d="M480 460c0-90 58-140 130-140s130 50 130 140z"/></g><text x="480" y="505" font-family="sans-serif" font-size="24" fill="#566070" text-anchor="middle">Sample photo</text></svg>`;

export type DemoDb = ReturnType<typeof createDemoDb>;

export function createDemoDb() {
  const tables: Record<string, Row[]> = {};
  const files = new Map<string, Blob>();
  /** What the bot would have said in the channel, newest last. */
  const slackPosts: string[] = [];

  const from = (table: string) => new Query(tables, table);
  const storage = {
    from: () => ({
      upload: async (path: string, bytes: BlobPart, options: { contentType: string }) => {
        files.set(path, new Blob([bytes], { type: options.contentType }));
        return { data: { path }, error: null };
      },
      remove: async (paths: string[]) => {
        paths.forEach((path) => files.delete(path));
        return { data: [], error: null };
      },
      download: async (path: string) => ({ data: files.get(path) ?? null, error: null }),
    }),
  };

  function reset() {
    for (const table of Object.keys(tables)) delete tables[table];
    files.clear();
    slackPosts.length = 0;
    files.set("demo.svg", new Blob([DEMO_PHOTO], { type: "image/svg+xml" }));

    const people = PEOPLE.map(([id, name, location, school, year, position, company, joined]) => ({
      id,
      email: `${id}@example.com`,
      display_name: name,
      avatar_url: null,
      location,
      school,
      year,
      position,
      company,
      created_at: `${joined}-15T12:00:00.000Z`,
    }));
    tables.profiles = [
      { id: DEMO_VIEWER_ID, email: "demo@designmeetup.info", display_name: "Michelle Liu", avatar_url: null },
      ...people,
    ];
    tables.memberships = people.map((profile) => ({ status: "active", profiles: profile }));

    const log = (squareId: string, loggerId: string, partnerId: string, chattedOn: string, status: string): Row => ({
      ...DEFAULTS.coffee_chat_logs(),
      season: DEMO_SEASON,
      square_id: squareId,
      logger_id: loggerId,
      partner_id: partnerId,
      chatted_on: chattedOn,
      photo_path: "demo.svg",
      status,
    });
    const request = log("focus", "maya", DEMO_VIEWER_ID, "2027-02-09", "pending");
    const approved = log("intro", DEMO_VIEWER_ID, "jordan", "2027-02-02", "approved");
    // One square ("Different city") away from a top-row bingo.
    tables.coffee_chat_logs = [
      log("school", DEMO_VIEWER_ID, "daniel", "2027-01-14", "approved"),
      log("cohort0", DEMO_VIEWER_ID, "marcus", "2027-01-19", "approved"),
      log("founder", DEMO_VIEWER_ID, "priya", "2027-01-22", "approved"),
      log("startup", DEMO_VIEWER_ID, "chloe", "2027-01-27", "approved"),
      approved,
      log("side", DEMO_VIEWER_ID, "ethan", "2027-02-06", "pending"),
      request,
    ];
    tables.coffee_chat_bingo_wins = [
      { season: DEMO_SEASON, user_id: "grace", kind: "bingo", celebrated_at: "2027-02-05", slack_posted_at: null },
    ];
    const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
    tables.portal_notifications = [
      { ...DEFAULTS.portal_notifications(), user_id: DEMO_VIEWER_ID, kind: "bingo_request", actor_id: "maya", log_id: request.id, created_at: ago(12) },
      { ...DEFAULTS.portal_notifications(), user_id: DEMO_VIEWER_ID, kind: "bingo_approved", actor_id: "jordan", log_id: approved.id, created_at: ago(60 * 26), read_at: ago(60) },
    ];
  }

  reset();
  return { from, storage, reset, slackPosts };
}
