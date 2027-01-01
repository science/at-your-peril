/**
 * Orders given in one line and joined by "then": each is put in hand when the one before it is done (the pilot's pool, 2026-12-30: "weigh, then pull her ahead, then let go the anchor" let go the
 * anchor that was still down, and lost it). Orders for the ship herself have their own queue (`Vessel.queue`, orders.ts). This is for the lines that have orders on deck among them, which were
 * all carried out at once, whatever stood before them.
 *
 * `markTurns` marks, as the line is read, the steps that wait; the session keeps what waits in `World.inTurn` and asks `stands` after each step of the world whether what goes before is done.
 */
import { tackleOf, weighingNow } from "./anchors.ts";
import { boatInPlace, boatVessel, comingBack } from "./boats.ts";
import { isDeckIntent, type DeckIntent, type Directive, type Intent } from "./directive.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { seatedIn } from "./seats.ts";
import { STOPPED, sweepsState } from "./sweeps.ts";
import { towsOf } from "./tow.ts";
import type { GameEvent, World } from "./world.ts";
import { ours } from "./world.ts";
import { aboard, landAfterOf, laterOf, toHoistIn, waiting } from "../crew/boats.ts";

type WaitFor = Extract<Intent, { kind: "wait-for" }>;

/** What was ordered to follow, and what it follows. Plain data: it is kept with the game. */
export interface InTurn {
  /** What is in hand now, and is to be done first. */
  first: Intent[];
  rest: Directive;
  /** The number the next order for the ship had when `first` was put in hand: any from there on is of it. */
  base: number;
  /** The order for the ship last seen in hand for it; `done`, it was completed. */
  order?: number;
  done?: true;
  /** `first` is a wait: till this time, where it is for an hour or a turn of the tide. */
  until?: number;
  /** An officer's question of `first` is open: it stands till he is answered. */
  asked?: true;
}

export type Standing = "doing" | "done" | "not";

const LET_GO = ["let-go", "come-to", "moor"];
const BOATS = new Set<Intent["kind"]>(["hoist", "boat", "land", "take-off", "embark", "signal-vessel", "guide", "boat-gun"]);
const GUNS = new Set<Intent["kind"]>(["quarters", "guns", "load", "fire", "aim", "cease-fire", "man-guns", "chasers", "yaw", "boarders", "grapple"]);
/** Asked or noted, with nothing done in the ship: never waits, and nothing waits for it. */
const ASKED = new Set<Intent["kind"]>(["ask", "belay", "make-of", "measure", "waypoint", "lay-off", "departure", "word"]);
/** Orders that stand till he gives another, or that go on beside the rest: nothing waits for them to end. */
const STANDING = new Set<Intent["kind"]>(["make-sail", "shift-sail", "handle-sail", "keep-speed", "keep-station", "match-course", "discretion"]);

/** Whether an order takes some time, so that what comes after "then" is to wait for it. */
function takes(i: Intent): boolean {
  if (!isDeckIntent(i)) return !ASKED.has(i.kind) && !STANDING.has(i.kind);
  switch (i.kind) {
    case "anchor": return ["weigh", "shift", "veer", "heave-in", "lay-back", "kedge", "recover", ...LET_GO].includes(i.what);
    case "hoist": return i.way === "out" || i.way === "in";
    case "boat": case "land": case "take-off": case "embark": case "yaw": return true;
    case "sweeps": return i.work === "stop" || i.run !== undefined || i.course !== undefined || i.turn !== undefined;
    case "fire": return i.how === "broadside";
    case "tow": return i.what === "take";
    case "trim-sail": return i.work === "stop";
    default: return false;
  }
}

/** An order that takes the ship in hand, in place of whatever was to be done with her. */
export const takesHer = (i: Intent): boolean => !isDeckIntent(i) && takes(i);

