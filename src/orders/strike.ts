/**
 * Real damage, step 6 (real-damage.md, "Striking by decision"): with no umpire, nobody is ruled beaten.
 * Each captain but ours decides to strike from what he has been told of his own harm (the findings told
 * aboard her, damage.ts, with their delays), moved by his resolve: his temperament, and his consort struck.
 * The umpires' thresholds are the starting points. A disabled vessel strikes whatever her captain's
 * resolve: the water in her past disabled, or unmanageable (no wheel and two
 * masts' braces cut, which nobody aboard can fail to know).
 *
 * With nerve on (--nerve; the-ships-company-plan.md, K4) he reads his people's nerve as well as his tallies: the men gone
 * below with their groups (nerve.ts), but for each group's core who fight on, are lost to him as surely as men struck
 * down. They count with the men he has been told are down, and if they tip him past his resolve he strikes for his
 * people's nerve ("when most groups have broken, the people look aft for the colours to come down"). His temperament
 * moves how many: an eager captain holds on with more of them below.
 */
import { BEATEN_GUNS, BEATEN_MEN, BRACED, type Rulings } from "./rulings.ts";
import { DISABLED_FEET, wellFeet } from "./water.ts";
import { CORE } from "../crew/company.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { ours, type Vessel, type World } from "./world.ts";
import type { GunSide } from "../ship/guns.ts";

/**
 * She has struck to us, or been taken: a convoy vessel's state says so (ticket T54). A vessel that has struck stays
 * struck: she does not clear for action, run out or fire, whatever she comes to believe of us.
 */
export function hasStruck(world: World, v: Vessel): boolean {
  const state = world.convoy?.vessels.find((x) => x.id === v.id)?.state;
  return state === "struck" || state === "taken";
}

/**
 * Her part in the fight is over: she has struck or been taken, is ruled beaten, or was won on her own deck. Her guns are silent from then, whoever commands
 * her. Her captain stands down of himself when he strikes; but he is taken from his guns when the ships are made fast (laying-on.ts), and is not
 * given back. So the prize of level 3 went on firing into us for two hours, by his last order to her guns, with our own people aboard her (played from the page, 2027-01-01).
 */
export function doneFighting(world: World, v: Vessel): boolean {
  const b = world.handToHand;
  return hasStruck(world, v) || !!v.rulings?.beaten || (b?.enemy === v.id && (b.ended?.how === "carried" || b.ended?.how === "struck"));
}

/** His resolve by temperament: the umpires' thresholds are multiplied by it (ESTIMATES). */
export const RESOLVE = { eager: 1.25, careful: 0.9 } as const;
/** His consort has struck: his resolve is this much less (ESTIMATE). */
export const ALONE = 0.85;
/** No captain fights on past this share of his men down, nor every gun of a side gone. */
export const MOST_MEN = 0.6;

/** Most of her people at quarters gone below (`brokenShare`, nerve.ts): her deck emptying, as our officers see it (seen.ts). */
export const MOST_BROKEN = 0.5;

/** Her men gone below with their groups (breaking or broken), but for each group's core (K4); none with nerve off. */
export function menBelow(world: World, v: Vessel): number {
  if (!world.nerve || !v.nerve) return 0;
  const bill = billFor(v.cls);
  let n = 0;
  for (const [id, g] of Object.entries(v.nerve.groups)) {
    if (g.state === "breaking" || g.state === "broken") n += (bill.groups.find((x) => x.id === id)?.men ?? 0) * (1 - CORE);
  }
  return n;
}

/** His resolve: his temperament's, less if a consort of his has struck. */
export function resolveOf(world: World, v: Vessel): number {
  const temper = v.officer?.kind === "captain" ? RESOLVE[v.officer.temperament] : 1;
  const nation = v.colours ?? null;
  const consortStruck = world.ships.some((o) => o !== v && o !== world.ships[0] && !o.cls.boat && !!o.rulings?.beaten && (o.colours ?? null) === nation
    && (o.cls.armament?.length ?? 0) > 0);
  return temper * (consortStruck ? ALONE : 1);
}

/** What he has been told of his own harm: men down, and the guns dismounted. */
export function toldOf(r: Rulings): { men: number; gunIds: string[] } {
  const items = (r.told ?? []).flatMap((x) => x.items);
  const gunIds = items.filter((f) => f.what === "gun" && f.gun).map((f) => f.gun!);
  return { men: items.filter((f) => f.what === "men").reduce((n, f) => n + (f.men ?? 0), 0), gunIds };
}

/** Whether, and why, he strikes now: by what he knows and his resolve. Null to fight on. */
export function strikesWhy(world: World, v: Vessel): NonNullable<Rulings["beaten"]>["why"] | null {
  const r = v.rulings;
  if (!r) return null;
  // It is being fought out on deck: whether she strikes is settled there (deck-fight.ts), and no man hauls her colours down here while they go on with it (T315).
  const b = world.handToHand;
  if (b && b.enemy === v.id && b.guns === undefined && !b.ended) return null;
  // Our own boats: striking is the captain's, not a boat officer's (the raid's cutter swamped coming home, BA9h).
  if (v.cls.boat && ours(world).boats.boats[v.id]) return null;
  // A merchant's master decides for himself, by the shot about him (the-merchant-masters.md).
  if (world.convoy?.vessels.some((x) => x.id === v.id && x.role === "merchant")) return null;
  // Running for the beach under her own battery, or on it with her people gone out of her: there is nobody to strike (sortie.ts).
  if (world.sortie?.ships.some((x) => x.id === v.id && (x.ashore !== undefined || x.beaching !== undefined))) return null;
  // Disabled: he knows it, and strikes whatever his resolve.
  if (v.ship.water && wellFeet(v) >= DISABLED_FEET) return "water";
  if (r.wheel && new Set(r.cut.map((c) => c.group).filter((g) => BRACED.has(g))).size >= 2) return "unmanageable";
  const resolve = resolveOf(world, v), told = toldOf(r);
  const most = Math.min(MOST_MEN, BEATEN_MEN * resolve) * v.cls.complement;
  if (told.men <= (r.borne ?? -1)) return gunsGone(v, told.gunIds, resolve);
  if (told.men >= most) return "men";
  // His people gone below (K4): only with nerve on, and only if she has nerve at quarters.
  if (told.men + menBelow(world, v) >= most) return "nerve";
  return gunsGone(v, told.gunIds, resolve);
}

/** Whether he strikes for the guns of one side dismounted. */
function gunsGone(v: Vessel, gunIds: readonly string[], resolve: number): "guns" | null {
  const arm = v.cls.armament ?? [], perSide = arm.filter((g) => g.side === "starboard").length;
  if (perSide) {
    const bySide = (side: GunSide) => gunIds.filter((id) => arm.find((g) => g.id === id)?.side === side).length;
    if (Math.max(bySide("starboard"), bySide("larboard")) >= Math.min(perSide, BEATEN_GUNS * resolve * perSide)) return "guns";
  }
  return null;
}
