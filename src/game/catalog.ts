import type { TypeId, Variant, Rarity } from "./types";

export type DroidDef = {
  name: string;
  type: TypeId;
  variant: Variant;
  rarity: Rarity;
  price: number;
  output: number;
  iconic?: boolean;
  boost?: string;
  fusionOnly?: boolean;
  shardPrice?: number;
};

export const TYPES: Record<TypeId, { name: string }> = {
  battle: { name: "Battle" },
  astro: { name: "Astromech" },
  building: { name: "Worker" },
};

export const VARIANT_LABELS = ["", "Default", "Quartz", "Gold", "Sapphire", "Diamond", "Rainbow", "Obsidian"];

export const VARIANT_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.6,
  3: 2.5,
  4: 4.0,
  5: 6.5,
  6: 10.0,
  7: 16.0,
};

export function variantMult(v: number): number {
  return VARIANT_MULTIPLIER[v] ?? 1;
}

export const ALL_DROIDS: DroidDef[] = [
  { name: "Imperial Probe", type: "battle", variant: 1, rarity: "common", price: 84, output: 4.2 },
  { name: "B1 Battle", type: "battle", variant: 1, rarity: "common", price: 96, output: 4.8 },
  { name: "DRK-1 Probe", type: "battle", variant: 1, rarity: "common", price: 108, output: 5.4 },
  { name: "ID10", type: "battle", variant: 1, rarity: "common", price: 120, output: 6.0 },
  { name: "B1 Security", type: "battle", variant: 1, rarity: "uncommon", price: 630, output: 31.5 },
  { name: "HOV-R", type: "battle", variant: 1, rarity: "uncommon", price: 720, output: 36.0 },
  { name: "VECT-ARM", type: "battle", variant: 1, rarity: "uncommon", price: 810, output: 40.5 },
  { name: "NAV-EX", type: "battle", variant: 1, rarity: "uncommon", price: 900, output: 45.0 },
  { name: "B1 Heavy", type: "battle", variant: 1, rarity: "rare", price: 3150, output: 105.0 },
  { name: "B2 Heavy", type: "battle", variant: 1, rarity: "rare", price: 3600, output: 120.0 },
  { name: "B2 Super", type: "battle", variant: 1, rarity: "rare", price: 4050, output: 135.0 },
  { name: "Strike-Orb", type: "battle", variant: 1, rarity: "rare", price: 4500, output: 150.0 },
  { name: "HAUL-R", type: "battle", variant: 1, rarity: "rare", price: 4950, output: 165.0 },
  { name: "LNG-SHOT", type: "battle", variant: 1, rarity: "rare", price: 5400, output: 180.0 },
  { name: "B2-RP", type: "battle", variant: 1, rarity: "epic", price: 12600, output: 315.0 },
  { name: "Cyclo-Grav", type: "battle", variant: 1, rarity: "epic", price: 14400, output: 360.0 },
  { name: "OPTI-STRK", type: "battle", variant: 1, rarity: "epic", price: 16200, output: 405.0 },
  { name: "IG", type: "battle", variant: 1, rarity: "legendary", price: 52920, output: 980.0 },
  { name: "KX", type: "battle", variant: 1, rarity: "legendary", price: 60480, output: 1120.0 },
  { name: "CB", type: "astro", variant: 1, rarity: "common", price: 132, output: 6.6 },
  { name: "R3", type: "astro", variant: 1, rarity: "common", price: 144, output: 7.2 },
  { name: "R5", type: "astro", variant: 1, rarity: "common", price: 156, output: 7.8 },
  { name: "R8", type: "astro", variant: 1, rarity: "common", price: 84, output: 4.2 },
  { name: "R4", type: "astro", variant: 1, rarity: "uncommon", price: 990, output: 49.5 },
  { name: "2BB", type: "astro", variant: 1, rarity: "uncommon", price: 1080, output: 54.0 },
  { name: "A-LT", type: "astro", variant: 1, rarity: "uncommon", price: 1170, output: 58.5 },
  { name: "R9", type: "astro", variant: 1, rarity: "uncommon", price: 630, output: 31.5 },
  { name: "BB", type: "astro", variant: 1, rarity: "rare", price: 5850, output: 195.0 },
  { name: "R2", type: "astro", variant: 1, rarity: "rare", price: 3150, output: 105.0 },
  { name: "R6", type: "astro", variant: 1, rarity: "rare", price: 3600, output: 120.0 },
  { name: "TRAK-R", type: "astro", variant: 1, rarity: "rare", price: 4050, output: 135.0 },
  { name: "ORB-WALKER", type: "astro", variant: 1, rarity: "rare", price: 4500, output: 150.0 },
  { name: "UTIL-TEC", type: "astro", variant: 1, rarity: "rare", price: 4950, output: 165.0 },
  { name: "MPH", type: "astro", variant: 1, rarity: "rare", price: 5400, output: 180.0 },
  { name: "BB9", type: "astro", variant: 1, rarity: "epic", price: 18000, output: 450.0 },
  { name: "R7", type: "astro", variant: 1, rarity: "epic", price: 19800, output: 495.0 },
  { name: "DRFT-R", type: "astro", variant: 1, rarity: "legendary", price: 68040, output: 1260.0 },
  { name: "Cyclens", type: "astro", variant: 1, rarity: "legendary", price: 75600, output: 1400.0 },
  { name: "MO-TRAK", type: "astro", variant: 1, rarity: "legendary", price: 83160, output: 1540.0 },
  { name: "TRI-TEK", type: "astro", variant: 1, rarity: "legendary", price: 90720, output: 1680.0 },
  { name: "ECG", type: "astro", variant: 1, rarity: "legendary", price: 98280, output: 1820.0 },
  { name: "Gonk", type: "building", variant: 1, rarity: "common", price: 96, output: 4.8 },
  { name: "Pit", type: "building", variant: 1, rarity: "common", price: 108, output: 5.4 },
  { name: "Mouse", type: "building", variant: 1, rarity: "common", price: 120, output: 6.0 },
  { name: "BDX Explorer", type: "building", variant: 1, rarity: "uncommon", price: 720, output: 36.0 },
  { name: "ARG", type: "building", variant: 1, rarity: "uncommon", price: 810, output: 40.5 },
  { name: "Senate Hovercam", type: "building", variant: 1, rarity: "uncommon", price: 900, output: 45.0 },
  { name: "B-U4D", type: "building", variant: 1, rarity: "uncommon", price: 990, output: 49.5 },
  { name: "BAL-CORE", type: "building", variant: 1, rarity: "uncommon", price: 1080, output: 54.0 },
  { name: "ROLL-R", type: "building", variant: 1, rarity: "uncommon", price: 1170, output: 58.5 },
  { name: "EG-58", type: "building", variant: 1, rarity: "uncommon", price: 630, output: 31.5 },
  { name: "Groundmech", type: "building", variant: 1, rarity: "rare", price: 5850, output: 195.0 },
  { name: "LO", type: "building", variant: 1, rarity: "rare", price: 3150, output: 105.0 },
  { name: "Amp Walker", type: "building", variant: 1, rarity: "rare", price: 3600, output: 120.0 },
  { name: "SEN-TRI", type: "building", variant: 1, rarity: "rare", price: 4050, output: 135.0 },
  { name: "OPTI-POD", type: "building", variant: 1, rarity: "rare", price: 4500, output: 150.0 },
  { name: "Gunrunner", type: "building", variant: 1, rarity: "rare", price: 4950, output: 165.0 },
  { name: "EGL", type: "building", variant: 1, rarity: "rare", price: 5400, output: 180.0 },
  { name: "KT", type: "building", variant: 1, rarity: "rare", price: 5850, output: 195.0 },
  { name: "Proto-Roller", type: "building", variant: 1, rarity: "epic", price: 21600, output: 540.0 },
  { name: "Mecha-Droid", type: "building", variant: 1, rarity: "epic", price: 23400, output: 585.0 },
  { name: "MONO-WLKR", type: "building", variant: 1, rarity: "epic", price: 12600, output: 315.0 },
  { name: "JO9-4MN", type: "building", variant: 1, rarity: "epic", price: 14400, output: 360.0 },
  { name: "PLNK", type: "building", variant: 1, rarity: "epic", price: 16200, output: 405.0 },
  { name: "Snow Mouse", type: "building", variant: 1, rarity: "legendary", price: 52920, output: 980.0 },
  { name: "RIC", type: "building", variant: 1, rarity: "legendary", price: 60480, output: 1120.0 },
  { name: "Loadlifter", type: "building", variant: 1, rarity: "legendary", price: 68040, output: 1260.0 },
  { name: "LEP", type: "building", variant: 1, rarity: "legendary", price: 75600, output: 1400.0 },
  { name: "RIC-2000", type: "building", variant: 1, rarity: "legendary", price: 83160, output: 1540.0 },
];

