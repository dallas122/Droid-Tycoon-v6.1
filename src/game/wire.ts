import type { GameState } from "./types";

export type PayParcel = {
  k: "pay";
  id: string;
  credits: number;
  from: string;
  note: string;
  z: number;
};

export type RaceParcel = { k: "race"; seed: number; from: string; z: number };
export type YardParcel = { k: "yard"; snap: unknown; z: number };
export type Parcel = PayParcel | RaceParcel | YardParcel;

function checksum(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h;
}

function encode(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decode(b64: string): unknown {
  const pad = b64.replaceAll("-", "+").replaceAll("/", "_").replaceAll("_", "/");
  const fixed = pad.replaceAll("-", "+");
  const padded = fixed + "=".repeat((4 - (fixed.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function withSum(body: object): string {
  const z = checksum(JSON.stringify(body));
  return `DT1.${encode({ ...body, z })}`;
}

export function makePaycode(amount: number, from: string, note: string, id: string): string {
  return withSum({
    k: "pay",
    id,
    credits: Math.round(amount),
    from: from.slice(0, 24),
    note: note.slice(0, 48),
  });
}

export function makeRaceCode(seed: number, from: string): string {
  return withSum({ k: "race", seed: seed >>> 0, from: from.slice(0, 24) });
}

export function makeYardCode(snap: unknown): string {
  return withSum({ k: "yard", snap });
}

export function parseParcel(raw: string): Parcel | null {
  const text = raw.trim();
  const found = text.match(/DT1\.[A-Za-z0-9_-]+/);
  const token = found ? found[0] : text;
  const body = token.startsWith("DT1.") ? token.slice(4) : token;
  try {
    const parsed = decode(body) as Parcel;
    if (!parsed || typeof parsed !== "object" || !("k" in parsed) || typeof parsed.z !== "number") return null;
    const { z, ...rest } = parsed;
    if (checksum(JSON.stringify(rest)) !== z) return null;
    if (parsed.k === "pay") {
      if (typeof parsed.id !== "string" || typeof parsed.credits !== "number") return null;
      if (!Number.isFinite(parsed.credits) || parsed.credits < 1 || parsed.credits > 100000) return null;
      return parsed;
    }
    if (parsed.k === "race") {
      if (typeof parsed.seed !== "number" || !Number.isFinite(parsed.seed)) return null;
      return parsed;
    }
    if (parsed.k === "yard") return parsed;
    return null;
  } catch {
    return null;
  }
}

export function shareText(
  company: string,
  slip: { amount: number; note: string; code: string },
  url?: string,
): string {
  const note = slip.note ? ` — ${slip.note}` : "";
  const where = url ? url : slip.code;
  return `${company} wired you ${Math.round(slip.amount)} credits${note}.\n\nTake it in Droid Tycoon:\n${where}`;
}

export function freshId(s: GameState): string {
  s.vouchersMinted += 1;
  let a = s.rng | 0;
  a = (a + 0x6d2b79f5) | 0;
  s.rng = a >>> 0;
  return `w${(s.seed >>> 0).toString(36)}-${s.vouchersMinted}-${(s.rng >>> 0).toString(36)}`;
}
