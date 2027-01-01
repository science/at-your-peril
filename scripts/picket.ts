/**
 * The corvette that runs for her fleet (docs/design/level-3-the-fight.md), measured: her run past the brig by what the brig does about it, when the frigate shows
 * and comes up, the fight that follows, and the prize sailed away from the frigate afterwards. The whole world is stepped: some seconds a seed.
 *
 *   npx tsx scripts/picket.ts [--seeds 8] [--from 1] [--wind 0] [--kn 16] [--do meet|wait|late|let|board|order [--sail]] [--soldiers 50] [--fight] [--trace]
 *
 * `meet`: he steers to meet her from the first and turns onto her course beside her; `wait`, lies to under topsails where he is until she is within a mile and a half;
 * `late`, sets off to meet her after ten minutes; `let`, holds on and does nothing; `board`, meets her and lays her aboard;
 * `order`, gives the player's own order, "intercept the strange sail", as she is sighted (with `--sail`, all plain sail first), and leaves it to the master. Without `--wind`, each seed's own.
 * `--fight`: the thing is played out, our ship fought by the coded captain's rules once she is brought to action, and the prize taken sailed for the north-east.
 */
import * as Maths from "../src/core/maths.ts";
import { norm180, norm360 } from "../src/core/angles.ts";
import { bearingTo, interceptTime, rangeTo } from "../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../src/core/units.ts";
import { picketLevel, FRIENDS } from "../src/cli/picket-level.ts";
import { pastHer } from "../src/orders/picket.ts";
import { knownOf } from "../src/orders/known.ts";
import { fighting, wholeCost } from "../src/orders/boarding.ts";
import { captainOf, createCaptain } from "../src/orders/captain.ts";
import { fireAsTheyBear } from "../src/orders/firing.ts";
import { runOut } from "../src/orders/guns.ts";
import { lieutenantFights } from "../src/orders/laying-on.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { issueOrder } from "../src/orders/orders.ts";
import { prizeCourse } from "../src/orders/picket-watch.ts";
import { setPrizeDuty } from "../src/orders/prizes.ts";
import { beatToQuarters } from "../src/orders/quarters.ts";
import { placeSoldiers } from "../src/orders/soldiers.ts";
import { ours, stepWorld, type World } from "../src/orders/world.ts";

const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; }, flag = (name: string) => process.argv.includes(name);
const seeds = Number(arg("--seeds", "8")), first = Number(arg("--from", "1")), plan = arg("--do", "meet"), soldiers = Number(arg("--soldiers", "0")), trace = flag("--trace"), fight = flag("--fight");
const given = flag("--wind") || flag("--kn") ? { from: Number(arg("--wind", "0")), kn: Number(arg("--kn", "16")) } : undefined;

