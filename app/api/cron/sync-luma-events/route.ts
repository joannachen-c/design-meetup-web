import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { syncLumaEvents } from "../../../../scripts/lib/luma-event-sync.mjs";
import {
  serviceRoleKey,
  supabaseAuthConfigured,
  supabaseUrl,
} from "@/lib/auth-session";
import { lumaApiKey } from "@/lib/luma-member-approvals";
import {
  bearerTokenFromHeader,
  isAuthorizedImportCaller,
} from "@/lib/vercel-project-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Adds events that have ended on Luma to the past-events shelf. Called daily
// by .github/workflows/sync-luma-events.yml; ?dry_run=1 reports without writing.
async function handle(request: Request) {
  const token = bearerTokenFromHeader(request.headers.get("authorization"));
  if (!(await isAuthorizedImportCaller(token))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!supabaseAuthConfigured()) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY is not set" },
      { status: 503 },
    );
  }

  const dryRun = new URL(request.url).searchParams.get("dry_run") === "1";
  try {
    const supabase = createClient(supabaseUrl(), serviceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const result = await syncLumaEvents({
      supabase,
      lumaApiKey: lumaApiKey() || null,
      dryRun,
    });
    if (!dryRun && (result.added.length > 0 || result.renumbered > 0)) {
      revalidatePath("/");
    }
    return NextResponse.json({ ok: result.failed.length === 0, ...result });
  } catch (error) {
    console.error("[sync-luma-events] sync failed", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "unknown error" },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
