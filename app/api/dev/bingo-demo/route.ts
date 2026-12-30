import { NextResponse } from "next/server";
import { signInDemoAccount } from "@/lib/auth";
import { bingoCaller } from "@/lib/bingo-access";
import { bingoDb, bingoDemoOn, demoDb } from "@/lib/bingo-db";
import { DEMO_STAGES } from "@/lib/bingo-demo-stages";
import { answerBingoRequest } from "@/lib/bingo-service";
import { ensureDemoMembership } from "@/lib/membership-service";

export const runtime = "nodejs";

/** Signs you in as the demo member and opens the page you were going to. */
export async function GET(request: Request) {
  if (!bingoDemoOn()) return new NextResponse(null, { status: 404 });
  const user = await signInDemoAccount();
  await ensureDemoMembership(user.email, user.id);
  const next = new URL(request.url).searchParams.get("next") ?? "";
  // Relative, so the browser stays on whichever localhost name it used.
  const location = /^\/(?![/\\])/.test(next) ? next : "/portal/bingo";
  return new NextResponse(null, { status: 307, headers: { Location: location } });
}

/** Jumps to a stage, or answers as the other member, through the same code real answers use. */
export async function POST(request: Request) {
  if (!bingoDemoOn()) return new NextResponse(null, { status: 404 });
  const caller = await bingoCaller();
  if (caller.response) return caller.response;

  const body = (await request.json().catch(() => null)) as { action?: unknown; stage?: unknown } | null;
  if (body?.stage !== undefined) {
    const stage = DEMO_STAGES.find((item) => item.id === body.stage);
    if (!stage) return NextResponse.json({ error: "Unknown stage" }, { status: 400 });
    demoDb().load(stage);
    if (stage.thenAnswer) await answerForOthers(caller.user.id, stage.thenAnswer);
    return NextResponse.json({ ok: true });
  }
  if (body?.action !== "approve" && body?.action !== "decline") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, answered: await answerForOthers(caller.user.id, body.action) });
}

async function answerForOthers(userId: string, action: "approve" | "decline") {
  const { data } = await bingoDb()
    .from("coffee_chat_logs")
    .select("id,partner_id")
    .eq("logger_id", userId)
    .eq("status", "pending");
  for (const log of data ?? []) {
    await answerBingoRequest({
      logId: log.id as string,
      userId: log.partner_id as string,
      action,
      reason: "Wrong person",
    });
  }
  return data?.length ?? 0;
}