export const FUSION_ONLY: DroidDef[] = [
  { name: "LFT-3R", type: "battle", variant: 1, rarity: "common", price: 0, output: 18.0, fusionOnly: true },
  { name: "BTL-R", type: "battle", variant: 1, rarity: "uncommon", price: 0, output: 96.0, fusionOnly: true },
  { name: "ARM-CORE", type: "battle", variant: 1, rarity: "rare", price: 0, output: 240.0, fusionOnly: true },
  { name: "OPT-AR", type: "battle", variant: 1, rarity: "rare", price: 0, output: 450.0, fusionOnly: true },
  { name: "ORB-XL", type: "battle", variant: 1, rarity: "epic", price: 0, output: 606.0, fusionOnly: true },
  { name: "TOR-Q", type: "battle", variant: 1, rarity: "epic", price: 0, output: 750.0, fusionOnly: true },
  { name: "SRV-O", type: "battle", variant: 1, rarity: "legendary", price: 0, output: 1700.0, fusionOnly: true },
  { name: "X-ONK", type: "battle", variant: 1, rarity: "legendary", price: 0, output: 2806.0, fusionOnly: true },
  { name: "AX-L", type: "battle", variant: 1, rarity: "legendary", price: 0, output: 2950.0, fusionOnly: true },
  { name: "Quad Sentry", type: "astro", variant: 1, rarity: "common", price: 0, output: 18.0, fusionOnly: true },
  { name: "ZRO-TEC", type: "astro", variant: 1, rarity: "uncommon", price: 0, output: 57.0, fusionOnly: true },
  { name: "SCRP-R", type: "astro", variant: 1, rarity: "rare", price: 0, output: 306.0, fusionOnly: true },
  { name: "Bi-BIT", type: "astro", variant: 1, rarity: "rare", price: 0, output: 0.0, fusionOnly: true },
  { name: "QIK-BIT", type: "astro", variant: 1, rarity: "epic", price: 0, output: 750.0, fusionOnly: true },
  { name: "HV-EE", type: "astro", variant: 1, rarity: "epic", price: 0, output: 1350.0, fusionOnly: true },
  { name: "AXI-POD", type: "astro", variant: 1, rarity: "legendary", price: 0, output: 1895.0, fusionOnly: true },
  { name: "MO-TRO", type: "astro", variant: 1, rarity: "legendary", price: 0, output: 1490.0, fusionOnly: true },
  { name: "SKM-MR", type: "astro", variant: 1, rarity: "legendary", price: 0, output: 1490.0, fusionOnly: true },
  { name: "Ion Probe", type: "building", variant: 1, rarity: "common", price: 0, output: 18.0, fusionOnly: true },
  { name: "WHL-EX", type: "building", variant: 1, rarity: "uncommon", price: 0, output: 57.0, fusionOnly: true },
  { name: "N-UL", type: "building", variant: 1, rarity: "rare", price: 0, output: 450.0, fusionOnly: true },
  { name: "STRD-3", type: "building", variant: 1, rarity: "rare", price: 0, output: 240.0, fusionOnly: true },
  { name: "RO-TOR", type: "building", variant: 1, rarity: "epic", price: 0, output: 462.0, fusionOnly: true },
  { name: "FUS-3", type: "building", variant: 1, rarity: "epic", price: 0, output: 540.0, fusionOnly: true },
  { name: "RIV-3T", type: "building", variant: 1, rarity: "legendary", price: 0, output: 4200.0, fusionOnly: true },
  { name: "LUG-G", type: "building", variant: 1, rarity: "legendary", price: 0, output: 1412.0, fusionOnly: true },
  { name: "LOW-MO", type: "building", variant: 1, rarity: "legendary", price: 0, output: 1490.0, fusionOnly: true },
];

