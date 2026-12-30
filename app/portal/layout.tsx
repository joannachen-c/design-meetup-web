import { headers } from "next/headers";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { requireUser } from "@/lib/auth";
import { BingoDemoBar } from "@/components/bingo/BingoDemoBar";
import { bingoDemoOn, demoDb } from "@/lib/bingo-db";
import { bingoVisible, listBingoNotifications } from "@/lib/bingo-service";
import { displayNameFromEmail } from "@/lib/membership";
import {
  ensureProfile,
  getProfile,
  maybeUpgradeGraduatedStudent,
  userHasPortalAccess,
} from "@/lib/membership-service";
import { isOrganizerSession } from "@/lib/portal-access";
import { originFromHeaders, siteUrl } from "@/lib/site";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("/portal");
  await ensureProfile({ id: user.id, email: user.email });
  await maybeUpgradeGraduatedStudent({
    userId: user.id,
    origin: originFromHeaders(await headers()) ?? siteUrl,
  });
  const profile = await getProfile(user.id);
  const displayName =
    profile?.displayName?.trim() ||
    displayNameFromEmail(user.email || "member");
  const paid = await userHasPortalAccess(user.id);
  const organizer = await isOrganizerSession(user);
  // Coffee Chat Bingo: organizers see it before launch (COFFEE_CHAT_BINGO=on).
  const bingo = paid && (await bingoVisible(organizer));
  const notifications = bingo ? await listBingoNotifications(user.id) : [];

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <PortalHeader
        displayName={displayName}
        avatarUrl={profile?.avatarUrl ?? null}
        paid={paid}
        organizer={organizer}
        bingo={bingo}
        notifications={notifications}
      />
      {children}
      {bingo && bingoDemoOn() ? (
        <BingoDemoBar stageId={demoDb().stageId} slackPosts={demoDb().slackPosts.slice(-2)} />
      ) : null}
    </div>
  );
}
