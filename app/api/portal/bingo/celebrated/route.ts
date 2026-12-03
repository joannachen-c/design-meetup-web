import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { markCelebrated } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** The member has seen their bingo celebration; don't show it again. */
export async function POST() {
  const caller = await bingoCaller();
  if (caller.response) return caller.response;
  await markCelebrated(caller.user.id);
  return NextResponse.json({ ok: true });
}
