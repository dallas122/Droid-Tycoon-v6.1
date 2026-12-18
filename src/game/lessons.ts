import type { GameState, Tab } from "./types";

export type Lesson = {
  tab: Tab;
  title: string;
  body: string;
  cta: string;
  ready: (game: GameState) => boolean;
};

export const LESSONS: Lesson[] = [
  {
    tab: "yard",
    title: "Welcome to the yard",
    body: "Your first frame is already earning. The strip at the top shows credits, scrap, cells, and firmware. Heat slows everyone down. Morale keeps them willing. Use the speed buttons or press Space to pause.",
    cta: "Show me the shop",
    ready: () => true,
  },
  {
    tab: "shop",
    title: "Buying frames",
    body: "The shop shows four offers. Each one rolls a rarity, then a random droid of that rarity. Higher variants cost more and earn more. Buy one if you can afford it and have an open berth. Reroll costs 25 credits if you don't like the selection.",
    cta: "I bought something",
    ready: (game) => game.droids.length > 1,
  },
  {
    tab: "fuse",
    title: "Fusing frames",
    body: "Drag one frame onto another of the same variant. Same type keeps the type and goes up one variant. Mixed types become a hybrid (Striker, Breacher, or Assembler). Variant 7 is the maximum. Both frames must be free (not on a job).",
    cta: "Got it",
    ready: () => true,
  },
  {
    tab: "jobs",
    title: "Sending frames on jobs",
    body: "Jobs pay a lump sum when their timer finishes. Tap Assign, then pick a free frame. Preferred types fail less often. Frames stop earning line pay while they are out. You can recall them early if you need them back.",
    cta: "Someone is out",
    ready: (game) => game.droids.some((d) => d.duty === "job") || game.stats.jobs > 0,
  },
  {
    tab: "works",
    title: "Raising works",
    body: "Works are permanent upgrades. Berths give you more room for frames. Cooling stacks reduce heat. The wire office raises how much you can pay a friend in one link. Raise any of them when you can afford it.",
    cta: "Works raised",
    ready: (game) => game.objectives.works || Object.values(game.facilities).some((level, i) => level > (i === 0 ? 1 : 0)),
  },
  {
    tab: "orders",
    title: "Orders and payroll",
    body: "Set wage levels (stingy, fair, generous) and focus what the line produces. Overtime and safety change output versus wear. Some orders unlock after research. A bonus spends credits to lift morale and spirit.",
    cta: "Next",
    ready: () => true,
  },
  {
    tab: "pay",
    title: "Paying a friend",
    body: "Mint a paycode and share the link or code. Their game shows your name and the amount. They take the wire and the credits land in their yard. You cannot cash your own code.",
    cta: "Next",
    ready: () => true,
  },
  {
    tab: "book",
    title: "The book and reforge",
    body: "The book tracks your stats and milestones. When your worth is high enough you can reforge: keep research, name, and lifetime stats, reset the crew and works, and gain a permanent 4% line bonus. You can also replay this tutorial anytime.",
    cta: "Run the yard",
    ready: () => true,
  },
];
