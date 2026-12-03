"use client";

import { useState, type ReactNode } from "react";
import { Primary } from "@/components/Primary";
import {
  CHANNEL,
  MEMBERS,
  PRIZES,
  SEASON,
  firstName,
  memberById,
  squareById,
  type Card,
  type Member,
  type TeamMember,
} from "./data";
import type { LogOverlay } from "./state";
import {
  Avatar,
  CameraIcon,
  CheckIcon,
  InfoIcon,
  ProofPhoto,
  RoundCheck,
  SearchIcon,
  Sheet,
  SlackHashIcon,
  SquareTag,
} from "./ui";

const fieldLabel = "text-sm font-bold text-muted";
const input =
  "h-11 w-full rounded-[10px] border-0 bg-surface-muted px-3.5 text-base text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ink";

/** "2027-02-09" → "Feb 9" */
export const shortDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** One screen: who, when, photo. */
export function LogChatSheet({
  overlay,
  viewer,
  card,
  onChange,
  onSubmit,
  onClose,
  onSeeOtherSide,
  onMeetTeam,
}: {
  overlay: LogOverlay;
  viewer: Member;
  card: Card;
  onChange: (next: LogOverlay) => void;
  onSubmit: () => void;
  onClose: () => void;
  onSeeOtherSide?: () => void;
  onMeetTeam?: () => void;
}) {
  const square = squareById(overlay.squareId);
  const picked = overlay.memberId ? memberById(overlay.memberId) : null;
  const onCard = new Set(Object.values(card).map((fill) => fill.memberId));
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const results = MEMBERS.filter((m) => m.id !== viewer.id && (!q || m.name.toLowerCase().includes(q)));

  if (overlay.step === "sent" && picked) {
    return (
      <Sheet open onClose={onClose} title="Sent">
        <div className="grid gap-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-primary text-ink">
              <CheckIcon size={22} />
            </span>
            <p className="m-0 text-base leading-[1.5] text-ink">
              <b>{firstName(picked)}</b> will see it in their notifications. Your <b>{square.label}</b> square is
              pending until they approve.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Primary variant="secondary" onClick={onClose}>
              Done
            </Primary>
            {onSeeOtherSide ? (
              <Primary variant="ghost" onClick={onSeeOtherSide}>
                See {firstName(picked)}&apos;s side →
              </Primary>
            ) : null}
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title="Log a coffee chat">
      <div className="-mt-3 mb-6 grid gap-2">
        <SquareTag>{square.label}</SquareTag>
        <p className="m-0 text-sm leading-[1.5] text-muted">
          {square.detail}
          {square.info ? (
            <>
              {" "}
              <InfoToggle title={square.info.title} items={square.info.items} />
            </>
          ) : null}
          {square.link && onMeetTeam ? (
            <>
              {" "}
              <button
                type="button"
                onClick={onMeetTeam}
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-ink underline underline-offset-4"
              >
                {square.link.label} ↓
              </button>
            </>
          ) : null}
        </p>
      </div>

      <div className="grid gap-5">
        {/* 1 · Who */}
        <div className="grid gap-2">
          <span className={fieldLabel}>Who</span>
          {picked ? (
            <div className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] bg-surface-muted py-1.5 pr-3.5 pl-2">
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar member={picked} size={30} />
                <span className="truncate text-base font-bold">{picked.name}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange({ ...overlay, memberId: null })}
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
              <ul className="m-0 grid max-h-[176px] list-none gap-0.5 overflow-y-auto p-0" role="listbox" aria-label="Members">
                {results.map((m) => {
                  const taken = onCard.has(m.id);
                  return (
                    <li key={m.id} role="option" aria-selected={false} aria-disabled={taken}>
                      <button
                        type="button"
                        disabled={taken}
                        onClick={() => onChange({ ...overlay, memberId: m.id })}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-2 py-1.5 text-left transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:hover:bg-transparent"
                      >
                        <Avatar member={m} size={30} className={taken ? "opacity-40" : ""} />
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
            value={overlay.date}
            min="2027-01-04"
            max="2027-03-31"
            onChange={(event) => onChange({ ...overlay, date: event.target.value })}
            className={input}
          />
        </label>

        {/* 3 · Photo */}
        <div className="grid gap-2">
          <span className={fieldLabel}>Photo</span>
          {overlay.photo && picked ? (
            <div className="relative">
              <ProofPhoto a={viewer} b={picked} className="h-36" />
              <button
                type="button"
                onClick={() => onChange({ ...overlay, photo: false })}
                className="absolute top-3 right-3 cursor-pointer rounded-full border-0 bg-white px-3 py-1.5 text-sm text-ink shadow-sm"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onChange({ ...overlay, photo: true })}
              className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-gray-300 bg-white px-6 text-center text-muted transition-colors hover:border-gray-400 hover:bg-surface-muted"
            >
              <CameraIcon />
              <span className="text-base font-bold text-ink">Add a photo</span>
              <span className="text-sm">A selfie together, or a screenshot of the call</span>
            </button>
          )}
        </div>

        <Primary fullWidth className="mt-1 justify-center!" disabled={!picked || !overlay.photo} onClick={onSubmit}>
          {picked ? `Send to ${firstName(picked)}` : "Send for approval"}
        </Primary>
      </div>
    </Sheet>
  );
}

/** Inline "ⓘ Who's on it?" that expands a short list. */
function InfoToggle({ title, items }: { title: string; items: TeamMember[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 align-baseline font-bold text-ink underline-offset-4 hover:underline"
      >
        <span className="self-center text-muted">
          <InfoIcon size={16} />
        </span>
        Who&apos;s on it?
      </button>
      {open ? (
        <span className="mt-2 block rounded-[12px] bg-surface-muted px-4 py-3">
          <span className="block text-sm font-bold text-muted">{title}</span>
          <span className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {items.map((person) => (
              <span key={person.name} className="block leading-tight">
                <span className="block text-base font-bold text-ink">{person.name}</span>
                <span className="block text-sm text-muted">{person.role}</span>
              </span>
            ))}
          </span>
        </span>
      ) : null}
    </>
  );
}

const DECLINE_REASONS = ["We haven't had this chat", "We already knew each other", "Wrong person"];

export function ApproveSheet({
  step,
  addBack,
  requester,
  viewer,
  squareId,
  onToggleAddBack,
  onApprove,
  onDecline,
  onClose,
}: {
  step: "review" | "done";
  addBack: boolean;
  requester: Member;
  viewer: Member;
  squareId: string;
  onToggleAddBack: (value: boolean) => void;
  onApprove: () => void;
  onDecline: () => void;
  onClose: () => void;
}) {
  const square = squareById(squareId);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const requesterFirst = firstName(requester);

  if (step === "done") {
    return (
      <Sheet open onClose={onClose} title="Approved">
        <div className="grid gap-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-primary text-ink">
              <CheckIcon size={22} />
            </span>
            <p className="m-0 text-base leading-[1.5]">
              {requesterFirst}&apos;s <b>{square.label}</b> square is crossed off.
              {addBack ? ` ${requesterFirst} is on your card too.` : null}
            </p>
          </div>
          <Primary variant="secondary" className="justify-self-start" onClick={onClose}>
            Back to portal
          </Primary>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title="Approve coffee chat">
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          <Avatar member={requester} size={40} />
          <p className="m-0 text-base leading-snug">
            <b>{requesterFirst}</b> logged a coffee chat with you for <b>“{square.label}”</b> on Feb 9.
          </p>
        </div>

        <ProofPhoto a={requester} b={viewer} className="aspect-[16/9]" />

        {declining ? (
          <fieldset className="m-0 grid gap-1 rounded-[14px] border-0 bg-surface-muted p-4">
            <legend className="mb-2 p-0 text-base font-bold">Why are you declining?</legend>
            {DECLINE_REASONS.map((option) => (
              <label key={option} className="flex min-h-10 cursor-pointer items-center gap-3 text-base">
                <input
                  type="radio"
                  name="reason"
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="size-4 accent-ink"
                />
                {option}
              </label>
            ))}
            <p className="m-0 mt-1 text-sm text-muted">
              {requesterFirst} sees the reason, and the square opens up again.
            </p>
            <div className="mt-3 flex gap-2">
              <Primary variant="ink" disabled={!reason} onClick={onDecline}>
                Decline
              </Primary>
              <Primary variant="ghost" onClick={() => setDeclining(false)}>
                Back
              </Primary>
            </div>
          </fieldset>
        ) : (
          <>
            <RoundCheck
              checked={addBack}
              onChange={onToggleAddBack}
              label={`Add ${requesterFirst} to my card too`}
              hint={`On your ${square.label} square`}
            />
            <div className="grid gap-2">
              <Primary fullWidth className="justify-center!" onClick={onApprove}>
                Approve
              </Primary>
              <Primary fullWidth variant="ghost" className="justify-center!" onClick={() => setDeclining(true)}>
                Decline
              </Primary>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

function Numbered({ items }: { items: Array<{ title?: string; body: ReactNode }> }) {
  return (
    <ol className="m-0 grid list-none gap-4 p-0">
      {items.map((item, index) => (
        <li key={index} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 text-base leading-[1.5]">
          <span className="grid size-7 place-items-center rounded-full bg-surface-muted text-sm font-bold">
            {index + 1}
          </span>
          <span>
            {item.title ? <b className="block">{item.title}</b> : null}
            <span className={item.title ? "text-muted" : ""}>{item.body}</span>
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
            body: `Ask in #${CHANNEL} who fits a square, or who’s down to chat. Locations on member cards are from when people joined, so ask before assuming someone’s nearby.`,
          },
          {
            title: "Have a first chat",
            body: "In person or on video, with someone you’ve never talked to before.",
          },
          {
            title: "Log it",
            body: "Add their name, the date and a photo. They approve it on their side of the portal.",
          },
        ]}
      />

      <h3 className="m-0 mt-8 mb-3 text-lg font-bold tracking-[-0.03em]">Rules</h3>
      <ul className="m-0 grid list-disc gap-1.5 pl-5 text-base leading-[1.5] text-muted marker:text-subtle">
        <li>Open to internal community members, {SEASON.range}.</li>
        <li>New connections only. People you&apos;d already talked to don&apos;t count.</li>
        <li>One person per square, and each person once per season.</li>
        <li>Four in a row, column or diagonal is a bingo.</li>
      </ul>

      <div className="mt-8">
        <Primary variant="ink" className="gap-2" onClick={() => undefined}>
          <SlackHashIcon />
          {CHANNEL} channel
        </Primary>
      </div>
    </Sheet>
  );
}

export function PrizesSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="Prizes">
      <p className="m-0 mb-6 text-base leading-[1.5] text-muted">
        Still being decided. We&apos;ll share them in #{CHANNEL} before the season starts.
      </p>
      <dl className="m-0 grid gap-3">
        {PRIZES.map((prize) => (
          <div key={prize.when} className="flex items-center justify-between gap-4 rounded-[14px] bg-surface-muted px-4 py-3.5">
            <dt className="text-base font-bold">{prize.when}</dt>
            <dd className="m-0 rounded-full bg-white px-2.5 py-1 text-sm leading-none text-muted">TBD</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
