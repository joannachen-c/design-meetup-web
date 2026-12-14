import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  planEventSync,
  syncLumaEvents,
} from "../scripts/lib/luma-event-sync.mjs";
import { extractDescriptionMirror } from "../scripts/lib/luma-description.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const now = new Date("2026-12-14T00:00:00Z");

const row = (id, startsAt, sortOrder) => ({
  luma_event_id: id,
  starts_at: startsAt,
  sort_order: sortOrder,
});
const lumaEvent = (id, startsAt, endsAt = startsAt) => ({
  luma_event_id: id,
  luma_url: `https://luma.com/${id}`,
  title: `Event ${id}`,
  date_label: "",
  starts_at: startsAt,
  ends_at: endsAt,
  timezone: "America/Los_Angeles",
  location: "San Francisco, CA",
  hosts: "Design Meetup",
  image_url: `https://images.lumacdn.com/${id}.jpg`,
  guest_count: 0,
});

test("planEventSync adds only ended events the site is missing", () => {
  const existing = [
    row("evt-oct", "2026-10-22T22:00:00Z", 0),
    row("partiful-x", "2026-10-09T02:00:00Z", 1),
  ];
  const calendar = [
    lumaEvent("evt-oct", "2026-10-22T22:00:00Z"),
    lumaEvent("evt-nov", "2026-11-05T02:00:00Z"),
    lumaEvent("evt-dec", "2026-12-01T02:00:00Z"),
    lumaEvent("evt-future", "2027-01-10T02:00:00Z"),
    lumaEvent("evt-live", "2026-12-13T22:00:00Z", "2026-12-14T03:00:00Z"),
  ];
  const plan = planEventSync(existing, calendar, now);

  assert.deepEqual(
    plan.toAdd.map((e) => [e.luma_event_id, e.sort_order]),
    [
      ["evt-dec", 0],
      ["evt-nov", 1],
    ],
  );
  assert.deepEqual(plan.renumber, [
    { luma_event_id: "evt-oct", sort_order: 2 },
    { luma_event_id: "partiful-x", sort_order: 3 },
  ]);
});

test("planEventSync never re-adds events removed by hand", () => {
  const plan = planEventSync(
    [],
    [lumaEvent("evt-kdcS2vk3bFHFrxP", "2026-10-12T22:00:00Z")],
    now,
  );
  assert.deepEqual(plan.toAdd, []);
});

test("planEventSync is a no-op when the site is current", () => {
  const existing = [row("evt-a", "2026-10-22T22:00:00Z", 0)];
  const plan = planEventSync(
    existing,
    [lumaEvent("evt-a", "2026-10-22T22:00:00Z")],
    now,
  );
  assert.deepEqual(plan, { toAdd: [], renumber: [] });
});

test("planEventSync keeps hand-ordered same-day events in place", () => {
  const existing = [
    row("evt-b", "2026-10-21T22:00:00Z", 0),
    row("evt-a", "2026-10-21T22:00:00Z", 1),
  ];
  const plan = planEventSync(existing, [], now);
  assert.deepEqual(plan.renumber, []);
});

function fakeSupabase(existing) {
  const writes = { upserts: [], updates: [], uploads: [] };
  return {
    writes,
    from() {
      return {
        select: async () => ({ data: existing, error: null }),
        upsert: async (value) => {
          writes.upserts.push(value);
          return { error: null };
        },
        update: (value) => ({
          eq: async (_column, id) => {
            writes.updates.push({ id, ...value });
            return { error: null };
          },
        }),
      };
    },
    storage: {
      from: () => ({
        upload: async (objectPath) => {
          writes.uploads.push(objectPath);
          return { error: null };
        },
        getPublicUrl: (objectPath) => ({
          data: { publicUrl: `https://storage.test/${objectPath}` },
        }),
      }),
    },
  };
}

