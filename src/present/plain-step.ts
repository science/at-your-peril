/**
 * The plain first step (tickets.md T262; the user, 2026-12-28: "offer something basic like 'we could close with the warships and sink or
 * capture them'; the advanced tactics of capturing merchants first won't be suggested"). What the first lieutenant says to "what do I do
 * now?" in the first command, and in thick weather: whom we came to fight, where she bears, and in brackets an order that does it. That
 * there is a better way is the captain's to find, so nothing here speaks of the merchants, of a ruse or of whom to take first.
 * It is told by what our own people know of each vessel, and only when it is asked.
 */
import { relativeBearing } from "../core/relative.ts";
import { CABLE } from "../core/units.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { gunsOf } from "../orders/guns.ts";
import { nameOf, knownOf, type Known } from "../orders/known.ts";
import { atQuarters } from "../orders/quarters.ts";
import { ours, type World } from "../orders/world.ts";

/** In sight, from the deck or the masthead. */
const inSight = (k: Known | null): k is Known => !!k && k.lostAt === undefined && (k.deck || k.masthead);
const the = (name: string) => `the ${name.replace(/^the /i, "")}`;
const The = (name: string) => `The ${name.replace(/^the /i, "")}`;

/** What is said of the enemies left to fight: `known` those of them in sight and known for what they are, the nearest first. */
function toFight(world: World, left: string, them: "her" | "them", known: Known[], unknown: string): string {
  const me = ours(world), near = known[0];
  // The master has one of them to close already, or she is under our guns: what is left to do about her.
  const on = known.find((k) => me.crew.station?.vessel === k.id);
  if (on) {
    const closing = `We're closing ${the(nameOf(world, on))} now, sir`;
    return atQuarters(world) ? `${closing}, to sink or capture her.` : `${closing}. We should have the people at quarters before we're in shot. (beat to quarters)`;
  }
  if (near && gunsOf(me).fire && gunsOf(me).target === near.id) return `We're engaging ${the(nameOf(world, near))} now, sir, to sink or capture her.`;
  const step = `We could close with ${left}, sir, and sink or capture ${them}.`;
  if (!near) return `${step} ${unknown}`;
  const name = nameOf(world, near);
  return `${step} ${The(name)} bears ${bearingWords(world, reckonedOf(world), near.last)}. (close ${the(name)})`;
}

const nearestFirst = (ks: Known[]) => [...ks].sort((a, b) => a.last.range - b.last.range);

/** The first command: the convoy's escorts not yet beaten. Null with none left to fight. */
function escorts(world: World): string | null {
  const c = world.convoy, us = ours(world);
  if (!c || c.ended || world.levelOrders?.id !== "first-command") return null;
  const left = c.vessels.filter((x) => x.role === "escort" && x.state !== "struck" && x.state !== "taken" && x.state !== "escaped" && !world.ships.find((s) => s.id === x.id)?.rulings?.beaten);
  if (!left.length) return null;
  // Known for one of them: by her name, or supposed to be her (T144); by the book alone, whichever she is in truth.
  const known = nearestFirst(left.flatMap((x) => {
    const k = Object.values(us.known?.list ?? {}).find((y) => (y.named ? y.id === x.id : y.supposed === x.id)) ?? null;
    return inSight(k) ? [k] : [];
  }));
  const one = left.length === 1, name = world.briefing?.escorts?.find((e) => e.id === left[0]!.id)?.name ?? "other of her escorts";
  const seen = left.some((x) => knownOf(us, x.id)?.named);
  return toFight(world, one ? the(name) : "the warships", one ? "her" : "them", known,
    seen ? `${one ? "She's" : "They're"} not in sight now. (what vessels are in sight?)`
      : `We must stand nearer first, to make out which of these sails ${one ? "she is" : "they are"}. (what vessels are in sight?)`);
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
  const buoy = world.objects.find((o) => /buoy/i.test(o.name) && Math.hypot(o.x - me.ship.x, o.y - me.ship.y) > 3 * CABLE && Math.abs(relativeBearing(me.ship, o)) < 90);
  return buoy ? `We could stand on for the buoys, sir, and keep a sharp lookout. (make for ${buoy.name})` : null;
}

export const plainStep = (world: World): string | null => escorts(world) ?? lookingAbout(world);
