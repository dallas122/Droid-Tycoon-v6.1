# Droid Tycoon redesign — implementation notes

## What landed in /workspace/artifacts/

- **types.ts** — version 2, 3 pure types + 3 hybrids (striker/breacher/assembler), Droid has type/variant/rarity, Shop type, Tab includes "shop" | "fuse", queue removed.
- **catalog.ts** — TYPES base stats, VARIANT_CURVE, full 21 pure droids (names/prices/outputs from your sheet) + 21 hybrid variants, SHOP_ODDS / refresh / reroll constants, helpers.
- **sim.ts** — shop refresh/buy/reroll, fuseDroids (same-type → next variant; mixed → hybrid next variant), output uses variant multipliers, createGame starts with one random Common pure droid + fresh shop, capacity still uses berths, promote kept, many old functions stubbed so the existing GameApp still type-checks.

## Hybrid fusion rule

- Same type + same variant → next variant of that type.
- Different types + same variant → hybrid type (battle+astro=striker, battle+building=breacher, astro+building=assembler) at the next variant.
- Variant 7 cannot fuse.
- Hybrids use the same curve multipliers on an averaged base price/output.

## Still needs work (UI + full sim port)

1. **GameApp.tsx**
   - Add Shop screen (list offers, buy, show next refresh timer, reroll button).
   - Add Fuse screen (select two droids of same variant, show result preview, fuse button).
   - Add both to MORE / ALL nav.
   - Replace the old build panel on Yard with a “go to shop” prompt or capacity meter.
   - Show type / variant / rarity on droid cards and the droid sheet.
   - Update lessons.ts text that talks about building.

2. **store.ts**
   - Bump sanitize to accept version 2, map old chassis → nothing (or reject and force new game), load shop fields, drop queue.
   - Call stepShop inside the live step.

3. **Jobs / auto-assign**
   - Change prefer from ChassisId[] to TypeId[] and update makeJob + assign logic (currently stubbed).

4. **Old research unlocks**
   - The RESEARCH table still mentions old chassis. Either keep the research for modules/policies only, or prune the chassis-specific ones.

## Suggested next step

Drop the three files into `src/game/`, then we can wire the Shop and Fuse screens in GameApp and finish the job/event loop. Want me to start on the GameApp Shop/Fuse UI next?
