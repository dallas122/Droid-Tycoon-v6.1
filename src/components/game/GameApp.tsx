import React, { useState, useEffect, useRef } from "react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { TYPES, VARIANT_LABELS, findDroidDef, findByName, findRecipe, nextRarity, ALL_DROIDS, ICONIC_DROIDS, FUSION_ONLY, FUSION_RECIPES, variantMult } from "@/game/catalog";
import {
  assignJob, buyOffer, buyUpgrade, buyTapLevel, buyFusionSlots, buyShardPack, buyCritLevel, buyCritMultLevel, buyRebirthAlerts,
  claimDaily, clearOfflineNotice, completeTutorial, fuseDroids, reforge, reforgeRequirements,
  sellDroid, scrapStorage, startBuild, superRebirth, tapAction, startMiniGame, rotateShop, buyRecipe, nextRecipeOffer, upgradeDroid, chipCost, moveDroid, sortDroids, lineRates, buyMultiTap, buyAutoTap,
} from "@/game/sim";
import { bootGame, commit, getGame, getSaveStatus, hardReset, startLoop, subscribe } from "@/game/store";
import { enableNotifications, scheduleAlerts, clearAlerts } from "@/game/notify";
import type { GameState, TypeId, Rarity } from "@/game/types";

const VARIANT_COLORS: Record<number, string> = {
  1: "#6b7280",
  2: "#d6f3ff",
  3: "#e2a14a",
  4: "#60a5fa",
  5: "#67e8f9",
  6: "#e879f9",
  7: "#18181b",
};

const VARIANT_GLOW: Record<number, string> = {
  1: "0 0 10px #9ca3af",
  2: "0 0 14px #d6f3ff",
  3: "0 0 16px #e2a14a",
  4: "0 0 16px #60a5fa",
  5: "0 0 18px #67e8f9",
  6: "0 0 18px #e879f9",
  7: "0 0 18px #f5f5f5",
};

const RARITY_COLORS: Record<string, string> = {
  common: "#6b7280",
  uncommon: "#34d399",
  rare: "#60a5fa",
  epic: "#c084fc",
  legendary: "#fbbf24",
  iconic: "#fb923c",
};

function droidPhoto(name?: string, type?: string) {
  if (!name) return TYPE_ICONS[type ?? "battle"];
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `/droids/portraits/${slug}.jpg`;
}

const TYPE_ICONS: Record<string, string> = {
  battle: "/droids/battle.jpg",
  astro: "/droids/astro.jpg",
  building: "/droids/building.jpg",
};

function VariantTag({ v }: { v: number }) {
  return (
    <span style={{ color: VARIANT_COLORS[v] ?? "#b7b6ae", textShadow: VARIANT_GLOW[v] }}>
      {VARIANT_LABELS[v] ?? `v${v}`}
    </span>
  );
}

