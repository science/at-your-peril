/**
 * All three boats towed in through the channel, the ship at anchor in the pool (or hove to outside the bar), and the night played by the captain's own lines with everything that must be so of our boats and
 * the people in them looked at after every step (the user's play, 2026-12-31: "I towed all 3 boats in with the ship through the channel to speed things up").
 */
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { tick, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { ropeOf } from "../../src/orders/berths.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { atWork } from "../../src/orders/boat-errand.ts";
import { ferryLeft, onBeach, shuttleOf, soldiersGone, soldiersOf } from "../../src/orders/ferry.ts";
import { heldAtSide } from "../../src/orders/boat-at-work.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, inPool, say, sessionOf, until } from "./pool.ts";

export const CUTTER = "first-cutter", LAUNCH = "launch", JOLLY = "jolly-boat", BOATS = [CUTTER, JOLLY, LAUNCH];
export const dutyOf = (w: World, id: string) => boatOfficerOf(boatVessel(w, id))?.duty;
export const inTow = (w: World, id: string) => dutyOf(w, id) === "in-tow";

/** At anchor in the pool with the three of them astern on their painters, at about half past four. */
export function threeInTow(seed = 1): World {
  const { s, w } = inPool(at(16, 2), seed);
  for (const id of ["jolly boat", "cutter", "launch"]) say(s, `tow the ${id}`);
  until(s, () => BOATS.every((id) => inTow(w, id)) && !ours(w).boats.work, 25);
  w.officers.silenced = w.officers.silenced.filter((k) => k !== "seats-offered");
  return w;
}

/** Outside the sands with the three of them astern, at about twenty to five: at anchor, or hove to. */
export function outside(seed: number, anchored: boolean): World {
  const w = pilotsLevel(seed), me = ours(w), s = sessionOf(w);
  Object.assign(me.ship, onTheLine(anchored ? -2350 : -3600, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  w.t = at(16, 15); me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  w.officers.silenced.push("sweeps-tiring", "lights-showing", "boats-ready", "jolly-offered");
  if (anchored) { for (const sail of Object.values(me.ship.sails)) sail.stage = "furled"; me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; say(s, "let go the anchor"); }
  else say(s, "heave to");
  until(s, () => anchored || Math.abs(me.ship.u) < 0.6, 15);
  for (const id of ["jolly boat", "cutter", "launch"]) say(s, `tow the ${id}`);
  until(s, () => BOATS.every((id) => inTow(w, id)) && !ours(w).boats.work, 45);
  return w;
}

/** The same by the name of each boat, as our people say it. */
export const nameOf: Record<string, string> = { [CUTTER]: "cutter", [JOLLY]: "jolly boat", [LAUNCH]: "launch" };

/** How many of the soldiers are in a boat of ours, whatever the work keeps them in: in from the beach, or at the side and not up it yet. */
export function menIn(w: World, id: string): number {
  const f = soldiersOf(w)!.ferried!, l = boatOfficerOf(boatVessel(w, id))?.landing, due = w.landingsDue?.find((d) => d.boat === id)?.landing;
  return (shuttleOf(f, id)?.load ?? 0) + (l?.load ?? 0) + (due?.load ?? 0) + atSide(w, id) + (id === LAUNCH ? f.towed ?? 0 : 0);
}
const atSide = (w: World, id: string): number => soldiersOf(w)!.ferried!.sides?.[id]?.load ?? 0;

/** She has put those who were in her on shore again (kergoat-leave.ts), and is on her way home from it, or her officer has yet to tell of it. */
const ashoreAgain = (w: World, id: string): boolean => [shuttleOf(soldiersOf(w)!.ferried!, id), boatOfficerOf(boatVessel(w, id))?.landing, w.landingsDue?.find((d) => d.boat === id)?.landing].some((x) => x?.back === "done" || x?.back === "mud");

/** She lies at the ship's side, in her place. */
export const lies = (w: World, id: string): boolean => {
  const v = boatVessel(w, id), rope = ropeOf(ours(w), id);
  return (!!rope && !rope.to) || (heldAtSide(v) && !boatOfficerOf(v)!.work!.side!.to);
};
/** She is on the errand, or getting ready for it with nothing in her way: manned, away, or with her men coming up out of her. */
export const works = (w: World, id: string): boolean => atWork(w).includes(id) || dutyOf(w, id) === "landing" || dutyOf(w, id) === "returning" || !!soldiersOf(w)!.ferried!.sides?.[id] || !!w.landingsDue?.some((d) => d.boat === id);

/** So long (s) a boat that is ordered may lie before she is at it: hauled up from astern, and manned. */
const READY_IN = 240;

/**
 * What must be so after every step. `standing`, the boats the captain has told to go to and fro and has not called off: each is at it from READY_IN after his order till they are all aboard, the tide has shut,
 * or her officer or his own has told him that she is held.
 */
export class Attend {
  readonly standing = new Map<string, number>();
  readonly wrong: string[] = [];
  readonly said: string[] = [];
  /** When men came up, each time (the clock). */
  readonly ups: string[] = [];
  private had: Record<string, number>;
  private aboard: number;
  private lay = new Set<string>();
  private beach: number;
  private readonly idle = new Map<string, number>();
  constructor(readonly s: Session, readonly w: World) {
    this.had = Object.fromEntries(BOATS.map((id) => [id, menIn(w, id)]));
    this.aboard = this.f.aboard; this.beach = this.count - this.aboard - this.inAll();
  }
  private get f() { return soldiersOf(this.w)!.ferried!; }
  private get count(): number { return this.f.unknown?.count ?? soldiersOf(this.w)!.count; }
  private inAll(): number { return BOATS.reduce((n, id) => n + menIn(this.w, id), 0); }
  private fault(what: string): void {
    const h = 8 + this.w.t / 3600, line = `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")} ${what}`;
    if (!this.wrong.some((x) => x.slice(6) === line.slice(6))) this.wrong.push(line);
  }
  /** The night is over for them: all of them up, or no more to be had. */
  get over(): boolean { return soldiersOf(this.w)!.where === "ship" || soldiersGone(this.w); }

  look(): void {
    if (this.over || this.f.held || this.f.left || (onBeach(this.w) <= 0 && ferryLeft(this.w) <= 0)) this.standing.clear(); // told that they go no more
    const { w, f } = this, now = Object.fromEntries(BOATS.map((id) => [id, menIn(w, id)]));
    let up = 0;
    for (const id of BOATS) {
      const n = nameOf[id]!, was = this.had[id]!, is = now[id]!;
      if (is > was && was > 0) this.fault(`the ${n} has ${is} in her, and had ${was}: ${was} of them lost or counted twice`);
      if (is > was) this.beach -= is - was;
      if (is < was && ashoreAgain(w, id)) { this.beach += was; continue; } // put out on the beach, M. de Kergoat having been refused
      if (is < was) { up += was - is; if (is > 0) this.fault(`${was - is} of the ${was} in the ${n} gone out of her`); if (!this.lay.has(id)) this.fault(`the men in the ${n} counted aboard, and she not at the side`); }
      if (is > 0 && inTow(w, id) && !(id === LAUNCH && f.towed)) this.fault(`the ${n} in tow with ${is} men in her`);
      if (is > 0 && !boatVessel(w, id)) this.fault(`the ${n} hoisted in with ${is} men in her`);
      if (is > 0 && boatVessel(w, id) && !works(w, id) && !(id === LAUNCH && f.towed)) this.fault(`the ${n} with ${is} men in her, and nobody attending to her`);
      const since = this.standing.get(id);
      if (since !== undefined && !this.over && onBeach(w) > 0 && w.t - since > READY_IN && !works(w, id)) this.fault(`the ${n}, told to go to and fro, is not at it (${dutyOf(w, id) ?? "idle"})`);
    }
    if (up) this.ups.push(clock(w));
    if (up !== f.aboard - this.aboard) this.fault(`${f.aboard - this.aboard} counted aboard, and ${up} came up out of the boats`);
    if (f.aboard + this.inAll() + this.beach !== this.count) this.fault(`${f.aboard} aboard, ${this.inAll()} in the boats and ${this.beach} on the beach, of ${this.count}`);
    // Two boats in one place at the side.
    const there = BOATS.flatMap((id) => { const v = boatVessel(w, id), r = ropeOf(ours(w), id) ?? (heldAtSide(v) ? boatOfficerOf(v)!.work!.side! : undefined); return r && !r.to ? [{ id, r }] : []; });
    for (const [i, a] of there.entries()) for (const b of there.slice(i + 1)) if (Math.sign(a.r.y) === Math.sign(b.r.y) && Math.abs(a.r.x - b.r.x) < 6) this.fault(`the ${nameOf[a.id]} and the ${nameOf[b.id]} in one place at the side`);
    this.had = now; this.aboard = f.aboard; this.lay = new Set(BOATS.filter((id) => lies(w, id)));
    this.idles();
  }
  /** A boat back from an errand with nothing to do, and men on the beach: he is asked of her within so long. */
  private idles(): void {
    const { w, f } = this;
    for (const id of BOATS) {
      if (works(w, id)) this.worked.add(id);
      if (w.officers.inquiry?.kind === "boat-idle" && w.officers.inquiry.facts.name === nameOf[id]) this.asked.add(id);
      const free = this.worked.has(id) && !!boatVessel(w, id) && lies(w, id) && !works(w, id) && !this.asked.has(id) && soldiersOf(w)!.place && onBeach(w) > 0 && !this.over && !f.held && !ours(w).boats.seats && w.officers.inquiry === null;
      if (!free) { this.idle.delete(id); continue; }
      const since = this.idle.get(id) ?? w.t; this.idle.set(id, since);
      if (w.t - since > 180) this.fault(`the ${nameOf[id]} lies idle, with ${onBeach(w)} on the beach, and nobody asks`);
    }
  }
  private readonly worked = new Set<string>();
  readonly asked = new Set<string>();
}

/** A line of the captain's: at so many minutes from the start, or as soon as something is so. `to`, the boats it puts to going to and fro; `off`, those it calls off. */
export interface Line { at: number | ((w: World) => boolean); say: string; to?: string[]; off?: string[] }

/** The night played: his lines in their order, each when its time has come, and every step looked at. Ends when all are aboard or the tide has shut and the boats are home. */
export async function playNight(w: World, lines: readonly Line[], opts: { minutes?: number; answer?: (kind: string, w: World) => string | null; tell?: (line: string) => void; each?: (w: World) => void } = {}): Promise<Attend> {
  const s = sessionOf(w), a = new Attend(s, w), from = w.t, left = [...lines];
  const hear = (...lines: string[]) => { a.said.push(...lines); if (opts.tell) lines.forEach(opts.tell); };
  const give = (line: string) => { hear(`${clock(w)} > ${line}`); hear(...say(s, line).split("\n").map((l) => `${clock(w)} ${l}`)); s.clock.paused = false; };
  s.clock.paused = false;
  for (let n = 1; w.t - from < (opts.minutes ?? 240) * 60; n++) {
    if (n % 400 === 0) await new Promise((go) => setImmediate(go)); // a long night: the runner is let hear of it
    for (let next = left[0]; next && (typeof next.at === "number" ? w.t - from >= next.at * 60 : next.at(w)); next = left[0]) {
      left.shift(); give(next.say);
      for (const id of next.to ?? []) a.standing.set(id, w.t);
      for (const id of next.off ?? []) { a.standing.delete(id); a.asked.add(id); } // called off by himself, he is not asked of her
    }
    const q = w.officers.inquiry, said = q && opts.answer?.(q.kind, w);
    if (said) give(said);
    s.clock.paused = false;
    hear(...tick(s, 0.5));
    a.look(); opts.each?.(w);
    if (a.over && BOATS.every((id) => menIn(w, id) === 0)) break;
  }
  if (left.length && !a.over) a.wrong.push(`never came to: ${left[0]!.say}`);
  return a;
}
export const clock = (w: World): string => { const h = 8 + w.t / 3600; return `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`; };
