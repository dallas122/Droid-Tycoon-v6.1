import { applyOffline, createGame, step } from "./sim";
import type { GameState } from "./types";

const KEY = "droid-tycoon";
let state: GameState = createGame(1);
const listeners = new Set<() => void>();
let lastDisk = 0;
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("droid-tycoon", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("save");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbLoad(): Promise<string | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction("save", "readonly");
      const get = tx.objectStore("save").get("game");
      get.onsuccess = () => resolve((get.result as string) || null);
      get.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

function idbSave(data: string) {
  openDb().then((db) => {
    const tx = db.transaction("save", "readwrite");
    tx.objectStore("save").put(data, "game");
  }).catch(() => {});
}

async function prefsPlugin() {
  try {
    const core = "@capacitor/core";
    const prefs = "@capacitor/preferences";
    const { Capacitor } = await import(/* @vite-ignore */ core);
    if (!Capacitor.isNativePlatform()) return null;
    const { Preferences } = await import(/* @vite-ignore */ prefs);
    return Preferences;
  } catch {
    return null;
  }
}

async function prefsLoad(): Promise<string | null> {
  const p = await prefsPlugin();
  if (!p) return null;
  try {
    const { value } = await p.get({ key: KEY });
    return value;
  } catch {
    return null;
  }
}

async function prefsSave(data: string) {
  const p = await prefsPlugin();
  if (!p) return;
  try { await p.set({ key: KEY, value: data }); } catch {}
}

async function prefsClear() {
  const p = await prefsPlugin();
  if (!p) return;
  try { await p.remove({ key: KEY }); } catch {}
}

function persist(force = false) {
  state.lastWall = Date.now();
  const data = JSON.stringify(state);
  const saver = (window as Window & { droidSave?: { save: (data: string) => void } }).droidSave;
  if (saver) {
    try { saver.save(data); } catch {}
    return data;
  }
  try { localStorage.setItem(KEY, data); } catch {}
  const now = Date.now();
  if (force || now - lastDisk > 2000) {
    lastDisk = now;
    idbSave(data);
    void prefsSave(data);
  }
  return data;
}

if (typeof window !== "undefined") {
  (window as Window & { __flushDroidSave?: () => string }).__flushDroidSave = () => persist(true);
}

function freshest(candidates: (string | null)[]) {
  let best: string | null = null;
  let bestWall = -1;
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as { lastWall?: number };
      const wall = parsed.lastWall || 0;
      if (wall >= bestWall) {
        best = raw;
        bestWall = wall;
      }
    } catch {}
  }
  return best;
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getGame() {
  return state;
}

export function commit(next: GameState) {
  state = next;
  listeners.forEach((fn) => fn());
  persist();
}

export async function bootGame() {
  const saver = (window as Window & { droidSave?: { load: () => Promise<string | null> } }).droidSave;
  let raw: string | null = null;
  if (saver) {
    const injected = await new Promise<string | null>((resolve) => {
      const started = Date.now();
      const check = () => {
        const value = (window as Window & { __incomingSave?: string }).__incomingSave;
        if (value) return resolve(value);
        if (Date.now() - started > 1200) return resolve(null);
        setTimeout(check, 50);
      };
      check();
    });
    raw = injected || await saver.load().catch(() => null);
  } else {
    const phoneSave = await prefsLoad();
    const dbSave = await idbLoad();
    let localSave: string | null = null;
    try { localSave = localStorage.getItem(KEY); } catch {}
    raw = freshest([phoneSave, dbSave, localSave]);
    console.log("[save] phone", !!phoneSave, "db", !!dbSave, "local", !!localSave);
  }
  try {
    if (raw) {
      const loaded = JSON.parse(raw) as Partial<GameState>;
      if (loaded && (loaded.version === 5 || loaded.credits !== undefined)) {
        if (!loaded.storage) loaded.storage = [];
        if (!loaded.builds) loaded.builds = [];
        if (!loaded.fusionBuilds) loaded.fusionBuilds = [];
        if (!loaded.droids) loaded.droids = [];
        if (!loaded.shop) loaded.shop = { offers: [], nextRefresh: 4, iconic: null, iconicUntil: 0 };
        if (!loaded.shop.offers) loaded.shop.offers = [];
        if (!loaded.seen) loaded.seen = {};
        if (!loaded.feedback) loaded.feedback = [];
        if (!loaded.jobs) loaded.jobs = [];
        if (!loaded.minigames) loaded.minigames = [];
        if (!loaded.goals) loaded.goals = [];
        if (loaded.tapLevel === undefined) loaded.tapLevel = 0;
        if (!loaded.upgrades) loaded.upgrades = { tap: 0, money: 0, shop: 0, slots: 3, fusionSlots: 1 };
        if (loaded.upgrades.fusionSlots === undefined) loaded.upgrades.fusionSlots = 1;
        if (!loaded.daily) loaded.daily = { day: "", done: false, streak: 0, cycle: 0 };
        if (loaded.daily.cycle === undefined) loaded.daily.cycle = 0;
        if (loaded.notifiedRebirth === undefined) loaded.notifiedRebirth = false;
        if (loaded.notifiedIconic === undefined) loaded.notifiedIconic = false;
        if (loaded.chips === undefined) loaded.chips = 0;
        if (loaded.multiTap === undefined) loaded.multiTap = false;
        if (loaded.autoTapUntil === undefined) loaded.autoTapUntil = 0;
        if (loaded.autoTapReady === undefined) loaded.autoTapReady = 0;
        if (!loaded.unlockedRecipes) loaded.unlockedRecipes = [];
        const away = Math.max(0, (Date.now() - (loaded.lastWall || Date.now())) / 1000);
        try {
          state = applyOffline(loaded as GameState, away);
        } catch {
          state = loaded as GameState;
        }
        console.log("[save] loaded", state.credits, "credits", state.droids?.length, "droids");
      }
    } else {
      console.log("[save] no save string reached the page");
    }
  } catch (err) {
    console.error("[save] load failed", err);
  }
  listeners.forEach((fn) => fn());
  (window as Window & { __saveReady?: boolean }).__saveReady = true;
  persist(true);
  window.addEventListener("pagehide", () => persist(true));
  window.addEventListener("beforeunload", () => persist(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persist(true);
  });
}

export function startLoop() {
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try { commit(step(state, dt)); } catch (e) { console.error(e); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => {};
}

export function hardReset() {
  try { localStorage.removeItem(KEY); } catch {}
  void prefsClear();
  state = createGame();
  persist(true);
  listeners.forEach((fn) => fn());
}
