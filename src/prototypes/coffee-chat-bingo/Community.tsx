"use client";

import { useMemo, useState } from "react";
import styles from "@/components/portal/MemberIdCard.module.css";
import { graduationYearLabel } from "@/lib/graduation";
import { CHANNEL, MEMBERS, firstName, memberSinceLabel, type Card, type Member, type MemberId } from "./data";
import type { CommunityView } from "./state";
import { BingoStamp } from "./Tabs";
import { CheckIcon, SearchIcon } from "./ui";

const VIEWS: Array<{ id: CommunityView; label: string }> = [
  { id: "events", label: "Events" },
  { id: "members", label: "Members" },
];

export function CommunityTab({
  viewer,
  card,
  stampedIds,
  view,
  onView,
}: {
  viewer: Member;
  card: Card;
  stampedIds: Set<MemberId>;
  view: CommunityView;
  onView: (view: CommunityView) => void;
}) {
  const [query, setQuery] = useState("");
  const met = useMemo(
    () => new Set(Object.values(card).map((fill) => fill.memberId)),
    [card],
  );

  const q = query.trim().toLowerCase();
  const people = MEMBERS.filter(
    (m) =>
      !q ||
      [m.name, m.school, m.company, m.position].filter(Boolean).some((value) => value!.toLowerCase().includes(q)),
  );

  return (
    <main className="w-full px-[clamp(20px,6vw,96px)] pt-[clamp(32px,5vw,64px)] pb-40">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="m-0 text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.06em]">
          Community
        </h1>
        <div role="tablist" aria-label="Community" className="flex gap-1 rounded-[12px] bg-surface-muted p-1">
          {VIEWS.map((item) => {
            const active = item.id === view;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onView(item.id)}
                className={[
                  "inline-flex min-h-10 cursor-pointer items-center rounded-[9px] border-0 px-4 text-base font-bold transition-[background-color,color,box-shadow] duration-200",
                  active ? "bg-white text-ink shadow-[0_1px_3px_rgb(18_24_38/0.12)]" : "bg-transparent text-muted hover:text-ink",
                ].join(" ")}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {view === "events" ? (
        <div className="mt-10 grid h-64 place-items-center rounded-[20px] border border-dashed border-gray-300">
          <p className="m-0 text-sm text-subtle">Luma calendar (existing, unchanged)</p>
        </div>
      ) : (
        <section className="mt-10" aria-label="Members">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <label className="relative flex min-h-11 w-full items-center rounded-[10px] bg-surface-muted sm:w-80">
              <span className="pointer-events-none absolute left-3.5 text-muted">
                <SearchIcon />
              </span>
              <span className="sr-only">Search members</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, school, company"
                className="h-11 w-full rounded-[10px] border-0 bg-transparent pr-3 pl-10 text-base text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ink"
              />
            </label>
            <p className="m-0 text-base text-muted">{MEMBERS.length} members</p>
          </div>
          <p className="m-0 mt-4 max-w-[60ch] text-sm leading-[1.5] text-subtle">
            Locations are from when people joined, and some have moved since. To find someone nearby, ask in
            #{CHANNEL}.
          </p>

          <ul className="m-0 mt-8 grid list-none gap-x-5 gap-y-8 p-0 sm:grid-cols-2 2xl:grid-cols-3">
            {people.map((member) => (
              <li key={member.id}>
                <GalleryCard
                  member={member}
                  met={met.has(member.id)}
                  stamped={stampedIds.has(member.id)}
                  isYou={member.id === viewer.id}
                />
              </li>
            ))}
          </ul>
          {people.length === 0 ? <p className="m-0 mt-8 text-base text-muted">No members match that yet.</p> : null}
        </section>
      )}
    </main>
  );
}

/** Read-only version of the portal's member ID card, for the gallery. */
export function GalleryCard({
  member,
  met = false,
  stamped = false,
  isYou = false,
}: {
  member: Member;
  met?: boolean;
  stamped?: boolean;
  isYou?: boolean;
}) {
  const role =
    member.position && member.company
      ? `${member.position} @ ${member.company}`
      : member.position || member.company || (member.student ? "Student" : null);
  const year = graduationYearLabel(member.year);
  const education = member.school ? (year ? `${member.school} ’${year}` : member.school) : null;

  return (
    <div className="relative">
      <article className={`${styles.face} ${styles.front}`} aria-label={`${member.name}'s member card`}>
        <img className={styles.watermark} src="/design-meetup-stamp.png" alt="" width={320} height={320} aria-hidden />
        <div className={styles.masthead}>
          <p className={styles.docType}>
            Member ID
            {member.cohort != null ? (
              <>
                <span className={styles.docTypeBullet} aria-hidden>
                  •
                </span>
                Cohort {member.cohort}
              </>
            ) : null}
          </p>
          {isYou ? (
            <span className="rounded-full bg-surface-muted px-2.5 py-1 text-sm leading-none text-muted">You</span>
          ) : met ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-sm leading-none text-white">
              <CheckIcon size={12} />
              Met
            </span>
          ) : null}
        </div>
        <div className={styles.body}>
          <div className={styles.photoColumn}>
            <span
              className="grid aspect-square w-full place-items-center rounded-[10px] text-[clamp(1.6rem,5vw,2.4rem)] font-bold tracking-[-0.04em] text-ink"
              style={{ background: member.tint }}
              aria-hidden
            >
              {member.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <p className={styles.signature} aria-hidden>
              {firstName(member)}
            </p>
          </div>
          <div className={styles.details}>
            <h3 className={styles.name}>{member.name}</h3>
            {role ? <p className={styles.role}>{role}</p> : null}
            <div className={styles.facts}>
              <span className={styles.fact}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                </svg>
                {member.city}
              </span>
              {education ? (
                <span className={styles.fact}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm-7 10.18v4L12 21l7-3.82v-4L12 17l-7-3.82Z" />
                  </svg>
                  {education}
                </span>
              ) : null}
            </div>
            <div className={styles.footer}>
              <div className={styles.since}>
                <p className={styles.sinceLabel}>Member since</p>
                <p className={styles.sinceValue}>{memberSinceLabel(member.joined)}</p>
              </div>
            </div>
          </div>
        </div>
      </article>
      {stamped ? <BingoStamp size={60} className="pointer-events-none absolute -top-4 -right-2 z-10" /> : null}
    </div>
  );
}
