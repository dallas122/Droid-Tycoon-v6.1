import type { GameState, TypeId, Variant, Rarity, Droid, StoredDroid } from "./types";
import { ALL_DROIDS, ICONIC_DROIDS, findDroidDef, findByName, findRecipe, nextRarity, SHOP_ODDS, SHOP_OFFERS, rarityBuildTime, variantMult, VARIANT_LABELS, FUSION_RECIPES, FUSION_ONLY } from "./catalog";

export function createGame(seed: number, company = "Droid Tycoon"): GameState {
  const s: GameState = {
    version: 5,
    company,
    seed,
    rng: seed,
    serial: 1,
    seenIntro: false,
    tutorialDone: false,
    credits: 120,
    shards: 0,
    chips: 0,
    archive: 0,
    rebirth: 0,
    tick: 0,
    speed: 1,
    sound: true,
    droids: [],
    storage: [],
    shop: { offers: [], nextRefresh: 4, iconic: null, iconicUntil: 0 },
    builds: [],
    fusionBuilds: [],
    upgrades: { tap: 0, money: 0, shop: 0, slots: 1, fusionSlots: 1 },
    unlockedRecipes: [],
    tapLevel: 0,
    critLevel: 0,
    critMultLevel: 0,
    multiTap: false,
    autoTapUntil: 0,
    autoTapReady: 0,
    autoAcc: 0,
    seen: {},
    daily: { day: "", done: false, streak: 0, cycle: 0 },
    jobs: [],
    minigames: [],
    goals: [
      { id: "g1", text: "Own 3 droids", met: false },
      { id: "g2", text: "Reach 500 credits", met: false },
    ],
    offlineCap: 6 * 3600,
    comeBack: 0,
    offlineEarned: 0,
    event: null,
    combo: 0,
    comboTimer: 0,
    milestones: [],
    challenge: { text: "", progress: 0, goal: 0, done: false },
    maxDroids: 10,
    rebirthNeed: [],
    lastWall: Date.now(),
    lesson: 0,
    notifiedRebirth: false,
    notifiedIconic: false,
    feedback: [],
    eventCooldown: 600 + Math.floor(Math.random() * 300),
  };
  rollRebirthNeed(s);
  fillShop(s);
  return s;
}

export const FREE_SHARDS = false;
function shardCost(n: number) {
  return FREE_SHARDS ? 0 : n;
}

function rand(s: GameState) {
  s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
  return s.rng / 2 ** 32;
}

function markSeen(s: GameState, type: TypeId, name: string, variant: Variant) {
  const key = `${type}:${name}`;
  if (!s.seen[key]) s.seen[key] = [];
  if (!s.seen[key].includes(variant)) s.seen[key].push(variant);
}

function addDroid(s: GameState, type: TypeId, variant: Variant, name?: string, iconic = false, boost?: string, rarity?: Rarity) {
  const named = name ? findByName(name) : undefined;
  const def = named ?? findDroidDef(type, variant);
  const d: Droid = {
    id: `d${s.serial++}`,
    name: name ?? def?.name ?? "Frame",
    type,
    variant,
    rarity: rarity ?? named?.rarity ?? def?.rarity ?? "common",
    condition: 100,
    duty: "floor",
    jobId: null,
    iconic,
    boost,
  };
  s.droids.push(d);
  markSeen(s, type, d.name, variant);
}

export function lineRates(s: GameState) {
  let c = 0;
  for (const d of s.droids) {
    if (d.duty !== "floor") continue;
    const def = findDroidDef(d.type, d.variant);
    let out = (def?.output ?? 2) * 0.18;
    if (d.boost === "double_credits" || d.boost === "credits") out *= 2;
    c += out;
  }
  c *= 1 + (s.upgrades?.money ?? 0) * 0.03;
  c *= 1 + (s.archive ?? 0) * 0.04;
  c *= 1 + (s.rebirth ?? 0) * 0.25;
  if (s.event?.kind === "credits") c *= s.event.multiplier;
  return c;
}

function rollIconic(s: GameState) {
  const ic = ICONIC_DROIDS[Math.floor(rand(s) * ICONIC_DROIDS.length)]!;
  s.shop.iconic = {
    id: `ic${s.serial++}`,
    type: ic.type,
    variant: 1,
    rarity: "iconic",
    price: 200,
    name: ic.name,
    iconic: true,
    boost: ic.boost,
  };
  s.shop.iconicUntil = Date.now() + 30 * 60 * 1000;
}

