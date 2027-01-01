/**
 * The officers see the captain's orders done (docs/design/orders-as-aims.md, A2 and A3; T247).
 *
 * How an aim in hand stands (kept.ts) is judged here from the world: is it done, is it moving, is it stuck? Stuck, the officer
 * goes on to his next means of himself, and says so in a line. For a boat that has not made out a signal of ours:
 *
 * - **a hail**, once she lies within a cable;
 * - **a lantern**, when it has grown too dark for flags;
 * - **a gun**, when the signal has flown a minute and a half unread and nothing is to be kept quiet (loudness.ts). A boat that
 *   hears it and can see the ship takes the recall by it; any other signal she cannot read brings her toward us till she can.
 *
 * Under a quiet order he does nothing loud, and the signal midshipman puts it to the captain (midshipman.ts, `signalChecks`). To
 * put the ship herself where the boat can read us would break the course the captain has set, and is asked too.
 *
 * Nothing here is drawn by lot, and nothing is done in a copy of the world sailed for par, or in a forecast.
 */
import { ropeOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { launchNow, layOut, letGoHere, tackleOf } from "./anchors.ts";
import { boatOfficerOf, carryOutSignal, goToTake, HAIL, obeyRecall, recallBoat, seesLantern, whereSeen } from "./boat-officer.ts";
import { boatName, boatVessel } from "./boats.ts";
import { noRoomToLieTo } from "./channel.ts";
import { clarity, lightNow, vesselTarget } from "./clarity.ts";
import { aimAbout, ANCHORS, dropAim, keepAim, type KeptAim } from "./kept.ts";
import { judge, judgedPick } from "./judged.ts";
import { quietly } from "./loudness.ts";
import { fireSignalGun } from "./signal-gun.ts";
import { GLASS, haulDown, hoistsOf, inSight, legible, type Hoist } from "./signals.ts";
import { moorAim } from "./moor.ts";
import { shiftAim } from "./shift-berth.ts";
import { weighAim } from "./turn-first.ts";
import { lightsShow } from "../weather/light.ts";
import { LINE, lineAim } from "./to-the-line.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** A signal of ours unread this long after it flew (s): the officer goes on to his next means, or says so. */
export const UNREAD = 90;
/** A boat within hail that has not made out our signal is hailed this long after it flew (s). */
const HAIL_AFTER = 20;
/** She is getting nearer when she has gained this on the nearest she had been (m); not for this long, she is stuck (s). */
const GAINED = 20;
export const NO_NEARER = 6 * 60;
/** A gun fired with a signal is heard this far over the sea (m). ESTIMATE: well inside the period's figures for a great gun. */
export const GUN_CARRIES = 5 * NAUTICAL_MILE;

/** A boat can see the ship herself, whatever she makes of her flags. */
export const boatSeesUs = (world: World, boat: Vessel): boolean => clarity(world, boat, "deck", vesselTarget(ours(world))) > 0;

/** The signal of ours to this boat that flies and has not been answered: the recall, or what she was told to do. */
export function unansweredTo(world: World, boat: string): Hoist | undefined {
  const o = boatOfficerOf(boatVessel(world, boat));
  return hoistsOf(ours(world)).find((h) => h.down === undefined && !o?.answered?.includes(h.serial)
    && ((h.kind === "recall" && (h.boat ?? boat) === boat && o?.answer === undefined) || (h.kind === "prize" && h.boat === boat)
      || (h.kind === "possess" && (h.boat ?? boat) === boat && o?.duty === "lying-by")));
}

/** Whether a gun fired with this signal would serve: none fired with it yet, one to fire, and she can see the ship and hear it. */
export function gunServes(world: World, boat: Vessel, h: Hoist): boolean {
  const me = ours(world), g = me.guns;
  if (h.gun !== undefined || !me.cls.armament?.length || g?.signalGun || (g?.powder && g.powder.left <= 0)) return false;
  return Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= GUN_CARRIES && (inSight(world, me, boat) || boatSeesUs(world, boat));
}

const aboutHoist = (boat: Vessel, h: Hoist): string => `${boat.id}#${h.serial}`;
/** He fires a gun with it of himself: a loud order, and a gun would serve; and no judge has had him ask first (A7). */
export const gunOfHimself = (world: World, boat: Vessel, h: Hoist): boolean => gunServes(world, boat, h) && !quietly(world, aimAbout(world, boat.id)) && judgedPick(world, "gun", aboutHoist(boat, h)) !== "ask";

/** She makes out our signal from where she lies, by flags or by the light shown with it. */
const canRead = (world: World, boat: Vessel, h: Hoist): boolean =>
  (h.kind === "recall" && seesLantern(world, boat, h)) || (inSight(world, ours(world), boat) && legible(world, ours(world), boat, GLASS).ok);

/** The next means to a boat that has not made out our signal, and what is said of it. */
function nextMeans(world: World, boat: Vessel, h: Hoist): GameEvent[] {
  const me = ours(world), o = boatOfficerOf(boat)!, t = world.t, flown = t - h.up;
  const say = (means: string, data: Record<string, unknown> = {}): GameEvent[] =>
    [{ t, type: "NextMeans", significance: 1, data: { means, boat: boat.id, name: boatName(me.cls, boat.id), recall: h.kind === "recall", ...data } }];
  if (flown < HAIL_AFTER) return [];
  if (Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) <= HAIL) {
    haulDown(world, h);
    if (h.kind === "recall") obeyRecall(world, boat, o, null);
    else if (h.kind === "possess") goToTake(world, boat, o, h);
    else { delete o.toRead; carryOutSignal(world, boat, h.steps ?? [], null); }
    return say("hail");
  }
  if (canRead(world, boat, h) || o.toRead === h.serial) return []; // she will answer; or is standing toward us to read it
  const quiet = quietly(world, aimAbout(world, boat.id));
  if (!h.lantern && lightsShow(lightNow(world)) && !world.patrol && !world.cliff) {
    // Under a quiet order a light is his to doubt (A7): the coded rule shows it.
    const pick = quiet ? judge(world, { choice: "lantern", about: aboutHoist(boat, h), options: ["show", "tell"], coded: "show", boat: boat.id, once: true }) : "show";
    if (pick === null) return [];
    if (pick === "show") { h.lantern = true; return say("lantern"); }
  }
  if (flown < UNREAD || !gunServes(world, boat, h)) return [];
  if (judge(world, { choice: "gun", about: aboutHoist(boat, h), options: ["fire", "ask"], coded: quiet ? "ask" : "fire", settled: quiet, boat: boat.id, once: true }) !== "fire") return [];
  fireSignalGun(world, "windward");
  return say("gun");
}

