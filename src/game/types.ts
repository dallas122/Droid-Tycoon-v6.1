export type TypeId = "battle" | "astro" | "building";
export type Variant = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "iconic";

export type Droid = {
  id: string;
  name: string;
  type: TypeId;
  variant: Variant;
  rarity: Rarity;
  condition: number;
  duty: "floor" | "job" | "down";
  jobId: string | null;
  iconic?: boolean;
  boost?: string;
};

export type ShopOffer = {
  id: string;
  type: TypeId;
  variant: Variant;
  rarity: Rarity;
  price: number;
  name?: string;
  iconic?: boolean;
  boost?: string;
  seq?: number;
};

export type StoredDroid = ShopOffer & { boughtAt: number };

export type GameState = {
  version: number;
  company: string;
  seed: number;
  rng: number;
  serial: number;
  seenIntro: boolean;
  tutorialDone?: boolean;
  credits: number;
  shards: number;
  chips: number;
  archive: number;
  lastRebirthAt?: number;
  rebirth: number;
  tick: number;
  speed: 0 | 1 | 3;
  sound: boolean;
  droids: Droid[];
  storage: StoredDroid[];
  shop: { offers: ShopOffer[]; nextRefresh: number; iconic?: ShopOffer | null; iconicUntil?: number; dropped?: number };
  builds: { type: TypeId; variant: Variant; rarity: Rarity; name: string; left: number; total: number; section: "battle" | "astro" | "building" }[];
  fusionBuilds: { type: TypeId; variant: Variant; rarity: Rarity; name: string; left: number; total: number }[];
  rebirthNeed: { name: string; variant: number }[];
  upgrades: { tap: number; money: number; shop: number; slots: number; fusionSlots: number };
  unlockedRecipes?: string[];
  tapLevel: number;
  critLevel?: number;
  critMultLevel?: number;
  multiTap?: boolean;
  autoTapUntil?: number;
  autoTapReady?: number;
  autoAcc?: number;
  seen: Record<string, number[]>; // type+name -> variants seen
  daily: { day: string; done: boolean; streak: number; cycle: number };
  jobs: { id: string; title: string; left: number; pay: number; assigned: string[]; shardChance?: number; failChance?: number }[];
  goals: { id: string; text: string; met: boolean }[];
  combo: number;
  comboTimer: number;
  milestones: string[];
  event: { kind: "credits" | "shop" | "build" | "shards" | "chips"; left: number; multiplier: number } | null;
  challenge: { text: string; progress: number; goal: number; done: boolean };
  comeBack: number;
  offlineEarned: number;
  offlineBuilt?: number;
  lastWall: number;
  lesson: number;
  maxDroids: number;
  offlineCap: number;
  notifiedRebirth: boolean;
  rebirthPing?: string;
  notifiedIconic: boolean;
  feedback: { text: string; amount: number; at: number }[];
  eventCooldown: number;
};

export type MiniGame = {
  id: string;
  role: TypeId;
  title: string;
  left: number;
  total: number;
  assigned: string[];
  reward: number;
};
