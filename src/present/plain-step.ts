/**
 * The plain first step (tickets.md T262; the user, 2026-12-28: "offer something basic like 'we could close with the warships and sink or
 * capture them'; the advanced tactics of capturing merchants first won't be suggested"). What the first lieutenant says to "what do I do
 * now?" in the first command, and in thick weather: whom we came to fight, where she bears, and in brackets an order that does it. That
 * there is a better way is the captain's to find, so nothing here speaks of the merchants, of a ruse or of whom to take first.
 * It is told by what our own people know of each vessel, and only when it is asked.
 */
import * as Maths from "../core/maths.ts";
import { compassName, norm180, norm360 } from "../core/angles.ts";
import { bearingTo, closingRate, rangeTo, relativeBearing } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { gunsOf } from "../orders/guns.ts";
import { layToward } from "../orders/lieutenant.ts";
import { reachOf } from "../orders/tactics.ts";
import { nameOf, knownOf, type Known } from "../orders/known.ts";
import { atQuarters, clearingLeft } from "../orders/quarters.ts";
import { countWords } from "../core/words.ts";
import { boatBoundFor } from "../orders/boats.ts";
import { noneBears } from "./gun-answers.ts";
import { takeOrder } from "./taking.ts";
import { inquiryWords } from "./text.ts";
import { perceive } from "./view.ts";
import { ours, type World } from "../orders/world.ts";

/** In sight, from the deck or the masthead. */
const inSight = (k: Known | null): k is Known => !!k && k.lostAt === undefined && (k.deck || k.masthead);
const the = (name: string) => `the ${name.replace(/^the /i, "")}`;
const The = (name: string) => `The ${name.replace(/^the /i, "")}`;

/** An enemy nearer than this (m) is the matter in hand, and no prize that waits for a boat. */
const HOT = NAUTICAL_MILE;
/** Near enough for the boat to pull to her (m), and no need to close her first. */
const BOAT_PULL = 5 * CABLE;
/** Drawing away faster than this (m/s) she is not being closed, whatever the order. */
const DRAWS_AWAY = 0.5 * KNOT;

/** A course towards that point which she can lie, as an order: "steer SE". */
const steerFor = (world: World, at: { x: number; y: number }) => `steer ${compassName(layToward(world, norm360(bearingTo(ours(world).ship, at))))}`;

/** Our reach (m): the carronades', if she has them. */
const reach = (world: World) => { const r = reachOf(ours(world).cls); return r.carronade || r.long; };

/** How she draws from us, by what the eye has of her (m/s, closing). */
function closes(world: World, k: Known): number {
  const me = ours(world).ship, h = (me.heading * Math.PI) / 180, s = k.seen;
  if (!s) return 0;
  const east = me.u * Maths.sin(h) + me.v * Maths.cos(h), north = me.u * Maths.cos(h) - me.v * Maths.sin(h);
  return closingRate({ x: me.x, y: me.y, east, north }, { x: k.last.x, y: k.last.y, east: s.east, north: s.north });
}

