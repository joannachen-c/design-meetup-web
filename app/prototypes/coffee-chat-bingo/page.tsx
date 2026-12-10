import type { Metadata } from "next";

import { CoffeeChatBingoPrototype } from "@/prototypes/coffee-chat-bingo/CoffeeChatBingoPrototype";

export const metadata: Metadata = {
  title: "Coffee Chat Bingo — Prototype",
  robots: { index: false, follow: false },
};

// Clickable mockup with made-up members. Nothing here reads or writes data.
export default function CoffeeChatBingoPrototypePage() {
  return <CoffeeChatBingoPrototype />;
}
