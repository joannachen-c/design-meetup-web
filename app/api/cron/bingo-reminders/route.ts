import { NextResponse } from "next/server";
import { bingoFlagOn, bingoTablesAvailable, runBingoReminders } from "@/lib/bingo-service";
import { bearerTokenFromHeader, isAuthorizedImportCaller } from "@/lib/vercel-project-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Daily. Posts a Coffee Chat Bingo reminder in the channel on the dates in src/lib/bingo.ts. */
async function handle(request: Request) {
  const token = bearerTokenFromHeader(request.headers.get("authorization"));
  if (!(await isAuthorizedImportCaller(token))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!bingoFlagOn() || !(await bingoTablesAvailable())) {
    return NextResponse.json({ ok: true, skipped: "bingo is off" });
  }
  return NextResponse.json({ ok: true, ...(await runBingoReminders()) });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
