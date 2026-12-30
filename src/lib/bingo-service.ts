import { after } from "next/server";
import { supabaseAuthConfigured } from "./auth-session";
import {
  BINGO_CHANNEL,
  BINGO_SEASON,
  BINGO_SQUARES,
  bingoAnnouncement,
  chatAnnouncement,
  completedLines,
  isDeclineReason,
  isFullCard,
  newLogProblem,
  openSquareIds,
  reminderDue,
  squareById,
  type BingoCardEntry,
  type BingoCelebration,
  type BingoNotification,
  type BingoPerson,
  type CardEntry,
} from "./bingo";
import { bingoDb, bingoDemoOn, bingoToday, demoDb } from "./bingo-db";
import { displayNameFromEmail, hasPortalAccess, normalizeMembershipStatus } from "./membership";
import { DEMO_EMAIL, userHasPortalAccess } from "./membership-service";
import { postSlackMessage, type SlackPhoto } from "./slack";

export const PHOTO_BUCKET = "coffee-chat-photos";
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const SEASON = BINGO_SEASON.id;

// ---------------------------------------------------------------------------
// Availability

/** Members see Bingo once COFFEE_CHAT_BINGO=on; organizers see it early to test. */
export function bingoFlagOn() {
  return process.env.COFFEE_CHAT_BINGO?.trim().toLowerCase() === "on";
}

let tablesReady: boolean | null = null;
let tablesCheckedAt = 0;

export async function bingoTablesAvailable() {
  if (bingoDemoOn()) return true;
  if (!supabaseAuthConfigured()) return false;
  if (tablesReady || (tablesReady === false && Date.now() - tablesCheckedAt < 30_000)) return tablesReady;
  const { error } = await bingoDb().from("coffee_chat_logs").select("id").limit(1);
  tablesReady = !error;
  tablesCheckedAt = Date.now();
  if (error) console.warn("Coffee Chat Bingo tables not available", error.message);
  return tablesReady;
}

export async function bingoVisible(organizer: boolean) {
  return (bingoFlagOn() || organizer || bingoDemoOn()) && (await bingoTablesAvailable());
}

// ---------------------------------------------------------------------------
// People


type ProfileRow = { id: string; email: string | null; display_name: string | null; avatar_url: string | null };

function personFromProfile(row: ProfileRow): BingoPerson {
  const name = row.display_name?.trim() || displayNameFromEmail(row.email || "member");
  return { id: row.id, name, firstName: name.split(/\s+/)[0] || name, avatarUrl: row.avatar_url };
}

async function peopleByIds(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map<string, BingoPerson & { email: string | null }>();
  const { data, error } = await bingoDb()
    .from("profiles")
    .select("id,email,display_name,avatar_url")
    .in("id", unique);
  if (error) throw new Error(`Could not load profiles: ${error.message}`);
  return new Map(
    (data ?? []).map((row) => [row.id as string, { ...personFromProfile(row as ProfileRow), email: row.email as string | null }]),
  );
}