function addShopOffer(s: GameState) {
  const r = rand(s);
  let rarity: Rarity = "common";
  let acc = 0;
  const odds = { ...SHOP_ODDS };
  const shopLv = Math.min(5, s.upgrades?.shop ?? 0);
  if (shopLv > 0) {
    odds.uncommon = 0.23 + shopLv * 0.006;
    odds.rare = 0.12 + shopLv * 0.004;
    odds.epic = 0.08 + shopLv * 0.004;
    odds.legendary = 0.01 + shopLv * 0.005;
    odds.common = Math.max(0.3, 1 - odds.uncommon - odds.rare - odds.epic - odds.legendary);
  }
  if (s.event?.kind === "shop") {
    odds.rare *= 1.6;
    odds.epic *= 1.8;
    odds.legendary *= 2.2;
  }
  for (const [rar, o] of Object.entries(odds) as [Rarity, number][]) {
    acc += o;
    if (r <= acc) { rarity = rar; break; }
  }
  const pool = ALL_DROIDS.filter((d) => d.rarity === rarity);
  const def = pool[Math.floor(rand(s) * pool.length)]!;
  // v2 16%, v3 8%, v4 5%, v5 3%, v6 2%, v7 1%
  const vr = rand(s);
  let variant: Variant = 1;
  if (vr < 0.01) variant = 7;
  else if (vr < 0.03) variant = 6;
  else if (vr < 0.06) variant = 5;
  else if (vr < 0.11) variant = 4;
  else if (vr < 0.19) variant = 3;
  else if (vr < 0.35) variant = 2;
  const priced = Math.floor(def.price * variantMult(variant));
  s.shop.offers.push({
    id: `o${s.serial++}`,
    type: def.type,
    variant,
    rarity: def.rarity,
    price: Math.floor(priced * (s.droids.some((d) => d.boost === "halves_shop_price") ? 0.5 : 1)),
    name: def.name,
    seq: s.serial,
  });
  const added = s.shop.offers[s.shop.offers.length - 1];
  const matches = (o: { name?: string; variant?: number } | undefined) =>
    !!o && s.rebirthNeed.some((n) => {
      const need = typeof n === "string" ? { name: n, variant: 1 } : n;
      return need.name === o.name && (o.variant ?? 1) >= (need.variant ?? 1);
    });
  if (matches(added) && s.rebirthAlerts) {
    s.rebirthPing = `${added!.name} ${VARIANT_LABELS[added!.variant] ?? ""}|${Date.now()}|${s.serial}`;
  }
}


function fillShop(s: GameState, keep = 8) {
  while (s.shop.offers.length < keep) addShopOffer(s);
  while (s.shop.offers.length > keep) s.shop.offers.pop();
  const hit = s.shop.offers.find((o) => s.rebirthNeed.some((n) => {
    const need = typeof n === "string" ? { name: n, variant: 1 } : n;
    return need.name === o.name && (o.variant ?? 1) >= (need.variant ?? 1);
  }));
  if (hit && s.rebirthAlerts) s.rebirthPing = `${hit.name} ${VARIANT_LABELS[hit.variant] ?? ""}|${Date.now()}`.trim();
}

export function buyOffer(prev: GameState, offerId: string): GameState {
  const s = structuredClone(prev);
  if (s.shop.iconic && s.shop.iconic.id === offerId) {
    const offer = s.shop.iconic;
    if (s.shards < shardCost(offer.price)) return prev;
    s.shards -= shardCost(offer.price);
    addDroid(s, offer.type, offer.variant, offer.name, true, offer.boost);
    s.shop.iconic = null;
    return s;
  }
  const offer = s.shop.offers.find((o) => o.id === offerId);
  if (!offer) return prev;
  if (s.credits < offer.price) return prev;
  s.credits -= offer.price;
  s.storage.push({ ...offer, boughtAt: Date.now() });
  s.shop.offers = s.shop.offers.filter((o) => o.id !== offerId);
  addShopOffer(s);
  return s;
}

export function startBuild(prev: GameState, storageId: string, station: number): GameState {
  const s = structuredClone(prev);
  const item = s.storage.find((x) => x.id === storageId);
  if (!item) return prev;
  const maxSlots = s.upgrades.slots ?? 3;
  if (s.builds.length >= maxSlots) return prev;
  const baseOut = ALL_DROIDS.find((d) => d.name === item.name)?.output ?? findDroidDef(item.type, 1)?.output ?? 5;
  const total = rarityBuildTime(item.rarity, item.variant, baseOut);
  let speed = 1 + (s.rebirth ?? 0) * 0.25;
  if (s.event?.kind === "build") speed *= s.event.multiplier;
  for (const d of s.droids) {
    if (d.boost === "double_building_speed" || d.boost === "build_speed") speed *= 2;
  }
  s.builds.push({
    type: item.type,
    variant: item.variant,
    rarity: item.rarity,
    name: item.name ?? findByName(item.name ?? "")?.name ?? "Frame",
    left: total / speed,
    total: total / speed,
    section: item.type === "battle" ? "battle" : item.type === "astro" ? "astro" : "building",
  });
  s.storage = s.storage.filter((x) => x.id !== storageId);
  return s;
}

export function scrapStorage(prev: GameState, id: string): GameState {
  const s = structuredClone(prev);
  const item = s.storage.find((x) => x.id === id);
  if (!item || item.iconic) return prev;
  const def = findDroidDef(item.type, item.variant);
  s.credits += Math.floor((def?.price ?? item.price) * 0.35);
  s.storage = s.storage.filter((x) => x.id !== id);
  return s;
}

