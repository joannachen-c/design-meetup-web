import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BINGO_CHANNEL,
  BINGO_REMINDERS,
  BINGO_SEASON,
  BINGO_SQUARES,
  bingoAnnouncement,
  bingoLines,
  completedLines,
  isFullCard,
  newLogProblem,
  openSquareIds,
  reminderDue,
  seasonPhase,
  seasonToday,
  shortDate,
} from "../src/lib/bingo.ts";
import { DEMO_TODAY, DEMO_VIEWER_ID, createDemoDb } from "../src/lib/bingo-demo-db.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const ids = BINGO_SQUARES.map((square) => square.id);

test("the card is 4×4 with unique, stable square ids", () => {
  assert.equal(BINGO_SQUARES.length, 16);
  assert.equal(new Set(ids).size, 16);
  assert.equal(bingoLines().length, 10);
});

test("a row, a column and a diagonal each count as a bingo", () => {
  assert.equal(completedLines(ids.slice(0, 3)).length, 0);
  assert.equal(completedLines(ids.slice(0, 4)).length, 1);
  assert.equal(completedLines([ids[1], ids[5], ids[9], ids[13]]).length, 1);
  assert.equal(completedLines([ids[0], ids[5], ids[10], ids[15]]).length, 1);
  assert.equal(completedLines([ids[3], ids[6], ids[9], ids[12]]).length, 1);
  assert.ok(isFullCard(ids));
  assert.ok(!isFullCard(ids.slice(1)));
});

test("season dates are judged in Pacific time", () => {
  // 07:30 UTC on Jan 4 is still Jan 3 in Los Angeles.
  assert.equal(seasonToday(new Date("2027-01-04T07:30:00Z")), "2027-01-03");
  assert.equal(seasonPhase("2027-01-03"), "before");
  assert.equal(seasonPhase(BINGO_SEASON.startsOn), "open");
  assert.equal(seasonPhase(BINGO_SEASON.endsOn), "open");
  assert.equal(seasonPhase("2027-04-01"), "after");
  assert.equal(shortDate("2027-02-09"), "Feb 9");
});

test("new logs follow the card rules", () => {
  const base = {
    loggerId: "me",
    partnerId: "ana",
    squareId: "city",
    chattedOn: "2027-02-01",
    entries: [],
    today: "2027-02-10",
  };
  assert.equal(newLogProblem(base), null);
  assert.match(newLogProblem({ ...base, squareId: "nope" }), /doesn’t exist/);
  assert.match(newLogProblem({ ...base, partnerId: "me" }), /yourself/);
  assert.match(newLogProblem({ ...base, today: "2027-01-01" }), /starts/);
  assert.match(newLogProblem({ ...base, today: "2027-04-02" }), /ended/);
  assert.match(newLogProblem({ ...base, chattedOn: "2026-12-30" }), /from Jan 4/);
  assert.match(newLogProblem({ ...base, chattedOn: "2027-02-11" }), /future/);

  const taken = [{ squareId: "city", partnerId: "bo", status: "pending" }];
  assert.match(newLogProblem({ ...base, entries: taken }), /already filled/);
  const met = [{ squareId: "school", partnerId: "ana", status: "approved" }];
  assert.match(newLogProblem({ ...base, entries: met }), /once per season/);

  // Declined logs free up the square and the person.
  const declined = [{ squareId: "city", partnerId: "ana", status: "declined" }];
  assert.equal(newLogProblem({ ...base, entries: declined }), null);
});

test("add-back only offers squares still open, and nothing if they're already on the card", () => {
  const entries = [
    { squareId: "city", partnerId: "ana", status: "approved" },
    { squareId: "school", partnerId: "bo", status: "declined" },
  ];
  const open = openSquareIds(entries);
  assert.equal(open.length, 15);
  assert.ok(!open.includes("city"));
  assert.ok(open.includes("school"));
  assert.deepEqual(openSquareIds(entries, "ana"), []);
});

test("Slack announcements tag people when we know their Slack id", () => {
  const text = bingoAnnouncement({
    kind: "bingo",
    winner: { name: "Ana Diaz", slackUserId: "U1" },
    partners: [{ name: "Bo" }, { name: "Cy", slackUserId: "U3" }, { name: "Di" }, { name: "Ed" }],
  });
  assert.match(text, /<@U1> just got \*BINGO\*/);
  assert.match(text, /Bo, <@U3>, Di and Ed/);
  assert.match(bingoAnnouncement({ kind: "full_card", winner: { name: "Ana" }, partners: [] }), /whole/);
});

test("only two reminders a season, each posted once, up to three days late", () => {
  assert.equal(BINGO_REMINDERS.length, 2);
  const [mid, final] = BINGO_REMINDERS;
  assert.equal(reminderDue("2027-02-14", new Set()), null);
  assert.equal(reminderDue(mid.on, new Set())?.key, mid.key);
  assert.equal(reminderDue("2027-02-18", new Set())?.key, mid.key);
  assert.equal(reminderDue("2027-02-19", new Set()), null);
  assert.equal(reminderDue(mid.on, new Set([mid.key])), null);
  assert.equal(reminderDue(final.on, new Set([mid.key]))?.key, final.key);
  assert.match(mid.text({ chats: 1, bingos: 2 }), /1 chat logged and 2 bingos/);
});