function formatTime(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line/70 bg-panel/90 p-4 shadow-lg">
      <h2 className="mb-3 text-base font-semibold text-brass">{title}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

export function GameApp() {
  const game = useSyncExternalStore(subscribe, getGame);
  const [tab, setTab] = useState<"yard" | "build" | "droids" | "shop" | "shards" | "index">("yard");
  const tabs = ["yard", "build", "droids", "shop", "shards", "index"] as const;
  const touchX = useRef(0);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    enableNotifications();
    const onHide = () => {
      if (document.hidden) scheduleAlerts(getGame());
      else clearAlerts();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", () => scheduleAlerts(getGame()));
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    if (!game?.rebirthPing) return;
    const label = game.rebirthPing.split("|")[0];
    setToast(`Rebirth droid just hit the shop: ${label}`);
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [game?.rebirthPing]);

  if (!game) return <div className="flex h-dvh items-center justify-center bg-ink text-paper">Loading...</div>;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-ink text-paper" style={{ touchAction: tab === "shop" ? "none" : "auto", overscrollBehavior: "none" }}>
      <header className="relative z-50 flex items-center justify-between border-b border-line bg-ink px-4 py-3" style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}>
        <span className="flex items-center gap-2 font-display text-lg">
          <img src="/icon-only.png" alt="" className="h-7 w-7 rounded-sm object-cover" />
          Droid Tycoon
          <span className="ml-2 text-[10px] text-mute">
            {(window as Window & { droidSave?: unknown }).droidSave ? "saved" : getSaveStatus()}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-brass px-4 py-2 text-lg font-bold text-ink shadow-lg">{Math.floor(game.credits)} cr</span>
          <span className="rounded-full bg-steel px-4 py-2 text-lg font-bold text-ink shadow-lg">{game.shards} sh</span>
          <span className="rounded-full bg-violet px-4 py-2 text-lg font-bold text-ink shadow-lg">{game.chips ?? 0} ch</span>
        </span>
      </header>
      {game.offlineEarned > 0 && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-6">
          <div className="w-full max-w-sm rounded-xl bg-panel p-6 text-center shadow-lg">
            <p className="text-lg font-semibold text-brass">While you were away</p>
            <p className="mt-3 text-2xl font-bold">+{game.offlineEarned} credits</p>
            {(game.offlineBuilt ?? 0) > 0 && <p className="mt-1 text-sm text-mute">{game.offlineBuilt} droids built</p>}
            <button
              type="button"
              className="mt-6 w-full rounded-full bg-gradient-to-r from-brass to-steel py-4 text-lg font-bold text-ink"
              onClick={() => commit(clearOfflineNotice(getGame()))}
            >
              Continue playing
            </button>
          </div>
        </div>
      )}
      {game.feedback.map((f, i) => (
        <div
          key={i}
          className="pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 text-lg font-bold text-brass"
          style={{ top: 180 + i * 28, animation: "floatUp 1.6s ease-out forwards" }}
        >
          {f.text}
        </div>
      ))}
      <style>{`
        @keyframes floatUp { 0% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } 100% { opacity: 0; transform: translateX(-50%) translateY(-48px) scale(1.15); } }
        @keyframes tapGlow { 0%, 100% { box-shadow: 0 0 0 0 #ffc85755; } 50% { box-shadow: 0 0 22px 4px #7ee0ff66; } }
        @keyframes miniBounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes miniPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.65; } }
        @keyframes conveyor { 0% { transform: translateY(0); } 100% { transform: translateY(-50%); } }
        @keyframes stars { 0% { background-position: 0 0; } 100% { background-position: -200px 60px; } }
        @keyframes shipFly { 0% { transform: translateX(0); } 50% { transform: translateX(48px) translateY(-8px); } 100% { transform: translateX(0); } }
        @keyframes laser { 0% { transform: scaleX(0.15); opacity: 0.3; } 50% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(0.15); opacity: 0.3; } }
        @keyframes botShake { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(6px); } }
        @keyframes hammer { 0%, 100% { transform: rotate(-20deg); } 50% { transform: rotate(28deg); } }
        @keyframes buildGrow { 0% { height: 10px; } 100% { height: 40px; } }
      `}</style>
      {game.event && (
        <div className="fixed left-4 right-4 z-50 rounded-sm bg-steel px-4 py-2 text-center text-sm text-ink shadow-lg" style={{ top: "calc(4.5rem + env(safe-area-inset-top))" }}>
          Event active: {game.event.kind} ×{game.event.multiplier.toFixed(1)} · {formatTime(game.event.left)} left
        </div>
      )}
      {toast && (
        <div className="fixed left-4 right-4 z-40 rounded-sm bg-brass px-4 py-3 text-center text-sm font-medium text-ink shadow-lg" style={{ top: game.event ? "calc(7.4rem + env(safe-area-inset-top))" : "calc(4.5rem + env(safe-area-inset-top))" }}>
          {toast}
        </div>
      )}
      <main
        className={`flex min-h-0 flex-1 flex-col p-3 ${tab === "shop" || tab === "yard" || tab === "build" ? "overflow-hidden overscroll-none" : "overflow-y-auto"} ${tab === "index" ? "" : "no-scrollbar"}`}
        style={{ paddingBottom: "calc(10.5rem + env(safe-area-inset-bottom))" }}
        onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? 0; }}
        onTouchEnd={(e) => {
          const x = e.changedTouches[0]?.clientX ?? 0;
          const start = touchX.current;
          const dx = x - start;
          const w = window.innerWidth || 430;
          const fromEdge = start < w * 0.22 || start > w * 0.78;
          const toOther = (start < w * 0.22 && x > w * 0.78) || (start > w * 0.78 && x < w * 0.22);
          if (!fromEdge || !toOther || Math.abs(dx) < w * 0.55) return;
          const i = tabs.indexOf(tab);
          if (dx < 0 && i < tabs.length - 1) setTab(tabs[i + 1]);
          if (dx > 0 && i > 0) setTab(tabs[i - 1]);
        }}
      >
        <div className="min-h-0 flex-1 overflow-hidden" style={{ display: tab === "yard" ? "flex" : "none" }}><Yard game={game} /></div>
        <div className="min-h-0 flex-1 overflow-hidden" style={{ display: tab === "build" ? "flex" : "none" }}><Build game={game} /></div>
        <div style={{ display: tab === "droids" ? "block" : "none" }}><Droids game={game} /></div>
        <div className="min-h-0 flex-1 overflow-hidden overscroll-none" style={{ display: tab === "shop" ? "flex" : "none", touchAction: "none" }}><Shop game={game} /></div>
        <div style={{ display: tab === "shards" ? "block" : "none" }}><ShardShop game={game} /></div>
        <div style={{ display: tab === "index" ? "block" : "none" }}><Index game={game} /></div>
      </main>
      <button
        type="button"
        onPointerDown={(e) => {
          if (!game.multiTap && !e.isPrimary) return;
          e.preventDefault();
          if (navigator.vibrate) navigator.vibrate(18);
          commit(tapAction(getGame()));
        }}
        className="fixed left-4 right-4 z-30 rounded-full bg-gradient-to-r from-brass to-steel py-5 text-lg font-bold text-ink shadow-lg active:scale-95 active:shadow-[0_0_24px_#7ee0ff]"
        style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))", animation: "tapGlow 2.4s ease-in-out infinite", touchAction: "none" }}
      >
        {(game.autoTapUntil ?? 0) > Date.now() ? `AUTO ${Math.ceil(((game.autoTapUntil ?? 0) - Date.now()) / 1000)}s` : game.multiTap ? "TAP · multi" : "TAP"}
      </button>
      <nav className="fixed bottom-0 left-0 right-0 flex gap-1 border-t border-line bg-panel/95 px-2 pt-2 backdrop-blur" style={{ paddingBottom: "calc(0.4rem + env(safe-area-inset-bottom))" }}>
        {(["yard", "build", "droids", "shop", "shards", "index"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-full py-3 text-xs font-medium capitalize ${tab === t ? "bg-steel text-ink" : "text-mute"}`}
          >
            {t}
          </button>
        ))}
      </nav>
      {game && game.tutorialDone === false && (
        <Tutorial
          step={tutorialStep}
          onNext={() => setTutorialStep((s) => s + 1)}
          onDone={() => commit(completeTutorial(getGame()))}
        />
      )}
    </div>
  );
}

function Tutorial({ step, onNext, onDone }: { step: number; onNext: () => void; onDone: () => void }) {
  const steps = [
    { title: "Welcome to Droid Tycoon", body: "Build droids, earn credits, and grow your company. This short tour is required before you start." },
    { title: "TAP", body: "The TAP button is always at the bottom. It gives credits and speeds up any active builds." },
    { title: "Yard", body: "The Yard is fusion. Pick 3 droids to fuse." },
    { title: "Build", body: "The Build tab has your stations and storage. Start a bought droid from storage." },
    { title: "Shop", body: "The Shop conveyor sells droids for credits. Higher variants are rarer and cost more. Buy before they scroll off." },
    { title: "Shards", body: "The Shard Shop is separate. Spend shards on crit chance, build stations, instant finishes, and more." },
    { title: "Fuse", body: "Fuse 3 droids. A recipe makes a unique droid. Same name + variant upgrades the variant. Same rarity gives a random next rarity." },
    { title: "Index", body: "The Index tracks every droid you have seen. Rebirth and Super Rebirth live here." },
    { title: "You are ready", body: "Daily login gives shards. Builds continue while you are away. Have fun." },
  ];
  const current = steps[Math.min(step, steps.length - 1)];
  const last = step >= steps.length - 1;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 pb-28">
      <div className="w-full max-w-md rounded-sm bg-panel p-4 text-paper">
        <p className="text-xs text-mute">{step + 1} / {steps.length}</p>
        <h2 className="mt-1 text-lg font-medium">{current.title}</h2>
        <p className="mt-2 text-sm text-mute">{current.body}</p>
        <Button className="mt-4 w-full" variant="primary" onClick={last ? onDone : onNext}>
          {last ? "Start playing" : "Next"}
        </Button>
      </div>
    </div>
  );
}

function Yard({ game }: { game: GameState }) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <Fuse game={game} />
    </div>
  );
}

function BuildScene({ pct, name }: { pct: number; name?: string }) {
  const fill = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative h-20 w-full overflow-hidden rounded-sm" style={{ background: "#0e1114" }}>
      <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill}%`, background: "linear-gradient(90deg, #1c2218, #0e1114)" }}>
        <div className="absolute text-2xl" style={{ left: 8, top: 14, animation: "botShake 0.6s ease-in-out infinite" }}>🤖</div>
        <div className="absolute text-lg" style={{ left: 44, top: 18, animation: "laser 1s ease-in-out infinite" }}>⚙️</div>
        <div className="absolute text-sm" style={{ left: 72, top: 10, animation: "shipFly 1.6s ease-in-out infinite" }}>✨</div>
        <div className="absolute text-sm" style={{ left: 72, top: 34, animation: "shipFly 1.4s ease-in-out infinite" }}>🔧</div>
      </div>
      <div className="absolute bottom-1 right-2 text-[10px] text-paper">{Math.round(fill)}%{name ? ` · ${name}` : ""}</div>
    </div>
  );
}