export function tapBuild(prev: GameState): GameState {
  const s = structuredClone(prev);
  if (s.builds.length === 0 && s.fusionBuilds.length === 0) return prev;
  const gain = 1.8 + s.tapLevel * 0.4;
  for (const b of s.builds) b.left = Math.max(0, b.left - gain);
  for (const b of s.fusionBuilds) b.left = Math.max(0, b.left - gain * 0.7);
  s.feedback.push({ text: "Build", amount: Math.round(gain), at: Date.now() });
  return s;
}

export function tapAction(prev: GameState): GameState {
  const s = structuredClone(prev);
  const base = 1 + Math.floor(s.droids.length * 0.15);
  const bonus = s.tapLevel * 3;
  const amount = (base + bonus) * (s.droids.some((d) => d.boost === "double_tap_power") ? 2 : 1);
  const critChance = Math.min(1, (s.critLevel ?? 0) * 0.05) * (s.droids.some((d) => d.boost === "doubles_critical_chance") ? 2 : 1);
  const isCrit = rand(s) < Math.min(1, critChance);
  const critMult = 1 + (s.critMultLevel ?? 0) * 0.4;
  const finalAmount = isCrit ? amount * critMult : amount;
  s.credits += finalAmount;
  s.combo = Math.min(20, (s.combo || 0) + 1);
  s.comboTimer = 2.5;
  // also speed up any active builds
  const gain = (2.2 + s.tapLevel * 0.5) * (isCrit ? critMult * 0.5 : 1);
  for (const b of s.builds) b.left = Math.max(0, b.left - gain);
  for (const b of s.fusionBuilds) b.left = Math.max(0, b.left - gain * 0.75);
  const buildNote = (s.builds.length + s.fusionBuilds.length) > 0 ? " +build" : "";
  let shardNote = "";
  if (s.event?.kind === "shards") {
    s.eventTaps = (s.eventTaps ?? 0) + 1;
    if (s.eventTaps >= 20) {
      s.shards += 1;
      s.eventTaps = 0;
      shardNote = " +shard";
    }
  }
  if (s.event?.kind === "chips") {
    s.eventTaps = (s.eventTaps ?? 0) + 1;
    if (s.eventTaps >= 10) {
      s.chips = (s.chips ?? 0) + 1;
      s.eventTaps = 0;
      shardNote = " +chip";
    }
  }
  s.feedback.push({ text: (isCrit ? "CRIT +" : "+") + finalAmount + buildNote + shardNote, amount: finalAmount, at: Date.now(), crit: isCrit });
  return s;
}

export function chipCost(variant: number, rarity: string) {
  const rarityMult: Record<string, number> = { common: 1, uncommon: 3, rare: 6, epic: 12, legendary: 25 };
  return 25 * variant * (rarityMult[rarity] ?? 1);
}

export function upgradeDroid(prev: GameState, id: string): GameState {
  const s = structuredClone(prev);
  const d = s.droids.find((x) => x.id === id);
  if (!d || d.iconic || d.variant >= 7) return prev;
  const cost = chipCost(d.variant, d.rarity);
  if ((s.chips ?? 0) < cost) return prev;
  s.chips -= cost;
  d.variant = (d.variant + 1) as Variant;
  markSeen(s, d.type, d.name, d.variant);
  s.feedback.push({ text: `${d.name} → ${VARIANT_LABELS[d.variant]}`, amount: cost, at: Date.now() });
  return s;
}

export function moveDroid(prev: GameState, id: string, dir: -1 | 1): GameState {
  const s = structuredClone(prev);
  const i = s.droids.findIndex((d) => d.id === id);
  if (i < 0) return prev;
  const type = s.droids[i].type;
  let j = i + dir;
  while (j >= 0 && j < s.droids.length && s.droids[j].type !== type) j += dir;
  if (j < 0 || j >= s.droids.length) return prev;
  const tmp = s.droids[i];
  s.droids[i] = s.droids[j];
  s.droids[j] = tmp;
  return s;
}

export function sortDroids(prev: GameState, by: "name" | "output" | "variant" | "rarity"): GameState {
  const s = structuredClone(prev);
  const rank: Record<string, number> = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, iconic: 6 };
  const out = (d: Droid) => (findByName(d.name)?.output ?? 2) * variantMult(d.variant);
  s.droids.sort((a, b) => {
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    if (by === "name") return a.name.localeCompare(b.name);
    if (by === "variant") return b.variant - a.variant;
    if (by === "rarity") return (rank[b.rarity] ?? 0) - (rank[a.rarity] ?? 0);
    return out(b) - out(a);
  });
  return s;
}

