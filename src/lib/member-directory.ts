import { listApprovedSignupEmails } from "./approved-signups-store";
import { createAdminClient } from "./auth";
import { cohortForEmail, cohortJoinedAt, type Cohort } from "./cohort";
import { displayNameFromEmail, hasPortalAccess, normalizeMembershipStatus } from "./membership";
import { DEMO_EMAIL } from "./membership-service";
import { memberSinceLabel } from "./slack-join-dates";

/** What other members see on someone's card. No email or socials. */
export type DirectoryMember = {
  id: string;
  name: string;
  firstName: string;
  avatarUrl: string | null;
  school: string | null;
  year: string | null;
  company: string | null;
  position: string | null;
  location: string | null;
  cohort: Cohort | null;
  memberSince: string | null;
};

type Row = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  school: string | null;
  year: string | null;
  company: string | null;
  position: string | null;
  location: string | null;
  created_at: string | null;
};

/** Members with portal access, for the Community directory. */
export async function listDirectoryMembers(): Promise<DirectoryMember[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("memberships")
    .select("status,profiles(id,email,display_name,avatar_url,school,year,company,position,location,created_at)");
  if (error) throw new Error(`Could not load members: ${error.message}`);

  const rows = (data ?? []).flatMap((row) => {
    if (!hasPortalAccess(normalizeMembershipStatus(row.status as string))) return [];
    const profile = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as Row | null;
    const email = (profile?.email || "").trim().toLowerCase();
    return profile && email !== DEMO_EMAIL ? [{ ...profile, email }] : [];
  });

  const emails = rows.map((row) => row.email).filter(Boolean);
  const [approved, joined] = await Promise.all([
    listApprovedSignupEmails()
      .then((list) => new Set(list.map((email) => email.trim().toLowerCase())))
      .catch(() => new Set<string>()),
    emails.length
      ? admin
          .from("slack_members")
          .select("email,joined_at")
          .in("email", emails)
          .then(({ data: joinedRows }) => new Map((joinedRows ?? []).map((r) => [r.email as string, r.joined_at as string])))
      : Promise.resolve(new Map<string, string>()),
  ]);

  return rows
    .map((row) => {
      const name = row.display_name?.trim() || displayNameFromEmail(row.email || "member");
      const cohort = cohortForEmail(row.email) ?? (row.email && approved.has(row.email) ? 1 : null);
      return {
        id: row.id,
        name,
        firstName: name.split(/\s+/)[0] || name,
        avatarUrl: row.avatar_url,
        school: row.school,
        year: row.year,
        company: row.company,
        position: row.position,
        location: row.location,
        cohort,
        memberSince: memberSinceLabel(cohortJoinedAt(cohort) ?? joined.get(row.email ?? ""), row.created_at),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