function Build({ game }: { game: GameState }) {
  const maxSlots = game.upgrades.slots ?? 3;
  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2 overflow-hidden">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brass">Build</h2>
        <span className="text-xs text-mute">{game.builds.length}/{maxSlots} stations</span>
      </div>
      {game.combo > 1 && <p className="text-sm text-brass">Combo x{game.combo}</p>}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${maxSlots}, minmax(0, 1fr))` }}>
        {Array.from({ length: maxSlots }).map((_, i) => {
          const b = game.builds[i];
          const pct = b ? Math.max(0, 100 - (b.left / b.total) * 100) : 0;
          return (
            <div key={i} className="overflow-hidden rounded-sm bg-raised text-xs">
              {b ? (
                <>
                  <div className="relative h-20 w-full overflow-hidden bg-ink">
                    <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
                      <video
                        src="/droids/build-station.mp4"
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="h-full object-cover"
                        style={{ width: "100%", minWidth: "160px" }}
                      />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-ink/70 px-2 py-1">
                      <p className="truncate font-medium text-paper">{b.name}</p>
                      <p className="truncate text-mute"><VariantTag v={b.variant} /> · {formatTime(b.left)} · {Math.round(pct)}%</p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="py-3 text-center text-faint">Station {i + 1}<br />idle</p>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <p className="mb-1 text-xs text-mute">Storage · {game.storage.length}</p>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {game.storage.length === 0 && <p className="text-xs text-faint">No droids waiting</p>}
          {game.storage.map((item) => (
            <div key={item.id} className="mb-1 flex items-center gap-2 rounded-sm bg-raised px-2 py-2 text-sm">
              <img src={droidPhoto(item.name, item.type)} alt="" className="h-10 w-10 shrink-0 rounded-sm object-contain bg-ink" />
              <span className="min-w-0 flex-1 truncate">{item.name ?? item.type}<br /><span className="text-xs text-mute"><VariantTag v={item.variant} /></span></span>
              <button className="shrink-0 rounded-sm bg-steel px-3 py-2 text-sm font-medium text-ink" onClick={() => commit(startBuild(getGame(), item.id, 0))}>Build</button>
              {!item.iconic && <button className="shrink-0 rounded-sm bg-rust px-3 py-2 text-sm font-medium text-paper" onClick={() => commit(scrapStorage(getGame(), item.id))}>Scrap</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MissionScene({ role, pct }: { role: string; pct: number }) {
  const fill = Math.max(0, Math.min(100, pct));
  if (role === "astro") {
    return (
      <div className="relative h-20 w-full overflow-hidden rounded-sm" style={{ background: "#070b16" }}>
        <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill}%`, background: "radial-gradient(circle at 20% 30%, #1e3a5f, #070b16 70%)", backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px), radial-gradient(circle at 20% 30%, #1e3a5f, #070b16 70%)", backgroundSize: "18px 18px, 100% 100%" }}>
          <div className="absolute text-2xl" style={{ left: `${Math.min(70, fill)}%`, top: 16, animation: "shipFly 2.4s ease-in-out infinite" }}>🚀</div>
          <div className="absolute right-4 top-2 text-lg opacity-80">🪐</div>
        </div>
        <div className="absolute bottom-1 right-2 text-[10px] text-paper">{Math.round(fill)}%</div>
      </div>
    );
  }
  if (role === "battle") {
    return (
      <div className="relative h-20 w-full overflow-hidden rounded-sm bg-[#1a1020]">
        <div className="absolute inset-y-0 left-0 flex items-center overflow-hidden px-3" style={{ width: `${fill}%`, background: "linear-gradient(90deg, #3b1020, #1a1020)" }}>
          <div className="text-2xl">🤖</div>
          <div className="mx-2 h-1 flex-1 origin-left rounded-full bg-red-400" style={{ transform: `scaleX(${fill / 100})`, animation: "laser 0.8s ease-in-out infinite" }} />
          <div className="flex gap-1 text-lg" style={{ animation: "botShake 0.4s ease-in-out infinite" }}>
            <span>👾</span><span>👾</span><span>👾</span>
          </div>
        </div>
        <div className="absolute bottom-1 right-2 text-[10px] text-paper">{Math.round(fill)}%</div>
      </div>
    );
  }
  return (
    <div className="relative h-20 w-full overflow-hidden rounded-sm bg-[#10160e]">
      <div className="absolute inset-y-0 left-0 flex items-end gap-3 overflow-hidden px-4 pb-2" style={{ width: `${fill}%`, background: "#1c2418" }}>
        <div className="text-2xl" style={{ transformOrigin: "70% 80%", animation: "hammer 0.7s ease-in-out infinite" }}>🔨</div>
        <div className="text-2xl">🤖</div>
        <div className="mb-1 rounded-sm bg-brass" style={{ width: 12, height: 8 + fill * 0.4 }} />
      </div>
      <div className="absolute bottom-1 right-2 text-[10px] text-paper">{Math.round(fill)}%</div>
    </div>
  );
}