export const FUSION_RECIPES: { inputs: [string, string, string]; result: string }[] = [
  { inputs: ["Mouse", "Mouse", "ID10"], result: "Ion Probe" },
  { inputs: ["Mouse", "Mouse", "ARG"], result: "WHL-EX" },
  { inputs: ["Gunrunner", "BB", "B1 Heavy"], result: "N-UL" },
  { inputs: ["Senate Hovercam", "Senate Hovercam", "MPH"], result: "STRD-3" },
  { inputs: ["Pit", "B1 Battle", "BB9"], result: "RO-TOR" },
  { inputs: ["B-U4D", "B-U4D", "R7"], result: "FUS-3" },
  { inputs: ["RIC", "IG", "KX"], result: "RIV-3T" },
  { inputs: ["ID10", "R5", "Loadlifter"], result: "LUG-G" },
  { inputs: ["A-LT", "A-LT", "Loadlifter"], result: "LOW-MO" },
  { inputs: ["Imperial Probe", "Imperial Probe", "Gonk"], result: "LFT-3R" },
  { inputs: ["B1 Battle", "BDX Explorer", "R9"], result: "BTL-R" },
  { inputs: ["ARG", "ARG", "B2 Heavy"], result: "ARM-CORE" },
  { inputs: ["R2", "R2", "B2 Super"], result: "OPT-AR" },
  { inputs: ["CB", "Gunrunner", "B2-RP"], result: "ORB-XL" },
  { inputs: ["KT", "KT", "B2-RP"], result: "TOR-Q" },
  { inputs: ["B1 Heavy", "B1 Heavy", "RIC-2000"], result: "SRV-O" },
  { inputs: ["Gonk", "KX", "KX"], result: "X-ONK" },
  { inputs: ["MPH", "IG", "IG"], result: "AX-L" },
  { inputs: ["R5", "R5", "ID10"], result: "Quad Sentry" },
  { inputs: ["ID10", "ID10", "2BB"], result: "ZRO-TEC" },
  { inputs: ["Gonk", "Groundmech", "R6"], result: "SCRP-R" },
  { inputs: ["R9", "R9", "EGL"], result: "BI-BIT" },
  { inputs: ["Groundmech", "Groundmech", "BB9"], result: "QIK-BIT" },
  { inputs: ["JO9-4MN", "BB9", "BB9"], result: "HV-EE" },
  { inputs: ["BDX Explorer", "R7", "RIC"], result: "AXI-POD" },
  { inputs: ["A-LT", "A-LT", "ECG"], result: "MO-TRO" },
  { inputs: ["A-LT", "A-LT", "Snow Mouse"], result: "SKM-MR" },
];

