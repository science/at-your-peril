/**
 * "What would you advise?" with an aim in hand, or aground (T91, from T90's fault 2): the master names the next step,
 * when the officers' findings have nothing to offer and he is not getting her under way.
 * - Aground: "She's fast on the sand, sir: we'll lay out the kedge and heave her off on the flood, at about two."
 * - The raid, nothing sent yet: by day, "Stand off out of their reach and wait for dark, sir."
 * - The anchorage, not yet brought up, by its written orders (T93): "Bring her to in about nine fathoms on the sand, sir:
 *   the anchorage bears south, about a mile." Without them, the nearest ground of five or six fathoms by the chart.
 */
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { rocky, bottomAt, chartedDepth } from "../coast/coast.ts";
import { tackleOf } from "../orders/anchors.ts";
import { FATHOM } from "../orders/lead.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { floatsAt, groundWords } from "../orders/master-asks.ts";
import { nextDark } from "../orders/raid-council.ts";
import { ours, type World } from "../orders/world.ts";

/** The ground he looks for to anchor in: this depth below datum (fathoms), not rock, within this reach (m), at this step. */
const BERTH_FM = { from: 5, to: 6 }, BERTH_REACH = 4000, BERTH_STEP = 100;

/** Aground: how he means to get her off. Null afloat. */
function groundAdvice(world: World): string | null {
  const v = ours(world), a = v.ship.aground;
  if (!a) return null;
  const on = `She's fast on the ${groundWords(a.bottom)}, sir`;
  const t = floatsAt(world, v);
  if (t === null) return `${on}, and the flood won't lift her: we must lighten her and lay out the kedge.`;
  const laid = tackleOf(v).some((x) => x.where === "down" || x.where === "laying-out");
  return `${on}: ${laid ? "with the kedge laid out, we'll" : "we'll lay out the kedge and"} heave her off on the flood, at about ${aboutTimeWords(t)}.`;
}

/** The nearest anchoring ground of five or six fathoms, not rock, within reach: its bottom, or null. */
function berthBottom(world: World): string | null {
  if (!world.coast) return null;
  const me = ours(world).ship;
  let best: { d: number; bottom: string } | null = null;
  for (let dx = -BERTH_REACH; dx <= BERTH_REACH; dx += BERTH_STEP) {
    for (let dy = -BERTH_REACH; dy <= BERTH_REACH; dy += BERTH_STEP) {
      const d = Math.hypot(dx, dy);
      if (d > BERTH_REACH || (best && d >= best.d)) continue;
      const pt = { x: me.x + dx, y: me.y + dy }, fm = chartedDepth(world, pt) / FATHOM;
      if (fm < BERTH_FM.from || fm > BERTH_FM.to) continue;
      const b = bottomAt(world, pt);
      if (rocky(b)) continue;
      best = { d, bottom: groundWords(b) };
    }
  }
  return best?.bottom ?? null;
}

/** With the level's aim in hand: the raid not yet sent, or the anchorage not yet reached. Null with none. */
function aimAdvice(world: World): string | null {
  const v = ours(world);
  const raid = world.raidLevel;
  if (raid && !raid.ended && !world.council && !world.raid) {
    if (world.raidDue) return `Stand off out of their reach until the party goes, sir: about ${aboutTimeWords(world.raidDue.at)}.`;
    return nextDark(world) === world.t ? "It's dark enough now, sir: we can send the party in." : "Stand off out of their reach and wait for dark, sir.";
  }
  if (world.aims?.some((a) => /\ban anchor\b/i.test(a)) && !v.crew.moored) {
    const place = world.levelOrders?.id === "anchorage" ? world.levelOrders.places?.[0] : undefined;
    if (place && world.coast) return `Bring her to in about nine fathoms on the ${groundWords(bottomAt(world, place))}, sir: the anchorage bears ${bearingWords(world, reckonedOf(world), place)}.`;
    const bottom = berthBottom(world);
    if (bottom) return `Bring her to in five or six fathoms on the ${bottom}, sir.`;
  }
  return null;
}

/** What the master advises with an aim in hand or aground, or null for the advice as before. */
export function nextStepAdvice(world: World): string | null {
  return groundAdvice(world) ?? aimAdvice(world);
}
