import { NextResponse } from "next/server";
import { bingoCaller } from "@/lib/bingo-access";
import { createBingoLog } from "@/lib/bingo-service";

export const runtime = "nodejs";

/** Log a coffee chat: multipart form with squareId, partnerId, chattedOn (YYYY-MM-DD) and photo. */
export async function POST(request: Request) {
  const caller = await bingoCaller();
  if (caller.response) return caller.response;

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Something went wrong. Try again?" }, { status: 400 });
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const photo = form.get("photo");

  const result = await createBingoLog({
    loggerId: caller.user.id,
    partnerId: text("partnerId"),
    squareId: text("squareId"),
    chattedOn: text("chattedOn"),
    photo: photo instanceof File ? photo : null,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
