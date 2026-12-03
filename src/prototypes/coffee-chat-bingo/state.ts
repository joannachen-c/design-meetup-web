import {
  APPROVER_ID,
  EMILY_IN_PROGRESS,
  MAYA_CARD,
  ME_ID,
  completedLines,
  type Card,
  type MemberId,
  type Notification,
} from "./data";

export type Tab = "home" | "community" | "bingo";
export type CommunityView = "events" | "members";

export type LogOverlay = {
  kind: "log";
  squareId: string;
  step: "form" | "sent";
  memberId: MemberId | null;
  date: string;
  photo: boolean;
};

export type Overlay =
  | null
  | LogOverlay
  | { kind: "approve"; step: "review" | "done"; addBack: boolean }
  | { kind: "celebrate" }
  | { kind: "howto" }
  | { kind: "prizes" };

export type State = {
  viewer: MemberId;
  tab: Tab;
  communityView: CommunityView;
  cards: Record<MemberId, Card>;
  notifications: Record<MemberId, Notification[]>;
  bellOpen: boolean;
  overlay: Overlay;
  /** Emily has earned the season's bingo stamp. */
  stamped: boolean;
};

/** ISO, for the native date input. */
export const DEFAULT_DATE = "2027-02-09";

const base = (): State => ({
  viewer: ME_ID,
  tab: "bingo",
  communityView: "members",
  cards: { [ME_ID]: { ...EMILY_IN_PROGRESS }, [APPROVER_ID]: { ...MAYA_CARD } },
  notifications: {
    [ME_ID]: [
      { id: "n1", kind: "approved", fromId: "jordan", squareId: "intro", time: "Feb 2", unread: false },
      { id: "n2", kind: "bingo", fromId: "grace", time: "Feb 1", unread: false },
    ],
    [APPROVER_ID]: [],
  },
  bellOpen: false,
  overlay: null,
  stamped: false,
});

const log = (patch: Partial<LogOverlay>): LogOverlay => ({
  kind: "log",
  squareId: "city",
  step: "form",
  memberId: null,
  date: DEFAULT_DATE,
  photo: false,
  ...patch,
});

const pendingCity = (state: State): State => ({
  ...state,
  cards: {
    ...state.cards,
    [ME_ID]: {
      ...state.cards[ME_ID],
      city: { memberId: APPROVER_ID, status: "pending", date: "Feb 9" },
    },
  },
});

/** Maya's portal, with Emily's request waiting in her notifications. */
const mayaRequest = (state: State): State => ({
  ...pendingCity(state),
  viewer: APPROVER_ID,
  tab: "home",
  notifications: {
    ...state.notifications,
    [APPROVER_ID]: [
      { id: "r1", kind: "request", fromId: ME_ID, squareId: "city", time: "Just now", unread: true },
      { id: "r0", kind: "approved", fromId: "leo", squareId: "abroad", time: "Feb 1", unread: false },
    ],
  },
});

/** After Maya approves: Emily's square is done and she gets a notification. */
export function approveAsMaya(state: State, addBack: boolean): State {
  const mine = {
    ...state.cards[ME_ID],
    city: { memberId: APPROVER_ID, status: "approved" as const, date: "Feb 9" },
  };
  const mayas = addBack
    ? { ...state.cards[APPROVER_ID], city: { memberId: ME_ID, status: "approved" as const, date: "Feb 9" } }
    : state.cards[APPROVER_ID];
  return {
    ...state,
    cards: { ...state.cards, [ME_ID]: mine, [APPROVER_ID]: mayas },
    notifications: {
      ...state.notifications,
      [APPROVER_ID]: state.notifications[APPROVER_ID].map((n) => ({ ...n, unread: false })),
      [ME_ID]: [
        { id: "a1", kind: "approved", fromId: APPROVER_ID, squareId: "city", time: "Just now", unread: true },
        ...state.notifications[ME_ID],
      ],
    },
  };
}

export const hasBingo = (card: Card) => completedLines(card).length > 0;

