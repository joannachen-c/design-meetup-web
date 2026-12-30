import { createAdminClient } from "./auth";
import { supabaseAuthConfigured } from "./auth-session";
import { seasonToday } from "./bingo";
import { DEMO_TODAY, createDemoDb, type DemoDb } from "./bingo-demo-db";

/**
 * `npm run dev:bingo`: Bingo on sample data, for looking at it locally. Only
 * ever on under `next dev` with no Supabase keys, so it can't reach a deployed
 * site or mix with real members.
 */
export function bingoDemoOn() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.BINGO_DEMO?.trim().toLowerCase() === "on" &&
    !supabaseAuthConfigured()
  );
}

// On globalThis so pages, API routes and hot reloads share one copy.
const store = globalThis as typeof globalThis & { __bingoDemoDb?: DemoDb };
export const demoDb = () => (store.__bingoDemoDb ??= createDemoDb());

/** Supabase, or the in-memory stand-in while the demo is on. */
export function bingoDb() {
  return bingoDemoOn() ? (demoDb() as unknown as ReturnType<typeof createAdminClient>) : createAdminClient();
}

/** Today in the season's time zone; the demo pretends it's mid-season. */
export const bingoToday = (now = new Date()) => (bingoDemoOn() ? DEMO_TODAY : seasonToday(now));
