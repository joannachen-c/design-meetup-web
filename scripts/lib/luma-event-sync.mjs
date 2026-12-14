/**
 * Keep the Supabase `events` table (the homepage's past-events shelf) in step
 * with the public Luma calendar.
 *
 * Supabase is the source of truth for what the site shows. This only adds
 * events that have ended on Luma but are missing from the table, then
 * renumbers sort_order newest-first. Rows that are already there are never
 * rewritten, so hand-curated titles, covers, galleries, sponsors and
 * non-Luma events (Partiful) stay exactly as they are.
 *
 * Runs daily from /api/cron/sync-luma-events, which GitHub Actions calls.
 *
 * Luma data comes from the official API (LUMA_API_KEY, already used for member
 * approvals). The unauthenticated calendar JSON feed that sync:luma uses
 * answers 429 to requests from Vercel, so it is only a fallback for local runs
 * without a key.
 */

import {
  coverImageUrl,
  fetchCalendarEvents,
  formatDateLabel,
  formatHosts,
  hasEnded,
  sortEvents,
} from "./luma-calendar.mjs";
import { scrapeDescription } from "./luma-description.mjs";
import { applyPastTenseToEvent } from "./past-tense.mjs";

const COVER_BUCKET = "event-covers";

/**
 * Luma events that must never be added, even if Luma lists them as public.
 * Add an event's id here after removing it from the site by hand, or the
 * next sync puts it back.
 */
export const EXCLUDED_EVENT_IDS = new Set([
  "evt-kdcS2vk3bFHFrxP", // Adobe x Design Meetup (Oct 12, 2026): placeholder planning notes
]);

/**
 * Non-public Luma events that should still be on the site, such as
 * invite-only events with a public recap.
 */
export const INCLUDED_PRIVATE_EVENT_IDS = new Set([
  "evt-SLq4jfuWfOPFC79", // Design Meetup x Notion Designer Lunch & Learn (Mar 7, 2026)
]);
const LUMA_API_BASE = "https://public-api.luma.com";

function lumaEventUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) {
    try {
      const parsed = new URL(url);
      return `https://luma.com${parsed.pathname}`;
    } catch {
      return null;
    }
  }
  return `https://luma.com/${url.replace(/^\//, "")}`;
}

function apiLocation(event) {
  const type = event.location_type;
  if (type && !["offline", "missing", "unknown"].includes(type)) return "Online";
  const geo = event.geo_address_json ?? event.geo_address_info;
  return geo?.city_state ?? geo?.city ?? geo?.region ?? null;
}

/** Flatten an official-API event into the shape the events table stores. */
export function normalizeApiEvent(raw) {
  const event = raw?.event ?? raw;
  const id = event?.api_id ?? event?.id;
  const luma_url = lumaEventUrl(event?.url);
  if (!id || !event.name || !luma_url || !event.start_at) return null;
  return {
    luma_event_id: id,
    luma_url,
    title: event.name,
    date_label: formatDateLabel(event.start_at, event.timezone),
    starts_at: event.start_at,
    ends_at: event.end_at ?? null,
    timezone: event.timezone ?? null,
    location: apiLocation(event),
    hosts: formatHosts(raw?.hosts ?? event.hosts),
    image_url: coverImageUrl(event.cover_url),
    guest_count: 0,
    description_md: event.description_md ?? null,
    visibility: event.visibility ?? null,
  };
}

/**
 * Only public events belong on the site. Private and members-only events
 * (drafts, invite-only dinners, placeholders) are on the calendar for hosts
 * but were never meant to be listed. An event whose visibility can't be
 * confirmed is left off too; the next run tries again.
 */
export function isPublicEvent(event) {
  return (
    event?.visibility === "public" ||
    INCLUDED_PRIVATE_EVENT_IDS.has(event?.luma_event_id)
  );
}