/** What is said of the enemies left to fight: `known` those of them in sight and known for what they are, the nearest first. */
function toFight(world: World, left: string, them: "her" | "them", known: Known[], unknown: string): string {
  const me = ours(world), near = known[0], guns = gunsOf(me);
  // Told off already to one of them, or she is under our guns: what is left to do about her. Within reach and not fired on, that is to engage her
  // (mission-1-newcomer.md: a player raked at half a cable was told that we were closing her, and nothing more).
  const on = known.find((k) => me.crew.station?.vessel === k.id);
  const her = on ?? near;
  if (her && her.last.range <= reach(world)) {
    const clears = clearingLeft(world);
    if (me.quarters?.then && clears > 0) return `The people are clearing for action, sir: ${clears > 90 ? `${countWords(Math.ceil(clears / 60))} minutes more` : "a minute more"}, and we'll engage ${the(nameOf(world, her))}.`;
    if (guns.fire && guns.target === her.id) return noneBears(world, her.id, nameOf(world, her).replace(/^the /i, "")) ?? `We're engaging ${the(nameOf(world, her))} now, sir, to sink or capture her.`;
    const within = `${The(nameOf(world, her))} is within reach of our guns, sir`;
    if (!atQuarters(world)) return `${within}, and we're not at quarters. (beat to quarters)`;
    return `${within}. We should engage her. (engage ${the(nameOf(world, her))})`;
  }
  if (on) {
    const name = the(nameOf(world, on));
    if (!atQuarters(world)) return `We're closing ${name} now, sir. We should have the people at quarters before we're in shot. (beat to quarters)`;
    return closes(world, on) < -DRAWS_AWAY ? `We're standing after ${name}, sir, but she's drawing away from us. (make more sail)` : `We're closing ${name} now, sir, to sink or capture her.`;
  }
  if (near && guns.fire && guns.target === near.id) return `The guns have orders for ${the(nameOf(world, near))}, sir, but she's beyond them. (close ${the(nameOf(world, near))})`;
  const step = `We could close with ${left}, sir, and sink or capture ${them}.`;
  if (!near) return `${step} ${unknown}`;
  const name = nameOf(world, near);
  return `${step} ${The(name)} bears ${bearingWords(world, reckonedOf(world), near.last)}. (close ${the(name)})`;
}

const nearestFirst = (ks: Known[]) => [...ks].sort((a, b) => a.last.range - b.last.range);

/** What our people know of an escort: by her name, or supposed to be her (T144); by the book alone, whichever she is in truth. */
const bookOf = (world: World, id: string): Known | null => Object.values(ours(world).known?.list ?? {}).find((y) => (y.named ? y.id === id : y.supposed === id)) ?? null;

/** An escort within reach of our guns, or under them: it is no longer the time to say whom to fight first. */
export const escortInHand = (world: World): boolean => !world.convoy?.ended && !!world.convoy?.vessels.some((x) => {
  const k = x.role === "escort" && x.state !== "struck" && x.state !== "taken" ? bookOf(world, x.id) : null;
  return inSight(k) && (k.last.range <= reach(world) || (!!gunsOf(ours(world)).fire && gunsOf(ours(world)).target === k.id));
});

/** The first command: the convoy's escorts not yet beaten. Null with none left to fight. */
function escorts(world: World): string | null {
  const c = world.convoy, us = ours(world);
  if (!c || c.ended || world.levelOrders?.id !== "first-command") return null;
  const left = c.vessels.filter((x) => x.role === "escort" && x.state !== "struck" && x.state !== "taken" && x.state !== "escaped" && !world.ships.find((s) => s.id === x.id)?.rulings?.beaten);
  if (!left.length) return null;
  const known = nearestFirst(left.flatMap((x) => { const k = bookOf(world, x.id); return inSight(k) ? [k] : []; }));
  const one = left.length === 1, name = world.briefing?.escorts?.find((e) => e.id === left[0]!.id)?.name ?? "other of her escorts";
  // He has asked what he would do, and waits for his answer: that again, and no second plan beside it.
  const asked = world.officers.inquiry;
  if (!known.length && asked && (asked.kind === "convoy-lost" || asked.kind === "give-up-search" || asked.kind === "prize-waiting")) return inquiryWords(asked, world);
  // One that has struck and has none of our people in her is not ours yet, and may make off (mission-1-newcomer.md).
  const waits = known[0] && known[0].last.range < HOT ? null : c.vessels.filter((x) => x.state === "struck" && !x.herBoat && !boatBoundFor(world, x.id))
    .flatMap((x) => { const k = knownOf(us, x.id); return inSight(k) ? [k] : []; }).sort((a, b) => a.last.range - b.last.range)[0];
  if (waits) {
    const her = nameOf(world, waits);
    return waits.last.range > BOAT_PULL
      ? `${The(her)} has struck, sir, and has none of our people in her yet. She bears ${bearingWords(world, reckonedOf(world), waits.last)}. (close ${the(her)})`
      : `${The(her)} has struck, sir, and is not ours until we've people in her. (${takeOrder(her)})`;
  }
  const seen = left.flatMap((x) => bookOf(world, x.id) ?? []).sort((a, b) => b.last.t - a.last.t)[0];
  // Lost to sight: where she was last seen, and the course for it.
  if (seen) return toFight(world, one ? the(name) : "the warships", one ? "her" : "them", known, lastSeen(world, one ? "She" : The(nameOf(world, seen)), seen));
  // In the game's first moment nothing is in the book yet, and the sails are there to be seen.
  const booked = Object.values(us.known?.list ?? {}).filter((k) => k.kind === "vessel" && inSight(k) && !k.named).map((k): { x: number; y: number } => k.last);
  const sails = booked.length ? booked : perceive(world).marks.flatMap((m) => { const v = world.ships.find((x) => x.id === m.id && x !== us); return v ? [{ x: v.ship.x, y: v.ship.y }] : []; }), made = `make out which of these sails ${one ? "she is" : "they are"}`;
  const lost = Object.values(us.known?.list ?? {}).filter((k) => k.kind === "vessel" && !k.named && !(inSight as (k: Known) => boolean)(k)).sort((a, b) => b.last.t - a.last.t)[0];
  // Not made out yet: to stand towards the whole body of them, or where the last of them was seen.
  const mid = sails.length ? { x: sails.reduce((n, k) => n + k.x, 0) / sails.length, y: sails.reduce((n, k) => n + k.y, 0) / sails.length } : null;
  return toFight(world, one ? the(name) : "the warships", one ? "her" : "them", known,
    mid ? `We must stand nearer first, to ${made}. (${steerFor(world, mid)})` : lost ? lastSeen(world, "The last of these sails", lost) : "There's not a sail in sight now. (what vessels are in sight?)");
}