function fakeFetch(entriesByPeriod) {
  return async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/calendar/get-items") {
      const entries = entriesByPeriod[url.searchParams.get("period")] ?? [];
      return new Response(JSON.stringify({ entries }), { status: 200 });
    }
    if (url.hostname === "images.lumacdn.com") {
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }
    // Event page without a description: the event is still added.
    return new Response("<html></html>", { status: 200 });
  };
}

test("syncLumaEvents writes new events, their covers and the new order", async () => {
  const supabase = fakeSupabase([row("evt-old", "2026-10-01T22:00:00Z", 0)]);
  const entry = {
    event: {
      api_id: "evt-new",
      name: "Holiday Party",
      url: "holiday",
      cover_url: "https://images.lumacdn.com/uploads/holiday.jpg",
      start_at: "2026-12-05T02:00:00.000Z",
      end_at: "2026-12-05T05:00:00.000Z",
      timezone: "America/Los_Angeles",
      location_type: "offline",
      geo_address_info: { city_state: "San Francisco, CA" },
    },
    hosts: [{ name: "Design Meetup" }],
    guest_count: 0,
  };
  const result = await syncLumaEvents({
    supabase,
    fetchImpl: fakeFetch({ past: [entry] }),
    now,
  });

  assert.equal(result.failed.length, 0);
  assert.deepEqual(result.added.map((e) => e.title), ["Holiday Party"]);
  assert.deepEqual(supabase.writes.uploads, ["evt-new.jpg"]);
  const [inserted] = supabase.writes.upserts;
  assert.equal(inserted.image_url, "https://storage.test/evt-new.jpg");
  assert.equal(inserted.sort_order, 0);
  assert.equal(inserted.summary, null);
  assert.equal(inserted.date_label, "December 4, 2026");
  assert.deepEqual(supabase.writes.updates, [{ id: "evt-old", sort_order: 1 }]);
});

test("syncLumaEvents dry run writes nothing", async () => {
  const supabase = fakeSupabase([]);
  const entry = {
    event: {
      api_id: "evt-new",
      name: "Holiday Party",
      url: "holiday",
      start_at: "2026-12-05T02:00:00.000Z",
    },
  };
  const result = await syncLumaEvents({
    supabase,
    fetchImpl: fakeFetch({ past: [entry] }),
    now,
    dryRun: true,
  });
  assert.equal(result.added.length, 1);
  assert.deepEqual(supabase.writes, { upserts: [], updates: [], uploads: [] });
});

test("extractDescriptionMirror reads the embedded TipTap doc", () => {
  const html = `<script>{"description_mirror": {"type":"doc","content":[{"type":"text","text":"a } b"}]}}</script>`;
  assert.deepEqual(extractDescriptionMirror(html), {
    type: "doc",
    content: [{ type: "text", text: "a } b" }],
  });
});

test("the sync route and daily workflow are wired up", async () => {
  const route = await readFile(
    path.join(root, "app/api/cron/sync-luma-events/route.ts"),
    "utf8",
  );
  assert.match(route, /isAuthorizedImportCaller/);
  assert.match(route, /syncLumaEvents/);
  const workflow = await readFile(
    path.join(root, ".github/workflows/sync-luma-events.yml"),
    "utf8",
  );
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /\/api\/cron\/sync-luma-events/);
});

