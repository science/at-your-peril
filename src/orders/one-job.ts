/**
 * A man does one job (T299, T300; docs/design/real-damage.md, "A man does one job"). Before she is at quarters the watch does whatever is to be done and nobody is
 * the shorter for it, so the men at the pumps, in a boat or in a prize are "of the watch". At quarters every man has a station, and those men are missed from
 * theirs: they are drawn then as they would have been at quarters. And whoever is struck in a boat of ours is lost to the ship, as soon as she knows of it.
 */
import * as Maths from "../core/maths.ts";
import { numberWords } from "../core/words.ts";
import { heldAtSide } from "./boat-at-work.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatInPlace, boatName, boatParty, boatVessel, prizeMenOf } from "./boats.ts";
import { casualtiesOf, loseFrom } from "./damage.ts";
import { crewOut } from "./dry-boat.ts";
import { drawInOrder, drawParty, gunsLeftWords, partyOf, releaseParty, type Filled } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { menOut } from "./rulings.ts";
import { MEN_SEEN_RANGE } from "./seen.ts";
import { inSight } from "./signals.ts";
import { RAID_HANDS } from "./raid-hands.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** The boats of ours whose people went away in them before she was at quarters: a party for each, to be drawn; and those back aboard, sent to their stations. */
function boatsPeople(world: World): void {
  const me = ours(world);
  for (const b of me.cls.boats ?? []) {
    const v = boatVessel(world, b.id), o = boatOfficerOf(v), id = boatParty(b.id), party = partyOf(me, id);
    const empty = !v || crewOut(world, b.id) || (o?.duty === "in-tow" && o.towedBy === me.id && !o.send);
    if (party?.missed && empty) { releaseParty(me, id); continue; }
    if (party || empty || !o) continue;
    if (b.id === world.raid?.boat && partyOf(me, RAID_HANDS)) continue; // her people are counted with the raid's
    // Those of her crew put into prizes are counted there (manPrize, boats.ts).
    const put = o.prize !== undefined && o.men !== undefined ? Math.max(0, prizeMenOf(me.cls, b.id) - o.men) : 0, men = (b.crew ?? 6) - put;
    if (men > 0) (me.parties ??= []).push({ id, from: { watch: men }, since: world.t, missed: true });
  }
}

/** Where a party's men are, for the first lieutenant's word; null for any small work about the ship. */
function whereWords(world: World, v: Vessel, id: string): string | null {
  if (id === "pumps") return "at the pumps";
  const boat = (v.cls.boats ?? []).find((b) => boatParty(b.id) === id);
  if (boat) return `in the ${boatName(v.cls, boat.id)}`;
  const prize = id.startsWith("prize:") && world.ships.find((x) => `prize:${x.id}` === id);
  return prize ? `in the ${prize.ship.name}` : null;
}

/**
 * Every ship at quarters: the men "of the watch" at any work are drawn from the stations they are missed from, the hands to spare first, then the sail trimmers
 * she can spare, then the after guns (as for work ordered at quarters). Ours: the first lieutenant says so, if the guns are the shorter for it. The sweeps draw
 * their own men again (sweeps.ts), and tell it.
 */
export function eachOneJob(world: World): GameEvent[] {
  const me = ours(world), told: { where: string | null; men: number }[] = [];
  let guns = 0, silenced = 0;
  const filled = { idlers: 0, spare: 0 };
  if (atQuarters(world, me)) boatsPeople(world);
  for (const v of world.ships) {
    if (!v.parties?.length || !atQuarters(world, v)) continue;
    for (const p of [...v.parties]) {
      const n = p.from.watch;
      if (!n || p.id === "sweeps") continue;
      delete p.from.watch;
      const { short } = drawInOrder(world, v, p.id, n), r = short ? drawParty(world, v, p.id, short, "guns") : null;
      if (v !== me) continue;
      told.push({ where: whereWords(world, v, p.id), men: n });
      if (r?.ok) { guns += r.men; silenced += r.silenced; filled.idlers += r.filled?.idlers ?? 0; filled.spare += r.filled?.spare ?? 0; }
    }
  }
  return guns ? [{ t: world.t, type: "DrawnAtQuarters", significance: silenced ? 2 : 1, data: { at: told, men: guns, silenced, filled } }] : [];
}

