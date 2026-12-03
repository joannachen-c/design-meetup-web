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

export type Overlay =
  | null
  | {
      kind: "log";
      squareId: string;
      step: "who" | "proof" | "sent";
      memberId: MemberId | null;
      photo: boolean;
      firstChat: boolean;
      date: string;
    }
  | { kind: "approve"; step: "review" | "done"; addBack: boolean }
  | { kind: "slack" }
  | { kind: "celebrate" }
  | { kind: "rules" };

export type State = {
  viewer: MemberId;
  tab: Tab;
  cards: Record<MemberId, Card>;
  notifications: Record<MemberId, Notification[]>;
  bellOpen: boolean;
  overlay: Overlay;
  /** Directory filter coming from a bingo square ("who fits"). */
  fitsFilter: string | null;
  /** Emily has earned the season's bingo stamp. */
  stamped: boolean;
};

const DATE = "Feb 9, 2027";

const base = (): State => ({
  viewer: ME_ID,
  tab: "bingo",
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
  fitsFilter: null,
  stamped: false,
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
    label: "Home: bingo teaser",
    note: "Bingo gets its own tab. Home shows a small progress card that links to it, under the member ID card.",
    build: () => ({ ...base(), tab: "home" }),
  },
  {
    id: "empty",
    group: "Where it lives",
    label: "Bingo tab: new season",
    note: "First visit of the season. An empty 4×4 card, how it works, and the prizes.",
    build: () => ({ ...base(), cards: { [ME_ID]: {}, [APPROVER_ID]: { ...MAYA_CARD } } }),
  },
  {
    id: "progress",
    group: "Where it lives",
    label: "Bingo tab: in progress",
    note: "Five chats approved, one waiting on approval. One square from a bingo on the top row.",
    build: () => base(),
  },
  {
    id: "log-who",
    group: "Log a chat",
    label: "1 · Pick the person",
    note: "Tap an empty square. People who fit it come first; people already on your card can't be picked again.",
    build: () => ({
      ...base(),
      overlay: { kind: "log", squareId: "city", step: "who", memberId: null, photo: false, firstChat: false, date: DATE },
    }),
  },
  {
    id: "log-proof",
    group: "Log a chat",
    label: "2 · Add date + photo",
    note: "Proof: the date, a selfie or a video-call screenshot, and a promise it was a first conversation.",
    build: () => ({
      ...base(),
      overlay: { kind: "log", squareId: "city", step: "proof", memberId: APPROVER_ID, photo: true, firstChat: true, date: DATE },
    }),
  },
  {
    id: "log-sent",
    group: "Log a chat",
    label: "3 · Sent for approval",
    note: "The square shows as pending until Maya approves. She gets a Slack DM and a portal notification.",
    build: () => ({
      ...pendingCity(base()),
      overlay: { kind: "log", squareId: "city", step: "sent", memberId: APPROVER_ID, photo: true, firstChat: true, date: DATE },
    }),
  },
  {
    id: "slack",
    group: "Approve (Maya's side)",
    label: "Slack DM from the bot",
    note: "How Maya hears about it. The button opens the approval on the portal.",
    build: () => ({ ...mayaRequest(base()), overlay: { kind: "slack" } }),
  },
  {
    id: "bell",
    group: "Approve (Maya's side)",
    label: "Notification bell",
    note: "New bell in the top right of the portal header. The dot shows unread requests.",
    build: () => ({ ...mayaRequest(base()), bellOpen: true }),
  },
  {
    id: "approve",
    group: "Approve (Maya's side)",
    label: "Review the chat",
    note: "Maya checks the photo, date and square, then approves. She can add Emily to her own card in the same step.",
    build: () => ({ ...mayaRequest(base()), overlay: { kind: "approve", step: "review", addBack: true } }),
  },
  {
    id: "approved",
    group: "Approve (Maya's side)",
    label: "Approved",
    note: "Done in one tap. Emily is now on Maya's card too.",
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
    note: "Shown on Emily's next visit after the approval completes a line. The bot also posts in #coffee-chat-bingo.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "bingo", overlay: { kind: "celebrate" } }),
  },
  {
    id: "after",
    group: "Bingo",
    label: "Card after bingo",
    note: "The winning row stays lime. The card keeps going toward a full card.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "bingo", stamped: true }),
  },
  {
    id: "stamp",
    group: "Bingo",
    label: "Stamp on the member card",
    note: "The bingo stamp shows on Emily's ID card on Home and in the member gallery.",
    build: () => ({ ...approveAsMaya(mayaRequest(base()), true), viewer: ME_ID, tab: "home", stamped: true }),
  },
  {
    id: "gallery",
    group: "Community",
    label: "Member gallery",
    note: "Replaces “Member directory: Coming soon” on the Community tab. Every paying member with a portal account gets a card.",
    build: () => ({ ...base(), tab: "community" }),
  },
  {
    id: "fits",
    group: "Community",
    label: "Who fits a square",
    note: "From an empty square, “See who fits” opens the gallery filtered to that square. People you've met are marked.",
    build: () => ({ ...base(), tab: "community", fitsFilter: "city" }),
  },
  {
    id: "declined",
    group: "Edge cases",
    label: "Not confirmed",
    note: "If someone says it wasn't a first chat, the square goes back to empty and you're told why. Nothing is crossed off.",
    build: () => {
      const state = base();
      return {
        ...state,
        bellOpen: true,
        notifications: {
          ...state.notifications,
          [ME_ID]: [
            { id: "d1", kind: "declined", fromId: "hannah", squareId: "after", time: "Just now", unread: true },
            ...state.notifications[ME_ID],
          ],
        },
      };
    },
  },
  {
    id: "rules",
    group: "Edge cases",
    label: "Rules + prizes",
    note: "Linked from the Bingo tab. Same text as the pinned post in #coffee-chat-bingo.",
    build: () => ({ ...base(), overlay: { kind: "rules" } }),
  },
];
