// Posts as the Design Meetup Slack app (the same bot as the pairing bot), using
// SLACK_BOT_TOKEN. Needs the chat:write scope, plus files:write for photos, and
// the bot must be a member of the channel (/invite @<bot name> in Slack).

export function slackConfigured() {
  return Boolean(process.env.SLACK_BOT_TOKEN?.trim());
}

export type SlackPhoto = { bytes: Buffer; contentType: string };

const TIMEOUT_MS = 15_000;

type SlackReply = { ok?: boolean; error?: string; upload_url?: string; file_id?: string };

/** One Slack API call. Throws with Slack's own error name when it says no. */
async function slackApi(method: string, token: string, body: Record<string, unknown> | URLSearchParams) {
  const form = body instanceof URLSearchParams;
  const response = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json; charset=utf-8",
    },
    body: form ? body.toString() : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const reply = (await response.json().catch(() => null)) as SlackReply | null;
  if (!reply?.ok) throw new Error(`${method}: ${reply?.error ?? response.status}`);
  return reply;
}

/** Slack's upload takes three steps: ask for a URL, send the file there, then share it. */
async function sharePhoto(token: string, channel: string, text: string, photo: SlackPhoto) {
  const filename = `coffee-chat.${photo.contentType.split("/")[1]?.replace("jpeg", "jpg") || "jpg"}`;
  const { upload_url: url, file_id: id } = await slackApi(
    "files.getUploadURLExternal",
    token,
    new URLSearchParams({ filename, length: String(photo.bytes.length) }),
  );
  if (!url || !id) throw new Error("files.getUploadURLExternal: no upload URL");
  const sent = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: new Uint8Array(photo.bytes),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!sent.ok) throw new Error(`photo upload: ${sent.status}`);
  await slackApi("files.completeUploadExternal", token, {
    files: [{ id, title: "Coffee chat" }],
    channel_id: channel,
    initial_comment: text,
  });
}

/**
 * Never throws: a Slack hiccup shouldn't fail an approval. Returns whether it
 * posted. If the photo can't be shared (say files:write is missing), the words
 * still go out on their own.
 */
export async function postSlackMessage(channel: string, text: string, photo?: SlackPhoto | null) {
  const token = process.env.SLACK_BOT_TOKEN?.trim();
  if (!token) {
    console.warn("SLACK_BOT_TOKEN not set; skipped Slack post", { channel });
    return false;
  }
  if (photo) {
    try {
      await sharePhoto(token, channel, text, photo);
      return true;
    } catch (error) {
      console.error("Slack photo failed, posting without it", { channel, error: String(error) });
    }
  }
  try {
    await slackApi("chat.postMessage", token, { channel, text, unfurl_links: false });
    return true;
  } catch (error) {
    console.error("Slack post failed", { channel, error: String(error) });
    return false;
  }
}
