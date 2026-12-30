"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const ACTIONS = [
  { action: "approve", label: "They approve", done: "approved" },
  { action: "decline", label: "They decline", done: "declined" },
  { action: "reset", label: "Start over", done: "" },
] as const;

/** Only in `npm run dev:bingo`: answers your pending chats as the other person. */
export function BingoDemoBar({ slackPost }: { slackPost: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function run({ action, done }: (typeof ACTIONS)[number]) {
    setBusy(true);
    const response = await fetch("/api/dev/bingo-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { answered?: number } | null;
    setBusy(false);
    if (!response?.ok) setNote("That didn’t work. Try again?");
    else if (action === "reset") setNote("Back to the sample card.");
    else if (body?.answered) setNote(`${body.answered} pending ${body.answered === 1 ? "chat" : "chats"} ${done}.`);
    else setNote("Nothing pending. Log a chat first.");
    router.refresh();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 z-30 min-h-10 cursor-pointer rounded-full border-0 bg-ink px-4 text-sm font-bold text-white"
      >
        Demo controls
      </button>
    );
  }

  return (
    <aside
      aria-label="Bingo demo controls"
      className="fixed bottom-4 left-4 z-30 w-[min(340px,calc(100vw-32px))] rounded-[16px] bg-ink p-4 text-sm text-white shadow-[0_12px_32px_rgb(18_24_38/0.24)]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 font-bold">Demo: sample members, Feb 10</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="cursor-pointer border-0 bg-transparent p-0 text-white/70 hover:text-white"
        >
          Hide
        </button>
      </div>
      <p className="m-0 mt-1 text-white/70">Answer your pending chats as the other person:</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ACTIONS.map((item) => (
          <button
            key={item.action}
            type="button"
            disabled={busy}
            onClick={() => run(item)}
            className="min-h-9 cursor-pointer rounded-[10px] border-0 bg-white/15 px-3 text-white transition-colors hover:bg-white/25 disabled:opacity-50"
          >
            {item.label}
          </button>
        ))}
      </div>
      {note ? (
        <p role="status" className="m-0 mt-3 text-white/70">
          {note}
        </p>
      ) : null}
      {slackPost ? (
        <p className="m-0 mt-3 border-0 border-t border-solid border-white/15 pt-3 leading-snug">
          <span className="block text-white/70">The bot would post (nothing is sent):</span>
          {slackPost}
        </p>
      ) : null}
    </aside>
  );
}
