import type { SupabaseClient } from "@supabase/supabase-js";

export type SyncedEvent = { id: string; title: string; date?: string };

export type LumaEventSyncResult = {
  calendarEvents: number;
  siteEvents: number;
  added: SyncedEvent[];
  skipped: (SyncedEvent & { visibility: string })[];
  failed: (SyncedEvent & { error: string })[];
  renumbered: number;
  dryRun: boolean;
};

export function syncLumaEvents(options: {
  supabase: SupabaseClient;
  lumaApiKey?: string | null;
  fetchImpl?: typeof fetch;
  now?: Date;
  dryRun?: boolean;
}): Promise<LumaEventSyncResult>;

export function planEventSync(
  existing: { luma_event_id: string; starts_at: string; sort_order: number }[],
  calendar: Record<string, unknown>[],
  now?: Date,
): {
  toAdd: Record<string, unknown>[];
  renumber: { luma_event_id: string; sort_order: number }[];
};
