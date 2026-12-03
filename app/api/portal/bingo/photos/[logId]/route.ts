import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { getBingoPhoto } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** A chat photo, for the two people on the chat and organizers only. */
export async function GET(_request: Request, context: { params: Promise<{ logId: string }> }) {
  const caller = await bingoCaller();
  if (caller.response) return caller.response;

  const { logId } = await context.params;
  const photo = await getBingoPhoto(logId, caller.user.id, caller.organizer);
  if (!photo) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new NextResponse(new Uint8Array(photo.bytes), {
    status: 200,
    headers: { "Content-Type": photo.contentType, "Cache-Control": "private, max-age=3600" },
  });
}
