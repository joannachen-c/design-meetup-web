import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BingoTab } from "@/components/bingo/BingoTab";
import { seasonPhase } from "@/lib/bingo";
import { bingoToday } from "@/lib/bingo-db";
import { bingoVisible, freshApprovals, getBingoCard, listBingoMembers, pendingCelebration, viewerFirstName } from "@/lib/bingo-service";
import { isOrganizerSession, requirePaidMembership } from "@/lib/portal-access";

export const metadata: Metadata = {
  title: "Coffee Chat Bingo",
  robots: { index: false, follow: false },
};

export default async function PortalBingoPage() {
  const user = await requirePaidMembership("/portal/bingo");
  if (!(await bingoVisible(await isOrganizerSession(user)))) notFound();

  const [entries, members, celebration, fresh, viewerFirst] = await Promise.all([
    getBingoCard(user.id),
    listBingoMembers(),
    pendingCelebration(user.id),
    freshApprovals(user.id),
    viewerFirstName(user.id),
  ]);

  const today = bingoToday();
  return (
    <BingoTab
      viewerId={user.id}
      viewerFirst={viewerFirst}
      entries={entries}
      members={members}
      today={today}
      phase={seasonPhase(today)}
      celebration={celebration}
      freshLogIds={fresh}
    />
  );
}
