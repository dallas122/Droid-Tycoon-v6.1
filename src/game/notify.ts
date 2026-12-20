import { getGame } from "./store";
import type { GameState } from "./types";

const IDS = { build: 100, mission: 200, daily: 300, offline: 400 };

async function plugin() {
  try {
    const core = "@capacitor/core";
    const notes = "@capacitor/local-notifications";
    const { Capacitor } = await import(/* @vite-ignore */ core);
    if (!Capacitor.isNativePlatform()) return null;
    const { LocalNotifications } = await import(/* @vite-ignore */ notes);
    return LocalNotifications;
  } catch {
    return null;
  }
}

export async function enableNotifications() {
  const n = await plugin();
  if (!n) return false;
  const perm = await n.checkPermissions();
  if (perm.display === "granted") return true;
  const asked = await n.requestPermissions();
  return asked.display === "granted";
}

function at(ms: number) {
  return new Date(Math.max(Date.now() + 5000, ms));
}

function nextUtcMidnight() {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
}

export async function scheduleAlerts(game: GameState = getGame()) {
  const n = await plugin();
  if (!n) return;
  const notes: { id: number; title: string; body: string; schedule: { at: Date } }[] = [];

  game.builds.forEach((b, i) => {
    if (b.left > 0) {
      notes.push({
        id: IDS.build + i,
        title: "Build finished",
        body: `${b.name} is ready to collect.`,
        schedule: { at: at(Date.now() + b.left * 1000) },
      });
    }
  });
  game.fusionBuilds.forEach((b, i) => {
    if (b.left > 0) {
      notes.push({
        id: IDS.build + 50 + i,
        title: "Fusion finished",
        body: `${b.name} is ready to collect.`,
        schedule: { at: at(Date.now() + b.left * 1000) },
      });
    }
  });
  (game.minigames ?? []).forEach((m, i) => {
    if (m.left > 0) {
      notes.push({
        id: IDS.mission + i,
        title: "Mission complete",
        body: `${m.title} is done. Collect the payout.`,
        schedule: { at: at(Date.now() + m.left * 1000) },
      });
    }
  });

  const dailyDue = game.daily?.done && game.daily.day === new Date().toISOString().slice(0, 10)
    ? nextUtcMidnight()
    : Date.now() + 60 * 1000;
  notes.push({
    id: IDS.daily,
    title: "Daily reward ready",
    body: "Your daily login reward is waiting.",
    schedule: { at: at(dailyDue) },
  });

  const capMs = (game.offlineCap ?? 6 * 3600) * 1000;
  const fullAt = (game.lastWall || Date.now()) + capMs;
  notes.push({
    id: IDS.offline,
    title: "Offline earnings are full",
    body: "Open Droid Tycoon to collect before the timer resets.",
    schedule: { at: at(fullAt) },
  });

  await n.schedule({ notifications: notes });
}

export async function clearAlerts() {
  const n = await plugin();
  if (!n) return;
  const pending = await n.getPending();
  if (pending.notifications.length) {
    await n.cancel({ notifications: pending.notifications.map((x) => ({ id: x.id })) });
  }
}