/** Whether what has befallen the people of a boat of ours is known in the ship: she is alongside, or lost and known to be, or near and in sight. */
function knownAboard(world: World, v: Vessel): "alongside" | "seen" | null {
  const me = ours(world);
  if (boatInPlace(world, v.id) || heldAtSide(v)) return "alongside";
  if (boatOfficerOf(v)?.wreckTold !== undefined) return "seen";
  return Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) <= MEN_SEEN_RANGE && inSight(world, v, me) ? "seen" : null;
}

/** The people struck in our boats, counted with the ship's own as soon as it is known aboard, and told once (T300). */
export function boatsLosses(world: World): GameEvent[] {
  const me = ours(world), out: GameEvent[] = [];
  for (const b of me.cls.boats ?? []) {
    const v = boatVessel(world, b.id), r = v?.rulings;
    if (!v || !r) continue;
    const had = r.reckoned ?? { men: 0, killed: 0, wounded: 0 }, men = menOut(v) - had.men;
    const how = men > 0 ? knownAboard(world, v) : null;
    if (!how) continue;
    const killed = (r.killed ?? 0) - had.killed, wounded = (r.wounded ?? 0) - had.wounded, mine = casualtiesOf(me);
    r.reckoned = { men: menOut(v), killed: r.killed ?? 0, wounded: r.wounded ?? 0 };
    loseFrom(me, boatParty(b.id), men);
    mine.killed += killed;
    mine.wounded += wounded;
    mine.harmed = world.t;
    out.push({ t: world.t, type: "BoatMenDown", significance: 2, data: { boat: b.id, name: boatName(me.cls, b.id), how, men, ...(killed + wounded === men ? { killed, wounded } : {}) } });
  }
  return out;
}

const words = (n: number): string => numberWords(n);
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The first lieutenant on the watch's men missed from the guns: "Forty men are at the pumps, sir, and twelve of them belong to the after guns." */
export function drawnWords(d: { at: { where: string | null; men: number }[]; men: number; silenced: number; filled?: Filled }): string {
  const all = d.at.reduce((n, x) => n + x.men, 0), by = new Map<string, number>();
  for (const x of d.at) by.set(x.where ?? "at work about the ship", (by.get(x.where ?? "at work about the ship") ?? 0) + x.men);
  const parts = [...by].map(([where, n], i) => (i ? `${words(n)} ${where}` : `${cap(words(n))} ${n === 1 ? "man is" : "men are"} ${where}`));
  const list = parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  const whose = d.men >= all ? (all === 1 ? "he belongs" : "they all belong") : `${words(d.men)} of them ${d.men === 1 ? "belongs" : "belong"}`;
  return `${list}, sir, and ${whose} to the after guns.${gunsLeftWords(d, true)}`;
}

/** The first lieutenant on men down in a boat: seen from the deck, or as she lies alongside. */
export function boatDownWords(d: { name: string; how: string; men: number; killed?: number; wounded?: number }): string {
  const down = `${words(d.men)} ${d.men === 1 ? "man" : "men"} down`;
  if (d.how === "seen") return `The ${d.name}'s hit, sir: ${down} in her.`;
  if (d.killed === undefined || d.wounded === undefined) return `The ${d.name}'s alongside with ${down} in her, sir.`;
  const parts = [d.killed ? `${words(d.killed)} killed` : "", d.wounded ? `${words(d.wounded)} wounded` : ""].filter(Boolean).join(" and ");
  return `The ${d.name}'s alongside with ${parts} in her, sir.${d.wounded ? " The wounded are going below to the surgeon." : ""}`;
}
