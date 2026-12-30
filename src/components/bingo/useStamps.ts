"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { BingoCardEntry } from "@/lib/bingo";
import { STAMP_MS } from "./moments";

export type StampPhase = "queued" | "stamping" | "stamped";

const SEEN_KEY = "bingo-stamped";

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function saveSeen(logId: string) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...readSeen(), logId].slice(-64)));
  } catch {
    // Private windows can refuse storage; the stamp just plays again next time.
  }
}

/** Runs `action` once no window covers the page. Returns a cancel function. */
export function whenUncovered(action: () => void, delay: number) {
  let timer = window.setTimeout(function check() {
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) timer = window.setTimeout(check, 200);
    else action();
  }, delay);
  return () => window.clearTimeout(timer);
}

/**
 * Which squares to stamp, by log id: approvals you haven't seen yet, plus any
 * that come in while the card is open. They land one at a time, once each.
 * While a win is on, they fill in quietly so the win is the only thing moving.
 */
export function useStamps(entries: BingoCardEntry[], freshLogIds: string[], winning: boolean) {
  const reduce = useReducedMotion();
  const [phases, setPhases] = useState<Record<string, StampPhase>>(() =>
    Object.fromEntries(freshLogIds.map((id) => [id, "queued"])),
  );
  const known = useRef<Set<string> | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const approved = entries.filter((entry) => entry.status === "approved").map((entry) => entry.logId);
    const before = known.current;
    known.current = new Set(approved);
    if (!before) {
      const seen = new Set(readSeen());
      setPhases((now) => Object.fromEntries(Object.entries(now).filter(([id]) => !seen.has(id))));
      return;
    }
    const added = approved.filter((id) => !before.has(id));
    if (added.length) {
      setPhases((now) => ({ ...Object.fromEntries(added.map((id) => [id, "queued" as const])), ...now }));
    }
  }, [entries]);

  const next = Object.keys(phases).find((id) => phases[id] === "queued");
  useEffect(() => {
    if (!next) return;
    if (winning) {
      saveSeen(next);
      setPhases((now) => ({ ...now, [next]: "stamped" }));
      return;
    }
    return whenUncovered(() => {
      saveSeen(next);
      setPhases((now) => ({ ...now, [next]: reduce ? "stamped" : "stamping" }));
      if (reduce) return;
      timers.current.push(
        window.setTimeout(() => setPhases((now) => ({ ...now, [next]: "stamped" })), STAMP_MS - 120),
      );
    }, 500);
  }, [next, reduce, winning]);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  return { phases, busy: Object.values(phases).some((phase) => phase !== "stamped") };
}