test("syncLumaEvents uses the official Luma API when a key is set", async () => {
  const supabase = fakeSupabase([row("evt-old", "2026-10-01T22:00:00Z", 0)]);
  const calls = [];
  const fetchImpl = async (input, init) => {
    const url = new URL(String(input));
    calls.push(url);
    if (url.hostname === "public-api.luma.com") {
      assert.equal(init.headers["x-luma-api-key"], "key");
      if (url.pathname === "/v1/calendars/events/list") {
        if (url.searchParams.getAll("access").includes("view")) {
          return new Response("{}", { status: 400 });
        }
        return new Response(
          JSON.stringify({
            entries: [
              {
                api_id: "calev-1",
                event: {
                  api_id: "evt-new",
                  name: "Holiday Party",
                  url: "https://luma.com/holiday",
                  cover_url: "https://images.lumacdn.com/uploads/holiday.jpg",
                  start_at: "2026-12-05T02:00:00.000Z",
                  end_at: "2026-12-05T05:00:00.000Z",
                  timezone: "America/Los_Angeles",
                  location_type: "offline",
                  geo_address_json: { city_state: "San Francisco, CA" },
                },
              },
              { event: { api_id: "evt-old", name: "Old", url: "old", start_at: "2026-10-01T22:00:00Z" } },
            ],
            has_more: false,
          }),
          { status: 200 },
        );
      }
      if (url.pathname === "/v1/events/get") {
        return new Response(
          JSON.stringify({
            event: { description_md: "Join us for **cocoa**.", visibility: "public" },
            hosts: [{ name: "Ilyssa Yan" }, { name: "Joanna Chen" }],
          }),
          { status: 200 },
        );
      }
    }
    if (url.hostname === "api.lu.ma") throw new Error("public feed must not be used");
    if (url.hostname === "images.lumacdn.com") {
      return new Response(new Uint8Array([1]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }
    return new Response("rate limited", { status: 429 });
  };

  const result = await syncLumaEvents({ supabase, lumaApiKey: "key", fetchImpl, now });

  assert.deepEqual(result.failed, []);
  assert.equal(result.calendarEvents, 2);
  const [inserted] = supabase.writes.upserts;
  assert.equal(inserted.luma_url, "https://luma.com/holiday");
  assert.equal(inserted.hosts, "Ilyssa Yan & Joanna Chen");
  assert.equal(inserted.location, "San Francisco, CA");
  assert.equal(inserted.summary, "Join us for **cocoa**.");
  assert.equal(inserted.summary_html, null);
  assert.ok(!("description_md" in inserted));
  assert.deepEqual(supabase.writes.updates, [{ id: "evt-old", sort_order: 1 }]);
});

test("syncLumaEvents skips private and members-only Luma events", async () => {
  const supabase = fakeSupabase([]);
  const listed = (id, visibility) => ({
    event: {
      api_id: id,
      name: `Event ${id}`,
      url: id,
      cover_url: "https://images.lumacdn.com/uploads/x.jpg",
      start_at: "2026-12-05T02:00:00.000Z",
      end_at: "2026-12-05T05:00:00.000Z",
      ...(visibility === undefined ? {} : { visibility }),
    },
  });
  const detailVisibility = {
    "evt-public": "public",
    "evt-unlisted-in-list": "private",
  };
  const fetchImpl = async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/v1/calendars/events/list") {
      return new Response(
        JSON.stringify({
          entries: [
            listed("evt-public", "public"),
            listed("evt-private", "private"),
            listed("evt-members", "members-only"),
            listed("evt-unlisted-in-list"),
            listed("evt-SLq4jfuWfOPFC79", "private"),
          ],
        }),
        { status: 200 },
      );
    }
    if (url.pathname === "/v1/events/get") {
      const id = url.searchParams.get("event_id");
      return new Response(
        JSON.stringify({ event: { visibility: detailVisibility[id] } }),
        { status: 200 },
      );
    }
    if (url.hostname === "images.lumacdn.com") {
      return new Response(new Uint8Array([1]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }
    return new Response("nope", { status: 404 });
  };

  const result = await syncLumaEvents({ supabase, lumaApiKey: "key", fetchImpl, now });

  assert.equal(result.calendarEvents, 3);
  assert.deepEqual(result.added.map((e) => e.id).sort(), [
    "evt-SLq4jfuWfOPFC79",
    "evt-public",
  ]);
  assert.deepEqual(
    result.skipped.map((e) => [e.id, e.visibility]),
    [["evt-unlisted-in-list", "private"]],
  );
  assert.deepEqual(
    supabase.writes.upserts.map((row) => row.luma_event_id).sort(),
    ["evt-SLq4jfuWfOPFC79", "evt-public"],
  );
});
