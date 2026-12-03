"use client";

import { useMemo, useState } from "react";
import styles from "@/components/portal/MemberIdCard.module.css";
import { graduationYearLabel } from "@/lib/graduation";
import type { DirectoryMember } from "@/lib/member-directory";
import { BingoStamp } from "./BingoTab";
import { CheckIcon, PersonAvatar, SearchIcon } from "./ui";

/** Community → Member directory: read-only member cards, searchable. */
export function MemberDirectory({
  members,
  viewerId,
  metIds,
  winnerIds,
}: {
  members: DirectoryMember[];
  viewerId: string;
  metIds: string[];
  winnerIds: string[];
}) {
  const [query, setQuery] = useState("");
  const met = useMemo(() => new Set(metIds), [metIds]);
  const winners = useMemo(() => new Set(winnerIds), [winnerIds]);

  const q = query.trim().toLowerCase();
  const people = members.filter(
    (m) =>
      !q ||
      [m.name, m.school, m.company, m.position, m.location]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(q)),
  );

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <label className="relative flex w-full items-center rounded-[14px] bg-surface-muted sm:max-w-[560px] sm:flex-1">
          <span className="pointer-events-none absolute left-5 text-muted">
            <SearchIcon size={20} />
          </span>
          <span className="sr-only">Search members</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, school, company"
            className="h-14 w-full rounded-[14px] border-0 bg-transparent pr-4 pl-13 text-lg text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ink"
          />
        </label>
        <p className="m-0 text-base text-muted">{members.length} members</p>
      </div>

      <ul className="m-0 mt-8 grid list-none gap-x-5 gap-y-8 p-0 sm:grid-cols-2 2xl:grid-cols-3">
        {people.map((member) => (
          <li key={member.id}>
            <DirectoryCard
              member={member}
              met={met.has(member.id)}
              stamped={winners.has(member.id)}
              isYou={member.id === viewerId}
            />
          </li>
        ))}
      </ul>
      {people.length === 0 ? <p className="m-0 mt-8 text-base text-muted">No members match that yet.</p> : null}
    </div>
  );
}

/** Read-only version of the portal's member ID card. */
function DirectoryCard({
  member,
  met,
  stamped,
  isYou,
}: {
  member: DirectoryMember;
  met: boolean;
  stamped: boolean;
  isYou: boolean;
}) {
  const role =
    member.position && member.company
      ? `${member.position} @ ${member.company}`
      : member.position || member.company || null;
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
            <PersonAvatar person={member} size={160} className="aspect-square h-auto! w-full! rounded-[10px]!" />
            <p className={styles.signature} aria-hidden>
              {member.firstName}
            </p>
          </div>
          <div className={styles.details}>
            <h3 className={styles.name}>{member.name}</h3>
            {role ? <p className={styles.role}>{role}</p> : null}
            <div className={styles.facts}>
              {member.location ? (
                <span className={styles.fact}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                  </svg>
                  {member.location}
                </span>
              ) : null}
              {education ? (
                <span className={styles.fact}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm-7 10.18v4L12 21l7-3.82v-4L12 17l-7-3.82Z" />
                  </svg>
                  {education}
                </span>
              ) : null}
            </div>
            {member.memberSince ? (
              <div className={styles.footer}>
                <div className={styles.since}>
                  <p className={styles.sinceLabel}>Member since</p>
                  <p className={styles.sinceValue}>{member.memberSince}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </article>
      {stamped ? <BingoStamp size={60} className="pointer-events-none absolute -top-4 -right-2 z-10" /> : null}
    </div>
  );
}
