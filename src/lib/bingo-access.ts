import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import { bingoVisible } from "./bingo-service";
import { userHasPortalAccess } from "./membership-service";
import { isOrganizerSession } from "./portal-access";

/** The signed-in member for a bingo API call, or the response to send instead. */
export async function bingoCaller(): Promise<
  { user: User; organizer: boolean; response?: never } | { user?: never; organizer?: never; response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) return { response: NextResponse.json({ error: "Sign in first." }, { status: 401 }) };
  if (!(await userHasPortalAccess(user.id))) {
    return { response: NextResponse.json({ error: "Bingo is for members." }, { status: 403 }) };
  }
  const organizer = await isOrganizerSession(user);
  if (!(await bingoVisible(organizer))) {
    return { response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { user, organizer };
}
