"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Primary } from "@/components/Primary";
import {
  BINGO_CHANNEL,
  BINGO_SEASON,
  shortDate,
  squareById,
  type BingoCardEntry,
  type BingoPerson,
} from "@/lib/bingo";
import { InstantPhoto } from "./moments";
import { CameraIcon, ChatDoneSheet, PersonAvatar, SearchIcon, Sheet, SlackHashIcon } from "./ui";

export const BINGO_CHANNEL_URL = `https://design-meetup.slack.com/archives/${BINGO_CHANNEL.id}`;
export const BINGO_PRIZES = [
  { when: "1st person to get bingo", prize: "$200 Amazon gift card" },
  { when: "2nd and 3rd person", prize: "JBL Flip speaker" },
  { when: "Everyone who gets bingo", prize: "Owala water bottle" },
];

const fieldLabel = "text-sm font-bold text-muted";
const input =
  "h-11 w-full rounded-[10px] border-0 bg-surface-muted px-3.5 text-base text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ink";
const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/heic,image/heif";

/** One screen: who, when, photo. Posts to /api/portal/bingo/logs. */
export function LogChatSheet({
  squareId,
  viewerId,
  viewerFirst,
  members,
  entries,
  today,
  onClose,
  onSent,
}: {
  squareId: string;
  viewerId: string;
  viewerFirst: string | null;
  members: BingoPerson[];
  entries: BingoCardEntry[];
  today: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const square = squareById(squareId);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<BingoPerson | null>(null);
  const [date, setDate] = useState(today < BINGO_SEASON.endsOn ? today : BINGO_SEASON.endsOn);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const onCard = new Set(entries.map((entry) => entry.partner.id));
  const q = query.trim().toLowerCase();
  const results = members.filter((m) => m.id !== viewerId && (!q || m.name.toLowerCase().includes(q)));

  if (!square) return null;

  async function submit() {
    if (!picked || !photo) return;
    setSending(true);
    setError(null);
    const form = new FormData();
    form.set("squareId", squareId);
    form.set("partnerId", picked.id);
    form.set("chattedOn", date);
    form.set("photo", photo);
    const response = await fetch("/api/portal/bingo/logs", { method: "POST", body: form }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { error?: string } | null;
    setSending(false);
    if (!response?.ok) {
      setError(body?.error ?? "Something went wrong. Try again?");
      return;
    }
    setSent(true);
    onSent();
  }

  if (sent && picked) {
    return (
      <ChatDoneSheet
        onClose={onClose}
        title={`Sent to ${picked.firstName}!`}
        line={`Remind ${picked.firstName} to check their online portal to approve it.`}
        hero={
          <InstantPhoto
            photoUrl={preview}
            person={picked}
            names={viewerFirst ? `${viewerFirst} + ${picked.firstName}` : picked.name}
            date={shortDate(date)}
            prompt={square.shortLabel ?? square.label}
          />
        }
      />
    );
  }

  return (
    <Sheet open onClose={onClose} title={square.label}>
      <div className="grid gap-5">
        {/* 1 · Who */}
        <div className="grid gap-2">
          <span className={fieldLabel}>Who</span>
          {picked ? (
            <div className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] bg-surface-muted py-1.5 pr-3.5 pl-2">
              <span className="flex min-w-0 items-center gap-2.5">
                <PersonAvatar person={picked} size={30} />
                <span className="truncate text-base font-bold">{picked.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-muted hover:text-ink"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="grid gap-1">
              <label className="relative flex items-center">
                <span className="pointer-events-none absolute left-3.5 text-muted">
                  <SearchIcon />
                </span>
                <span className="sr-only">Search members</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search members"
                  className={`${input} pl-10`}
                />
              </label>
              <ul className="m-0 grid max-h-[176px] list-none gap-0.5 overflow-y-auto p-0" aria-label="Members">
                {results.slice(0, 60).map((m) => {
                  const taken = onCard.has(m.id);
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        disabled={taken}
                        onClick={() => setPicked(m)}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-2 py-1.5 text-left transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:hover:bg-transparent"
                      >
                        <PersonAvatar person={m} size={30} className={taken ? "opacity-40" : ""} />
                        <span className={`min-w-0 flex-1 truncate text-base ${taken ? "text-subtle" : "text-ink"}`}>
                          {m.name}
                        </span>
                        {taken ? <span className="shrink-0 text-sm text-subtle">On your card</span> : null}
                      </button>
                    </li>
                  );
                })}
                {results.length === 0 ? <li className="px-2 py-3 text-sm text-muted">No members match.</li> : null}
              </ul>
            </div>
          )}
        </div>

        {/* 2 · When */}
        <label className="grid gap-2">
          <span className={fieldLabel}>When</span>
          <input
            type="date"
            value={date}
            min={BINGO_SEASON.startsOn}
            max={today < BINGO_SEASON.endsOn ? today : BINGO_SEASON.endsOn}
            onChange={(event) => setDate(event.target.value)}
            className={input}
          />
        </label>

        {/* 3 · Photo */}
        <div className="grid gap-2">
          <span className={fieldLabel}>Photo</span>
          {preview ? (
            <div className="relative overflow-hidden rounded-[14px] bg-surface-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
              <img src={preview} alt="Your chat photo" className="block h-44 w-full object-cover" />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="absolute top-3 right-3 cursor-pointer rounded-full border-0 bg-white px-3 py-1.5 text-sm text-ink shadow-sm"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-gray-300 bg-white px-6 text-center text-muted transition-colors hover:border-gray-400 hover:bg-surface-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
              <input
                type="file"
                accept={PHOTO_TYPES}
                className="sr-only"
                onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
              />
              <CameraIcon />
              <span className="text-base font-bold text-ink">Add a photo</span>
              <span className="text-sm">A selfie together, or a screenshot of the call</span>
            </label>
          )}
        </div>

        <p className="-mt-2 m-0 text-sm text-muted">
          Once they approve, your photo is shared in #{BINGO_CHANNEL.name} on Slack.
        </p>

        {error ? (
          <p role="alert" className="m-0 rounded-[10px] bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Primary fullWidth className="mt-1 justify-center!" disabled={!picked || !photo} loading={sending} onClick={submit}>
          {picked ? `Send to ${picked.firstName}` : "Send for approval"}
        </Primary>
      </div>
    </Sheet>
  );
}

function Numbered({ items }: { items: Array<{ title: string; body: ReactNode }> }) {
  return (
    <ol className="m-0 grid list-none gap-4 p-0">
      {items.map((item, index) => (
        <li key={item.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 text-base leading-[1.5]">
          <span className="grid size-7 place-items-center rounded-full bg-surface-muted text-sm font-bold">
            {index + 1}
          </span>
          <span>
            <b className="block">{item.title}</b>
            <span className="text-muted">{item.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function HowToSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="How it works" wide>
      <Numbered
        items={[
          {
            title: "Find someone",
            body: `Find someone who fits a square! Ask in the #${BINGO_CHANNEL.name} Slack channel, or just DM someone if you already know who.`,
          },
          {
            title: "Have a coffee chat",
            body: "In person or virtual both work! Just remember to take a photo for proof :)",
          },
          {
            title: "Log it",
            body: "Simply add their name, the date and your photo. They’ll get a notification to approve it in their online portal.",
          },
        ]}
      />

      <h3 className="m-0 mt-8 mb-3 text-lg font-bold tracking-[-0.03em]">Rules</h3>
      <ul className="m-0 grid list-disc gap-1.5 pl-5 text-base leading-[1.5] text-muted marker:text-subtle">
        <li>Open to internal community members, {BINGO_SEASON.range}.</li>
        <li>One person per square, and each person once per season.</li>
        <li>Four in a row, column or diagonal is a bingo.</li>
      </ul>

      <div className="mt-8">
        <Primary variant="ink" className="gap-2" href={BINGO_CHANNEL_URL} target="_blank" rel="noreferrer">
          <SlackHashIcon />
          {BINGO_CHANNEL.name} channel
        </Primary>
      </div>
    </Sheet>
  );
}

export function PrizesSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="Prizes">
      <dl className="m-0 grid gap-3">
        {BINGO_PRIZES.map(({ when, prize }) => (
          <div key={when} className="grid gap-1 rounded-[14px] bg-surface-muted px-4 py-3.5">
            <dt className="text-sm text-muted">{when}</dt>
            <dd className="m-0 text-lg font-bold leading-tight tracking-[-0.03em]">{prize}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 mt-5 text-sm leading-[1.5] text-muted">
        Your bingo counts once all four chats are approved.
      </p>
      <p className="m-0 mt-2 text-sm leading-[1.5] text-muted">
        If you won and already have the prize, you can ask for something else within the same budget. DM{" "}
        <b className="text-ink">@Emily Shen</b> on Slack with your request.
      </p>
    </Sheet>
  );
}