export function createLumaApi({ apiKey, fetchImpl = fetch }) {
  async function get(path, query) {
    const url = new URL(path, LUMA_API_BASE);
    for (const [key, value] of query) url.searchParams.append(key, value);
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetchImpl(url, {
        headers: { accept: "application/json", "x-luma-api-key": apiKey },
        cache: "no-store",
      });
      if (response.ok) return response.json();
      if (response.status === 429 && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 2 ** attempt * 1_000));
        continue;
      }
      const error = new Error(`Luma GET ${url.pathname} returned ${response.status}`);
      error.status = response.status;
      throw error;
    }
  }

  return {
    /** Every event on the calendar that has started before `before`. */
    async listPastEvents(before) {
      const events = [];
      let cursor;
      let includeView = true;
      for (;;) {
        const query = [
          ["before", before.toISOString()],
          ["pagination_limit", "100"],
          ["sort_column", "start_at"],
          ["sort_direction", "desc"],
          // Include events other hosts manage that are listed on our calendar.
          ["access", "manage"],
          ...(includeView ? [["access", "view"]] : []),
        ];
        if (cursor) query.push(["pagination_cursor", cursor]);
        let page;
        try {
          page = await get("/v1/calendars/events/list", query);
        } catch (error) {
          // Older keys may not accept access=view; fall back to managed events.
          if (error.status === 400 && includeView && !cursor) {
            includeView = false;
            continue;
          }
          throw error;
        }
        for (const entry of page.entries ?? []) {
          const event = normalizeApiEvent(entry);
          // Drop known non-public events early; events whose list entry has
          // no visibility are checked against the event detail before insert.
          if (event && (event.visibility === null || isPublicEvent(event))) {
            events.push(event);
          }
        }
        cursor = page.has_more && page.next_cursor ? page.next_cursor : undefined;
        if (!cursor) return events;
      }
    },

    /** Event detail, for the host names the list leaves out. */
    async getEvent(eventId) {
      return get("/v1/events/get", [["event_id", eventId]]);
    },
  };
}

async function loadCalendar({ lumaApi, fetchImpl, now }) {
  if (lumaApi) return lumaApi.listPastEvents(now);
  const [past, future] = await Promise.all([
    fetchCalendarEvents("past", { fetchImpl }),
    fetchCalendarEvents("future", { fetchImpl }),
  ]);
  return [...past, ...future];
}

/**
 * Decide what to change. Pure, so the rules are testable offline.
 *
 * @param existing rows from `events` (luma_event_id, starts_at, sort_order)
 * @param calendar normalized Luma calendar events (past and future)
 */
export function planEventSync(existing, calendar, now = new Date()) {
  const known = new Set(existing.map((row) => row.luma_event_id));
  const seen = new Set();
  const toAdd = [];
  for (const event of calendar) {
    if (
      known.has(event.luma_event_id) ||
      seen.has(event.luma_event_id) ||
      EXCLUDED_EVENT_IDS.has(event.luma_event_id)
    ) {
      continue;
    }
    seen.add(event.luma_event_id);
    if (hasEnded(event, now)) toAdd.push(event);
  }

  // sortEvents keeps the existing relative order for same-day ties, so start
  // from the order the shelf already has.
  const current = [...existing].sort((a, b) => a.sort_order - b.sort_order);
  const ordered = sortEvents([...current, ...toAdd]);
  const before = new Map(
    existing.map((row) => [row.luma_event_id, row.sort_order]),
  );
  const renumber = ordered
    .filter(
      (event) =>
        before.has(event.luma_event_id) &&
        before.get(event.luma_event_id) !== event.sort_order,
    )
    .map(({ luma_event_id, sort_order }) => ({ luma_event_id, sort_order }));
  const additions = ordered.filter((event) => !before.has(event.luma_event_id));

  return { toAdd: additions, renumber };
}

function coverExtension(contentType) {
  if (contentType.includes("jpeg") || contentType.includes("jpg")) return "jpg";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("avif")) return "avif";
  return "png";
}

// Same storage layout as seed:events, so a later re-seed overwrites in place.
async function uploadCover(supabase, event, fetchImpl) {
  if (!event.image_url) throw new Error("Luma event has no cover image");
  const response = await fetchImpl(event.image_url);
  if (!response.ok) {
    throw new Error(`Cover download returned ${response.status}`);
  }
  const contentType = response.headers.get("content-type") || "image/jpeg";
  const bytes = new Uint8Array(await response.arrayBuffer());
  const objectPath = `${event.luma_event_id}.${coverExtension(contentType)}`;
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(objectPath, bytes, {
      contentType,
      upsert: true,
      cacheControl: "31536000",
    });
  if (error) throw new Error(`Cover upload failed: ${error.message}`);
  return supabase.storage.from(COVER_BUCKET).getPublicUrl(objectPath).data
    .publicUrl;
}