export function sellDroid(prev: GameState, id: string): GameState {
  const s = structuredClone(prev);
  const d = s.droids.find((x) => x.id === id);
  if (!d || d.iconic) return prev;
  const def = findDroidDef(d.type, d.variant);
  s.credits += Math.floor((def?.price ?? 50) * 0.35);
  s.droids = s.droids.filter((x) => x.id !== id);
  return s;
}

export function fuseDroids(prev: GameState, ids: [string, string, string]): GameState {
  const s = structuredClone(prev);
  const droids = ids.map((id) => s.droids.find((d) => d.id === id)).filter(Boolean) as Droid[];
  if (droids.length !== 3) return prev;
  if (new Set(ids).size !== 3) return prev;
  const maxF = s.upgrades.fusionSlots ?? 1;
  if (s.fusionBuilds.length >= maxF) return prev;

  const names = droids.map((d) => d.name);
  const recipeResult = findRecipe(names);
  const cost = droids.reduce((sum, d) => sum + (findByName(d.name)?.price ?? findDroidDef(d.type, d.variant)?.price ?? 0), 0);

  let resultName = "";
  let resultType: TypeId = "battle";
  let resultVariant: Variant = 1;
  let resultRarity: Rarity = "common";
  let resultOutput = 5;

  // 1. Recipe fusion
  if (recipeResult) {
    const def = findByName(recipeResult);
    if (!def) return prev;
    const shared = new Set(droids.map((d) => d.variant)).size === 1;
    resultName = def.name;
    resultType = def.type;
    resultVariant = shared ? droids[0].variant : def.variant;
    resultRarity = def.rarity;
    resultOutput = Math.round(def.output * variantMult(resultVariant) * 10) / 10;
    if (!(s.unlockedRecipes ?? []).includes(recipeResult)) {
      s.unlockedRecipes = [...(s.unlockedRecipes ?? []), recipeResult];
    }
  }
  // 2. Same name + same variant → next variant of that droid
  else if (new Set(names).size === 1 && new Set(droids.map((d) => d.variant)).size === 1) {
    const base = droids[0];
    if (base.variant >= 7) return prev;
    const nextV = (base.variant + 1) as Variant;
    const def = findDroidDef(base.type, nextV) ?? findByName(base.name);
    resultName = base.name;
    resultType = base.type;
    resultVariant = nextV;
    resultRarity = base.rarity || findByName(base.name)?.rarity || "common";
    resultOutput = def?.output ?? Math.floor((findByName(base.name)?.output ?? 5) * variantMult(nextV));
  }
  // 3. Same rarity → random next rarity
  else {
    const rarities = droids.map((d) => d.rarity || findByName(d.name)?.rarity || "common");
    if (new Set(rarities).size !== 1) return prev;
    const next = nextRarity(rarities[0]);
    if (!next) return prev;
    const pool = ALL_DROIDS.filter((d) => d.rarity === next && !d.fusionOnly);
    if (!pool.length) return prev;
    const def = pool[Math.floor(rand(s) * pool.length)]!;
    const sharedVariant = new Set(droids.map((d) => d.variant)).size === 1;
    resultName = def.name;
    resultType = def.type;
    resultVariant = sharedVariant ? droids[0].variant : 1;
    resultRarity = next;
    resultOutput = def.output;
  }

  if (s.credits < cost) return prev;
  s.credits -= cost;
  for (const id of ids) {
    s.droids = s.droids.filter((d) => d.id !== id);
  }
  const total = rarityBuildTime(resultRarity, resultVariant, resultOutput) * 0.6;
  const fusionSpeed = (s.droids.some((d) => d.boost === "double_fusion_building_speed") ? 2 : 1) * (1 + (s.rebirth ?? 0) * 0.25);
  s.fusionBuilds.push({
    type: resultType,
    variant: resultVariant,
    rarity: resultRarity,
    name: resultName,
    left: total / fusionSpeed,
    total: total / fusionSpeed,
  });
  return s;
}

const RARITY_COST: Record<string, number> = { common: 1, uncommon: 2, rare: 4, epic: 8, legendary: 16 };

export function buyTapLevel(prev: GameState): GameState {
  const s = structuredClone(prev);
  const cost = Math.floor(80 * Math.pow(1.55, s.tapLevel));
  if (s.credits < cost) return prev;
  s.credits -= cost;
  s.tapLevel += 1;
  return s;
}

export function buyFusionSlots(prev: GameState): GameState {
  const s = structuredClone(prev);
  const slots = s.upgrades.fusionSlots ?? 1;
  if (slots >= 3) return prev;
  const cost = slots === 1 ? 300 : 500;
  if (s.shards < cost) return prev;
  s.shards -= cost;
  s.upgrades.fusionSlots = slots + 1;
  return s;
}

const RECIPE_ORDER = ["common", "uncommon", "rare", "epic", "legendary"] as const;
const RECIPE_COST: Record<string, number> = { common: 25, uncommon: 55, rare: 95, epic: 150, legendary: 250 };

