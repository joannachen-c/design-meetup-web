"use client";

import { useEffect, useState } from "react";
import { APPROVER_ID, ME_ID, firstName, memberById, type MemberId } from "./data";
import { SCENARIOS } from "./state";

/** Floating prototype controls: jump between key screens, switch viewer. */
export function DevPanel({
  current,
  viewer,
  onScenario,
  onViewer,
}: {
  current: string | null;
  viewer: MemberId;
  onScenario: (id: string) => void;
  onViewer: (id: MemberId) => void;
}) {
  const [open, setOpen] = useState(true);
  const index = SCENARIOS.findIndex((s) => s.id === current);
  const scenario = index >= 0 ? SCENARIOS[index] : null;
  const groups = [...new Set(SCENARIOS.map((s) => s.group))];

  useEffect(() => {
    if (window.matchMedia("(max-width: 1023px)").matches) setOpen(false);
  }, []);

  const step = (delta: number) => {
    const next = SCENARIOS[(Math.max(index, 0) + delta + SCENARIOS.length) % SCENARIOS.length];
    onScenario(next.id);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-50 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-ink px-4 text-sm font-bold text-white shadow-[0_12px_32px_rgb(18_24_38/0.3)]"
      >
        <span className="size-2 rounded-full bg-accent-primary" aria-hidden />
        Prototype · {index >= 0 ? `${index + 1}/${SCENARIOS.length}` : "free play"}
      </button>
    );
  }

  return (
    <aside
      aria-label="Prototype controls"
      className="fixed right-4 bottom-4 z-50 flex max-h-[calc(100dvh-32px)] w-[min(320px,calc(100vw-32px))] flex-col overflow-hidden rounded-[18px] bg-ink text-white shadow-[0_16px_48px_rgb(18_24_38/0.35)]"
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-4">
        <p className="m-0 flex items-center gap-2 text-sm font-bold">
          <span className="size-2 rounded-full bg-accent-primary" aria-hidden />
          Coffee Chat Bingo · prototype
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="cursor-pointer rounded-full border-0 bg-white/10 px-2.5 py-1 text-xs text-white/80 hover:bg-white/20"
        >
          Hide
        </button>
      </div>

      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-white/10 p-1" role="group" aria-label="View as">
          {[ME_ID, APPROVER_ID].map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={viewer === id}
              onClick={() => onViewer(id)}
              className={[
                "min-h-8 cursor-pointer rounded-[8px] border-0 text-sm transition-colors",
                viewer === id ? "bg-white font-bold text-ink" : "bg-transparent text-white/70 hover:text-white",
              ].join(" ")}
            >
              View as {firstName(memberById(id))}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-[12px] bg-white/[0.07] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-xs text-white/50">
            {scenario ? `${index + 1} of ${SCENARIOS.length} · ${scenario.group}` : "Free play"}
          </p>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Previous screen"
              onClick={() => step(-1)}
              className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-white/10 text-white hover:bg-white/20"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next screen"
              onClick={() => step(1)}
              className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-accent-primary text-ink hover:bg-accent-hover"
            >
              →
            </button>
          </div>
        </div>
        <p className="m-0 mt-1 text-base font-bold">{scenario ? scenario.label : "You're clicking around"}</p>
        <p className="m-0 mt-1 text-sm leading-[1.45] text-white/70">
          {scenario
            ? scenario.note
            : "Everything is clickable. Pick a screen below to jump back to a known state."}
        </p>
      </div>

      <nav className="mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="Screens">
        {groups.map((group) => (
          <div key={group} className="mt-2">
            <p className="m-0 px-2 py-1 text-xs tracking-[0.04em] text-white/40 uppercase">{group}</p>
            <ul className="m-0 grid list-none gap-0.5 p-0">
              {SCENARIOS.filter((s) => s.group === group).map((s) => {
                const active = s.id === current;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={() => onScenario(s.id)}
                      className={[
                        "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-[8px] border-0 px-2 text-left text-sm transition-colors",
                        active ? "bg-accent-primary font-bold text-ink" : "bg-transparent text-white/80 hover:bg-white/10",
                      ].join(" ")}
                    >
                      <span className={`w-5 shrink-0 text-xs tabular-nums ${active ? "text-ink/60" : "text-white/40"}`}>
                        {SCENARIOS.indexOf(s) + 1}
                      </span>
                      {s.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <p className="m-0 border-t border-white/10 px-4 py-2.5 text-xs text-white/40">← → keys step through screens</p>
    </aside>
  );
}
