"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { firstName, memberById, squareById, type Member, type Notification } from "./data";
import type { Tab } from "./state";
import { Avatar, BellIcon } from "./ui";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "home", label: "Home" },
  { id: "community", label: "Community" },
  { id: "bingo", label: "Bingo" },
];

export function ProtoHeader({
  viewer,
  tab,
  onTab,
  notifications,
  bellOpen,
  onBell,
  onReview,
  onOpenBingo,
}: {
  viewer: Member;
  tab: Tab;
  onTab: (tab: Tab) => void;
  notifications: Notification[];
  bellOpen: boolean;
  onBell: (open: boolean) => void;
  onReview: () => void;
  onOpenBingo: () => void;
}) {
  const unread = notifications.filter((n) => n.unread).length;
  const bellRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!bellOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!bellRef.current?.contains(event.target as Node)) onBell(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onBell(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [bellOpen, onBell]);

  return (
    <header className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 bg-surface px-[clamp(20px,6vw,96px)] py-[clamp(16px,2vw,24px)] sm:grid-cols-[1fr_auto_1fr]">
      <span className="w-fit leading-[0]">
        <img src="/design-meetup-logo.png" alt="Design Meetup" width={48} height={48} />
      </span>

      <nav className="relative col-span-2 row-start-2 flex gap-1 sm:col-span-1 sm:row-start-auto" aria-label="Member portal">
        {TABS.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onTab(item.id)}
              className={[
                "relative inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-[10px] border-0 px-4 text-base font-bold transition-colors duration-200 max-[640px]:px-3",
                active ? "bg-gray-100 text-ink" : "bg-transparent text-muted hover:text-ink",
              ].join(" ")}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center justify-end gap-1 sm:gap-2">
        <div ref={bellRef} className="relative">
          <button
            type="button"
            aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
            aria-haspopup="dialog"
            aria-expanded={bellOpen}
            onClick={() => onBell(!bellOpen)}
            className={[
              "relative grid size-11 cursor-pointer place-items-center rounded-[10px] border-0 text-ink transition-colors",
              bellOpen ? "bg-gray-100" : "bg-transparent hover:bg-surface-muted",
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
            {bellOpen ? (
              <motion.div
                role="dialog"
                aria-label="Notifications"
                className="absolute top-full right-0 z-30 mt-2 w-[360px] origin-top-right max-sm:fixed max-sm:inset-x-4 max-sm:top-[76px] max-sm:mt-0 max-sm:w-auto rounded-[16px] bg-white p-2 shadow-[0_12px_32px_rgb(18_24_38/0.14)] ring-1 ring-black/5 "
                initial={reduce ? false : { opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: reduce ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="m-0 px-3 pt-2 pb-1 text-sm font-bold text-muted">Notifications</p>
                {notifications.length === 0 ? (
                  <p className="m-0 px-3 py-6 text-base text-muted">You&apos;re all caught up.</p>
                ) : (
                  <ul className="m-0 grid list-none gap-0.5 p-0">
                    {notifications.map((n) => (
                      <NotificationRow
                        key={n.id}
                        n={n}
                        onReview={onReview}
                        onOpenBingo={onOpenBingo}
                      />
                    ))}
                  </ul>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <span className="flex min-h-11 items-center gap-2.5 rounded-[10px] pl-1.5 pr-3 max-[640px]:pr-1.5">
          <Avatar member={viewer} size={32} />
          <span className="text-base font-bold text-ink max-[640px]:hidden">{viewer.name}</span>
        </span>
      </div>
    </header>
  );
}

function NotificationRow({
  n,
  onReview,
  onOpenBingo,
}: {
  n: Notification;
  onReview: () => void;
  onOpenBingo: () => void;
}) {
  const from = memberById(n.fromId);
  const square = n.squareId ? squareById(n.squareId) : null;

  const text =
    n.kind === "request" ? (
      <>
        <b>{from.name}</b> says you two had a coffee chat
      </>
    ) : n.kind === "approved" ? (
      <>
        <b>{firstName(from)}</b> approved your chat
      </>
    ) : n.kind === "declined" ? (
      <>
        <b>{firstName(from)}</b> didn&apos;t confirm your chat. The square is open again.
      </>
    ) : (
      <>
        <b>{firstName(from)}</b> got bingo! 🎉
      </>
    );

  return (
    <li
      className={[
        "flex gap-3 rounded-[12px] px-3 py-3",
        n.unread ? "bg-surface-muted" : "",
      ].join(" ")}
    >
      <Avatar member={from} size={36} />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[15px] leading-snug text-ink [&_b]:font-bold">{text}</p>
        <p className="m-0 mt-1 text-sm text-subtle">
          {square ? `${square.label} · ` : ""}
          {n.time}
        </p>
        {n.kind === "request" ? (
          <button
            type="button"
            onClick={onReview}
            className="mt-3 inline-flex min-h-9 cursor-pointer items-center rounded-[10px] border-0 bg-accent-primary px-3.5 text-[15px] text-ink transition-colors hover:bg-accent-hover active:scale-[0.97]"
          >
            Review
          </button>
        ) : n.kind === "approved" || n.kind === "declined" ? (
          <button
            type="button"
            onClick={onOpenBingo}
            className="mt-2 inline-flex cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            View card
          </button>
        ) : null}
      </div>
      {n.unread ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ink" aria-label="unread" /> : null}
    </li>
  );
}
