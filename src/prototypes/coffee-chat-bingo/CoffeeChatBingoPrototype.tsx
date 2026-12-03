"use client";

import { useCallback, useEffect, useState } from "react";
import { showSuccessToast } from "@/components/AppToaster";
import { CommunityTab } from "./Community";
import { APPROVER_ID, ME_ID, memberById, type MemberId } from "./data";
import { DevPanel } from "./DevPanel";
import { Celebration, SlackPreview } from "./Moments";
import { ProtoHeader } from "./ProtoHeader";
import { ApproveSheet, LogChatSheet, RulesSheet } from "./Sheets";
import { SCENARIOS, approveAsMaya, hasBingo, type State, type Tab } from "./state";
import { BingoTab, HomeTab } from "./Tabs";

const DEFAULT_SCENARIO = "home";

function scenarioFromUrl() {
  const id = new URLSearchParams(window.location.search).get("screen");
  return SCENARIOS.some((s) => s.id === id) ? id! : DEFAULT_SCENARIO;
}

export function CoffeeChatBingoPrototype() {
  const [scenarioId, setScenarioId] = useState<string | null>(DEFAULT_SCENARIO);
  const [lastIndex, setLastIndex] = useState(0);
  const [state, setState] = useState<State>(() =>
    SCENARIOS.find((s) => s.id === DEFAULT_SCENARIO)!.build(),
  );

  const goTo = useCallback((id: string) => {
    const index = SCENARIOS.findIndex((s) => s.id === id);
    if (index < 0) return;
    setScenarioId(id);
    setLastIndex(index);
    setState(SCENARIOS[index].build());
    const url = new URL(window.location.href);
    url.searchParams.set("screen", id);
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    goTo(scenarioFromUrl());
  }, [goTo]);

  // Any click inside the prototype leaves the scripted path ("free play").
  const update = useCallback((next: (s: State) => State) => {
    setScenarioId(null);
    setState(next);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [role=dialog]")) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const base = scenarioId ? SCENARIOS.findIndex((s) => s.id === scenarioId) : lastIndex;
      goTo(SCENARIOS[(base + delta + SCENARIOS.length) % SCENARIOS.length].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, lastIndex, scenarioId]);

  const viewer = memberById(state.viewer);
  const card = state.cards[state.viewer] ?? {};
  const overlay = state.overlay;
  const stampedIds = new Set<MemberId>(["grace", ...(state.stamped ? [ME_ID] : [])]);

  const setTab = (tab: Tab) =>
    update((s) => ({ ...s, tab, bellOpen: false, fitsFilter: null, overlay: null }));

  const switchViewer = (id: MemberId) =>
    update((s) => {
      const next = { ...s, viewer: id, bellOpen: false, overlay: null, fitsFilter: null };
      // Coming back to Emily after Maya approved: show the bingo moment once.
      if (id === ME_ID && hasBingo(s.cards[ME_ID]) && !s.stamped) {
        return { ...next, tab: "bingo", overlay: { kind: "celebrate" } };
      }
      return next;
    });

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <ProtoHeader
        viewer={viewer}
        tab={state.tab}
        onTab={setTab}
        notifications={state.notifications[state.viewer] ?? []}
        bellOpen={state.bellOpen}
        onBell={(open) =>
          update((s) => ({
            ...s,
            bellOpen: open,
            // Opening the bell marks approvals and bingos as seen (requests stay until handled).
            notifications: open
              ? s.notifications
              : {
                  ...s.notifications,
                  [s.viewer]: (s.notifications[s.viewer] ?? []).map((n) =>
                    n.kind === "request" ? n : { ...n, unread: false },
                  ),
                },
          }))
        }
        onReview={() =>
          update((s) => ({ ...s, bellOpen: false, overlay: { kind: "approve", step: "review", addBack: true } }))
        }
        onOpenBingo={() => setTab("bingo")}
      />

      {state.tab === "home" ? (
        <HomeTab viewer={viewer} card={card} stamped={state.viewer === ME_ID && state.stamped} onOpenBingo={() => setTab("bingo")} />
      ) : state.tab === "bingo" ? (
        <BingoTab
          viewer={viewer}
          card={card}
          celebrate={overlay?.kind === "celebrate"}
          onSquare={(squareId) => {
            if (card[squareId]) return;
            update((s) => ({
              ...s,
              overlay: { kind: "log", squareId, step: "who", memberId: null, photo: false, firstChat: false, date: "Feb 9, 2027" },
            }));
          }}
          onRules={() => update((s) => ({ ...s, overlay: { kind: "rules" } }))}
          onBrowse={() => update((s) => ({ ...s, tab: "community", fitsFilter: null }))}
        />
      ) : (
        <CommunityTab
          viewer={viewer}
          card={card}
          stampedIds={stampedIds}
          fitsFilter={state.fitsFilter}
          onClearFits={() => update((s) => ({ ...s, fitsFilter: null }))}
        />
      )}

      {overlay?.kind === "log" ? (
        <LogChatSheet
          overlay={overlay}
          viewer={viewer}
          card={card}
          onChange={(next) => update((s) => ({ ...s, overlay: next }))}
          onClose={() => update((s) => ({ ...s, overlay: null }))}
          onSeeWhoFits={() =>
            update((s) => ({ ...s, overlay: null, tab: "community", fitsFilter: overlay.squareId }))
          }
          onSubmit={() =>
            update((s) => ({
              ...s,
              cards: {
                ...s.cards,
                [s.viewer]: {
                  ...s.cards[s.viewer],
                  [overlay.squareId]: { memberId: overlay.memberId!, status: "pending", date: "Feb 9" },
                },
              },
              overlay: { ...overlay, step: "sent" },
            }))
          }
          onSeeOtherSide={() => goTo("slack")}
        />
      ) : null}

      {overlay?.kind === "slack" ? (
        <SlackPreview
          requester={memberById(ME_ID)}
          onReview={() => update((s) => ({ ...s, overlay: { kind: "approve", step: "review", addBack: true } }))}
          onClose={() => update((s) => ({ ...s, overlay: null }))}
        />
      ) : null}

      {overlay?.kind === "approve" ? (
        <ApproveSheet
          step={overlay.step}
          addBack={overlay.addBack}
          requester={memberById(ME_ID)}
          viewer={memberById(APPROVER_ID)}
          squareId="city"
          onToggleAddBack={(addBack) => update((s) => ({ ...s, overlay: { kind: "approve", step: "review", addBack } }))}
          onApprove={() =>
            update((s) => ({
              ...approveAsMaya(s, overlay.addBack),
              overlay: { kind: "approve", step: "done", addBack: overlay.addBack },
            }))
          }
          onClose={() => update((s) => ({ ...s, overlay: null }))}
          onSeeOtherSide={() => switchViewer(ME_ID)}
        />
      ) : null}

      {overlay?.kind === "celebrate" ? (
        <Celebration
          card={card}
          onClose={() => update((s) => ({ ...s, overlay: null, stamped: true }))}
          onShare={() => {
            showSuccessToast("Posted in #coffee-chat-bingo");
            update((s) => ({ ...s, overlay: null, stamped: true }));
          }}
        />
      ) : null}

      {overlay?.kind === "rules" ? <RulesSheet onClose={() => update((s) => ({ ...s, overlay: null }))} /> : null}

      <DevPanel current={scenarioId} viewer={state.viewer} onScenario={goTo} onViewer={switchViewer} />
    </div>
  );
}
