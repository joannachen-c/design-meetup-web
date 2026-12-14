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
 */

import { fetchCalendarEvents, hasEnded, sortEvents } from "./luma-calendar.mjs";
import { scrapeDescription } from "./luma-description.mjs";
import { applyPastTenseToEvent } from "./past-tense.mjs";

const COVER_BUCKET = "event-covers";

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
    if (known.has(event.luma_event_id) || seen.has(event.luma_event_id)) continue;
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

async function buildRow(supabase, event, fetchImpl, now) {
  let summary = null;
  let summary_html = null;
  try {
    ({ summary, summary_html } = await scrapeDescription(
      event.luma_url,
      event.title,
      { fetchImpl },
    ));
  } catch (error) {
    // A missing description should not keep the event off the site.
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
  fetchImpl = fetch,
  now = new Date(),
  dryRun = false,
}) {
  const [past, future] = await Promise.all([
    fetchCalendarEvents("past", { fetchImpl }),
    fetchCalendarEvents("future", { fetchImpl }),
  ]);

  const { data: existing, error } = await supabase
    .from("events")
    .select("luma_event_id, starts_at, sort_order");
  if (error) throw new Error(`Could not read events: ${error.message}`);

  const plan = planEventSync(existing ?? [], [...past, ...future], now);
  const result = {
    calendarEvents: past.length + future.length,
    siteEvents: existing?.length ?? 0,
    added: [],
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
      const row = await buildRow(supabase, event, fetchImpl, now);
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