/** Whether `next` waits for `was`, given `after`, what follows it in the line. */
function waitsFor(was: Intent, next: Intent, after: Intent[]): boolean {
  if (!takes(was) || ASKED.has(next.kind)) return false;
  const deck = isDeckIntent(was), nextDeck = isDeckIntent(next);
  // The ship's own orders have their queue; a wait at the end of them is to lie where she is, and one with something after it is a wait.
  if (next.kind === "wait-for") return !deck && after.length > 0;
  if (!deck && !nextDeck) return false;
  // The boats and the guns each have theirs.
  if (BOATS.has(was.kind) && BOATS.has(next.kind)) return false;
  if (GUNS.has(was.kind) && GUNS.has(next.kind)) return false;
  // Bound for a ship, it may be all day: the guns are got ready for her now.
  if (["make-for", "intercept", "rake", "lay-aboard"].includes(was.kind) && GUNS.has(next.kind)) return false;
  if (next.kind === "anchor" && LET_GO.includes(next.what)) {
    // Brought up into the wind to let go, the one is part of the other; she is hove to for it too.
    if (was.kind === "round-up" || was.kind === "heave-to") return false;
    if (was.kind === "make-for") return after.length > 0; // alone, it is kept for the place (anchorWhenThere)
  }
  if (was.kind === "anchor" && LET_GO.includes(was.what) && next.kind === "sweeps" && next.turn !== undefined) return false; // moored so (moor.ts)
  if (was.kind === "anchor" && was.what === "weigh") {
    // The sweeps are got out while the capstan is manned; and her orders are given of themselves as she is free (weighThen), but for a run as she goes, or with something on deck to follow.
    if (next.kind === "sweeps") return next.run !== undefined || next.course !== undefined;
    if (!nextDeck) return next.kind === "keep-on" || (!STANDING.has(next.kind) && after.some((x) => isDeckIntent(x) && !ASKED.has(x.kind)));
  }
  return true;
}

/** Where a line begins with a wait ("wait until dark, then ...", "heave to, then wait ..."), the step that is the wait: all of the rest waits on it already (Session.waitThen). -1, with none. */
export const waitLeads = (d: Directive): number => (d.intent.kind === "wait-for" ? 0 : d.intent.kind === "heave-to" && d.then?.intent.kind === "wait-for" ? 1 : -1);

/** Marks the steps that wait for what goes before them. `words[k]`: the captain's words from the "then" before step k on to the next one; null where no "then" stands there. */
export function markTurns(d: Directive, words: readonly (string | null | undefined)[]): Directive {
  const steps: Directive[] = [], lead = waitLeads(d);
  for (let x: Directive | undefined = d; x; x = x.then) steps.push(x);
  let from = lead + 1;
  // Something on deck among what waits: his words are kept, to be said over.
  if (lead >= 0 && steps.slice(from).some((x) => isDeckIntent(x.intent))) steps[from]!.turn = words[from] ?? "";
  for (let k = from + 1; k < steps.length; k++) {
    const said = words[k], after = steps.slice(k + 1).map((x) => x.intent), is = steps[k]!.intent;
    if (!said || !steps.slice(from, k).some((x) => waitsFor(x.intent, is, after))) continue;
    steps[k]!.turn = said;
    from = k;
    if (is.kind === "wait-for" && steps[k + 1]) { steps[k + 1]!.turn = words[k + 1] ?? ""; from = ++k; }
  }
  return d;
}

/** The line parted at the first step that waits: what is done now, and what follows it. */
export function partTurns(d: Directive): { now: Directive; rest: Directive | null } {
  if (!d.then) return { now: d, rest: null };
  if (d.then.turn !== undefined) { const { then, ...now } = d; return { now, rest: then! }; }
  const { now, rest } = partTurns(d.then);
  return { now: { ...d, then: now }, rest };
}

/** What is to follow, in the captain's own words. */
export function restWords(rest: Directive): string {
  const said: string[] = [];
  for (let x: Directive | undefined = rest; x; x = x.then) if (x.turn) said.push(x.turn);
  return said.join(", then ");
}

