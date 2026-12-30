/**
 * Who is in a boat of ours beside her crew (docs/design/our-boats.md, T288): the soldiers, or people for the shore, counted a man at a time as they
 * get in and out of her. What she weighs under oars, how deep she floats and who is drawn in her are all read from here.
 */
import { boatOfficerOf, emptiesSlower } from "./boat-officer.ts";
import { boatInPlace } from "./boats.ts";
import { JOLLY, soldiersOf } from "./ferry.ts";
import { partyOf, PER_HEAD } from "./landing.ts";
import { seatedIn } from "./seats.ts";
import type { Vessel, World } from "./world.ts";

export interface InHer { count: number; who?: "soldiers" | "passengers"; /** They are getting in or out now. */ getting?: "in" | "out" }

/** So many of them are still to go, one every `each` seconds, till `until`. */
const togo = (world: World, until: number, each: number, most: number): number => Math.max(0, Math.min(most, Math.ceil((until - world.t) / each)));

export function inHer(world: World, v: Vessel): InHer {
  const o = boatOfficerOf(v), f = soldiersOf(world)?.ferried, l = o?.landing, each = PER_HEAD.armed;
  const soldiers = (count: number, getting?: "in" | "out"): InHer => ({ count, ...(count || getting ? { who: "soldiers" as const } : {}), ...(getting ? { getting } : {}) });
  if (o?.duty === "at-work") {
    const b = v.id === JOLLY ? f?.jolly : undefined, load = (b ? b.load : o.work?.load) ?? 0;
    if (b?.stage === "loading") return soldiers(load - togo(world, b.until ?? world.t, each, load), "in");
    if (b?.stage === "emptying") return soldiers(togo(world, b.until ?? world.t, each * emptiesSlower(world), load), "out");
    return soldiers(load);
  }
  const s = seatedIn(world, v.id);
  if (s) return { count: s.in, who: s.party.kind === "passengers" ? "passengers" : "soldiers", ...(s.going > 0 ? { getting: "in" as const } : s.going < 0 ? { getting: "out" as const } : {}) };
  if (!l) return f?.emptied !== undefined && boatInPlace(world) === v.id ? soldiers(togo(world, f.emptied, each * emptiesSlower(world), f.load ?? 0), "out") : { count: 0 };
  const party = partyOf(world, l.party), who = party?.kind === "passengers" ? "passengers" as const : "soldiers" as const, all = party?.count ?? 0, per = party ? PER_HEAD[party.kind] : each;
  const working = l.stage === "beached" && l.until !== undefined;
  // The four are out of her, and soldiers who waited with their friends are getting in, or are in her.
  if (l.how === "land" && l.load) return working ? soldiers(l.load - togo(world, l.until!, each, l.load), "in") : soldiers(l.load);
  if (l.how === "land" && !l.done) return working ? { count: togo(world, l.until!, per, all), who, getting: "out" } : { count: all, who };
  if (l.how === "land" && !l.broughtOff) return { count: 0 };
  const load = party?.ferried ? l.load ?? 0 : all;
  if (l.done) return { count: load, ...(load ? { who } : {}) };
  return working ? { count: load - togo(world, l.until!, per, load), who, getting: "in" } : { count: 0 };
}