function Droids({ game }: { game: GameState }) {
  const total = lineRates(game);
  return (
    <Card title="Droids">
      <p className="text-sm font-medium text-brass">Total +{total.toFixed(1)} credits/s</p>
      <div className="flex flex-wrap gap-1">
        {(["output", "name", "variant", "rarity"] as const).map((by) => (
          <button key={by} className="rounded-full bg-raised px-2 py-1 text-xs capitalize text-mute" onClick={() => commit(sortDroids(getGame(), by))}>
            sort {by}
          </button>
        ))}
      </div>
      {(game.minigames ?? []).map((m) => {
        const droid = game.droids.find((d) => m.assigned.includes(d.id));
        const pct = Math.max(0, 100 - (m.left / m.total) * 100);
        return (
          <div key={m.id} className="mb-2 overflow-hidden rounded-sm bg-raised p-3 text-sm">
            <MissionScene role={m.role} pct={pct} />
            <p className="mt-2">{m.title} · {droid?.name ?? m.role}</p>
            <p className="text-xs text-mute">{formatTime(m.left)} · pays {m.reward} · 2–5 chips</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink">
              <div className="h-full bg-steel" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
      <div>
        <p className="mb-1 text-xs text-mute">Send on mission</p>
        {(["battle", "astro", "building"] as const).map((role) => {
          const busy = (game.minigames ?? []).some((m) => m.role === role);
          const ready = game.droids.filter((d) => d.type === role && d.duty === "floor" && !d.iconic);
          return (
            <div key={role} className="mb-2">
              <p className="text-xs uppercase text-mute">{role} · {role === "battle" ? "Raid" : role === "astro" ? "Survey" : "Haul"}</p>
              {ready.slice(0, 3).map((d) => (
                <Button key={d.id} size="sm" disabled={busy} onClick={() => commit(startMiniGame(getGame(), role, d.id))}>
                  {d.name} · {d.variant}
                </Button>
              ))}
              {ready.length === 0 && <p className="text-xs text-faint">No free {role} droids</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-col gap-4">
        {[
          { title: "Battle", types: ["battle"] as TypeId[] },
          { title: "Astromech", types: ["astro"] as TypeId[] },
          { title: "Worker", types: ["building"] as TypeId[] },
        ].map((section) => {
          const list = game.droids.filter((d) => section.types.includes(d.type));
          return (
            <div key={section.title} className="rounded-sm bg-raised p-3">
              <p className="mb-2 text-xs uppercase tracking-wider text-mute">{section.title} · {list.length}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {list.map((d, idx) => {
                const baseOut = findByName(d.name)?.output ?? findDroidDef(d.type, 1)?.output ?? 2;
                const perSec = baseOut * variantMult(d.variant) * 0.18 * (d.boost === "double_credits" || d.boost === "credits" ? 2 : 1);
                return (
                <div key={d.id} className="flex flex-col gap-1 rounded-sm p-2 text-sm" style={{ background: `${RARITY_COLORS[d.rarity] ?? "#6b7280"}33`, boxShadow: VARIANT_GLOW[d.variant] }}>
                  <img src={droidPhoto(d.name, d.type)} alt="" className="mx-auto h-16 w-16 rounded-sm object-contain bg-ink" />
                  <span className="font-medium leading-tight">{d.name}</span>
                  <span className="text-xs capitalize text-mute">{d.rarity} · <VariantTag v={d.variant} /> {d.iconic && "★"}</span>
                  <span className="text-xs text-brass">+{perSec.toFixed(1)}/s · ×{variantMult(d.variant)}</span>
                  <div className="flex gap-1">
                    <button className="rounded-sm bg-raised px-2 py-1 text-xs" disabled={idx === 0} onClick={() => commit(moveDroid(getGame(), d.id, -1))}>up</button>
                    <button className="rounded-sm bg-raised px-2 py-1 text-xs" disabled={idx === list.length - 1} onClick={() => commit(moveDroid(getGame(), d.id, 1))}>down</button>
                  </div>
                  {!d.iconic && d.variant < 7 && (
                    <button
                      className="rounded-sm bg-violet px-2 py-1 text-xs font-medium text-ink disabled:opacity-40"
                      disabled={(game.chips ?? 0) < chipCost(d.variant, d.rarity)}
                      onClick={() => commit(upgradeDroid(getGame(), d.id))}
                    >
                      Upgrade · {chipCost(d.variant, d.rarity)} chips
                    </button>
                  )}
                  {!d.iconic && <button className="rounded-sm bg-rust px-2 py-1 text-xs font-medium text-paper" onClick={() => commit(sellDroid(getGame(), d.id))}>sell</button>}
                </div>
                );
              })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

let shopScroll = 144;
let shopLast = 0;
let lastFirstId = "";
let beltHeight = 480;

function Shop({ game }: { game: GameState }) {
  const ITEM_H = 72;
  const beltRef = useRef<HTMLDivElement>(null);
  const [beltH, setBeltH] = useState(480);
  const [, bump] = useState(0);
  useEffect(() => {
    const el = beltRef.current;
    if (!el) return;
    const measure = () => {
      beltHeight = el.clientHeight || 480;
      setBeltH(beltHeight);
      const keep = Math.max(4, Math.ceil(beltHeight / 72));
      const g = getGame();
      if (g && g.shop.offers.length > keep) commit(rotateShop(g, keep));
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    let raf = 0;
    shopLast = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - shopLast) / 1000);
      shopLast = now;
      shopScroll += dt * 40;
      if (shopScroll >= 72) {
        shopScroll -= 72;
        const keep = Math.max(4, Math.ceil(beltHeight / 72));
        commit(rotateShop(getGame(), keep));
      }
      bump((n) => n + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const offers = game.shop.offers;
  const y = shopScroll;

  const iconic = game.shop.iconic;
  const iconicLeft = iconic && game.shop.iconicUntil ? Math.max(0, (game.shop.iconicUntil - Date.now()) / 1000) : 0;
  const iconicName = iconic?.name || ICONIC_DROIDS.find((d) => d.boost === iconic?.boost)?.name || "Iconic";

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <h2 className="mb-2 shrink-0 text-base font-semibold text-brass">Shop</h2>
      {iconic && (
        <div className="mb-3 flex items-center gap-3 rounded-sm bg-raised p-3 text-sm" style={{ borderLeft: "4px solid #e2a14a" }}>
          <img src={droidPhoto(iconicName, iconic.type)} alt="" className="h-12 w-12 rounded-sm object-cover" />
          <div className="flex-1">
            <div className="font-medium">{iconicName} ★</div>
            <div className="text-xs text-mute">{iconic.boost} · {formatTime(iconicLeft)} left · one time</div>
          </div>
          <Button size="sm" disabled={game.shards < iconic.price} onClick={() => commit(buyOffer(getGame(), iconic.id))}>
            {iconic.price} shards
          </Button>
        </div>
      )}
      <p className="text-xs text-mute">Conveyor keeps moving · buy before it scrolls off</p>
      <div ref={beltRef} className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-line/70 bg-panel/80">
        {offers.map((offer, i) => {
          const top = i * ITEM_H - y;
          if (top < 0 || top > beltH) return null;
          const isRebirth = (game.rebirthNeed ?? []).some((n) => n.name === offer.name && offer.variant >= n.variant);
          const baseOut = findByName(offer.name)?.output ?? 2;
          const perSec = baseOut * variantMult(offer.variant) * 0.18;
          return (
            <button
              key={offer.id}
              type="button"
              disabled={game.credits < offer.price}
              onClick={() => commit(buyOffer(getGame(), offer.id))}
              className={`absolute left-0 right-0 mx-1 flex items-center gap-3 rounded-sm p-2 text-left text-xs disabled:opacity-50 ${isRebirth ? "ring-2 ring-brass" : ""}`}
              style={{
                top,
                height: ITEM_H - 6,
                background: `${RARITY_COLORS[offer.rarity] ?? "#6b7280"}33`,
                border: `3px solid ${VARIANT_COLORS[offer.variant] ?? "#6b7280"}`,
                boxShadow: `0 0 0 1px #000, ${VARIANT_GLOW[offer.variant]}`,
              }}
            >
              <img src={droidPhoto(offer.name, offer.type)} alt="" className="h-10 w-10 shrink-0 rounded-sm object-cover" />
              <div className="flex-1 min-w-0">
                <div className="truncate">{offer.name}</div>
                <div><VariantTag v={offer.variant} /> · {offer.rarity}</div>
                <div className="text-brass">+{perSec.toFixed(1)}/s</div>
              </div>
              <span className="rounded-sm bg-steel px-3 py-2 text-sm font-medium text-ink">{offer.price}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ShardShop({ game }: { game: GameState }) {
  const slotCost = 12 + (game.upgrades.slots ?? 1) * 12;
  const fusionSlots = game.upgrades.fusionSlots ?? 1;
  const fusionCost = fusionSlots === 1 ? 300 : 500;
  const critCost = Math.floor(25 * Math.pow(1.45, game.critLevel ?? 0));
  const critMultCost = Math.floor(45 * Math.pow(1.65, game.critMultLevel ?? 0));
  const moneyCost = Math.floor(50 * Math.pow(1.25, game.upgrades.money));
  const shopCost = Math.floor(75 * Math.pow(1.55, game.upgrades.shop));
  const tapCost = Math.floor(80 * Math.pow(1.55, game.tapLevel));
  return (
    <Card title="Shard Shop">
      <p className="text-sm text-mute">{game.shards} shards</p>
      <div className="flex flex-col gap-2">
        <Button disabled={game.shards < 15} onClick={() => commit(buyShardPack(getGame(), "credits_s"))}>
          Credit pack · 500+ · 15 shards
        </Button>
        <Button disabled={game.shards < 50} onClick={() => commit(buyShardPack(getGame(), "credits_m"))}>
          Credit pack · 2500+ · 50 shards
        </Button>
        <Button disabled={game.shards < 300} onClick={() => commit(buyShardPack(getGame(), "credits_l"))}>
          Credit pack · 12000+ · 300 shards
        </Button>
        <Button disabled={game.shards < 800 || (game.builds.length + game.fusionBuilds.length) === 0} onClick={() => commit(buyShardPack(getGame(), "instant"))}>
          Finish all builds · 800 shards
        </Button>
        {fusionSlots < 3 && (
          <Button disabled={game.shards < fusionCost} onClick={() => commit(buyFusionSlots(getGame()))}>
            + Fusion chamber · {fusionCost} shards
          </Button>
        )}
        <Button disabled={game.credits < tapCost} onClick={() => commit(buyTapLevel(getGame()))}>
          Tap level {game.tapLevel} · {tapCost} credits
        </Button>
        <Button disabled={game.shards < critCost || (game.critLevel ?? 0) >= 20} onClick={() => commit(buyCritLevel(getGame()))}>
          Crit chance lv{game.critLevel ?? 0}/20 · {Math.min(100, (game.critLevel ?? 0) * 5)}% · {critCost} shards
        </Button>
        <Button disabled={game.shards < critMultCost || (game.critMultLevel ?? 0) >= 10} onClick={() => commit(buyCritMultLevel(getGame()))}>
          Crit multiplier ×{(1 + (game.critMultLevel ?? 0) * 0.4).toFixed(1)} · {critMultCost} shards
        </Button>
        <Button disabled={game.shards < moneyCost} onClick={() => commit(buyUpgrade(getGame(), "money"))}>
          Money boost lv{game.upgrades.money} · {moneyCost} shards
        </Button>
        <Button disabled={game.shards < shopCost || game.upgrades.shop >= 5} onClick={() => commit(buyUpgrade(getGame(), "shop"))}>
          Shop boost lv{game.upgrades.shop}/5 · better rarities · {shopCost} shards
        </Button>
        <Button disabled={game.rebirthAlerts || game.shards < 125} onClick={() => commit(buyRebirthAlerts(getGame()))}>
          {game.rebirthAlerts ? "Rebirth alerts owned" : "Rebirth shop alerts · 125 shards"}
        </Button>
        <Button disabled={game.multiTap || game.shards < 100} onClick={() => commit(buyMultiTap(getGame()))}>
          {game.multiTap ? "Multi-finger tap owned" : "Multi-finger tap · 100 shards"}
        </Button>
        {(() => {
          const now = Date.now();
          const active = (game.autoTapUntil ?? 0) > now;
          const wait = Math.max(0, Math.ceil(((game.autoTapReady ?? 0) - now) / 1000));
          const label = active
            ? `Auto tap running · ${Math.ceil(((game.autoTapUntil ?? 0) - now) / 1000)}s`
            : wait > 0
              ? `Auto tap ready in ${formatTime(wait)}`
              : "Auto tap · 5 min · 60 shards";
          return (
            <Button disabled={active || wait > 0 || game.shards < 60} onClick={() => commit(buyAutoTap(getGame()))}>
              {label}
            </Button>
          );
        })()}
      </div>
      <div className="mt-4 rounded-sm bg-raised p-3">
        <p className="mb-1 text-xs uppercase tracking-wider text-mute">Fusion recipes</p>
        <p className="mb-2 text-xs text-mute">Buy in order. The recipe stays hidden until you own it. Check Index to read it.</p>
        {(() => {
          const offer = nextRecipeOffer(game);
          if (!offer) return <p className="text-sm text-brass">All recipes unlocked</p>;
          return (
            <Button disabled={game.shards < offer.cost} onClick={() => commit(buyRecipe(getGame()))}>
              Unlock next {offer.rarity} recipe · {offer.cost} shards
            </Button>
          );
        })()}
        <p className="mt-2 text-xs text-mute">{(game.unlockedRecipes ?? []).length} owned</p>
      </div>
    </Card>
  );
}

function Fuse({ game }: { game: GameState }) {
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const selected = slots.map((id) => game.droids.find((d) => d.id === id)).filter(Boolean);
  const names = selected.map((d) => d!.name);
  const recipe = names.length === 3 ? findRecipe(names) : null;
  const rarityOf = (d: { rarity?: string; name: string }) => d.rarity || findByName(d.name)?.rarity || "common";
  const sameNameVariant = selected.length === 3
    && new Set(names).size === 1
    && new Set(selected.map((d) => d!.variant)).size === 1
    && selected[0]!.variant < 7;
  const sameRarity = selected.length === 3 && new Set(selected.map((d) => rarityOf(d!))).size === 1;
  const nextR = sameRarity && !recipe && !sameNameVariant ? nextRarity(rarityOf(selected[0]!) as Rarity) : null;
  const canFuse = (recipe || sameNameVariant || nextR) && game.fusionBuilds.length < (game.upgrades.fusionSlots ?? 1);
  const cost = selected.reduce((sum, d) => sum + (findDroidDef(d!.type, d!.variant)?.price ?? 0), 0);

  const select = (id: string) => {
    const idx = slots.indexOf(null);
    if (idx === -1 || slots.includes(id)) return;
    const next = [...slots];
    next[idx] = id;
    setSlots(next);
  };
  const clear = (i: number) => {
    const next = [...slots];
    next[i] = null;
    setSlots(next);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2 overflow-hidden">
      <h2 className="shrink-0 text-base font-semibold text-brass">Fuse</h2>
      <p className="shrink-0 text-xs text-mute">Recipe works even if not bought. Same variant keeps that variant.</p>
      <div className="flex shrink-0 gap-2">
        {slots.map((id, i) => {
          const d = game.droids.find((x) => x.id === id);
          return (
            <div key={i} className="flex-1 rounded-sm border border-dashed border-line bg-raised p-2 text-center text-xs" onClick={() => clear(i)}>
              {d ? <>{d.name}<br /><span className="text-mute">{d.rarity}</span></> : `Slot ${i + 1}`}
            </div>
          );
        })}
      </div>
      {recipe && <p className="shrink-0 text-sm text-brass">Recipe → {recipe}</p>}
      {sameNameVariant && !recipe && <p className="shrink-0 text-sm text-steel">Variant upgrade → {selected[0]?.name}</p>}
      {nextR && <p className="shrink-0 text-sm text-steel">Rarity upgrade → random {nextR}</p>}
      {!canFuse && selected.length === 3 && <p className="shrink-0 text-xs text-rust">These 3 cannot fuse. Need a recipe, same name+variant, or same rarity.</p>}
      {canFuse && game.credits < cost && <p className="shrink-0 text-xs text-rust">Need {cost} credits.</p>}
      <Button variant="primary" disabled={!canFuse || game.credits < cost} onClick={() => {
        const ids = slots.filter(Boolean) as string[];
        if (ids.length !== 3) return;
        const before = getGame().fusionBuilds.length;
        commit(fuseDroids(getGame(), ids as [string, string, string]));
        if (getGame().fusionBuilds.length > before) setSlots([null, null, null]);
      }}>
        Fuse · {cost} credits
      </Button>
      <div className="shrink-0">
        <p className="mb-1 text-xs text-mute">Chambers {game.fusionBuilds.length}/{game.upgrades.fusionSlots ?? 1}</p>
        {game.fusionBuilds.map((b, i) => {
          const pct = Math.max(0, 100 - (b.left / b.total) * 100);
          return (
            <div key={i} className="mb-1 overflow-hidden rounded-sm bg-raised text-xs">
              <BuildScene pct={pct} name={b.name} />
              <p className="px-2 py-1 text-mute"><VariantTag v={b.variant} /> · {formatTime(b.left)}</p>
            </div>
          );
        })}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto pb-2 sm:grid-cols-3">
        {game.droids.filter((d) => !d.iconic).map((d) => {
          const picked = slots.includes(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => select(d.id)}
              className="flex flex-col gap-1 rounded-sm p-2 text-left text-sm"
              style={{
                background: `${RARITY_COLORS[d.rarity] ?? "#6b7280"}33`,
                boxShadow: picked ? "0 0 0 2px #e2a14a" : VARIANT_GLOW[d.variant],
              }}
            >
              <img src={droidPhoto(d.name, d.type)} alt="" className="mx-auto h-16 w-16 rounded-sm object-contain bg-ink" />
              <span className="font-medium leading-tight">{d.name}</span>
              <span className="text-xs capitalize text-mute">{d.rarity} · <VariantTag v={d.variant} /></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Index({ game }: { game: GameState }) {
  const regular = [...ALL_DROIDS, ...FUSION_ONLY];
  const grouped = regular.reduce((acc, d) => {
    const key = d.type;
    if (!acc[key]) acc[key] = [];
    acc[key].push(d);
    return acc;
  }, {} as Record<string, typeof regular>);
  const req = reforgeRequirements(game);
  return (
    <div className="flex flex-col gap-4">
      <Card title="Rebirth">
        <p className="text-sm text-mute">Rebirth {game.rebirth} · archive {game.archive}</p>
        <div className="flex flex-col gap-1">
          {req.need.map((n, i) => {
            const owned = game.droids.some((d) => d.name === n.name && d.variant >= n.variant);
            return (
              <p key={i} className={`text-sm ${owned ? "font-medium text-emerald-400" : "text-paper"}`}>
                {owned ? "✓" : "○"} {n.name} {VARIANT_LABELS[n.variant] ?? "Default"}+
              </p>
            );
          })}
        </div>
        <p className="text-sm text-mute">Have {req.have.length}/{req.need.length} · {Math.floor(game.credits)}/{req.creditNeed} credits</p>
        <Button variant="danger" disabled={!req.met} onClick={() => commit(reforge(getGame()))}>Rebirth</Button>
        <div className="mt-3 rounded-sm bg-raised p-3 text-sm">
          <p>Super Rebirth</p>
          <p className="text-xs text-mute">
            Requires rebirth ≥ 10 and 500,000 credits. Shards scale with rebirth level and archive ({game.archive}).
          </p>
          <Button variant="danger" disabled={game.rebirth < 10 || game.credits < 500000} onClick={() => commit(superRebirth(getGame()))}>
            Super Rebirth
          </Button>
        </div>
        <Button size="sm" disabled={game.daily.done && game.daily.day === new Date().toISOString().slice(0, 10)} onClick={() => commit(claimDaily(getGame()))}>
          Daily · +{2 + Math.floor(game.daily.streak * 0.8)} shards
        </Button>
        <Button size="sm" variant="danger" onClick={() => { if (confirm("Reset all progress?")) hardReset(); }}>Reset Save</Button>
      </Card>
      <Card title="Fusion Recipes">
        {(game.unlockedRecipes ?? []).length === 0 && <p className="text-sm text-mute">No recipes yet. Buy them in the Shard Shop.</p>}
        {(game.unlockedRecipes ?? []).map((name) => {
          const rec = FUSION_RECIPES.find((r) => r.result === name);
          const def = FUSION_ONLY.find((d) => d.name === name);
          if (!rec) return null;
          return (
            <div key={name} className="rounded-sm bg-raised p-3 text-sm">
              <p className="font-medium">{rec.inputs.join(" + ")}</p>
              <p className="text-brass">→ {name}</p>
              <p className="text-xs capitalize text-mute">{def?.rarity ?? ""}</p>
            </div>
          );
        })}
      </Card>
      <Card title="Iconics">
        {ICONIC_DROIDS.map((d) => {
          const owned = game.droids.some((x) => x.name === d.name && x.iconic) || (game.seen[`${d.type}:${d.name}`] ?? []).length > 0;
          return (
            <div key={d.name} className="flex justify-between py-1 text-sm">
              <span>{d.name} ★</span>
              <span className="text-xs text-mute">{owned ? d.boost : "—"}</span>
            </div>
          );
        })}
      </Card>
      <Card title="Droid Index">
        {Object.entries(grouped).map(([type, list]) => (
          <div key={type}>
            <p className="mb-1 text-xs uppercase text-mute">{TYPES[type as TypeId].name}</p>
            {list.map((d) => {
              const key = `${d.type}:${d.name}`;
              const seen = game.seen[key] ?? [];
              return (
                <div key={d.name} className="py-1 text-sm">
                  <div className="flex justify-between">
                    <span>{d.name}</span>
                    <span className="text-xs text-mute">{seen.length}/7</span>
                  </div>
                  <div className="mt-1 flex gap-1">
                    {[1, 2, 3, 4, 5, 6, 7].map((v) => {
                      const owned = seen.includes(v as 1 | 2 | 3 | 4 | 5 | 6 | 7);
                      return (
                        <span
                          key={v}
                          title={VARIANT_LABELS[v]}
                          className="rounded-sm px-1 text-[10px]"
                          style={{
                            background: owned ? VARIANT_COLORS[v] : "rgba(255,255,255,0.06)",
                            color: owned ? "#111" : "#666",
                          }}
                        >
                          {VARIANT_LABELS[v]?.slice(0, 3) ?? v}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </Card>
    </div>
  );
}
