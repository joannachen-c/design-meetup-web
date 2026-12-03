import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BingoTab } from "@/components/bingo/BingoTab";
import { seasonPhase } from "@/lib/bingo";
import { bingoVisible, getBingoCard, listBingoMembers, pendingCelebration } from "@/lib/bingo-service";
import { isOrganizerSession, requirePaidMembership } from "@/lib/portal-access";

export const metadata: Metadata = {
  title: "Coffee Chat Bingo",
  robots: { index: false, follow: false },
};

export default async function PortalBingoPage() {
  const user = await requirePaidMembership("/portal/bingo");
  if (!(await bingoVisible(await isOrganizerSession(user)))) notFound();

  const [entries, members, celebration] = await Promise.all([
    getBingoCard(user.id),
    listBingoMembers(),
    pendingCelebration(user.id),
  ]);

  return (
    <BingoTab
      viewerId={user.id}
      entries={entries}
      members={members}
      phase={seasonPhase()}
      celebration={celebration}
    />
  );
}