/** Each step, before the officers speak: how every aim in hand stands, and what is done about one that is stuck. */
export function seeDone(world: World): GameEvent[] {
  const me = ours(world), out: GameEvent[] = [];
  if (world.forecast || !world.officers.enabled) return out;
  for (const boat of world.ships.slice(1)) {
    const o = boatOfficerOf(boat);
    if (o?.duty === "returning" && !o.signalled && !aimAbout(world, boat.id)) keepAim(world, { about: boat.id, want: "alongside", owner: "first-lieutenant", own: true });
  }
  for (const a of [...(world.kept ?? [])]) {
    if (a.about === ANCHORS) { out.push(...(a.want === "weigh" ? weighAim(world, a) : a.want === "moor" ? moorAim(world, a) : a.want === "shift" ? shiftAim(world, a) : a.want === "lay-out" ? layOutAim(world, a) : anchorAim(world, a))); continue; }
    if (a.about === LINE) { out.push(...lineAim(world, a)); continue; }
    const boat = boatVessel(world, a.about), o = boatOfficerOf(boat);
    const h = boat && unansweredTo(world, a.about);
    // Alongside, hoisted in, stove or lost; or, told to do a thing and told to leave it, or gone on some other errand.
    const over = !boat || (!o && !ropeOf(me, a.about)) || (!o && !ropeOf(me, a.about)?.to)
      || (a.want === "told" && !h && !o?.signalled) || (a.own && (o ? o.duty !== "returning" || !!o.signalled : false));
    if (over) { dropAim(world, a.about); continue; }
    if (!o) continue; // on the line, being hauled in to us
    if (h) { out.push(...nextMeans(world, boat, h)); a.moved = world.t; continue; }
    const r = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y);
    // Among the pilot's sands it is we who leave her, on purpose: how she gains on us is counted from when we are clear ("no nearer these eleven minutes", 2026-12-28).
    if (a.best === undefined || r < a.best - GAINED || noRoomToLieTo(world)) { a.best = r; a.moved = world.t; }
  }
  return out;
}

