/**
 * Who is in a boat of ours beside her crew (docs/design/our-boats.md, T288): the soldiers, or people for the shore, counted a man at a time as they
 * get in and out of her. What she weighs under oars, how deep she floats and who is drawn in her are all read from here.
 */
import { boatOfficerOf, emptiesSlower } from "./boat-officer.ts";
import { LAUNCH } from "./boat-at-work.ts";
import { boatInPlace } from "./boats.ts";
import { shuttleOf, soldiersOf } from "./ferry.ts";
import { HURT_IN, HURT_OUT, yetToGo } from "./hurt-first.ts";
import { partyOf, PER_HEAD } from "./landing.ts";
import { seatedIn } from "./seats.ts";
import type { Vessel, World } from "./world.ts";

export interface InHer { count: number; who?: "soldiers" | "passengers"; /** They are getting in or out now. */ getting?: "in" | "out" }

/** So many of them are still to go, one every `each` seconds, till `until`. */
const togo = (world: World, until: number, each: number, most: number): number => Math.max(0, Math.min(most, Math.ceil((until - world.t) / each)));

export function inHer(world: World, v: Vessel): InHer {
  const o = boatOfficerOf(v), f = soldiersOf(world)?.ferried, l = o?.landing, each = PER_HEAD.armed;
  const soldiers = (count: number, getting?: "in" | "out"): InHer => ({ count, ...(count || getting ? { who: "soldiers" as const } : {}), ...(getting ? { getting } : {}) });
  // The hurt before the others, and slower (hurt-first.ts).
  const slower = emptiesSlower(world), getIn = (until: number, load: number, hurt = 0) => yetToGo(until - world.t, load, hurt, each, HURT_IN), getOut = (until: number, load: number, hurt = 0) => yetToGo(until - world.t, load, hurt, each * slower, HURT_OUT * slower);
  // Brought off and not up the side: they are in the launch astern, or coming up out of her (launch-full.ts).
  if (f?.towed && v.id === LAUNCH) { const b = shuttleOf(f, LAUNCH); return b?.until !== undefined ? soldiers(getOut(b.until, f.towed), "out") : soldiers(f.towed); }
  if (o?.duty === "at-work") {
    const b = shuttleOf(f, v.id), load = (b ? b.load : o.work?.load) ?? 0;
    if (b?.stage === "loading" && b.back) return soldiers(getIn(b.until ?? world.t, load, b.hurt), "out"); // back upon the beach (kergoat-leave.ts)
    if (b?.stage === "loading") return soldiers(load - getIn(b.until ?? world.t, load, b.hurt), "in");
    if (b?.stage === "emptying") return soldiers(getOut(b.until ?? world.t, load, b.hurt), "out");
    return soldiers(load);
  }
  const s = seatedIn(world, v.id);
  if (s) return { count: s.in, who: s.party.kind === "passengers" ? "passengers" : "soldiers", ...(s.going > 0 ? { getting: "in" as const } : s.going < 0 ? { getting: "out" as const } : {}) };
  if (!l) return f?.emptied !== undefined && boatInPlace(world) === v.id ? soldiers(getOut(f.emptied, f.load ?? 0, f.loadHurt), "out") : { count: 0 };
  const party = partyOf(world, l.party), who = party?.kind === "passengers" ? "passengers" as const : "soldiers" as const, all = party?.count ?? 0, per = party ? PER_HEAD[party.kind] : each;
  const working = l.stage === "beached" && l.until !== undefined;
  // The four are out of her, and soldiers who waited with their friends are getting in, or are in her.
  if (l.back) return working ? soldiers(getIn(l.until!, l.load ?? 0, l.hurt), "out") : soldiers(l.load ?? 0);
  if (l.how === "land" && l.load) return working ? soldiers(l.load - getIn(l.until!, l.load, l.hurt), "in") : soldiers(l.load);
  if (l.how === "land" && !l.done) return working ? { count: togo(world, l.until!, per, all), who, getting: "out" } : { count: all, who };
  if (l.how === "land" && !l.broughtOff) return { count: 0 };
  const load = party?.ferried ? l.load ?? 0 : all;
  if (l.done) return { count: load, ...(load ? { who } : {}) };
  return working ? { count: load - (party?.ferried ? getIn(l.until!, load, l.hurt) : togo(world, l.until!, per, load)), who, getting: "in" } : { count: 0 };
}