/** How the ship's own orders of it stand. */
function shipStands(world: World, t: InTurn, events: readonly GameEvent[]): Standing {
  const v = ours(world), of = (o: { id: number } | null | undefined) => (o && o.id >= t.base ? o.id : undefined);
  if (t.order !== undefined && events.some((e) => (e.type === "OrderCompleted" || e.type === "OrderStepDone") && e.data?.orderId === t.order)) t.done = true;
  const now = of(v.order) ?? of(v.keepOn?.order);
  if (now !== undefined && now !== t.order) { t.order = now; delete t.done; }
  if (now !== undefined || v.afterWeigh || v.queue) return "doing";
  // Done as it was given (under way already), or done since; else belayed, or never taken up.
  return t.done || (t.order === undefined && world.nextOrderId > t.base) ? "done" : "not";
}

function deckStands(world: World, i: DeckIntent): Standing {
  const v = ours(world), b = v.boats;
  const working = (id: string) => b.work?.boat === id || waiting(b).some((x) => x.boat === id);
  switch (i.kind) {
    case "anchor": {
      const down = tackleOf(v).filter((a) => a.where === "down" && !a.lead);
      if (i.what === "weigh") return !down.length ? "done" : weighingNow(v) || aimAbout(world, ANCHORS) ? "doing" : "not";
      if (LET_GO.includes(i.what) || i.what === "shift") return v.comingTo || v.anchorThere || aimAbout(world, ANCHORS) ? "doing" : v.crew.moored ? "done" : down.length ? "doing" : "not";
      return v.layingBack || tackleOf(v).some((a) => a.work && a.work.kind !== "cat" && a.work.kind !== "bend") ? "doing" : "done";
    }
    case "hoist": {
      const her = b.boats[i.boat];
      if (i.way === "out") return working(i.boat) ? "doing" : her?.stage === "afloat" ? "done" : "not";
      return working(i.boat) || toHoistIn(b).includes(i.boat) ? "doing" : aboard(her) ? "done" : "not";
    }
    case "boat": case "land": case "take-off": {
      if (i.kind === "boat" && i.what === "recall") return boatInPlace(world, i.boat) || aboard(b.boats[i.boat]) ? "done" : comingBack(world, i.boat) || aimAbout(world, i.boat) ? "doing" : "not";
      if (working(i.boat) || landAfterOf(b, i.boat) || b.sendTo?.boat === i.boat || laterOf(b, i.boat)) return "doing";
      return boatInPlace(world, i.boat) || aboard(b.boats[i.boat]) ? "not" : "done";
    }
    case "embark": {
      if (b.seatAfter?.boat === i.boat) return "doing";
      const in_ = boatVessel(world, i.boat) ? seatedIn(world, i.boat) : null;
      return i.out ? (in_?.going === -1 ? "doing" : "done") : !in_ ? "not" : in_.going === 1 ? "doing" : "done";
    }
    case "sweeps": return i.work === "stop" ? (Math.abs(v.ship.u) > STOPPED ? "doing" : "done") : ["getting ready", "going out"].includes(sweepsState(world, v) ?? "") ? "doing" : "done";
    case "yaw": return v.yaw ? "doing" : "done";
    case "fire": return v.guns?.broadside ? "doing" : "done";
    case "tow": return towsOf(world, v).some((x) => x.passing !== undefined) ? "doing" : towsOf(world, v).length ? "done" : "not";
    case "trim-sail": return v.stopping ? "doing" : "done";
    default: return "done";
  }
}

/** Whether what goes before is done; `events`, those of the step just made. */
export function stands(world: World, t: InTurn, events: readonly GameEvent[]): Standing {
  if (t.asked) { if (world.officers.inquiry) return "doing"; delete t.asked; }
  // The sweeps' run and their course are orders for the ship too, once they are pulling.
  const timed = t.first.filter(takes), ship = timed.some((i) => !isDeckIntent(i) || (i.kind === "sweeps" && i.work !== "stop"));
  const all = [...timed.filter(isDeckIntent).map((i) => deckStands(world, i)), ...(ship ? [shipStands(world, t, events)] : [])];
  return all.includes("not") ? "not" : all.includes("doing") ? "doing" : "done";
}

/** A wait in the middle of the line. */
export const waitAhead = (t: InTurn): WaitFor | null => (t.first[0]?.kind === "wait-for" ? t.first[0] : null);
