import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { answerBingoRequest } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** Approve or decline a chat someone logged with you. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const caller = await bingoCaller();
  if (caller.response) return caller.response;

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    reason?: unknown;
    addBackSquareId?: unknown;
  } | null;
  if (body?.action !== "approve" && body?.action !== "decline") {
    return NextResponse.json({ error: "Approve or decline?" }, { status: 400 });
  }

  const result = await answerBingoRequest({
    logId: id,
    userId: caller.user.id,
    action: body.action,
    reason: body.reason,
    addBackSquareId: typeof body.addBackSquareId === "string" ? body.addBackSquareId : null,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, addedBack: Boolean(result.addedBack) });
}
