"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Primary } from "@/components/Primary";
import { Select } from "@/components/Select";
import { BINGO_CHANNEL, DECLINE_REASONS, shortDate, squareById, type BingoNotification } from "@/lib/bingo";
import { Cheers } from "./moments";
import { BellIcon, ChatDoneSheet, CheckRow, PersonAvatar, Sheet } from "./ui";

function timeAgo(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Portal bell: chat requests to approve, plus approvals and declines of your own logs. */
export function NotificationBell({ notifications }: { notifications: BingoNotification[] }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [reviewing, setReviewing] = useState<BingoNotification | null>(null);
  const unread = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    // Approvals and declines count as read once seen; requests stay until answered.
    if (next && notifications.some((n) => n.unread && n.kind !== "bingo_request")) {
      void fetch("/api/portal/notifications", { method: "PATCH" })
        .then(() => router.refresh())
        .catch(() => undefined);
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={[
          "relative grid size-11 cursor-pointer place-items-center rounded-[10px] border-0 text-ink transition-colors",
          open ? "bg-gray-100" : "bg-transparent hover:bg-surface-muted",
        ].join(" ")}
      >
        <BellIcon />
        {unread ? (
          <span className="absolute top-2 right-2 grid min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] leading-4 font-bold text-accent-primary ring-2 ring-surface">
            {unread}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label="Notifications"
            className="absolute top-full right-0 z-30 mt-2 w-[360px] origin-top-right rounded-[16px] bg-white p-2 shadow-[0_12px_32px_rgb(18_24_38/0.14)] ring-1 ring-black/5 max-sm:fixed max-sm:inset-x-4 max-sm:top-[76px] max-sm:mt-0 max-sm:w-auto"
            initial={reduce ? false : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: reduce ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="m-0 px-3 pt-2 pb-1 text-sm font-bold text-muted">Notifications</p>
            {notifications.length === 0 ? (
              <p className="m-0 px-3 py-6 text-base text-muted">You&apos;re all caught up.</p>
            ) : (
              <ul className="m-0 grid max-h-[min(70dvh,520px)] list-none gap-0.5 overflow-y-auto p-0">
                {notifications.map((n) => (
                  <NotificationRow
                    key={n.id}
                    n={n}
                    onReview={() => {
                      setOpen(false);
                      setReviewing(n);
                    }}
                    onNavigate={() => setOpen(false)}
                  />
                ))}
              </ul>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {reviewing ? (
        <ApproveSheet
          n={reviewing}
          onClose={() => setReviewing(null)}
          onDone={() => router.refresh()}
        />
      ) : null}
    </div>
  );
}

function NotificationRow({
  n,
  onReview,
  onNavigate,
}: {
  n: BingoNotification;
  onReview: () => void;
  onNavigate: () => void;
}) {
  const name = n.actor?.name ?? "A member";
  const first = n.actor?.firstName ?? "They";
  const square = n.log ? squareById(n.log.squareId) : null;
  const waiting = n.kind === "bingo_request" && n.log?.status === "pending";

  const text =
    n.kind === "bingo_request" ? (
      <>
        <b>{name}</b> submitted a coffee chat with you
        {square ? <> for “{square.label}”</> : null}
      </>
    ) : n.kind === "bingo_approved" ? (
      <>
        <b>{first}</b> approved your chat{square ? <> for “{square.label}”</> : null}
      </>
    ) : (
      <>
        <b>{first}</b>{" "}didn’t confirm your chat
        {n.log?.declineReason ? <> ({n.log.declineReason.toLowerCase()})</> : null}. The square is open again.
      </>
    );

  return (
    <li className={["flex gap-3 rounded-[12px] px-3 py-3", n.unread ? "bg-surface-muted" : ""].join(" ")}>
      {n.actor ? (
        <PersonAvatar person={n.actor} size={36} />
      ) : (
        <span className="size-9 shrink-0 rounded-full bg-skeleton" aria-hidden />
      )}
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[15px] leading-snug text-ink [&_b]:font-bold">{text}</p>
        <p className="m-0 mt-1 text-sm text-subtle">{timeAgo(n.createdAt)}</p>
        {waiting ? (
          <button
            type="button"
            onClick={onReview}
            className="mt-3 inline-flex min-h-10 w-full cursor-pointer items-center justify-center rounded-[10px] border-0 bg-accent-primary px-3.5 text-[15px] font-bold text-ink transition-colors hover:bg-accent-hover active:scale-[0.97]"
          >
            Review and approve
          </button>
        ) : n.kind === "bingo_request" ? (
          <p className="m-0 mt-1 text-sm text-muted">
            {n.log?.status === "approved" ? "You approved it." : "You declined it."}
          </p>
        ) : (
          <Link
            href="/portal/bingo"
            onClick={onNavigate}
            className="mt-2 inline-flex text-sm font-bold text-muted no-underline underline-offset-4 hover:text-ink hover:underline"
          >
            View card
          </Link>
        )}
      </div>
      {n.unread ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ink" aria-label="unread" /> : null}
    </li>
  );
}

function ApproveSheet({
  n,
  onClose,
  onDone,
}: {
  n: BingoNotification;
  onClose: () => void;
  onDone: () => void;
}) {
  const pathname = usePathname();
  const log = n.log!;
  const square = squareById(log.squareId);
  const requesterFirst = n.actor?.firstName ?? "They";
  const options = n.addBackSquareIds;
  const [addBack, setAddBack] = useState(options.length > 0);
  const [addBackSquareId, setAddBackSquareId] = useState(
    options.includes(log.squareId) ? log.squareId : (options[0] ?? ""),
  );
  const [photoFailed, setPhotoFailed] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ addedBack: boolean } | null>(null);

  async function decide(action: "approve" | "decline") {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/portal/bingo/logs/${log.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        reason: action === "decline" ? reason : undefined,
        addBackSquareId: action === "approve" && addBack ? addBackSquareId : null,
      }),
    }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { error?: string; addedBack?: boolean } | null;
    setBusy(false);
    if (!response?.ok) {
      setError(body?.error ?? "Something went wrong. Try again?");
      return;
    }
    onDone();
    if (action === "decline") onClose();
    else setDone({ addedBack: Boolean(body?.addedBack) });
  }

  if (done) {
    return (
      <ChatDoneSheet
        onClose={onClose}
        title="Cheers!"
        line={done.addedBack ? `Approved. You and ${requesterFirst} both filled in a square.` : `Approved. ${requesterFirst} just filled in a square.`}
        hero={<Cheers />}
      >
        {done.addedBack && pathname !== "/portal/bingo" ? (
          <Primary fullWidth variant="ghost" className="justify-center!" href="/portal/bingo">
            See your card
          </Primary>
        ) : null}
      </ChatDoneSheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title={`${requesterFirst === "They" ? "This chat" : requesterFirst} needs your approval`}>
      <div className="grid gap-5">
        <div className="flex items-center gap-3">
          {n.actor ? <PersonAvatar person={n.actor} size={40} /> : null}
          <p className="m-0 text-base leading-snug">
            <b>{n.actor?.name ?? "A member"}</b> logged a coffee chat with you for <b>“{square?.label}”</b> on{" "}
            {shortDate(log.chattedOn)}. It only counts once you approve it.
          </p>
        </div>

        {photoFailed ? (
          <p className="m-0 grid aspect-[16/9] w-full place-items-center rounded-[14px] bg-surface-muted p-6 text-center text-base text-muted">
            This photo won&apos;t open in your browser. You can still approve if you two had this chat.
          </p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- private photo served by our API
          <img
            src={log.photoUrl}
            alt={`Photo ${requesterFirst} added of your chat`}
            onError={() => setPhotoFailed(true)}
            className="block aspect-[16/9] w-full rounded-[14px] bg-surface-muted object-cover"
          />
        )}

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
              <Primary variant="ink" disabled={!reason} loading={busy} onClick={() => decide("decline")}>
                Decline
              </Primary>
              <Primary variant="ghost" onClick={() => setDeclining(false)}>
                Back
              </Primary>
            </div>
          </fieldset>
        ) : (
          <>
            {options.length ? (
              <div className="rounded-[14px] ring-1 ring-gray-300 ring-inset">
                <CheckRow
                  checked={addBack}
                  onChange={setAddBack}
                  label={`Add ${requesterFirst} to my card too`}
                  hint={
                    options.length === 1
                      ? `Fills your “${squareById(options[0])?.label}” square`
                      : "This chat can fill a square for you as well"
                  }
                />
                {addBack && options.length > 1 ? (
                  <div className="grid gap-2 border-0 border-t border-solid border-gray-200 p-4">
                    <label htmlFor="add-back-square" className="text-sm font-bold text-ink">
                      Which square does {requesterFirst} fill on your card?
                    </label>
                    <Select
                      id="add-back-square"
                      className="w-full"
                      value={addBackSquareId}
                      onValueChange={setAddBackSquareId}
                      options={options.map((id) => ({ value: id, label: squareById(id)?.label ?? id }))}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="m-0 rounded-[10px] bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            <div className="grid gap-2">
              <Primary fullWidth className="justify-center!" loading={busy} onClick={() => decide("approve")}>
                Approve
              </Primary>
              <Primary fullWidth variant="ghost" className="justify-center!" onClick={() => setDeclining(true)}>
                Decline
              </Primary>
              <p className="m-0 mt-1 text-center text-sm text-muted">
                Approving shares this photo in #{BINGO_CHANNEL.name} on Slack.
              </p>
            </div>
          </>
        )}
        {declining && error ? (
          <p role="alert" className="m-0 rounded-[10px] bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}