export function nextRecipeOffer(s: GameState) {
  const owned = new Set(s.unlockedRecipes ?? []);
  for (const rarity of RECIPE_ORDER) {
    const next = FUSION_RECIPES.find((r) => !owned.has(r.result) && (FUSION_ONLY.find((d) => d.name === r.result)?.rarity === rarity));
    if (next) {
      const cost = 25;
      return { ...next, rarity, cost };
    }
  }
  return null;
}

export function buyRecipe(prev: GameState): GameState {
  const s = structuredClone(prev);
  const offer = nextRecipeOffer(s);
  if (!offer || s.shards < offer.cost) return prev;
  s.shards -= offer.cost;
  s.unlockedRecipes = [...(s.unlockedRecipes ?? []), offer.result];
  return s;
}

export function buyUpgrade(prev: GameState, kind: "tap" | "money" | "shop" | "slots"): GameState {
  const s = structuredClone(prev);
  const level = s.upgrades[kind] ?? 0;
  if (kind === "slots" && level >= 3) return prev;
  if (kind === "shop" && level >= 5) return prev;
  const cost = kind === "money"
    ? Math.floor(50 * Math.pow(1.25, level))
    : kind === "shop"
      ? Math.floor(75 * Math.pow(1.55, level))
      : 12 + level * 12;
  if (s.shards < cost) return prev;
  s.shards -= cost;
  s.upgrades[kind] = level + 1;
  return s;
}

export function buyMultiTap(prev: GameState): GameState {
  const s = structuredClone(prev);
  if (s.multiTap) return prev;
  if (s.shards < 100) return prev;
  s.shards -= 100;
  s.multiTap = true;
  return s;
}

export function buyAutoTap(prev: GameState): GameState {
  const s = structuredClone(prev);
  const now = Date.now();
  if ((s.autoTapUntil ?? 0) > now) return prev;
  if ((s.autoTapReady ?? 0) > now) return prev;
  if (s.shards < 60) return prev;
  s.shards -= 60;
  s.autoTapUntil = now + 5 * 60 * 1000;
  s.autoTapReady = now + 60 * 60 * 1000;
  return s;
}

export function buyRebirthAlerts(prev: GameState): GameState {
  const s = structuredClone(prev);
  if (s.rebirthAlerts) return prev;
  if (s.shards < 125) return prev;
  s.shards -= 125;
  s.rebirthAlerts = true;
  return s;
}

function utcDay(offsetMs = 0) {
  return new Date(Date.now() + offsetMs).toISOString().slice(0, 10);
}

export function claimDaily(prev: GameState): GameState {
  const s = structuredClone(prev);
  const today = utcDay();
  if (s.daily.day === today && s.daily.done) return prev;
  const yesterday = utcDay(-86400000);
  if (s.daily.day === yesterday) {
    s.daily.streak = Math.min(30, s.daily.streak + 1);
  } else if (s.daily.day !== today) {
    s.daily.streak = 1;
    if (s.daily.streak === 1 && s.daily.cycle > 0) s.daily.cycle = 0;
  }
  s.daily.day = today;
  s.daily.done = true;
  const reward = 2 + Math.floor(s.daily.streak * 0.8) + (s.daily.streak >= 30 ? 10 : 0);
  s.shards += reward;
  if (s.daily.streak >= 30) {
    s.daily.streak = 0;
    s.daily.cycle += 1;
  }
  return s;
}

export function assignJob(prev: GameState, droidId: string): GameState {
  const s = structuredClone(prev);
  const d = s.droids.find((x) => x.id === droidId);
  if (!d || d.duty !== "floor" || s.jobs.length >= 2) return prev;
  d.duty = "job";
  const roles: Record<string, { title: string; base: number; shard: number }> = {
    battle: { title: "Patrol", base: 35, shard: 0.15 },
    astro: { title: "Navigate", base: 30, shard: 0.25 },
    building: { title: "Construct", base: 28, shard: 0.12 },
  };
  const role = roles[d.type] ?? { title: "Contract", base: 30, shard: 0.15 };
  const hasDoubleJob = s.droids.some((x) => x.boost === "double_job_rewards");
  const hasHalfSpeed = s.droids.some((x) => x.boost === "halves_job_speed");
  const hasShardJobs = s.droids.some((x) => x.boost === "gives_shards_from_jobs" || x.boost === "shards");
  const pay = (role.base + Math.floor(rand(s) * 25)) * (hasDoubleJob ? 2 : 1);
  s.jobs.push({
    id: `j${s.serial++}`,
    title: role.title,
    left: hasHalfSpeed ? 14 : 28,
    pay,
    assigned: [droidId],
    shardChance: hasShardJobs ? 1 : role.shard,
    failChance: 0.12 + (d.variant === 1 ? 0.08 : 0),
  });
  return s;
}