const steer = (w: World, want: number): void => {
  const me = ours(w), close = me.crew.weatherliness.closeHauledTwa + 2, off = norm180(want - w.wind.meanDir), h = Math.round(Math.abs(off) >= close ? want : norm360(w.wind.meanDir + (off < 0 ? -close : close)));
  const o = me.order; if (o?.spec.kind === "steer" && o.status === "active" && Math.abs(norm180(o.spec.heading - h)) < 4) return;
  if (!me.crew.manoeuvre) issueOrder(w, { kind: "steer", heading: h });
};
/** He steers for where they will meet, a cable on her near side; and within half a mile, turns onto her course beside her. */
function meet(w: World): void {
  const me = ours(w).ship, v = w.ships[1]!.ship, r = rangeTo(me, v);
  const vx = v.u * Maths.sin((v.heading * Math.PI) / 180), vy = v.u * Maths.cos((v.heading * Math.PI) / 180);
  if (r < 4 * CABLE) { const k = Math.min(1, Math.max(-1, (r - CABLE) / (2 * CABLE))) * 50, side = norm180(bearingTo(me, v) - v.heading) > 0 ? 1 : -1; steer(w, norm360(v.heading + side * k)); return; }
  const t = interceptTime({ x: v.x - me.x, y: v.y - me.y }, { east: vx, north: vy }, Math.max(3, Maths.hypot(me.u, me.v)));
  steer(w, t === null || t > 7200 ? bearingTo(me, v) : bearingTo(me, { x: v.x + vx * t, y: v.y + vy * t }));
}
const hhmm = (t: number): string => { const m = (Math.round(t / 60) + 480) % 1440; return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}`; };

const sums: Record<string, number[]> = {}, note = (k: string, x: number | undefined): void => { if (x !== undefined) (sums[k] ??= []).push(x); }, ends: Record<string, number> = {};
for (let seed = first; seed < first + seeds; seed++) {
  const w = picketLevel(seed, { ...(given ? { wind: given } : {}), soldiers }), me = ours(w), v = w.ships[1]!, f = w.ships[2]!, t0 = w.t, said: string[] = [];
  const sees = (post: "deck" | "masthead", id: string): boolean => !!me.known && !!knownOf(me, id)?.[post];
  w.officers.enabled = false;
  beatToQuarters(w, me);
  let sighted: number | undefined, sheSees: number | undefined, least = Infinity, leastAt = 0, mast: number | undefined, deck: number | undefined, action: number | undefined, settled: number | undefined, how = "", past: number | undefined, side = "", fought = "", up: number | undefined, rounds = 0, boarding = false, sailed = false, gap0: number | undefined, follows = false, sent = false;
  const limit = fight ? 7 * 3600 : 2 * 3600;
  while (w.t - t0 < limit) {
    const t = w.t - t0, r = rangeTo(me.ship, v.ship), b = w.handToHand, watch = w.picket!.watch, taken = watch?.taken !== undefined;
    if ((settled === undefined || fight) && Math.abs(t % 10) < 0.01) {
      if (plan === "let") steer(w, 290);
      else if (plan === "order" && !fight) { // what Mr Ashby offers, and no more: the master's own rule (chase.ts)
        if (sighted !== undefined && !sailed) { sailed = true; if (flag("--sail")) issueOrder(w, { kind: "make-sail", preset: "all plain sail" }); issueOrder(w, { kind: "chase", target: v.id, name: v.ship.name, how: "intercept" }); }
      }
      else if (taken || (fight && watch?.fought)) { // the prize to follow, or herself to be boarded first, and away
        if (captainOf(me)) me.officer = null;
        if (taken && !follows) { follows = true; setPrizeDuty(w, v, [{ kind: "follow" }]); issueOrder(w, { kind: "make-sail", preset: toKnots(w.wind.meanSpeed) > 16 ? "plain sail" : "all plain sail" }); note("the frigate off when she is ours (nm)", rangeTo(f.ship, me.ship) / NAUTICAL_MILE); }
        if (taken) steer(w, prizeCourse(w));
        else if (!sent && watch?.possess === undefined) { sent = true; const said = execute(createSession(w), "send the cutter to take possession of her").join(" "); if (trace) console.log(hhmm(w.t), said.slice(0, 300)); }
        else if (sent && !taken && me.crew.task?.kind !== "alongside") steer(w, norm360(w.wind.meanDir + 70)); // standing by her, under easy sail
      }
      else if (b && b.guns === undefined) { /* on deck */ }
      else if (fight && w.picket!.mood === "fighting" && plan !== "board") { if (!captainOf(me)) me.officer = createCaptain(v.id); }
      else if (plan === "board" && r < 2.5 * CABLE) {
        me.officer = null;
        if (me.soldiers?.at === "below" && !me.soldiers.going) placeSoldiers(w, me, "lying");
        if (!boarding) { boarding = true; issueOrder(w, { kind: "lay-aboard", target: v.id, name: v.ship.name }); }
      } else if (!captainOf(me) && !boarding) {
        if (plan === "wait" && t < 5400 && r > 1.5 * NAUTICAL_MILE && !past) { if (t < 1) issueOrder(w, { kind: "heave-to" }); }
        else if (plan === "late" && t < 600) steer(w, 290);
        else { if (!sailed) { sailed = true; issueOrder(w, { kind: "make-sail", preset: toKnots(w.wind.meanSpeed) > 16 ? "plain sail" : "all plain sail" }); } meet(w); }
      }
      if (b && boarding && b.guns !== undefined && r > 6 * CABLE) boarding = false;
      if (r < 7 * CABLE && !me.guns?.fire && plan !== "let" && !captainOf(me)) { runOut(w); fireAsTheyBear(w); }
    }
    if (fighting(w)) { boarding = false; lieutenantFights(w, b!, () => {}); }
    for (const e of stepWorld(w)) { if (e.type === "ShotsFired") rounds++; if (trace && (e.type === "Picket" || (e.type === "DeckFight" && Number(e.significance) > 2))) console.log(hhmm(w.t), e.type, JSON.stringify(e.data)); }
    if (Math.abs(t % 30) > 0.01) continue;
    if (sighted === undefined && sees("masthead", v.id)) sighted = w.t;
    sheSees ??= w.picket!.signal;
    if (mast === undefined && sees("masthead", f.id)) { mast = w.t; note("the frigate's range when first seen (nm)", rangeTo(me.ship, f.ship) / NAUTICAL_MILE); }
    if (deck === undefined && sees("deck", f.id)) deck = w.t;
    if (past === undefined && r < least) { least = r; leastAt = w.t; side = norm180(bearingTo(v.ship, me.ship) - FRIENDS) > 0 ? "he to the west of her" : "he to the east of her"; }
    if (action === undefined && w.picket!.mood === "fighting") { action = w.t; if (!fight) { how = "brought to action"; break; } }
    if (past === undefined && pastHer(v.ship, me.ship, FRIENDS) > 0 && r > 8 * CABLE) { past = w.t; if (!fight) { how = "past him"; break; } }
    if (up === undefined && rangeTo(f.ship, me.ship) < 6 * CABLE) { up = w.t; if (settled === undefined) gap0 = 0; }
    if (trace && Math.abs(t % 300) < 0.01) console.log(hhmm(w.t), `he ${Math.round(me.ship.x)},${Math.round(me.ship.y)} h${Math.round(me.ship.heading)} ${toKnots(me.ship.u).toFixed(1)}kn; she ${Math.round(v.ship.x)},${Math.round(v.ship.y)} h${Math.round(v.ship.heading)} ${toKnots(v.ship.u).toFixed(1)}kn ${w.picket!.mood}; apart ${(r / CABLE).toFixed(1)} cables; frigate ${w.picket!.friend.mood} ${(rangeTo(f.ship, me.ship) / NAUTICAL_MILE).toFixed(1)} nm h${Math.round(f.ship.heading)} ${toKnots(f.ship.u).toFixed(1)}kn`);
    if (fight && watch?.fought && settled === undefined) { settled = w.t; const c = watch.fought.cost; fought = `${watch.fought.how} after ${watch.fought.minutes} min, ours down ${c.killed + c.wounded}${soldiers ? ` and ${me.soldiers!.killed + me.soldiers!.wounded} soldiers` : ""}, hers ${c.hersDown}, the frigate ${(rangeTo(f.ship, me.ship) / NAUTICAL_MILE).toFixed(1)} nm off`; note("minutes of it", watch.fought.minutes); note("ours down", c.killed + c.wounded); note("the frigate off when it is settled (nm)", rangeTo(f.ship, me.ship) / NAUTICAL_MILE); }
    if (watch?.over) { how = watch.over.how; break; }
  }
  if (!how) how = action ? "still at it" : "never met";
  ends[how] = (ends[how] ?? 0) + 1;
  const at = (x: number | undefined) => (x === undefined ? "never" : hhmm(x));
  console.log(`seed ${seed}, wind ${Math.round(w.wind.meanDir)} ${Math.round(toKnots(w.wind.meanSpeed))} kn: he sees her ${at(sighted)}, she him ${at(sheSees)}; nearest ${(least / CABLE).toFixed(1)} cables at ${at(leastAt)}, ${side}; in action ${at(action)}; past ${at(past)}; frigate from aloft ${at(mast)}, deck ${at(deck)}, within six cables ${at(up)}, ${w.picket!.friend.mood}; ${fought ? `${fought}; ` : ""}${how} at ${hhmm(w.t)}`);
  note("nearest (cables)", least / CABLE); note("minutes to the nearest", (leastAt - t0) / 60); note("minutes till the frigate is seen from aloft", mast && (mast - t0) / 60); note("till the frigate is up", up && (up - t0) / 60);
}
console.log(`${plan}${soldiers ? `, ${soldiers} soldiers` : ""}${given ? `, wind ${given.from} at ${given.kn}` : ""}: ${Object.entries(ends).map(([k, n]) => `${k} ${n}`).join(", ")}`);
for (const [k, l] of Object.entries(sums)) { l.sort((a, b) => a - b); console.log(`  ${k}: ${l[0]!.toFixed(1)}, ${l[Math.floor(l.length / 2)]!.toFixed(1)} in the middle, ${l.at(-1)!.toFixed(1)}${l.length < seeds ? ` (${l.length} of ${seeds})` : ""}`); }