async function buildRow(supabase, event, fetchImpl, now, lumaApi) {
  if (lumaApi) {
    let detail;
    try {
      detail = await lumaApi.getEvent(event.luma_event_id);
    } catch (error) {
      throw new Error(
        `Could not confirm the event is public: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
    const visibility =
      detail?.event?.visibility ?? detail?.visibility ?? event.visibility;
    if (!isPublicEvent({ luma_event_id: event.luma_event_id, visibility })) {
      return { skipped: visibility ?? "unknown" };
    }
    try {
      const hosts = formatHosts(detail?.hosts ?? detail?.event?.hosts);
      if (hosts) event = { ...event, hosts };
      const description = detail?.event?.description_md ?? detail?.description_md;
      if (description && !event.description_md) {
        event = { ...event, description_md: description };
      }
    } catch (error) {
      console.warn(
        `[sync-luma-events] no detail for ${event.luma_event_id}: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
  }

  let summary = null;
  let summary_html = null;
  try {
    ({ summary, summary_html } = await scrapeDescription(
      event.luma_url,
      event.title,
      { fetchImpl },
    ));
  } catch (error) {
    // A missing description should not keep the event off the site. Fall back
    // to the API's Markdown, shown as plain text.
    summary = event.description_md?.trim() || null;
    console.warn(
      `[sync-luma-events] no description for ${event.luma_event_id}: ${
        error instanceof Error ? error.message : error
      }`,
    );
  }

  const withSummary = applyPastTenseToEvent(
    { ...event, summary, summary_html },
    now,
  );
  const image_url = await uploadCover(supabase, event, fetchImpl);

  return {
    luma_event_id: event.luma_event_id,
    luma_url: event.luma_url,
    title: event.title,
    date_label: event.date_label,
    starts_at: event.starts_at,
    ends_at: event.ends_at,
    timezone: event.timezone,
    location: event.location,
    hosts: event.hosts,
    summary: withSummary.summary || null,
    summary_html: withSummary.summary_html || null,
    image_url,
    guest_count: event.guest_count ?? 0,
    sort_order: event.sort_order,
    updated_at: now.toISOString(),
  };
}

/**
 * Fetch Luma, compare with Supabase, and write the difference.
 * Never throws for a single bad event: it is reported in `failed` and the
 * next run retries it.
 */
export async function syncLumaEvents({
  supabase,
  lumaApiKey = null,
  fetchImpl = fetch,
  now = new Date(),
  dryRun = false,
}) {
  const lumaApi = lumaApiKey ? createLumaApi({ apiKey: lumaApiKey, fetchImpl }) : null;
  const calendar = await loadCalendar({ lumaApi, fetchImpl, now });

  const { data: existing, error } = await supabase
    .from("events")
    .select("luma_event_id, starts_at, sort_order");
  if (error) throw new Error(`Could not read events: ${error.message}`);

  const plan = planEventSync(existing ?? [], calendar, now);
  const result = {
    calendarEvents: calendar.length,
    siteEvents: existing?.length ?? 0,
    added: [],
    skipped: [],
    failed: [],
    renumbered: plan.renumber.length,
    dryRun,
  };

  if (dryRun) {
    result.added = plan.toAdd.map((event) => ({
      id: event.luma_event_id,
      title: event.title,
      date: event.date_label,
    }));
    return result;
  }

  // Insert first so a renumber never points at rows that failed to land.
  const failedIds = new Set();
  for (const event of plan.toAdd) {
    try {
      const row = await buildRow(supabase, event, fetchImpl, now, lumaApi);
      if (row.skipped) {
        result.skipped.push({
          id: event.luma_event_id,
          title: event.title,
          date: event.date_label,
          visibility: row.skipped,
        });
        continue;
      }
      const { error: insertError } = await supabase
        .from("events")
        .upsert(row, { onConflict: "luma_event_id" });
      if (insertError) throw new Error(insertError.message);
      result.added.push({
        id: event.luma_event_id,
        title: event.title,
        date: event.date_label,
      });
    } catch (syncError) {
      failedIds.add(event.luma_event_id);
      result.failed.push({
        id: event.luma_event_id,
        title: event.title,
        error: syncError instanceof Error ? syncError.message : String(syncError),
      });
    }
  }

  for (const { luma_event_id, sort_order } of plan.renumber) {
    const { error: updateError } = await supabase
      .from("events")
      .update({ sort_order })
      .eq("luma_event_id", luma_event_id);
    if (updateError) {
      result.failed.push({
        id: luma_event_id,
        title: luma_event_id,
        error: `sort_order update failed: ${updateError.message}`,
      });
    }
  }

  return result;
}
