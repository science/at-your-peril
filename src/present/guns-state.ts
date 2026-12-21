/**
 * "Which guns are loaded?" (the user's UAT, 2026-12-10): the first lieutenant's answer. What each
 * side's guns hold, the side asked of first; the powder the gunner has left to serve, when an
 * allowance was issued; and at the mark, the shot fired at it of those the orders allow.
 */
import { norm180 } from "../core/angles.ts";
import type { GunSide } from "../ship/guns.ts";
import { shotAllowed, targetName } from "../orders/firing.ts";
import { crewlessGuns, gunsOf } from "../orders/guns.ts";
import { atQuarters } from "../orders/quarters.ts";
import { ours, type World } from "../orders/world.ts";
import { countWords } from "./view.ts";
import { layingWords } from "./aim-words.ts";
import { gunOrdersWords } from "./gun-answers.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The side meant: starboard or larboard as said, or the lee or weather side by the wind as it blows now. */
function sideMeant(world: World, side: GunSide | "lee" | "weather"): GunSide {
  if (side === "starboard" || side === "larboard") return side;
  const windOnStarboard = norm180(world.wind.meanDir + world.wind.veer - ours(world).ship.heading) > 0;
  return (side === "weather") === windOnStarboard ? "starboard" : "larboard";
}

/**
 * "How are the guns manned?" (T147): the first lieutenant on their crews, before what they hold. One crew works a pair of
 * guns, larboard and starboard, so it is pairs that are left without a crew.
 */
export function gunCrewsWords(world: World): string {
  const v = ours(world);
  if (!atQuarters(world, v)) return "We're not at quarters, sir: the guns' crews are at their watch stations.";
  const pairs = Math.max(crewlessGuns(v, "starboard"), crewlessGuns(v, "larboard"));
  if (pairs === 0) return "Every pair of guns has its crew, sir.";
  const n = countWords(pairs);
  return pairs === 1 ? "One pair of guns is without a crew, sir." : `${n.charAt(0).toUpperCase()}${n.slice(1)} pairs of guns are without crews, sir.`;
}

export function gunsInHand(world: World, asked?: GunSide | "lee" | "weather"): string {
  const v = ours(world), st = gunsOf(v);
  const first = asked ? sideMeant(world, asked) : "starboard";
  const order: GunSide[] = [first, first === "starboard" ? "larboard" : "starboard"];
  const counts = order.map((side) => {
    const guns = (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]?.dismounted);
    return { side, of: guns.length, loaded: guns.filter((g) => { const s = st.state[g.id]; return !!(s?.loaded || s?.busy?.load); }).length };
  });
  /** One side: in full for the first, briefly for the second ("all twenty-two starboard guns have"). */
  const said = (c: (typeof counts)[number], full: boolean) => {
    const rest = full ? (c.loaded === 1 ? " a round in it" : " a round in them") : "";
    if (c.of === 0) return `there are no ${c.side} guns`;
    if (c.loaded === 0) return `none of the ${c.side} guns has${full ? " a round in it" : ""}`;
    if (c.loaded === c.of) return `all ${countWords(c.of)} ${c.side} guns have${rest}`;
    return `${countWords(c.loaded)} of the ${countWords(c.of)} ${c.side} guns ${c.loaded === 1 ? "has" : "have"}${rest}`;
  };
  const parts = [`${cap(said(counts[0]!, true))}, sir; ${said(counts[1]!, false)}.`];
  // Each side's shot and aim (the user's UAT, 2026-12-18: "what are we aiming at?").
  const laid = layingWords(world, first, v);
  if (laid) parts.push(laid);
  // On what, and the standing orders (T96 item 4).
  const orders = gunOrdersWords(world, v);
  if (orders) parts.push(orders);

  const p = st.powder, more: string[] = [];
  if (p) more.push(p.left > 0 ? `the gunner has ${countWords(p.left)} rounds${p.blank ? " of blank" : ""} ${p.magazine ? "in the magazine" : "of the allowance left to serve"}` : "the gunner has no more powder to serve");
  const ex = world.exercise, allowed = shotAllowed(v);
  if (ex?.kind === "mark" && ex.progress.started && !ex.progress.finished && allowed) {
    const mark = world.objects.find((o) => o.id === ex.mark.target);
    more.push(`we have fired ${countWords(ex.progress.fired)} of the ${countWords(allowed)} shot allowed at ${targetName(mark?.name ?? "the mark")}`);
  }
  if (more.length) parts.push(`${cap(more.join(", and "))}.`);
  // Crews too few to work their guns, and none to make them up (T19).
  const silent = (v.cls.armament ?? []).filter((g) => st.silent?.includes(`${g.deck}-${g.number}`) && !st.state[g.id]?.dismounted).length;
  if (silent) parts.push(`${cap(countWords(silent))} of our guns can't be worked for want of men.`);
  return `First lieutenant: ${parts.join(" ")}`;
}