/** Everyone who can be picked as a chat partner: members with portal access. */
export async function listBingoMembers(): Promise<BingoPerson[]> {
  const { data, error } = await bingoDb()
    .from("memberships")
    .select("status,profiles(id,email,display_name,avatar_url)");
  if (error) throw new Error(`Could not load members: ${error.message}`);
  return (data ?? [])
    .filter((row) => hasPortalAccess(normalizeMembershipStatus(row.status as string)))
    .flatMap((row) => {
      const profile = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as ProfileRow | null;
      if (!profile || (profile.email || "").trim().toLowerCase() === DEMO_EMAIL) return [];
      return [personFromProfile(profile)];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function slackIdsByEmail(emails: Array<string | null>) {
  const list = [...new Set(emails.flatMap((email) => (email ? [email.trim().toLowerCase()] : [])))];
  if (!list.length) return new Map<string, string>();
  const { data } = await bingoDb()
    .from("slack_members")
    .select("email,slack_user_id")
    .in("email", list);
  return new Map(
    (data ?? []).flatMap((row) => (row.slack_user_id ? [[row.email as string, row.slack_user_id as string]] : [])),
  );
}

// ---------------------------------------------------------------------------
// Cards

type LogRow = {
  id: string;
  season: string;
  square_id: string;
  logger_id: string;
  partner_id: string;
  chatted_on: string;
  photo_path: string;
  status: "pending" | "approved" | "declined";
  decline_reason: string | null;
  source_log_id: string | null;
  created_at: string;
  decided_at: string | null;
};

const LOG_COLUMNS =
  "id,season,square_id,logger_id,partner_id,chatted_on,photo_path,status,decline_reason,source_log_id,created_at,decided_at";

async function liveLogs(loggerId: string) {
  const { data, error } = await bingoDb()
    .from("coffee_chat_logs")
    .select(LOG_COLUMNS)
    .eq("season", SEASON)
    .eq("logger_id", loggerId)
    .neq("status", "declined");
  if (error) throw new Error(`Could not load bingo card: ${error.message}`);
  return (data ?? []) as LogRow[];
}

const entriesOf = (rows: LogRow[]): CardEntry[] =>
  rows.map((row) => ({ squareId: row.square_id, partnerId: row.partner_id, status: row.status }));


export async function getBingoCard(userId: string): Promise<BingoCardEntry[]> {
  const rows = await liveLogs(userId);
  const people = await peopleByIds(rows.map((row) => row.partner_id));
  return rows.flatMap((row) => {
    const partner = people.get(row.partner_id);
    if (!partner || row.status === "declined") return [];
    return [{ logId: row.id, squareId: row.square_id, status: row.status, chattedOn: row.chatted_on, partner }];
  });
}

// ---------------------------------------------------------------------------
// Logging and deciding

type Result = { ok: true } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Result => ({ ok: false, status, error });

const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

const isUniqueViolation = (error: { code?: string } | null) => error?.code === "23505";

async function notify(userId: string, kind: string, actorId: string, logId: string) {
  const { error } = await bingoDb()
    .from("portal_notifications")
    .insert({ user_id: userId, kind, actor_id: actorId, log_id: logId });
  if (error) console.error("bingo notification failed", { kind, error: error.message });
}

export async function createBingoLog(input: {
  loggerId: string;
  partnerId: string;
  squareId: string;
  chattedOn: string;
  photo: File | null;
}): Promise<Result> {
  if (!input.photo || !input.photo.size) return fail(400, "Add a photo of your chat.");
  const ext = PHOTO_TYPES[input.photo.type];
  if (!ext) return fail(400, "Photos need to be JPG, PNG, WebP or HEIC.");
  if (input.photo.size > MAX_PHOTO_BYTES) return fail(400, "That photo is over 8 MB. Try a smaller one.");

  const problem = newLogProblem({
    ...input,
    entries: entriesOf(await liveLogs(input.loggerId)),
    today: bingoToday(),
  });
  if (problem) return fail(400, problem);
  // Demo members only exist in the demo store, and are all active.
  if (!bingoDemoOn() && !(await userHasPortalAccess(input.partnerId))) {
    return fail(400, "They need an active membership to play bingo.");
  }

  const admin = bingoDb();
  const id = crypto.randomUUID();
  const photoPath = `${SEASON}/${id}.${ext}`;
  const upload = await admin.storage
    .from(PHOTO_BUCKET)
    .upload(photoPath, Buffer.from(await input.photo.arrayBuffer()), { contentType: input.photo.type });
  if (upload.error) {
    console.error("bingo photo upload failed", upload.error.message);
    return fail(500, "Couldn’t upload your photo. Try again?");
  }

  const { error } = await admin.from("coffee_chat_logs").insert({
    id,
    season: SEASON,
    square_id: input.squareId,
    logger_id: input.loggerId,
    partner_id: input.partnerId,
    chatted_on: input.chattedOn,
    photo_path: photoPath,
  });
  if (error) {
    await admin.storage.from(PHOTO_BUCKET).remove([photoPath]);
    if (isUniqueViolation(error)) return fail(409, "That square or person is already on your card.");
    console.error("bingo log insert failed", error.message);
    return fail(500, "Couldn’t save your chat. Try again?");
  }

  await notify(input.partnerId, "bingo_request", input.loggerId, id);
  return { ok: true };
}

async function getLog(logId: string) {
  const { data, error } = await bingoDb()
    .from("coffee_chat_logs")
    .select(LOG_COLUMNS)
    .eq("id", logId)
    .maybeSingle();
  if (error) throw new Error(`Could not load chat: ${error.message}`);
  return data as LogRow | null;
}

export async function decideBingoLog(input: {
  logId: string;
  userId: string;
  action: "approve" | "decline";
  reason?: unknown;
  addBackSquareId?: string | null;
}): Promise<Result & { addedBack?: boolean }> {
  const log = await getLog(input.logId);
  if (!log || log.partner_id !== input.userId) return fail(404, "That chat isn’t waiting on you.");
  if (log.status !== "pending") return fail(409, "You’ve already answered this one.");

  const admin = bingoDb();
  const decidedAt = new Date().toISOString();

  if (input.action === "decline") {
    if (!isDeclineReason(input.reason)) return fail(400, "Pick a reason.");
    const { data, error } = await admin
      .from("coffee_chat_logs")
      .update({ status: "declined", decline_reason: input.reason, decided_at: decidedAt })
      .eq("id", log.id)
      .eq("status", "pending")
      .select("id");
    if (error) return fail(500, "Couldn’t save that. Try again?");
    if (!data?.length) return fail(409, "You’ve already answered this one.");
    await notify(log.logger_id, "bingo_declined", input.userId, log.id);
    return { ok: true };
  }

  const { data, error } = await admin
    .from("coffee_chat_logs")
    .update({ status: "approved", decided_at: decidedAt })
    .eq("id", log.id)
    .eq("status", "pending")
    .select("id");
  if (error) return fail(500, "Couldn’t save that. Try again?");
  if (!data?.length) return fail(409, "You’ve already answered this one.");
  await notify(log.logger_id, "bingo_approved", input.userId, log.id);

  // "Add them to my card too": a second, already-approved entry on the approver's card.
  let addedBack = false;
  if (input.addBackSquareId) {
    const today = bingoToday();
    const problem = newLogProblem({
      loggerId: input.userId,
      partnerId: log.logger_id,
      squareId: input.addBackSquareId,
      chattedOn: log.chatted_on,
      entries: entriesOf(await liveLogs(input.userId)),
      // Approvals can land just after the season ends; the chat itself was in season.
      today: today > BINGO_SEASON.endsOn ? BINGO_SEASON.endsOn : today,
    });
    if (!problem) {
      const insert = await admin.from("coffee_chat_logs").insert({
        season: SEASON,
        square_id: input.addBackSquareId,
        logger_id: input.userId,
        partner_id: log.logger_id,
        chatted_on: log.chatted_on,
        photo_path: log.photo_path,
        status: "approved",
        source_log_id: log.id,
        decided_at: decidedAt,
      });
      addedBack = !insert.error;
      if (insert.error && !isUniqueViolation(insert.error)) {
        console.error("bingo add-back failed", insert.error.message);
      }
    }
  }

  const posts = [() => announceChat(log), ...(await recordWins(log.logger_id))];
  if (addedBack) posts.push(...(await recordWins(input.userId)));
  await postInOrder(posts);
  return { ok: true, addedBack };
}

// ---------------------------------------------------------------------------
// Wins

/** Posts in the channel. The demo only keeps the text, so sample wins never reach Slack. */
async function announce(text: string, photo?: SlackPhoto | null) {
  if (bingoDemoOn()) {
    demoDb().slackPosts.push(photo ? `[photo] ${text}` : text);
    return true;
  }
  return postSlackMessage(BINGO_CHANNEL.id, text, photo);
}

type SlackPost = () => Promise<unknown>;

/** The chat first, then any bingo it led to. Runs after the reply, so approving stays quick. */
async function postInOrder(posts: SlackPost[]) {
  const run = async () => {
    for (const post of posts) {
      await post().catch((error) => console.error("bingo Slack post failed", error));
    }
  };
  // The demo shows the posts as soon as the page refreshes.
  if (bingoDemoOn()) await run();
  else after(run);
}

/** Names as Slack mentions where we know their Slack id. */
async function slackPeople(ids: string[]) {
  const people = await peopleByIds(ids);
  const slackIds = await slackIdsByEmail([...people.values()].map((person) => person.email));
  return (id: string) => {
    const person = people.get(id);
    return { name: person?.name ?? "A member", slackUserId: person?.email ? slackIds.get(person.email.toLowerCase()) : null };
  };
}

/** Shares an approved chat and its photo, once per pair even if both people logged it. */
async function announceChat(log: LogRow) {
  const { data: mirrored } = await bingoDb()
    .from("coffee_chat_logs")
    .select("id")
    .eq("season", SEASON)
    .eq("logger_id", log.partner_id)
    .eq("partner_id", log.logger_id)
    .eq("status", "approved")
    .is("source_log_id", null)
    .limit(1);
  if (mirrored?.length) return;
  const [person, photo] = await Promise.all([slackPeople([log.logger_id, log.partner_id]), loadPhoto(log.photo_path)]);
  await announce(
    chatAnnouncement({
      logger: person(log.logger_id),
      partner: person(log.partner_id),
      square: squareById(log.square_id)?.label ?? "Coffee chat",
    }),
    photo,
  );
}

async function claimWin(userId: string, kind: "bingo" | "full_card") {
  const { data, error } = await bingoDb()
    .from("coffee_chat_bingo_wins")
    .upsert({ season: SEASON, user_id: userId, kind }, { onConflict: "season,user_id,kind", ignoreDuplicates: true })
    .select("kind");
  if (error) {
    console.error("bingo win insert failed", error.message);
    return false;
  }
  return (data ?? []).length > 0;
}

/** Records a first bingo / full card, and returns the channel posts for it, once. */
async function recordWins(userId: string): Promise<SlackPost[]> {
  const rows = (await liveLogs(userId)).filter((row) => row.status === "approved");
  const approved = rows.map((row) => row.square_id);
  const lines = completedLines(approved);
  if (!lines.length) return [];

  const posts: SlackPost[] = [];
  const kinds: Array<"bingo" | "full_card"> = ["bingo"];
  if (isFullCard(approved)) kinds.push("full_card");

  for (const kind of kinds) {
    if (!(await claimWin(userId, kind))) continue;
    const lineSquares = new Set(lines[0].map((index) => BINGO_SQUARES[index].id));
    const partnerIds = rows.filter((row) => lineSquares.has(row.square_id)).map((row) => row.partner_id);
    posts.push(async () => {
      const person = await slackPeople([userId, ...partnerIds]);
      const posted = await announce(
        bingoAnnouncement({ kind, winner: person(userId), partners: partnerIds.map(person) }),
      );
      if (posted) {
        await bingoDb()
          .from("coffee_chat_bingo_wins")
          .update({ slack_posted_at: new Date().toISOString() })
          .match({ season: SEASON, user_id: userId, kind });
      }
    });
  }
  return posts;
}


/** A win the member hasn't seen the celebration for yet. */
export async function pendingCelebration(userId: string): Promise<BingoCelebration | null> {
  const { data } = await bingoDb()
    .from("coffee_chat_bingo_wins")
    .select("kind")
    .eq("season", SEASON)
    .eq("user_id", userId)
    .is("celebrated_at", null);
  const kinds = (data ?? []).map((row) => row.kind as "bingo" | "full_card");
  if (!kinds.length) return null;
  const kind = kinds.includes("full_card") ? "full_card" : "bingo";

  const card = await getBingoCard(userId);
  const approved = card.filter((entry) => entry.status === "approved");
  // A full card is everyone; a bingo is just the four people in the line.
  if (kind === "full_card") return { kind, partners: approved.map((entry) => entry.partner) };
  const line = completedLines(approved.map((entry) => entry.squareId))[0] ?? [];
  const lineSquares = new Set(line.map((index) => BINGO_SQUARES[index].id));
  return { kind, partners: approved.filter((entry) => lineSquares.has(entry.squareId)).map((entry) => entry.partner) };
}

/** Approvals of your chats that you haven't seen in the bell yet. The card stamps these. */
export async function freshApprovals(userId: string): Promise<string[]> {
  const { data } = await bingoDb()
    .from("portal_notifications")
    .select("log_id")
    .eq("user_id", userId)
    .eq("kind", "bingo_approved")
    .is("read_at", null);
  return (data ?? []).flatMap((row) => (row.log_id ? [row.log_id as string] : []));
}

/** The viewer's own first name, for the "Emily + Aisha" photo caption. */
export async function viewerFirstName(userId: string) {
  return (await peopleByIds([userId])).get(userId)?.firstName ?? null;
}

export async function markCelebrated(userId: string) {
  await bingoDb()
    .from("coffee_chat_bingo_wins")
    .update({ celebrated_at: new Date().toISOString() })
    .eq("season", SEASON)
    .eq("user_id", userId)
    .is("celebrated_at", null);
}

/** Members with this season's bingo stamp. */
export async function listBingoWinnerIds() {
  const { data } = await bingoDb()
    .from("coffee_chat_bingo_wins")
    .select("user_id")
    .eq("season", SEASON)
    .eq("kind", "bingo");
  return new Set((data ?? []).map((row) => row.user_id as string));
}

// ---------------------------------------------------------------------------
// Photos

export async function getBingoPhoto(logId: string, viewerId: string, organizer: boolean) {
  const log = await getLog(logId);
  if (!log) return null;
  if (!organizer && viewerId !== log.logger_id && viewerId !== log.partner_id) return null;
  return loadPhoto(log.photo_path);
}

async function loadPhoto(path: string): Promise<SlackPhoto | null> {
  const { data } = await bingoDb().storage.from(PHOTO_BUCKET).download(path);
  if (!data) return null;
  return { bytes: Buffer.from(await data.arrayBuffer()), contentType: data.type || "image/jpeg" };
}

export const bingoPhotoUrl = (logId: string) => `/api/portal/bingo/photos/${logId}`;

// ---------------------------------------------------------------------------
// Notifications


export async function listBingoNotifications(userId: string): Promise<BingoNotification[]> {
  const admin = bingoDb();
  const { data, error } = await admin
    .from("portal_notifications")
    .select("id,kind,actor_id,log_id,created_at,read_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("notifications load failed", error.message);
    return [];
  }
  const rows = data ?? [];
  const logIds = rows.flatMap((row) => (row.log_id ? [row.log_id as string] : []));
  const logs = logIds.length
    ? (((await admin.from("coffee_chat_logs").select(LOG_COLUMNS).in("id", logIds)).data ?? []) as LogRow[])
    : [];
  const logById = new Map(logs.map((log) => [log.id, log]));
  const people = await peopleByIds(rows.flatMap((row) => (row.actor_id ? [row.actor_id as string] : [])));
  const hasPendingRequest = rows.some((row) => row.kind === "bingo_request" && logById.get(row.log_id)?.status === "pending");
  const myEntries = hasPendingRequest ? entriesOf(await liveLogs(userId)) : [];

  return rows.map((row) => {
    const log = row.log_id ? logById.get(row.log_id as string) : undefined;
    const actor = row.actor_id ? people.get(row.actor_id as string) : undefined;
    return {
      id: row.id as string,
      kind: row.kind as BingoNotification["kind"],
      createdAt: row.created_at as string,
      unread: !row.read_at,
      actor: actor ? { id: actor.id, name: actor.name, firstName: actor.firstName, avatarUrl: actor.avatarUrl } : null,
      log: log
        ? {
            id: log.id,
            squareId: log.square_id,
            chattedOn: log.chatted_on,
            status: log.status,
            declineReason: log.decline_reason,
            photoUrl: bingoPhotoUrl(log.id),
          }
        : null,
      addBackSquareIds:
        row.kind === "bingo_request" && log?.status === "pending" ? openSquareIds(myEntries, log.logger_id) : [],
    };
  });
}

/** Approvals and declines are read once the bell is opened; requests stay until answered. */
export async function markBingoNotificationsRead(userId: string) {
  await bingoDb()
    .from("portal_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .neq("kind", "bingo_request")
    .is("read_at", null);
}

async function markRequestRead(logId: string) {
  await bingoDb()
    .from("portal_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("log_id", logId)
    .eq("kind", "bingo_request")
    .is("read_at", null);
}

export async function answerBingoRequest(input: Parameters<typeof decideBingoLog>[0]) {
  const result = await decideBingoLog(input);
  if (result.ok || result.status === 409) await markRequestRead(input.logId);
  return result;
}

// ---------------------------------------------------------------------------
// Season reminders (cron)

export async function bingoSeasonStats() {
  const admin = bingoDb();
  const [chats, bingos] = await Promise.all([
    admin
      .from("coffee_chat_logs")
      .select("id", { count: "exact", head: true })
      .eq("season", SEASON)
      .eq("status", "approved")
      .is("source_log_id", null),
    admin
      .from("coffee_chat_bingo_wins")
      .select("user_id", { count: "exact", head: true })
      .eq("season", SEASON)
      .eq("kind", "bingo"),
  ]);
  return { chats: chats.count ?? 0, bingos: bingos.count ?? 0 };
}

export async function runBingoReminders(now = new Date()) {
  const admin = bingoDb();
  const { data } = await admin.from("slack_posts").select("key").like("key", `${SEASON}:%`);
  const due = reminderDue(bingoToday(now), new Set((data ?? []).map((row) => row.key as string)));
  if (!due) return { posted: null };

  // Claim the key first so overlapping cron runs can't double-post.
  const claim = await admin.from("slack_posts").insert({ key: due.key });
  if (claim.error) return { posted: null };
  const posted = await announce(due.text(await bingoSeasonStats()));
  if (!posted) {
    await admin.from("slack_posts").delete().eq("key", due.key);
    return { posted: null, failed: due.key };
  }
  return { posted: due.key };
}
