import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { markBingoNotificationsRead } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** Opening the bell marks approvals and declines as read. Requests stay until answered. */
export async function PATCH() {
  const caller = await bingoCaller();
  if (caller.response) return caller.response;
  await markBingoNotificationsRead(caller.user.id);
  return NextResponse.json({ ok: true });
}