function rollRebirthNeed(s: GameState) {
  const order = ["common", "uncommon", "rare", "epic", "legendary"];
  const steps: { slots: { rarity: string; variant: number }[] }[] = [];
  for (let i = 0; i < order.length; i++) {
    const cur = order[i]!;
    const next = order[i + 1];
    for (let v = 1; v <= 3; v++) {
      steps.push({ slots: [
        { rarity: cur, variant: v },
        { rarity: cur, variant: v },
        { rarity: cur, variant: v },
      ]});
    }
    if (next) {
      steps.push({ slots: [
        { rarity: cur, variant: 4 },
        { rarity: cur, variant: 4 },
        { rarity: next, variant: 1 },
      ]});
      steps.push({ slots: [
        { rarity: cur, variant: 5 },
        { rarity: next, variant: 1 },
        { rarity: next, variant: 1 },
      ]});
    }
  }
  const climbStart = steps.length;
  const need: { name: string; variant: number }[] = [];
  if (s.rebirth >= 26) {
    for (let i = 0; i < 3; i++) {
      const pool = ALL_DROIDS.filter((d) => !need.some((n) => n.name === d.name));
      if (!pool.length) break;
      const def = pool[Math.floor(rand(s) * pool.length)]!;
      need.push({ name: def.name, variant: 7 });
    }
    s.rebirthNeed = need;
    s.notifiedRebirth = false;
    return;
  }
  if (s.rebirth >= climbStart) {
    const variant = Math.min(7, 4 + (s.rebirth - climbStart));
    for (let i = 0; i < 3; i++) {
      const pool = ALL_DROIDS.filter((d) => d.rarity === "legendary" && !need.some((n) => n.name === d.name));
      if (!pool.length) break;
      const def = pool[Math.floor(rand(s) * pool.length)]!;
      need.push({ name: def.name, variant });
    }
    s.rebirthNeed = need;
    s.notifiedRebirth = false;
    return;
  }
  const step = steps[s.rebirth]!;
  for (const slot of step.slots) {
    const pool = ALL_DROIDS.filter((d) => d.rarity === slot.rarity && !need.some((n) => n.name === d.name));
    if (!pool.length) continue;
    const def = pool[Math.floor(rand(s) * pool.length)]!;
    need.push({ name: def.name, variant: slot.variant });
  }
  s.rebirthNeed = need;
  s.notifiedRebirth = false;
}

export function reforgeRequirements(s: GameState) {
  const first = s.rebirthNeed?.[0] as { name?: string; variant?: number } | string | undefined;
  if (!s.rebirthNeed || s.rebirthNeed.length === 0 || typeof first === "string" || !first?.name) {
    rollRebirthNeed(s);
  }
  const need = s.rebirthNeed;
  const have = need.filter((n) => s.droids.some((d) => d.name === n.name && d.variant >= n.variant));
  const creditNeed = Math.floor(400 * Math.pow(3.4, s.rebirth));
  const met = have.length === need.length && need.length > 0 && s.credits >= creditNeed;
  const text = need.map((n) => `${n.name} ${VARIANT_LABELS[n.variant] ?? "Default"}+`).join(", ");
  return { need, have, met, creditNeed, text: `Need: ${text} and ${creditNeed} credits` };
}

export function reforge(prev: GameState): GameState {
  const req = reforgeRequirements(prev);
  if (!req.met) return prev;
  const s = createGame(prev.seed, prev.company);
  s.rebirth = prev.rebirth + 1;
  s.rng = (((prev.rng || prev.seed) ^ (s.rebirth * 9973) ^ (Date.now() & 0xffffffff)) >>> 0) || 1;
  rollRebirthNeed(s);
  s.maxDroids = (prev.maxDroids ?? 10) + 2;
  s.shards = prev.shards + 3;
  s.upgrades = { ...prev.upgrades, slots: s.rebirth >= 3 ? 3 : s.rebirth >= 1 ? 2 : 1 };
  s.seen = prev.seen ?? {};
  s.tapLevel = 0;
  s.seenIntro = true;
  s.tutorialDone = prev.tutorialDone !== false;
  s.rebirthAlerts = prev.rebirthAlerts ?? false;
  s.chips = prev.chips ?? 0;
  s.droids = structuredClone(prev.droids).map((d) => ({ ...d, duty: "floor", jobId: null }));
  s.storage = structuredClone(prev.storage);
  return s;
}

export function superRebirth(prev: GameState): GameState {
  if (prev.rebirth < 10 || prev.credits < 500000) return prev;
  const s = createGame(prev.seed, prev.company);
  s.archive = prev.archive + 1;
  s.rebirth = 0;
  const rebirthMult = 1 + (prev.rebirth - 10) * 0.15;
  const archiveMult = 1 + prev.archive * 0.45;
  const base = 25 + prev.rebirth * 3;
  s.shards = prev.shards + Math.floor(base * rebirthMult * archiveMult);
  s.upgrades = { tap: 0, money: 0, shop: 0, slots: 1, fusionSlots: 1 };
  s.seen = prev.seen ?? {};
  s.tapLevel = 0;
  s.critLevel = 0;
  s.critMultLevel = 0;
  s.unlockedRecipes = [];
  s.multiTap = false;
  s.autoTapUntil = 0;
  s.autoTapReady = 0;
  s.seenIntro = true;
  s.tutorialDone = prev.tutorialDone !== false;
  s.rebirthAlerts = false;
  s.chips = prev.chips ?? 0;
  return s;
}

