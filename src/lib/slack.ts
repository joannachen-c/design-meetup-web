// Posts as the Design Meetup Slack app (the same bot as the pairing bot), using
// SLACK_BOT_TOKEN. Needs the chat:write scope, and the bot must be a member of
// the channel (/invite @<bot name> in Slack).

export function slackConfigured() {
  return Boolean(process.env.SLACK_BOT_TOKEN?.trim());
}

/** Never throws: a Slack hiccup shouldn't fail an approval. Returns whether it posted. */
export async function postSlackMessage(channel: string, text: string) {
  const token = process.env.SLACK_BOT_TOKEN?.trim();
  if (!token) {
    console.warn("SLACK_BOT_TOKEN not set; skipped Slack post", { channel });
    return false;
  }
  try {
    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ channel, text, unfurl_links: false }),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!body?.ok) {
      console.error("Slack post failed", { channel, error: body?.error ?? response.status });
      return false;
    }
    return true;
  } catch (error) {
    console.error("Slack post failed", { channel, error });
    return false;
  }
}
