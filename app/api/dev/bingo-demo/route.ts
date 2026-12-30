import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { bingoDb, bingoDemoOn, demoDb } from "@/lib/bingo-db";
import { answerBingoRequest } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** Plays the other member in `npm run dev:bingo`, through the same code real answers use. */
export async function POST(request: Request) {
  if (!bingoDemoOn()) return new NextResponse(null, { status: 404 });
  const caller = await bingoCaller();
  if (caller.response) return caller.response;

  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action === "reset") {
    demoDb().reset();
    return NextResponse.json({ ok: true });
  }
  if (body?.action !== "approve" && body?.action !== "decline") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const { data } = await bingoDb()
    .from("coffee_chat_logs")
    .select("id,partner_id")
    .eq("logger_id", caller.user.id)
    .eq("status", "pending");
  for (const log of data ?? []) {
    await answerBingoRequest({
      logId: log.id as string,
      userId: log.partner_id as string,
      action: body.action,
      reason: "Wrong person",
    });
  }
  return NextResponse.json({ ok: true, answered: data?.length ?? 0 });
}