function maybeStartEvent(s: GameState, dt: number) {
  if (s.event) return;
  s.eventCooldown = (s.eventCooldown ?? 600) - dt;
  if (s.eventCooldown > 0) return;
  const kinds: Array<"credits" | "shop" | "build" | "shards" | "chips"> = ["credits", "shop", "build", "shards", "chips"];
  const kind = kinds[Math.floor(rand(s) * kinds.length)]!;
  const mult = kind === "credits" ? 1.8 : kind === "shop" ? 1 : kind === "build" ? 1.6 : 1;
  s.event = { kind, left: 50 + Math.floor(rand(s) * 40), multiplier: mult };
  s.eventCooldown = 600 + Math.floor(rand(s) * 300); // 10-15 min
}

export function step(prev: GameState, dt: number): GameState {
  const s = structuredClone(prev);
  s.tick += dt;
  s.credits += lineRates(s) * dt;
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.combo = 0;
  }
  // builds
  for (const b of s.builds) {
    b.left = Math.max(0, b.left - dt);
    if (b.left <= 0) addDroid(s, b.type, b.variant, b.name, false, undefined, b.rarity);
  }
  s.builds = s.builds.filter((b) => b.left > 0);
  for (const b of s.fusionBuilds) {
    b.left = Math.max(0, b.left - dt);
    if (b.left <= 0) addDroid(s, b.type, b.variant, b.name, false, undefined, b.rarity);
  }
  s.fusionBuilds = s.fusionBuilds.filter((b) => b.left > 0);
  // jobs
  for (const j of s.jobs) {
    j.left = Math.max(0, j.left - dt);
    if (j.left <= 0) {
      const failed = rand(s) < (j.failChance ?? 0.12);
      if (!failed) {
        s.credits += j.pay ?? 0;
        if (rand(s) < (j.shardChance ?? 0.15)) s.shards += 1;
      }
      for (const id of j.assigned ?? []) {
        const d = s.droids.find((x) => x.id === id);
        if (d) d.duty = "floor";
      }
    }
  }
  s.jobs = s.jobs.filter((j) => j.left > 0);
  // minigames
  if (!s.minigames) s.minigames = [];
  for (const m of s.minigames) {
    m.left = Math.max(0, m.left - dt);
    if (m.left <= 0) {
      s.credits += m.reward;
      const chips = 2 + Math.floor(rand(s) * 4);
      s.chips = (s.chips ?? 0) + chips;
      if (m.role === "astro" && rand(s) < 0.4) s.shards += 1;
      for (const id of m.assigned) {
        const d = s.droids.find((x) => x.id === id);
        if (d) d.duty = "floor";
      }
    }
  }
  s.minigames = s.minigames.filter((m) => m.left > 0);
  // auto tap fires about 2.5 taps a second while the 5 minute window is open
  if ((s.autoTapUntil ?? 0) > Date.now()) {
    s.autoAcc = (s.autoAcc ?? 0) + dt;
    while (s.autoAcc >= 0.4) {
      s.autoAcc -= 0.4;
      const tapped = tapAction(s);
      s.credits = tapped.credits;
      s.shards = tapped.shards;
      s.chips = tapped.chips;
      s.builds = tapped.builds;
      s.fusionBuilds = tapped.fusionBuilds;
      s.combo = tapped.combo;
      s.comboTimer = tapped.comboTimer;
      s.eventTaps = tapped.eventTaps;
      s.rng = tapped.rng;
      s.feedback = tapped.feedback;
    }
  } else {
    s.autoAcc = 0;
  }
  if (s.goals[0]) s.goals[0].met = s.droids.length >= 3;
  if (s.goals[1]) s.goals[1].met = s.credits >= 500;
  // event
  if (s.event) {
    s.event.left -= dt;
    if (s.event.left <= 0) s.event = null;
  } else {
    maybeStartEvent(s, dt);
  }
  // daily resets at midnight UTC, not on tab changes
  if (s.daily?.done && s.daily.day !== utcDay()) {
    s.daily.done = false;
  }
  while (s.shop.offers.length < 12) addShopOffer(s);
  if (!s.rebirthNeed || s.rebirthNeed.length === 0) rollRebirthNeed(s);
  if (!s.shop.iconic || Date.now() >= (s.shop.iconicUntil ?? 0)) {
    rollIconic(s);
  }
  // rebirth notify
  if (!s.notifiedRebirth && s.rebirthNeed.length) {
    const hit = s.shop.offers.some((o) => s.rebirthNeed.some((n) => (typeof n === "string" ? n : n.name) === o.name));
    if (hit) s.notifiedRebirth = true;
  } else if (s.notifiedRebirth && !s.shop.offers.some((o) => s.rebirthNeed.some((n) => (typeof n === "string" ? n : n.name) === o.name))) {
    s.notifiedRebirth = false;
  }
  // iconic notify
  if (s.shop.iconic && !s.notifiedIconic) {
    s.notifiedIconic = true;
  } else if (!s.shop.iconic) {
    s.notifiedIconic = false;
  }
  // clean old feedback
  s.feedback = s.feedback.filter((f) => Date.now() - f.at < 1800);
  return s;
}

