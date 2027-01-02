/**
 * A raid's party missed from the ship (T302; docs/design/batteries.md, "The party is missed from the ship"). From the time the boats leave her until they are back, the seamen of the party, the officer who
 * leads them and those who stay with the boats at the beach are drawn from their stations in the quarter bill, as a work party is (parties.ts): they work no gun, haul on nothing, and are not there
 * to be hit. Aboard again, the killed, the wounded and the taken among them are counted out of her. The marines lent and the royalist soldiers are none of her company, and are not drawn.
 *
 * - They are drawn at quarters or not, for they are gone from her either way (the watch's other work thins nothing before the drum beats: one-job.ts).
 * - In the raid's order: the hands to spare, the sail trimmers she can spare, then the gun crews (`drawInOrder`, `planGuns`), made up from the idlers and the hands to spare when she is at quarters.
 * - Those of ours who land pull the boats in themselves, and a third of each boat's crew stay with her (boat-holds.ts). If the raid's own boat has her crew drawn already, they are among these and are not drawn twice.
 */
import { billFor } from "../crew/quarter-bill.ts";
import { boatKeepers } from "../ship/boat-holds.ts";
import { boatParty } from "./boats.ts";
import { casualtiesOf, loseFrom } from "./damage.ts";
import { gunsOf } from "./guns.ts";
import { partyOf } from "./landing.ts";
import { drawParty, drawSurplus, partyMen, partyOf as workParty, releaseParty, trimmersFree } from "./parties.ts";
import { boatsThatGo, raidResult } from "./raid-ashore.ts";
import type { RaidPlan } from "./raid.ts";
import { enforce } from "./rulings.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The raid's people, as a party drawn from the quarter bill. */
export const RAID_HANDS = "raid";

/** Who go of her own company: those who land, and those who stay with the boats. */
function goers(world: World, plan: RaidPlan): { land: number; keep: number; boats: number; officer: boolean } {
  const go = boatsThatGo(world, plan.boats[0]!, !!plan.royalists);
  return { land: plan.men, keep: go.reduce((n, b) => n + boatKeepers(b), 0), boats: go.length, officer: plan.leader !== "sergeant" && plan.men > 0 };
}

/** They are drawn from the stations of this ship (ours, or a copy of her to ask what it would leave). */
function draw(world: World, v: Vessel, plan: RaidPlan): void {
  const { land, keep, officer } = goers(world, plan), lead = officer ? 1 : 0;
  const seamen = Math.max(0, land - lead + keep - partyMen(workParty(v, boatParty(plan.boats[0]!))));
  (v.parties ??= []).push({ id: RAID_HANDS, from: {}, since: world.t });
  let left = seamen - drawSurplus(world, v, RAID_HANDS, seamen);
  for (const from of ["trimmers", "guns"] as const) {
    const want = from === "trimmers" ? Math.min(left, trimmersFree(v)) : left, r = want > 0 ? drawParty(world, v, RAID_HANDS, want, from, undefined, { gone: true }) : null;
    if (r?.ok) left -= r.men;
  }
  // Drawn last, and kept last in the party: the seamen's losses are taken from the others (`strikeOf`).
  const p = workParty(v, RAID_HANDS);
  if (p && lead) p.from.officers = lead;
  else if (!p && lead) v.parties.push({ id: RAID_HANDS, from: { officers: lead }, since: world.t });
}

/** After each step of the raid: the party missed while it is away, and its losses counted out of the ship when it is over. */
export function stepRaidHands(world: World): void {
  const r = world.raid, me = ours(world), p = workParty(me, RAID_HANDS);
  if (!r || world.forecast) return;
  if (r.stage !== "over") {
    if (!p && partyOf(world, r.party)?.where !== "ship") draw(world, me, r.plan);
    return;
  }
  if (!p) return;
  const { lost, missing } = raidResult(world)!, c = casualtiesOf(me), officers = lost.officers.filter((o) => o.role !== "sergeant");
  const of = (fate: "killed" | "wounded") => lost.seamen[fate] + officers.filter((o) => o.fate === fate).length, killed = of("killed"), wounded = of("wounded");
  // With the umpires, `out` is the men they rule out, and these are counted by themselves (as in a boat swamped).
  if (world.damage === "real") {
    delete p.from.officers;
    c.out.officers = (c.out.officers ?? 0) + officers.length;
    if (!c.out.officers) delete c.out.officers;
    for (let n = lost.seamen.killed + lost.seamen.wounded + lost.seamen.taken; n > 0; n--) loseFrom(me, partyMen(p) ? RAID_HANDS : boatParty(r.boat), 1);
  }
  // Their leader has told it: nothing more is said of them, unless there are others the surgeon has not counted.
  const all = c.killed + c.wounded === (c.counted ?? 0);
  c.killed += killed;
  c.wounded += wounded;
  c.counted = (c.counted ?? 0) + killed + wounded;
  if (all && c.counted) c.countedAs = { killed: c.killed, wounded: c.wounded };
  const other = (k: "marines" | "royalists") => { const x = lost[k]; return x ? x.killed + x.wounded : 0; };
  const sergeant = lost.officers.filter((o) => o.role === "sergeant" && o.fate !== "taken").length;
  r.reckoned = { killed, wounded, taken: missing, marines: other("marines") + sergeant, royalists: other("royalists") };
  releaseParty(me, RAID_HANDS);
}

/** Her killed and wounded but for the raid's, which the raid's own result counts. */
export function shipLosses(world: World): { killed: number; wounded: number } {
  const x = ours(world).rulings, r = world.raid?.reckoned;
  return { killed: (x?.killed ?? 0) - (r?.killed ?? 0), wounded: (x?.wounded ?? 0) - (r?.wounded ?? 0) };
}

/** What a plan would leave her guns if she went to quarters with the party away: who go, the crews too few to work their guns (by the quarter bill's names), and how many more would be short of men. */
export interface GunsLeft { land: number; keep: number; boats: number; idle: string[]; short: number; crews: number }

/** Asked of a copy of her, by the rules she fights by; those short or idle already are not counted to the party. */
export function gunsLeftBy(world: World, plan: RaidPlan): GunsLeft {
  const me = ours(world), crews = billFor(me.cls).groups.filter((g) => g.kind === "gun-crew");
  const men = (gone: boolean): Record<string, number> => {
    const v: Vessel = { ...me, ship: structuredClone(me.ship), parties: structuredClone(me.parties ?? []), quarters: me.quarters ?? { since: world.t, readyAt: world.t }, ...(me.guns ? { guns: structuredClone(me.guns) } : {}) };
    if (gone) draw(world, v, plan);
    enforce(world, v);
    const now = gunsOf(v).men ?? {};
    return Object.fromEntries(crews.map((g) => [g.id, now[g.id] ?? g.men]));
  };
  const was = men(false), now = men(true), works = (g: { id: string; men: number }, x: Record<string, number>) => x[g.id]! >= Math.ceil(g.men / 2);
  const idle = crews.filter((g) => works(g, was) && !works(g, now)).map((g) => g.id), { land, keep, boats } = goers(world, plan);
  return { land, keep, boats, idle, short: crews.filter((g) => works(g, now) && now[g.id]! < was[g.id]!).length, crews: crews.length };
}
