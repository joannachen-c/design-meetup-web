"use client";

import { useState } from "react";
import { Primary } from "@/components/Primary";
import {
  APPROVER_ID,
  MEMBERS,
  PRIZES,
  SEASON,
  firstName,
  memberById,
  squareById,
  type Card,
  type Member,
} from "./data";
import type { Overlay } from "./state";
import {
  Avatar,
  CameraIcon,
  CheckIcon,
  ProofPhoto,
  SearchIcon,
  Sheet,
  SlackHashIcon,
  SquareTag,
} from "./ui";

type LogOverlay = Extract<NonNullable<Overlay>, { kind: "log" }>;

export function LogChatSheet({
  overlay,
  viewer,
  card,
  onChange,
  onSubmit,
  onClose,
  onSeeWhoFits,
  onSeeOtherSide,
}: {
  overlay: LogOverlay;
  viewer: Member;
  card: Card;
  onChange: (next: LogOverlay) => void;
  onSubmit: () => void;
  onClose: () => void;
  onSeeWhoFits: () => void;
  onSeeOtherSide: () => void;
}) {
  const square = squareById(overlay.squareId);
  const picked = overlay.memberId ? memberById(overlay.memberId) : null;
  const onCard = new Set(Object.values(card).map((fill) => fill.memberId));
  const [query, setQuery] = useState("");

  const candidates = MEMBERS.filter((m) => m.id !== viewer.id)
    .filter((m) => {
      const q = query.trim().toLowerCase();
      return !q || m.name.toLowerCase().includes(q);
    })
    .map((m) => ({ m, fits: square.fits(m, viewer), taken: onCard.has(m.id) }))
    .sort((a, b) => Number(b.fits) - Number(a.fits) || Number(a.taken) - Number(b.taken));

  const title =
    overlay.step === "who" ? "Who did you chat with?" : overlay.step === "proof" ? "Add proof" : "Sent for approval";

  return (
    <Sheet open onClose={onClose} title={title}>
      {overlay.step !== "sent" ? (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <SquareTag>{square.label}</SquareTag>
          <span className="text-sm text-muted">{square.detail}</span>
        </div>
      ) : null}

      {overlay.step === "who" ? (
        <>
          <label className="relative mb-3 flex min-h-11 items-center rounded-[10px] bg-surface-muted">
            <span className="pointer-events-none absolute left-3.5 text-muted">
              <SearchIcon />
            </span>
            <span className="sr-only">Search members</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search members"
              className="h-11 w-full rounded-[10px] border-0 bg-transparent pr-3 pl-10 text-base text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ink"
            />
          </label>
          <ul className="m-0 -mx-2 grid max-h-[min(340px,42dvh)] list-none gap-0.5 overflow-y-auto p-0 px-2" role="listbox" aria-label="Members">
            {candidates.map(({ m, fits, taken }) => {
              const selected = overlay.memberId === m.id;
              return (
                <li key={m.id} role="option" aria-selected={selected} aria-disabled={taken || !fits}>
                  <button
                    type="button"
                    disabled={taken || !fits}
                    onClick={() => onChange({ ...overlay, memberId: m.id })}
                    className={[
                      "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[12px] border-0 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed",
                      selected ? "bg-accent-primary" : "bg-transparent hover:bg-surface-muted disabled:hover:bg-transparent",
                    ].join(" ")}
                  >
                    <Avatar member={m} size={36} className={taken || !fits ? "opacity-40" : ""} />
                    <span className={`min-w-0 flex-1 ${taken || !fits ? "opacity-50" : ""}`}>
                      <span className="block truncate text-base font-bold text-ink">{m.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {[m.city, m.school].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-muted">
                      {selected ? (
                        <CheckIcon />
                      ) : taken ? (
                        "On your card"
                      ) : !fits ? (
                        "Doesn't fit"
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onSeeWhoFits}
              className="cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Haven&apos;t had the chat yet? See who fits
            </button>
            <Primary disabled={!picked} onClick={() => onChange({ ...overlay, step: "proof" })}>
              Next
            </Primary>
          </div>
        </>
      ) : null}

      {overlay.step === "proof" && picked ? (
        <div className="grid gap-5">
          <div className="flex items-center justify-between gap-3 rounded-[14px] bg-surface-muted px-4 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <Avatar member={picked} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-base font-bold">{picked.name}</span>
                <span className="block truncate text-sm text-muted">{picked.city}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => onChange({ ...overlay, step: "who" })}
              className="cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-muted hover:text-ink"
            >
              Change
            </button>
          </div>

          <label className="grid gap-2">
            <span className="text-sm font-bold text-muted">Date of the chat</span>
            <input
              value={overlay.date}
              onChange={(event) => onChange({ ...overlay, date: event.target.value })}
              className="h-11 rounded-[10px] border-0 bg-surface-muted px-3.5 text-base text-ink outline-none focus-visible:outline-2 focus-visible:outline-ink"
            />
          </label>

          <div className="grid gap-2">
            <span className="text-sm font-bold text-muted">Photo</span>
            {overlay.photo ? (
              <div className="relative">
                <ProofPhoto a={viewer} b={picked} className="aspect-[16/9]" />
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
                className="grid aspect-[16/9] cursor-pointer place-items-center rounded-[14px] border border-dashed border-gray-300 bg-white text-muted transition-colors hover:bg-surface-muted"
              >
                <span className="grid justify-items-center gap-2 px-6 text-center">
                  <CameraIcon />
                  <span className="text-base font-bold text-ink">Add a photo</span>
                  <span className="text-sm">A selfie together, or a screenshot of your video call</span>
                </span>
              </button>
            )}
            <span className="text-sm text-subtle">Only you, {firstName(picked)} and organizers can see it.</span>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={overlay.firstChat}
              onChange={(event) => onChange({ ...overlay, firstChat: event.target.checked })}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-ink"
            />
            <span className="text-base leading-[1.4]">
              This was our first real conversation
            </span>
          </label>

          <Primary fullWidth className="justify-center!" disabled={!overlay.photo || !overlay.firstChat} onClick={onSubmit}>
            Send to {firstName(picked)} for approval
          </Primary>
        </div>
      ) : null}

      {overlay.step === "sent" && picked ? (
        <div className="grid gap-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-primary text-ink">
              <CheckIcon size={22} />
            </span>
            <p className="m-0 text-base leading-[1.5] text-ink">
              We&apos;ve asked <b>{firstName(picked)}</b> to approve it on Slack. Your <b>{square.label}</b> square
              shows as waiting until then.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Primary variant="secondary" onClick={onClose}>
              Done
            </Primary>
            {picked.id === APPROVER_ID ? (
              <Primary variant="ghost" onClick={onSeeOtherSide}>
                See {firstName(picked)}&apos;s side →
              </Primary>
            ) : null}
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}

export function ApproveSheet({
  step,
  addBack,
  requester,
  viewer,
  squareId,
  onToggleAddBack,
  onApprove,
  onClose,
  onSeeOtherSide,
}: {
  step: "review" | "done";
  addBack: boolean;
  requester: Member;
  viewer: Member;
  squareId: string;
  onToggleAddBack: (value: boolean) => void;
  onApprove: () => void;
  onClose: () => void;
  onSeeOtherSide: () => void;
}) {
  const square = squareById(squareId);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState<string | null>(null);

  if (step === "done") {
    return (
      <Sheet open onClose={onClose} title="Approved">
        <div className="grid gap-6">
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-primary text-ink">
              <CheckIcon size={22} />
            </span>
            <p className="m-0 text-base leading-[1.5]">
              {firstName(requester)}&apos;s <b>{square.label}</b> square is crossed off.
              {addBack ? (
                <>
                  {" "}
                  {firstName(requester)} is on your card too.
                </>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Primary variant="secondary" onClick={onClose}>
              Back to portal
            </Primary>
            <Primary variant="ghost" onClick={onSeeOtherSide}>
              See {firstName(requester)}&apos;s side →
            </Primary>
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title={`Coffee chat with ${firstName(requester)}?`}>
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          <Avatar member={requester} size={40} />
          <p className="m-0 text-base leading-snug">
            <b>{requester.name}</b> logged a chat with you on <b>Feb 9</b>.
          </p>
        </div>

        <ProofPhoto a={requester} b={viewer} className="aspect-[16/9]" />

        <div className="grid gap-1.5">
          <SquareTag>{square.label}</SquareTag>
          <p className="m-0 text-sm text-muted">
            {firstName(requester)} is in {requester.city}; you&apos;re in {viewer.city}.
          </p>
        </div>

        {declining ? (
          <fieldset className="m-0 grid gap-2 rounded-[14px] border-0 bg-surface-muted p-4">
            <legend className="mb-2 p-0 text-base font-bold">What&apos;s not right?</legend>
            {["We haven't had this chat", "We already knew each other", "Wrong person"].map((option) => (
              <label key={option} className="flex cursor-pointer items-center gap-3 text-base">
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
              {firstName(requester)} sees the reason, and the square opens up again.
            </p>
            <div className="mt-2 flex gap-2">
              <Primary variant="ink" disabled={!reason} onClick={onClose}>
                Send
              </Primary>
              <Primary variant="ghost" onClick={() => setDeclining(false)}>
                Back
              </Primary>
            </div>
          </fieldset>
        ) : (
          <>
            <label className="flex cursor-pointer items-start gap-3 rounded-[14px] bg-surface-muted p-4">
              <input
                type="checkbox"
                checked={addBack}
                onChange={(event) => onToggleAddBack(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-ink"
              />
              <span className="grid gap-0.5">
                <span className="text-base font-bold">Add {firstName(requester)} to my card too</span>
                <span className="text-sm text-muted">On your {square.label} square</span>
              </span>
            </label>

            <div className="grid gap-2">
              <Primary fullWidth className="justify-center!" onClick={onApprove}>
                Yes, it was our first chat
              </Primary>
              <Primary fullWidth variant="ghost" className="justify-center!" onClick={() => setDeclining(true)}>
                That&apos;s not right
              </Primary>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function RulesSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="Rules + prizes" wide>
      <p className="m-0 mb-6 text-base text-muted">
        {SEASON.name} · {SEASON.range} · paying members
      </p>
      <ol className="m-0 mb-8 grid list-none gap-3 p-0">
        {[
          "Find someone who fits a square. Ask in #coffee-chat-bingo or browse members.",
          "Have a coffee chat, in person or on video, with someone you've never talked to before.",
          "Log it with the date and a photo (a selfie, or a screenshot of the call). They approve it.",
          "One person per square, and each person once per season.",
          "People you'd already met through #intro-pairings before the season don't count.",
          "Four in a row, column or diagonal is a bingo.",
        ].map((rule, index) => (
          <li key={rule} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 text-base leading-[1.5]">
            <span className="grid size-7 place-items-center rounded-full bg-surface-muted text-sm font-bold">
              {index + 1}
            </span>
            {rule}
          </li>
        ))}
      </ol>
      <h3 className="m-0 mb-4 text-xl font-bold tracking-[-0.04em]">Prizes</h3>
      <dl className="m-0 grid gap-4">
        {PRIZES.map((prize) => (
          <div key={prize.when} className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-4">
            <dt className="text-base font-bold">{prize.when}</dt>
            <dd className="m-0 text-base leading-[1.5] text-muted">{prize.what}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8">
        <Primary variant="ink" className="gap-2" onClick={() => undefined}>
          <SlackHashIcon />
          Open #coffee-chat-bingo
        </Primary>
      </div>
    </Sheet>
  );
}