test("bingo posts to #coffee-chat-bingo and never DMs people", async () => {
  assert.equal(BINGO_CHANNEL.id, "C0CP289GEN6");
  const service = await read("src/lib/bingo-service.ts");
  assert.match(service, /postSlackMessage\(BINGO_CHANNEL\.id/);
  assert.doesNotMatch(service, /conversations\.open|im:write/);
});

test("bingo tables are service-role only, with one live entry per square and per person", async () => {
  const migration = await read("supabase/migrations/20261202120000_create_coffee_chat_bingo.sql");
  for (const table of ["coffee_chat_logs", "coffee_chat_bingo_wins", "portal_notifications", "slack_posts"]) {
    assert.match(migration, new RegExp(`create table if not exists public\\.${table}`));
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security;`));
  }
  assert.doesNotMatch(migration, /create policy[^;]*on public\./i);
  assert.match(migration, /\(season, logger_id, square_id\)\s*where status <> 'declined'/);
  assert.match(migration, /\(season, logger_id, partner_id\)\s*where status <> 'declined'/);
  assert.match(migration, /values \('coffee-chat-photos', 'coffee-chat-photos', false\)/);
});

test("every bingo API handler checks the caller first", async () => {
  for (const path of [
    "app/api/portal/bingo/logs/route.ts",
    "app/api/portal/bingo/logs/[id]/route.ts",
    "app/api/portal/bingo/photos/[logId]/route.ts",
    "app/api/portal/bingo/celebrated/route.ts",
    "app/api/portal/notifications/route.ts",
  ]) {
    const source = await read(path);
    const handlers = source.match(/export async function \w+\([^)]*\) \{[^]*?\n\}/g) ?? [];
    assert.ok(handlers.length >= 1, path);
    for (const handler of handlers) {
      assert.match(handler, /const caller = await bingoCaller\(\);\s*if \(caller\.response\) return caller\.response;/, path);
    }
  }
  const cron = await read("app/api/cron/bingo-reminders/route.ts");
  assert.match(cron, /isAuthorizedImportCaller/);
});

test("the Bingo tab and bell only show when bingo is visible", async () => {
  const layout = await read("app/portal/layout.tsx");
  assert.match(layout, /const bingo = paid && \(await bingoVisible\(organizer\)\);/);
  const header = await read("src/components/portal/PortalHeader.tsx");
  assert.match(header, /const tabs = bingo \? withBingo\(nav\) : nav;/);
  assert.match(header, /\{bingo \? <NotificationBell/);
  const page = await read("app/portal/bingo/page.tsx");
  assert.match(page, /await requirePaidMembership\("\/portal\/bingo"\)/);
  assert.match(page, /if \(!\(await bingoVisible\(await isOrganizerSession\(user\)\)\)\) notFound\(\);/);
});

test("the local demo can never turn on in production or next to real Supabase data", async () => {
  const db = await read("src/lib/bingo-db.ts");
  assert.match(db, /process\.env\.NODE_ENV === "development" &&/);
  assert.match(db, /process\.env\.BINGO_DEMO\?\.trim\(\)\.toLowerCase\(\) === "on" &&\s*!supabaseAuthConfigured\(\)/);
  const route = await read("app/api/dev/bingo-demo/route.ts");
  assert.match(route, /POST\(request: Request\) \{\s*if \(!bingoDemoOn\(\)\) return new NextResponse\(null, \{ status: 404 \}\);/);
  const service = await read("src/lib/bingo-service.ts");
  assert.match(service, /if \(bingoDemoOn\(\)\) \{\s*demoDb\(\)\.slackPosts\.push\(text\);\s*return true;/);
  assert.equal(service.match(/postSlackMessage\(/g).length, 1);
});

test("the demo starts one chat away from bingo and enforces the live-entry rules", async () => {
  const db = createDemoDb();
  const card = async () =>
    (await db.from("coffee_chat_logs").select("*").eq("logger_id", DEMO_VIEWER_ID)).data;
  const approved = (await card()).filter((row) => row.status === "approved").map((row) => row.square_id);
  assert.equal(seasonPhase(DEMO_TODAY), "open");
  assert.equal(completedLines(approved).length, 0);
  assert.equal(completedLines([...approved, "city"]).length, 1);
  for (const row of (await db.from("coffee_chat_logs").select("*")).data) assert.ok(ids.includes(row.square_id));

  const log = { season: BINGO_SEASON.id, logger_id: DEMO_VIEWER_ID, square_id: "city", partner_id: "hannah" };
  assert.equal((await db.from("coffee_chat_logs").insert(log)).error, null);
  assert.equal((await db.from("coffee_chat_logs").insert({ ...log, partner_id: "leo" })).error.code, "23505");
  assert.equal((await db.from("coffee_chat_logs").insert({ ...log, square_id: "event" })).error.code, "23505");
  db.reset();
  assert.ok(!(await card()).some((row) => row.square_id === "city"));
});

test("server-rendered bingo pieces only take components from client files", async () => {
  // Calling a helper exported by a "use client" file throws at request time, which builds don't catch.
  for (const path of ["src/components/bingo/BingoPreview.tsx", "app/portal/page.tsx", "app/portal/community/page.tsx"]) {
    const source = await read(path);
    assert.doesNotMatch(source, /^"use client"/);
    for (const [, names] of source.matchAll(/import \{ ([^}]+) \} from "(?:\.\/|@\/components\/bingo\/)[^"]+"/g)) {
      for (const name of names.split(",")) assert.match(name.trim(), /^[A-Z]/, `${path} imports ${name}`);
    }
  }
});
