import { applyOffline, createGame, step } from "./sim";
import type { GameState } from "./types";

const KEY = "droid-tycoon";
let state: GameState = createGame(1);
const listeners = new Set<() => void>();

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
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

export function bootGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const loaded = JSON.parse(raw) as Partial<GameState>;
      if (loaded?.version === 5) {
        if (!loaded.storage) loaded.storage = [];
        if (!loaded.fusionBuilds) loaded.fusionBuilds = [];
        if (!loaded.seen) loaded.seen = {};
        if (!loaded.feedback) loaded.feedback = [];
        if (loaded.tapLevel === undefined) loaded.tapLevel = 0;
        if (!loaded.upgrades) loaded.upgrades = { tap: 0, money: 0, shop: 0, slots: 3, fusionSlots: 1 };
        if (loaded.upgrades.fusionSlots === undefined) loaded.upgrades.fusionSlots = 1;
        if (!loaded.daily) loaded.daily = { day: "", done: false, streak: 0, cycle: 0 };
        if (loaded.daily.cycle === undefined) loaded.daily.cycle = 0;
        if (loaded.notifiedRebirth === undefined) loaded.notifiedRebirth = false;
        if (loaded.notifiedIconic === undefined) loaded.notifiedIconic = false;
        if (loaded.offlineEarned === undefined) loaded.offlineEarned = 0;
        if (loaded.eventCooldown === undefined) loaded.eventCooldown = 600;
        const away = Math.max(0, (Date.now() - (loaded.lastWall || Date.now())) / 1000);
        state = applyOffline(loaded as GameState, away);
      }
    }
  } catch {}
  listeners.forEach((fn) => fn());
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
  state = createGame();
  listeners.forEach((fn) => fn());
}