const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export function nextRarity(r: Rarity): Rarity | null {
  const i = RARITY_ORDER.indexOf(r);
  return i >= 0 && i < RARITY_ORDER.length - 1 ? RARITY_ORDER[i + 1] : null;
}

export function findRecipe(names: string[]): string | null {
  const sorted = [...names].sort();
  for (const rec of FUSION_RECIPES) {
    if ([...rec.inputs].sort().join("|") === sorted.join("|")) return rec.result;
  }
  return null;
}

export const ICONIC_DROIDS: DroidDef[] = [
  { name: "R2-D2", type: "astro", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "double_job_rewards", shardPrice: 200 },
  { name: "BB-8", type: "astro", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "double_building_speed", shardPrice: 200 },
  { name: "C-3PO", type: "astro", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "double_credits", shardPrice: 200 },
  { name: "IG-11", type: "battle", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "shards", shardPrice: 200 },
  { name: "Chopper", type: "astro", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "double_tap_power", shardPrice: 200 },
  { name: "D-O", type: "building", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "double_fusion_building_speed", shardPrice: 200 },
  { name: "Mister Bones", type: "battle", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "gives_shards_from_jobs", shardPrice: 200 },
  { name: "WG-22", type: "battle", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "halves_job_speed", shardPrice: 200 },
  { name: "CB-23", type: "astro", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "doubles_critical_chance", shardPrice: 200 },
  { name: "DJ-R3X", type: "building", variant: 1, rarity: "iconic", price: 0, output: 2, iconic: true, boost: "halves_shop_price", shardPrice: 200 },
];

export function findDroidDef(type: TypeId, variant: Variant): DroidDef | undefined {
  const exact = ALL_DROIDS.find((d) => d.type === type && d.variant === variant)
    || ICONIC_DROIDS.find((d) => d.type === type && d.variant === variant)
    || FUSION_ONLY.find((d) => d.type === type && d.variant === variant);
  if (exact) return exact;
  const base = ALL_DROIDS.find((d) => d.type === type && d.variant === 1)
    || FUSION_ONLY.find((d) => d.type === type);
  if (!base) return undefined;
  return {
    ...base,
    variant,
    price: Math.floor(base.price * variantMult(variant)),
    output: Math.round(base.output * variantMult(variant) * 10) / 10,
  };
}

export function findByName(name: string): DroidDef | undefined {
  return ALL_DROIDS.find((d) => d.name === name)
    || ICONIC_DROIDS.find((d) => d.name === name)
    || FUSION_ONLY.find((d) => d.name === name);
}

export const SHOP_ODDS: Record<Rarity, number> = {
  common: 0.56,
  uncommon: 0.23,
  rare: 0.12,
  epic: 0.08,
  legendary: 0.01,
  iconic: 0,
};

export const SHOP_OFFERS = 6;
export const SHOP_REFRESH_SECONDS = 45;
export const SHOP_REROLL_PRICE = 40;

export function rarityBuildTime(rarity: Rarity, variant: Variant, output = 5): number {
  const base: Record<Rarity, number> = {
    common: 90,
    uncommon: 240,
    rare: 720,
    epic: 1800,
    legendary: 3600,
    iconic: 1200,
  };
  const variantMultFactor = 1 + (variant - 1) * 0.45;
  const outputMult = 1 + Math.log10(Math.max(1, output)) * 0.85;
  return Math.floor((base[rarity] ?? 120) * variantMultFactor * outputMult);
}