/** Where one lost to sight was last seen, from here, and the course for it, or that we steer it. */
function lastSeen(world: World, who: string, k: Known): string {
  const me = ours(world), helm = me.crew.helm.order, to = steerFor(world, k.last);
  if (rangeTo(me.ship, k.last) < CABLE) return `${who} was last seen hereabouts, and she's not in sight now.`;
  return `${who} was last seen ${bearingWords(world, reckonedOf(world), k.last)} from here${helm.kind === "course" && to === `steer ${compassName(helm.heading)}` ? ", and we're steering for it." : `. (${to})`}`;
}

/** Thick weather: a level to look about in. The buoys; a strange sail, to see what she is; an enemy, to fight her. */
function lookingAbout(world: World): string | null {
  if (world.levelOrders || world.exercise || world.board || world.convoy || !world.aims?.length) return null;
  const me = ours(world), sails = nearestFirst(Object.values(me.known?.list ?? {}).filter((k) => k.kind === "vessel" && inSight(k)));
  const enemy = sails.filter((k) => k.made?.colours?.nation && k.made.colours.nation !== (me.nation ?? "british"));
  if (enemy.length) return toFight(world, the(nameOf(world, enemy[0]!)), "her", enemy, "");
  const sail = sails[0];
  if (sail && me.crew.station?.vessel === sail.id) return `We're closing ${the(nameOf(world, sail))} now, sir, to see what she is.`;
  if (sail) return `There's ${nameOf(world, sail).replace(/^the /i, "a ")} to the ${bearingWords(world, reckonedOf(world), sail.last)} off, sir. We could close with her, and see what she is. (close ${the(nameOf(world, sail))})`;
  if (me.order?.status === "active" && me.order.spec.kind === "make-for") return `We're standing for ${the(me.order.spec.name)} now, sir, and keeping a sharp lookout.`.replace(/the (No\.)/, "$1");
  // The next of them that lies ahead: one passed, or close aboard, is done with.
  const buoy = world.objects.find((o) => /buoy/i.test(o.name) && Maths.hypot(o.x - me.ship.x, o.y - me.ship.y) > 3 * CABLE && Math.abs(relativeBearing(me.ship, o)) < 90);
  return buoy ? `We could stand on for the buoys, sir, and keep a sharp lookout. (make for ${buoy.name})` : null;
}

export const plainStep = (world: World): string | null => escorts(world) ?? lookingAbout(world);