/** An anchor ordered let go before its cable was bent: let go as soon as it is. */
function anchorAim(world: World, a: KeptAim): GameEvent[] {
  const me = ours(world), id = a.anchor!, anchor = tackleOf(me).find((x) => x.id === id);
  if (!anchor || (!anchor.bent && anchor.work?.kind !== "bend") || anchor.where === "down" || me.comingTo) { dropAim(world, ANCHORS); return []; }
  if (!anchor.bent) return [];
  dropAim(world, ANCHORS);
  const r = letGoHere(world, me, id);
  return r.ok ? [{ t: world.t, type: "AnchorLetGo", significance: 2, data: { anchor: id, depth: r.depth, to: r.to } }]
    : [{ t: world.t, type: "AnchorLetGo", significance: 2, data: { anchor: id, refused: r.why } }];
}

/** An anchor ordered carried out while the launch was not free for it: done as soon as she is; and told of when it is not to be done after all. */
function layOutAim(world: World, a: KeptAim): GameEvent[] {
  const me = ours(world), id = a.anchor!, anchor = tackleOf(me).find((x) => x.id === id);
  const tell = (data: Record<string, unknown>): GameEvent[] => { dropAim(world, ANCHORS); return [{ t: world.t, type: "AnchorCarriedOut", significance: 2, data: { anchor: id, ...data } }]; };
  if (!anchor || (anchor.where !== "stowed" && anchor.where !== "cock-billed")) { dropAim(world, ANCHORS); return []; }
  if (a.hauls && !me.ship.aground) return tell({ why: "afloat" });
  const now = launchNow(world, me), launch = me.cls.boats?.find((b) => b.heavy && b.vessel)?.id;
  if (now === "no boat") return tell({ why: "no boat" });
  // In tow astern of us with nobody in her: hauled up alongside for it.
  if (now === "boat astern" && launch && !boatOfficerOf(boatVessel(world, launch))?.send) recallBoat(world, launch);
  if (now !== "free" || anchor.work) return [];
  const r = layOut(world, me, id, a.where!);
  return r.ok ? tell({ seconds: r.seconds ?? 0, way: a.where!.way }) : r.why === "boats busy" ? [] : tell({ why: r.why });
}

/**
 * How a boat's coming back to us stands, by what our people can see: "unseen", out of sight; "standing-by", close to us and kept off by our
 * way; else "moving" while she gains on us, or "stuck" since when. A boat kept off by our way and not yet by us is one of these two.
 */
export function comingBackNow(world: World, boat: string): { state: "moving" | "standing-by" | "stuck" | "unseen"; since: number } {
  const v = boatVessel(world, boat), o = boatOfficerOf(v), a = aimAbout(world, boat), at = v && whereSeen(world, v).where;
  if (at === "unseen") return { state: "unseen", since: a?.moved ?? world.t };
  if (o?.standingOff && at !== "off") return { state: "standing-by", since: o.standingSince ?? world.t };
  if (!a || world.t - a.moved < NO_NEARER) return { state: "moving", since: a?.moved ?? world.t };
  return { state: "stuck", since: a.moved };
}