export function applyOffline(prev: GameState, seconds: number): GameState {
  const s = structuredClone(prev);
  const capped = Math.min(seconds, s.offlineCap ?? 21600);
  const earned = lineRates(s) * capped * 0.55;
  if (capped > 8) {
    s.credits += earned;
    s.offlineEarned = Math.floor(earned);
  } else {
    s.offlineEarned = 0;
  }
  // progress builds while away
  let built = 0;
  for (const b of s.builds) {
    b.left = Math.max(0, b.left - capped);
    if (b.left <= 0) {
      addDroid(s, b.type, b.variant, b.name, false, undefined, b.rarity);
      built++;
    }
  }
  s.builds = s.builds.filter((b) => b.left > 0);
  for (const b of s.fusionBuilds) {
    b.left = Math.max(0, b.left - capped);
    if (b.left <= 0) {
      addDroid(s, b.type, b.variant, b.name, false, undefined, b.rarity);
      built++;
    }
  }
  s.fusionBuilds = s.fusionBuilds.filter((b) => b.left > 0);
  if (built > 0) s.offlineBuilt = built;
  s.lastWall = Date.now();
  return s;
}

export function clearOfflineNotice(prev: GameState): GameState {
  const s = structuredClone(prev);
  s.offlineEarned = 0;
  s.offlineBuilt = 0;
  return s;
}

export function buyShardPack(prev: GameState, kind: "credits_s" | "credits_m" | "credits_l" | "instant" | "offline"): GameState {
  const s = structuredClone(prev);
  if (kind === "credits_s") {
    s.shards -= 15;
    s.credits += 500 + s.rebirth * 100;
  } else if (kind === "credits_m") {
    s.shards -= 50;
    s.credits += 2500 + s.rebirth * 400;
  } else if (kind === "credits_l") {
    s.shards -= 300;
    s.credits += 12000 + s.rebirth * 1500;
  } else if (kind === "instant") {
    if (s.builds.length === 0 && s.fusionBuilds.length === 0) return prev;
    s.shards -= 800;
    for (const b of s.builds) b.left = 0;
    for (const b of s.fusionBuilds) b.left = 0;
  } else if (kind === "offline") {
    s.shards -= shardCost(50);
    s.offlineCap = (s.offlineCap ?? 21600) + 3600;
  } else {
    return prev;
  }
  return s;
}

export function buyCritLevel(prev: GameState): GameState {
  const s = structuredClone(prev);
  const level = s.critLevel ?? 0;
  const cost = Math.floor(25 * Math.pow(1.45, level));
  if (level >= 20) return prev;
  s.shards -= cost;
  s.critLevel = level + 1;
  return s;
}

export function buyCritMultLevel(prev: GameState): GameState {
  const s = structuredClone(prev);
  const level = s.critMultLevel ?? 0;
  const cost = Math.floor(45 * Math.pow(1.65, level));
  if (level >= 10) return prev;
  s.shards -= cost;
  s.critMultLevel = level + 1;
  return s;
}

export function completeTutorial(prev: GameState): GameState {
  const s = structuredClone(prev);
  s.tutorialDone = true;
  s.seenIntro = true;
  return s;
}

export function startMiniGame(prev: GameState, role: TypeId, droidId: string): GameState {
  const s = structuredClone(prev);
  if (!s.minigames) s.minigames = [];
  const d = s.droids.find((x) => x.id === droidId);
  if (!d || d.type !== role || d.duty !== "floor") return prev;
  if (s.minigames.some((m) => m.role === role)) return prev;
  const def = findByName(d.name);
  const reward = Math.floor((def?.output ?? 5) * variantMult(d.variant) * 12);
  const total = 40 + d.variant * 8;
  d.duty = "job";
  s.minigames.push({
    id: `m${s.serial++}`,
    role,
    title: role === "battle" ? "Raid" : role === "astro" ? "Survey" : "Haul",
    left: total,
    total,
    assigned: [droidId],
    reward,
  });
  return s;
}

export function rotateShop(prev: GameState, keep = 9): GameState {
  const s = structuredClone(prev);
  if (!s.shop.offers.length) return prev;
  s.shop.offers.shift();
  addShopOffer(s);
  while (s.shop.offers.length < keep) addShopOffer(s);
  while (s.shop.offers.length > keep) s.shop.offers.pop();
  return s;
}
