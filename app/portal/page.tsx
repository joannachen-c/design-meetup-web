import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Toast } from "@/components/Toast";
import { BingoPreview, TeamSection } from "@/components/bingo/BingoPreview";
import { BingoStamp } from "@/components/bingo/BingoWin";
import { ManageBillingButton } from "@/components/portal/ManageBillingButton";
import { MemberIdCard } from "@/components/portal/MemberIdCard";
import { SlackJoinCard } from "@/components/portal/SlackJoinCard";
import { SubscribeButtons } from "@/components/portal/SubscribeButtons";
import { requireUser } from "@/lib/auth";
import { completedLines } from "@/lib/bingo";
import { bingoVisible, getBingoCard } from "@/lib/bingo-service";
import { cohortForMember } from "@/lib/approved-signups-store";
import { cohortJoinedAt } from "@/lib/cohort";
import { shouldApplyCompCoupon } from "@/lib/comp-membership";
import {
  TIER_CATALOG,
  displayNameFromEmail,
  firstNameFromDisplay,
  membershipStatusLabel,
} from "@/lib/membership";
import {
  ensureProfile,
  getMembership,
  getProfile,
  stripeConfigured,
  syncMembershipFromCheckoutSession,
  userHasPortalAccess,
} from "@/lib/membership-service";
import { isOrganizerSession } from "@/lib/portal-access";
import { memberSinceLabel } from "@/lib/slack-join-dates";
import { getSlackJoinedAt } from "@/lib/slack-members";

export const metadata: Metadata = {
  title: "Portal",
  robots: { index: false, follow: false },
};

export default async function PortalHomePage({
  searchParams,
}: {
  searchParams: Promise<{
    subscribed?: string;
    mock?: string;
    tier?: string;
    session_id?: string;
    canceled?: string;
    checkout_error?: string;
  }>;
}) {
  const user = await requireUser("/portal");
  await ensureProfile({ id: user.id, email: user.email });
  const params = await searchParams;

  if (params.session_id) {
    await syncMembershipFromCheckoutSession({
      userId: user.id,
      sessionId: params.session_id,
    });
  }

  if (!(await userHasPortalAccess(user.id))) {
    redirect("/portal/subscribe");
  }

  const membership = await getMembership(user.id);
  const profile = await getProfile(user.id);
  const displayName =
    profile?.displayName?.trim() ||
    displayNameFromEmail(user.email || "member");
  const firstName = firstNameFromDisplay(displayName, user.email || "member");
  const memberEmail = profile?.email || user.email;
  const cohort = await cohortForMember(memberEmail);
  const joinedAt =
    cohortJoinedAt(cohort) ?? (await getSlackJoinedAt(memberEmail));
  const memberSince = memberSinceLabel(joinedAt, profile?.createdAt);
  const hasJoinedSlack = Boolean(await getSlackJoinedAt(memberEmail));
  const bingo = await bingoVisible(await isOrganizerSession(user));
  const bingoEntries = bingo ? await getBingoCard(user.id) : [];
  const bingoWinner =
    completedLines(
      bingoEntries.filter((entry) => entry.status === "approved").map((entry) => entry.squareId),
    ).length > 0;

  const renews = membership?.currentPeriodEnd
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(membership.currentPeriodEnd))
    : "—";

  const summary = membership
    ? [
        {
          label: "Current tier",
          value: TIER_CATALOG[membership.tier].name,
          note: TIER_CATALOG[membership.tier].priceLabel,
        },
        {
          label: "Status",
          value: membershipStatusLabel(membership.status),
          note: membership.cancelAtPeriodEnd
            ? "Cancels at period end"
            : "Renews automatically, every month",
        },
        {
          label: "Billing renews",
          value: renews,
          note: stripeConfigured() ? "Billed through Stripe" : null,
          action: true,
        },
      ]
    : null;

  return (
    <main className="w-full px-[clamp(20px,6vw,96px)] pt-[clamp(32px,5vw,64px)] pb-24">
      {params.checkout_error ? (
        <Toast className="mb-8" variant="danger">
          Couldn&apos;t start checkout. Please try again.
        </Toast>
      ) : null}
      {params.canceled ? (
        <Toast className="mb-8">
          Checkout canceled — pick a plan when you&apos;re ready.
        </Toast>
      ) : null}

      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 lg:mb-16 lg:flex-nowrap lg:items-start lg:gap-10">
        <div className="min-w-0 flex-1">
          <h1 className="m-0 max-w-[14ch] text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em] text-balance">
            Welcome back,
            <br />
            {firstName}.
          </h1>
        </div>
        <div className="relative w-full shrink-0 lg:w-[540px]">
          <MemberIdCard
            displayName={displayName}
            avatarUrl={profile?.avatarUrl ?? null}
            school={profile?.school}
            year={profile?.year}
            company={profile?.company}
            position={profile?.position}
            location={profile?.location}
            website={profile?.website}
            instagram={profile?.instagram}
            x={profile?.x}
            linkedin={profile?.linkedin}
            youtube={profile?.youtube}
            github={profile?.github}
            memberSince={memberSince}
            cohort={cohort}
          />
          {bingoWinner ? (
            <BingoStamp className="pointer-events-none absolute -top-5 -right-3 z-10 sm:-right-5" />
          ) : null}
        </div>
      </div>

      <div className="mb-12 grid gap-3 lg:mb-16">
        <SlackJoinCard joined={hasJoinedSlack} />
        {bingo ? <BingoPreview entries={bingoEntries} /> : null}
      </div>

      <h2 className="m-0 mb-6 text-xl font-bold tracking-[-0.04em]">
        Membership
      </h2>
      <SubscribeButtons
        currentTier={membership?.tier ?? null}
        comped={shouldApplyCompCoupon(user.email ?? "")}
      />

      {summary ? (
        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {summary.map((item) => (
            <div
              key={item.label}
              className="flex flex-col rounded-[20px] bg-gray-100 p-6"
            >
              <p className="m-0 mb-4 text-sm font-bold text-muted">
                {item.label}
              </p>
              <p className="m-0 text-[32px] font-bold leading-[1.02] tracking-[-0.06em] normal-case">
                {item.value}
              </p>
              {item.note ? (
                <p className="mt-1 mb-0 text-base text-subtle normal-case">
                  {item.note}
                </p>
              ) : (
                <p className="mt-1 mb-0 text-base invisible" aria-hidden>
                  &nbsp;
                </p>
              )}
              <div className="mt-auto flex min-h-11 items-end justify-end pt-6">
                {"action" in item && item.action ? (
                  <ManageBillingButton />
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {bingo ? <TeamSection /> : null}
    </main>
  );
}
