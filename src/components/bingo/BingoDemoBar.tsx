"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DEMO_STAGES, type DemoStage, type DemoStep } from "@/lib/bingo-demo-stages";

const STEPS_KEY = "bingo-demo-steps";
const HIDDEN_KEY = "bingo-demo-hidden";
const GROUPS = [...new Set(DEMO_STAGES.map((stage) => stage.group))];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Looks in the topmost window first, so "Approve" can't hit something behind it. */
function findButton(name: string) {
  const roots: ParentNode[] = [...document.querySelectorAll('[role="dialog"]')].reverse();
  for (const root of [...roots, document]) {
    const buttons = [...root.querySelectorAll<HTMLButtonElement>("button")].filter(
      (button) => !button.closest("[data-bingo-demo]"),
    );
    const nameOf = (button: HTMLButtonElement) => button.getAttribute("aria-label") ?? button.textContent?.trim() ?? "";
    const hit =
      buttons.find((button) => nameOf(button) === name) ??
      buttons.find((button) => nameOf(button).startsWith(name)) ??
      buttons.find((button) => nameOf(button).includes(name));
    if (hit) return hit;
  }
  return null;
}

async function samplePhoto() {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const draw = canvas.getContext("2d")!;
  draw.fillStyle = "#d5dae2";
  draw.fillRect(0, 0, 960, 540);
  for (const [x, color] of [[350, "#9aa4b2"], [610, "#7b8696"]] as const) {
    draw.fillStyle = color;
    draw.beginPath();
    draw.arc(x, 210, 72, 0, Math.PI * 2);
    draw.fill();
    draw.beginPath();
    draw.ellipse(x, 460, 130, 150, 0, Math.PI, 0);
    draw.fill();
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return new File([blob!], "sample.png", { type: "image/png" });
}

/** True once the thing the step needs was on the page and has been used. */
async function tryStep(step: DemoStep) {
  if (typeof step === "string") {
    const button = findButton(step);
    // React marks elements it has taken over; clicking before that does nothing.
    if (!button || button.disabled || !Object.keys(button).some((key) => key.startsWith("__react"))) return false;
    button.click();
    return true;
  }
  if ("search" in step) {
    const field = document.querySelector<HTMLInputElement>('[role="dialog"] input:not([type])');
    if (!field) return false;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, step.search);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  const picker = document.querySelector<HTMLInputElement>('[role="dialog"] input[type="file"]');
  if (!picker) return false;
  const files = new DataTransfer();
  files.items.add(await samplePhoto());
  picker.files = files.files;
  picker.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

async function runSteps(steps: DemoStep[]) {
  for (const step of steps) {
    const giveUp = Date.now() + 8000;
    while (!(await tryStep(step))) {
      if (Date.now() > giveUp) return false;
      await wait(80);
    }
    await wait(250);
  }
  return true;
}

const actionButton =
  "min-h-8 flex-1 cursor-pointer rounded-[8px] border-0 bg-white/15 px-2 text-[13px] text-white transition-colors hover:bg-white/25 disabled:cursor-default disabled:opacity-40";

/**
 * Only in `npm run dev:bingo`: every screen in a list on the right, one click each.
 * Wide windows keep it docked beside the page; narrow ones fold it into a corner tab.
 */
export function BingoDemoBar({ stageId, slackPosts }: { stageId: string; slackPosts: string[] }) {
  const router = useRouter();
  /** null: not chosen, so it depends on the window's width. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const currentRef = useRef<HTMLButtonElement>(null);

  const index = Math.max(0, DEMO_STAGES.findIndex((stage) => stage.id === stageId));
  const stage = DEMO_STAGES[index];

  useEffect(() => {
    if (sessionStorage.getItem(HIDDEN_KEY)) setOpen(false);
    // Left by goTo() just before the page loaded.
    const saved = sessionStorage.getItem(STEPS_KEY);
    if (!saved) return;
    sessionStorage.removeItem(STEPS_KEY);
    void runSteps(JSON.parse(saved) as DemoStep[]).then((finished) => {
      if (!finished) setMessage("Couldn’t open this screen by itself. Press Restart to try again.");
    });
  }, []);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest" });
  }, [stageId, open]);

  function show(next: boolean) {
    setOpen(next);
    if (next) sessionStorage.removeItem(HIDDEN_KEY);
    else sessionStorage.setItem(HIDDEN_KEY, "1");
  }

  async function post(body: { stage: string } | { action: "approve" | "decline" }) {
    setBusy(true);
    setMessage(null);
    const response = await fetch("/api/dev/bingo-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!response?.ok) {
      setBusy(false);
      setMessage("That didn’t work. Try again?");
      return null;
    }
    return (await response.json()) as { answered?: number };
  }

  async function goTo(next: DemoStage | undefined) {
    if (!next || !(await post({ stage: next.id }))) return;
    if (next.steps?.length) sessionStorage.setItem(STEPS_KEY, JSON.stringify(next.steps));
    else sessionStorage.removeItem(STEPS_KEY);
    // A full load, so no open window carries over from the last screen.
    window.location.assign(next.path ?? "/portal/bingo");
  }

  async function answer(action: "approve" | "decline") {
    const result = await post({ action });
    if (!result) return;
    setBusy(false);
    setMessage(
      result.answered
        ? `${result.answered} pending ${result.answered === 1 ? "chat" : "chats"} ${action}d.`
        : "Nothing is waiting on someone else. Log a chat first.",
    );
    router.refresh();
  }

  const tabButton =
    "h-full cursor-pointer border-0 bg-transparent px-2.5 text-xs font-bold text-white hover:bg-white/15 disabled:cursor-default disabled:opacity-40";

  return (
    <div data-bingo-demo>
      {/* Folded: a slim tab in the corner that can still step through. */}
      <div
        className={`fixed top-0 right-0 z-50 h-6 items-center overflow-hidden rounded-bl-[10px] bg-ink ${open === null ? "flex lg:hidden" : open ? "hidden" : "flex"}`}
      >
        <button type="button" aria-label="Previous screen" className={tabButton} disabled={busy || index === 0} onClick={() => goTo(DEMO_STAGES[index - 1])}>
          ←
        </button>
        <button type="button" className={tabButton} onClick={() => show(true)}>
          Screens {index + 1}/{DEMO_STAGES.length}
        </button>
        <button type="button" aria-label="Next screen" className={tabButton} disabled={busy || index === DEMO_STAGES.length - 1} onClick={() => goTo(DEMO_STAGES[index + 1])}>
          →
        </button>
      </div>

      {/* Docked beside the page, so the bell and header stay in view. */}
      {open === false ? null : <style>{"@media (min-width: 1024px) { body { padding-right: 248px } }"}</style>}
      <aside
        aria-label="Bingo demo screens"
        className={`fixed top-0 right-0 bottom-0 z-50 w-[248px] flex-col bg-ink text-white ${open === null ? "hidden lg:flex" : open ? "flex" : "hidden"}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 text-sm">
          <p className="m-0">
            <b>Screens</b>{" "}
            <span className="text-white/70 tabular-nums">
              {index + 1} of {DEMO_STAGES.length}
            </span>
          </p>
          <button type="button" onClick={() => show(false)} className="cursor-pointer border-0 bg-transparent p-0 text-white/70 hover:text-white">
            Hide
          </button>
        </div>
        <div className="flex gap-1.5 px-3 pb-2">
          <button type="button" className={actionButton} disabled={busy || index === 0} onClick={() => goTo(DEMO_STAGES[index - 1])}>
            ← Back
          </button>
          <button type="button" className={actionButton} disabled={busy || index === DEMO_STAGES.length - 1} onClick={() => goTo(DEMO_STAGES[index + 1])}>
            Next →
          </button>
        </div>

        <nav aria-label="All screens" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {GROUPS.map((group) => (
            <section key={group}>
              <h2 className="m-0 px-2 pt-1.5 text-[11px] font-bold text-white/60">{group}</h2>
              {DEMO_STAGES.filter((item) => item.group === group).map((item) => {
                const current = item.id === stage.id;
                return (
                  <button
                    key={item.id}
                    ref={current ? currentRef : undefined}
                    type="button"
                    disabled={busy}
                    aria-current={current ? "step" : undefined}
                    onClick={() => goTo(item)}
                    className={`block w-full cursor-pointer rounded-[7px] border-0 px-2 py-0.5 text-left text-[13px] leading-[18px] disabled:cursor-default ${current ? "bg-accent-primary text-ink" : "bg-transparent text-white hover:bg-white/15"}`}
                  >
                    <span className={current ? "font-bold" : ""}>{item.title}</span>
                    {current ? <span className="block pb-0.5 text-xs leading-[1.35]">{item.note}</span> : null}
                  </button>
                );
              })}
            </section>
          ))}
        </nav>

        <div className="border-0 border-t border-solid border-white/15 p-3 text-[13px]">
          <p className="m-0 mb-1.5 text-xs text-white/70">Answer your pending chats as the other person</p>
          <div className="flex gap-1.5">
            <button type="button" className={actionButton} disabled={busy} onClick={() => answer("approve")}>
              Approve
            </button>
            <button type="button" className={actionButton} disabled={busy} onClick={() => answer("decline")}>
              Decline
            </button>
            <button type="button" className={actionButton} disabled={busy} onClick={() => goTo(stage)}>
              Restart
            </button>
          </div>
          {message ? (
            <p role="status" className="m-0 mt-2 leading-snug">
              {message}
            </p>
          ) : null}
          {slackPosts.length ? (
            <div className="mt-2 grid gap-1.5 leading-snug">
              <span className="text-xs text-white/70">The bot would post (nothing is sent):</span>
              {slackPosts.map((post) => (
                <span key={post} className="rounded-[8px] bg-white/10 px-2 py-1.5 [overflow-wrap:anywhere]">
                  {post}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