export type Scenario = {
  id: string;
  group: string;
  label: string;
  note: string;
  build: () => State;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "home",
    group: "Where it lives",
    label: "Home: bingo preview",
    note: "Bingo gets its own tab. Home shows a preview card under the member ID card that links to it.",
    build: () => ({ ...base(), tab: "home" }),
  },
  {
    id: "home-empty",
    group: "Where it lives",
    label: "Home: nothing filled yet",
    note: "Empty squares are dotted so they read as “fill me in”, not blank.",
    build: () => ({ ...base(), tab: "home", cards: { [ME_ID]: {}, [APPROVER_ID]: { ...MAYA_CARD } } }),
  },
  {
    id: "empty",
    group: "Bingo tab",
    label: "New season",
    note: "Just the title, the dates and the card. How it works and Prizes are buttons.",
    build: () => ({ ...base(), cards: { [ME_ID]: {}, [APPROVER_ID]: { ...MAYA_CARD } } }),
  },
  {
    id: "progress",
    group: "Bingo tab",
    label: "In progress",
    note: "Five chats crossed off plus the free space, one pending. One square from a bingo on the top row.",
    build: () => base(),
  },
  {
    id: "howto",
    group: "Bingo tab",
    label: "How it works + rules",
    note: "Opened from the “How it works” button next to the title. The rules sit underneath the three steps.",
    build: () => ({ ...base(), overlay: { kind: "howto" } }),
  },
  {
    id: "prizes",
    group: "Bingo tab",
    label: "Prizes",
    note: "Placeholder until prizes are decided.",
    build: () => ({ ...base(), overlay: { kind: "prizes" } }),
  },
  {
    id: "log-form",
    group: "Log a chat",
    label: "1 · The form",
    note: "Tap an open square. It says what counts, then three things on one screen: who, when, and a photo.",
    build: () => ({ ...base(), overlay: log({}) }),
  },
  {
    id: "log-filled",
    group: "Log a chat",
    label: "2 · Filled in",
    note: "Any member can be picked, as long as they're not already on your card.",
    build: () => ({ ...base(), overlay: log({ memberId: APPROVER_ID, photo: true }) }),
  },
  {
    id: "log-sent",
    group: "Log a chat",
    label: "3 · Sent",
    note: "The square shows as pending until Maya approves it from her portal.",
    build: () => ({ ...pendingCity(base()), overlay: log({ memberId: APPROVER_ID, photo: true, step: "sent" }) }),
  },
  {
    id: "bell",
    group: "Approve (Maya's side)",
    label: "Notification bell",
    note: "Maya sees the request in the bell at the top right. No bot DM: people tell each other on the call.",
    build: () => ({ ...mayaRequest(base()), bellOpen: true }),
  },
  {
    id: "approve",
    group: "Approve (Maya's side)",
    label: "Review the chat",
    note: "The square is named in the sentence. One tap to approve, and she can add Emily to her own card.",
    build: () => ({ ...mayaRequest(base()), overlay: { kind: "approve", step: "review", addBack: true } }),
  },
  {
    id: "approved",
    group: "Approve (Maya's side)",
    label: "Approved",
    note: "Done. Back to the portal.",
    build: () => ({
      ...approveAsMaya(mayaRequest(base()), true),
      viewer: APPROVER_ID,
      overlay: { kind: "approve", step: "done", addBack: true },
    }),
  },
  {
    id: "celebrate",
    group: "Bingo",
    label: "Bingo celebration",
    note: "Shown on Emily's next visit after the approval completes a line.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "bingo", overlay: { kind: "celebrate" } }),
  },
  {
    id: "after",
    group: "Bingo",
    label: "Card after bingo",
    note: "The winning row turns black. The card keeps going toward a full card.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "bingo", stamped: true }),
  },
  {
    id: "stamp",
    group: "Bingo",
    label: "Stamp on the member card",
    note: "The bingo stamp shows on Emily's ID card on Home and in the members gallery.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "home", stamped: true }),
  },
  {
    id: "members",
    group: "Community",
    label: "Members",
    note: "Community toggles between Events and Members. Every paying member with a portal account has a card.",
    build: () => ({ ...base(), tab: "community", communityView: "members" }),
  },
  {
    id: "events",
    group: "Community",
    label: "Events",
    note: "The existing Luma calendar, now one side of the toggle.",
    build: () => ({ ...base(), tab: "community", communityView: "events" }),
  },
  {
    id: "declined",
    group: "Edge cases",
    label: "Not confirmed",
    note: "If someone declines, the square goes back to open. Nothing is crossed off.",
    build: () => {
      const state = base();
      return {
        ...state,
        bellOpen: true,
        notifications: {
          ...state.notifications,
          [ME_ID]: [
            { id: "d1", kind: "declined", fromId: "hannah", squareId: "bigtech", time: "Just now", unread: true },
            ...state.notifications[ME_ID],
          ],
        },
      };
    },
  },
];
