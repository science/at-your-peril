/**
 * The corvette that runs for her fleet (docs/design/level-3-the-fight.md), measured: her run past the brig by what the brig does about it, when the frigate shows
 * and comes up, the fight that follows, and the prize sailed away from the frigate afterwards. The whole world is stepped: some seconds a seed.
 *
 *   npx tsx scripts/picket.ts [--seeds 8] [--from 1] [--wind 0] [--kn 16] [--do meet|guard|wait|late|let|board|order|hunt] [--board] [--ready off|near] [--soldiers 50] [--fight] [--trace]
 *
 * `meet`: he steers to meet her from the first and turns onto her course beside her; `wait`, lies to under topsails where he is until she is within a mile and a half;
 * `late`, sets off to meet her after ten minutes; `let`, holds on and does nothing; `board`, meets her and lays her aboard;
 * `guard`, keeps himself between her and her friends, bearing away as she does, and closes as he can;
 * `order`, makes all plain sail and intercepts her, which is what Mr Ashby offers, and leaves it to the master; `hunt`, the same with the chase guns shifted and laid at her rigging.
 * With `--fight` these two go on, once she is within two and a half cables, to lie off with the guns, or with `--board` to run in and board her; and chase again if she gets clear.
 * `--ready off|near` (with `--fight`): guns first, and in to board only when the first lieutenant would go (`chance`, laying-on.ts): till then he lies off by the coded captain's rules, or keeps a
 * cable and a quarter off on her beam; with grape inside a cable and a half, the boarders told off a cable off, and the soldiers lying down.
 * `--fight`: the thing is played out, our ship fought by the coded captain's rules once she is brought to action, and the prize taken sailed for the north-east.
 */
import * as Maths from "../src/core/maths.ts";
import { norm180, norm360 } from "../src/core/angles.ts";
import { bearingTo, interceptTime, rangeTo } from "../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../src/core/units.ts";
import { picketLevel, FRIENDS } from "../src/cli/picket-level.ts";
import { pastHer } from "../src/orders/picket.ts";
import { knownOf } from "../src/orders/known.ts";
import { callBand, fighting, wholeCost } from "../src/orders/boarding.ts";
import { captainOf, createCaptain } from "../src/orders/captain.ts";
import { shiftChasers } from "../src/orders/chasers.ts";
import { aimAt, fireAsTheyBear } from "../src/orders/firing.ts";
import { loadWith, runOut } from "../src/orders/guns.ts";
import { chance, lieutenantFights } from "../src/orders/laying-on.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { issueOrder } from "../src/orders/orders.ts";
import { tableSpeed } from "../src/orders/objectives.ts";
import { prizeCourse } from "../src/orders/picket-watch.ts";
import { setPrizeDuty } from "../src/orders/prizes.ts";
import { beatToQuarters } from "../src/orders/quarters.ts";
import { placeSoldiers } from "../src/orders/soldiers.ts";
import { ours, stepWorld, type World } from "../src/orders/world.ts";

import { Losses } from "./losses.ts";

const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; }, flag = (name: string) => process.argv.includes(name);
const seeds = Number(arg("--seeds", "8")), first = Number(arg("--from", "1")), plan = arg("--do", "meet"), soldiers = Number(arg("--soldiers", "0")), trace = flag("--trace"), fight = flag("--fight"), holds = flag("--held");
const hunts = plan === "order" || plan === "hunt", ready = arg("--ready", ""), boards = plan === "board" || flag("--board") || !!ready;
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
/**
 * He keeps himself between her and her friends: the heading whose way across her road is what hers is, and a little more or less to bring him back into it, and that
 * closes her most; by what his ship makes on each point of sailing (her sail table). Within half a mile, as `meet`.
 */
function guard(w: World): void {
  const v0 = ours(w), me = v0.ship, v = w.ships[1]!.ship;
  if (rangeTo(me, v) < 4 * CABLE) return meet(w);
  const across = norm360(FRIENDS + 90), a = (across * Math.PI) / 180, h = (v.heading * Math.PI) / 180;
  const hers = v.u * (Maths.sin(h) * Maths.sin(a) + Maths.cos(h) * Maths.cos(a)), out = (v.x - me.x) * Maths.sin(a) + (v.y - me.y) * Maths.cos(a), want = hers + out / 240;
  let best = -Infinity, to = me.heading;
  for (let c = 0; c < 360; c += 4) {
    const off = Math.abs(norm180(c - w.wind.meanDir)); if (off < v0.crew.weatherliness.closeHauledTwa + 2) continue;
    const kn = tableSpeed(v0.cls, v0.cls.sailLadder[0]!, toKnots(w.wind.meanSpeed), off); if (kn === null) continue;
    const u = kn * 0.5144, side = u * Maths.cos(((c - across) * Math.PI) / 180), toward = u * Maths.cos(((c - bearingTo(me, v)) * Math.PI) / 180);
    const worth = toward - 4 * Math.abs(side - want); if (worth > best) { best = worth; to = c; }
  }
  steer(w, to);
}
/**
 * He keeps ahead of her. Her road is the bearing of him from her when he first saw her. He asks of each course: if I hold this for three minutes, and she then tries whichever
 * course she likes toward her friends, how wide could she pass me, I sailing to cut her off as well as I can? He steers the one that leaves her least room, and of those that leave
 * her none, the one nearest her own course. She is taken to sail as we do. Within four cables, as `meet`.
 */
let road: number | undefined;
function aheadOf(w: World): void {
  const v0 = ours(w), me = v0.ship, v = w.ships[1]!.ship, kn = toKnots(w.wind.meanSpeed), from = w.wind.meanDir, rad = Math.PI / 180;
  if (rangeTo(me, v) < 4 * CABLE) return meet(w);
  road ??= bearingTo(v, me);
  const speeds = Array.from({ length: 37 }, (_, i) => (tableSpeed(v0.cls, "all plain sail", kn, i * 5) ?? 0) * 0.5144), on = (c: number) => { const a = Math.abs(norm180(c - from)) / 5, i = Math.min(35, Math.floor(a)); return speeds[i]! + (speeds[i + 1]! - speeds[i]!) * (a - i); };
  const close = v0.crew.weatherliness.closeHauledTwa + 2, lies = (c: number) => Math.abs(norm180(c - from)) >= close;
  let best = Infinity, to = me.heading;
  for (let c = 0; c < 360; c += 5) {
    if (!lies(c)) continue;
    const q = { x: me.x + on(c) * 180 * Maths.sin(c * rad), y: me.y + on(c) * 180 * Maths.cos(c * rad) }, e = { x: v.x + v.u * 180 * Maths.sin(v.heading * rad), y: v.y + v.u * 180 * Maths.cos(v.heading * rad) };
    let room = 0;
    for (let off = -85; off <= 85; off += 5) {
      const h = norm360(road + off); if (!lies(h)) continue;
      let least = rangeTo(q, e);
      for (let t = 120; t <= 3600; t += 120) { const p = { x: e.x + on(h) * t * Maths.sin(h * rad), y: e.y + on(h) * t * Maths.cos(h * rad) }; least = Math.min(least, Math.max(0, rangeTo(q, p) - t * on(bearingTo(q, p)))); }
      room = Math.max(room, least);
    }
    const worth = room + Math.abs(norm180(c - v.heading)) * 0.5; if (worth < best) { best = worth; to = c; }
  }
  steer(w, to);
}
const hhmm = (t: number): string => { const m = (Math.round(t / 60) + 480) % 1440; return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}`; };

const sums: Record<string, number[]> = {}, note = (k: string, x: number | undefined): void => { if (x !== undefined) (sums[k] ??= []).push(x); }, ends: Record<string, number> = {};
for (let seed = first; seed < first + seeds; seed++) {
  const w = picketLevel(seed, { ...(given ? { wind: given } : {}), soldiers }), me = ours(w), v = w.ships[1]!, f = w.ships[2]!, t0 = w.t, said: string[] = []; road = undefined;
  const sees = (post: "deck" | "masthead", id: string): boolean => !!me.known && !!knownOf(me, id)?.[post];
  w.officers.enabled = false;
  beatToQuarters(w, me);
  let sighted: number | undefined, sheSees: number | undefined, least = Infinity, leastAt = 0, mast: number | undefined, deck: number | undefined, action: number | undefined, settled: number | undefined, how = "", past: number | undefined, lie = "", broke: number | undefined, side = "", fought = "", up: number | undefined, rounds = 0, handed = false, shifted = false, boarding = false, sailed = false, gap0: number | undefined, follows = false, sent = false;
  let goes = false, went: number | undefined, loads: "grape" | "round" | undefined;
  const limit = fight ? 7 * 3600 : 2 * 3600;
  const losses = new Losses(w, v.id);
  while (w.t - t0 < limit) {
    const t = w.t - t0, r = rangeTo(me.ship, v.ship), b = w.handToHand, watch = w.picket!.watch, taken = watch?.taken !== undefined;
    if ((settled === undefined || fight) && Math.abs(t % 10) < 0.01) {
      if (plan === "let") steer(w, 290);
      else if (hunts && !taken && !watch?.fought && !fighting(w) && sighted !== undefined && !(fight && handed && r < 8 * CABLE)) { // what Mr Ashby offers: the master's own rule (chase.ts)
        if (handed) { handed = false; me.officer = null; boarding = false; }
        if (!sailed) { sailed = true; issueOrder(w, { kind: "make-sail", preset: "all plain sail" }); }
        if (me.order?.spec.kind !== "chase") issueOrder(w, { kind: "chase", target: v.id, name: v.ship.name, how: "intercept" });
        if (plan === "hunt" && !shifted && r < 9 * CABLE) { shifted = true; shiftChasers(w, "bow"); aimAt(w, "rigging"); }
        if (fight && r < 2.5 * CABLE) { handed = true; if (shifted) aimAt(w, "hull"); }
      }
      else if (taken || (fight && watch?.fought)) { // the prize to follow, or herself to be boarded first, and away
        if (captainOf(me)) me.officer = null;
        // Lying dead in the water in the wind's eye after it: the master gets her under way, which he would offer.
        if (me.ship.u < 0.3 && !me.crew.manoeuvre && !boarding && t % 120 < 0.01 && Math.abs(norm180(me.ship.heading - w.wind.meanDir)) < 50) issueOrder(w, { kind: "under-way" });
        if (taken && !follows) { follows = true; setPrizeDuty(w, v, [{ kind: "follow" }]); issueOrder(w, { kind: "make-sail", preset: toKnots(w.wind.meanSpeed) > 16 ? "plain sail" : "all plain sail" }); note("the frigate off when she is ours (nm)", rangeTo(f.ship, me.ship) / NAUTICAL_MILE); }
        if (me.order?.spec.kind === "under-way" && me.order.status === "active") { /* he has the ship */ }
        else if (taken) steer(w, prizeCourse(w));
        else if (!sent && watch?.possess === undefined) { sent = true; const said = execute(createSession(w), "send the cutter to take possession of her").join(" "); if (trace) console.log(hhmm(w.t), said.slice(0, 300)); }
        else if (sent && !taken && me.crew.task?.kind !== "alongside") steer(w, norm360(w.wind.meanDir + 70)); // standing by her, under easy sail
      }
      else if (b && b.guns === undefined) { /* on deck */ }
      else if (fight && w.picket!.mood === "fighting" && !boards) { if (!captainOf(me)) me.officer = createCaptain(v.id); }
      else if (ready && fight && b && !boarding && !(goes ||= chance(w))) { // the guns first, till Mr Ashby would go
        if (ready === "off") { if (!captainOf(me)) me.officer = createCaptain(v.id); }
        else if (me.order?.spec.kind !== "keep-station" && !me.crew.manoeuvre) issueOrder(w, { kind: "keep-station", target: v.id, name: v.ship.name, mode: "station", at: { bearing: norm180(bearingTo(v.ship, me.ship) - v.ship.heading) > 0 ? 90 : -90, range: 1.25 * CABLE } });
      }
      else if (boards && (r < 2.5 * CABLE || goes)) {
        if (goes && went === undefined) { went = w.t; note("minutes from brought to action to going in", action === undefined ? undefined : (w.t - action) / 60); note("range as he goes in (cables)", r / CABLE); }
        me.officer = null;
        if (me.soldiers?.at === "below" && !me.soldiers.going) placeSoldiers(w, me, "lying");
        if (!boarding) { boarding = true; issueOrder(w, { kind: "lay-aboard", target: v.id, name: v.ship.name }); }
      } else if (!captainOf(me) && !boarding && sighted !== undefined) { // nobody steers for a ship that he has not seen
        if (plan === "wait" && t < 5400 && r > 1.5 * NAUTICAL_MILE && !past) { if (t < 1) issueOrder(w, { kind: "heave-to" }); }
        else if (plan === "late" && t < 600) steer(w, 290);
        else if (plan === "lie") { if (!sailed) { sailed = true; issueOrder(w, { kind: "heave-to" }); } } // hove to when he sees her, and never stirs
        else { if (!sailed) { sailed = true; issueOrder(w, { kind: "make-sail", preset: toKnots(w.wind.meanSpeed) > 16 ? "plain sail" : "all plain sail" }); } if (plan === "guard") guard(w); else if (plan === "ahead") aheadOf(w); else meet(w); }
      }
      // As his officers would have it: grape inside a cable and a half, the boarders told off a cable off, and the soldiers lying down for it.
      if (ready && fight && b && b.guns !== undefined && !captainOf(me)) {
        const shot = r < 1.5 * CABLE ? "grape" as const : "round" as const; if (shot !== loads) { loads = shot; loadWith(w, shot); }
        if (me.soldiers?.at === "below" && !me.soldiers.going && r < 2 * CABLE) placeSoldiers(w, me, "lying");
        if (boarding && r < CABLE) callBand(w, "first");
      }
      if (b && boarding && b.guns !== undefined && r > 6 * CABLE) boarding = false;
      if (r < 7 * CABLE && !me.guns?.fire && plan !== "let" && !captainOf(me)) { runOut(w); fireAsTheyBear(w); }
    }
    if (fighting(w)) { boarding = false; lieutenantFights(w, b!, () => {}); }
    const events = stepWorld(w); if (fight && settled === undefined) losses.step(w, events);
    for (const e of events) { if (e.type === "ShotsFired") rounds++; if (trace && (e.type === "Picket" || (e.type === "DeckFight" && Number(e.significance) > 2))) console.log(hhmm(w.t), e.type, JSON.stringify(e.data)); }
    if (Math.abs(t % 30) > 0.01) continue;
    if (sighted === undefined && sees("masthead", v.id)) sighted = w.t;
    sheSees ??= w.picket!.signal;
    if (mast === undefined && sees("masthead", f.id)) { mast = w.t; note("the frigate's range when first seen (nm)", rangeTo(me.ship, f.ship) / NAUTICAL_MILE); }
    if (deck === undefined && sees("deck", f.id)) deck = w.t;
    if (past === undefined && r < least) {
      // How they lie at the nearest: the angle between their courses, how far he is before her beam (+) or abaft it along her own course, and both speeds.
      const off = norm180(bearingTo(v.ship, me.ship) - v.ship.heading);
      lie = `courses ${Math.round(Math.abs(norm180(me.ship.heading - v.ship.heading)))} degrees apart, he ${Math.abs(Math.round((r * Maths.cos((off * Math.PI) / 180)) / CABLE * 10) / 10)} cables ${Math.abs(off) < 90 ? "before" : "abaft"} her beam, ${toKnots(me.ship.u).toFixed(1)} kn to her ${toKnots(v.ship.u).toFixed(1)}`;
      least = r; leastAt = w.t; side = norm180(bearingTo(v.ship, me.ship) - FRIENDS) > 0 ? "he to the west of her" : "he to the east of her"; }
    if (action === undefined && w.picket!.mood === "fighting") { action = w.t; if (!fight && !holds) { how = "brought to action"; break; } }
    // Three minutes within three cables is what brings her to action, and a ship that goes by at ten knots may be as long as that about it. Held, she is at it twenty minutes after.
    if (holds && action !== undefined) {
      const on = w.picket!.mood === "fighting" && r < 7 * CABLE; if (!on && broke === undefined) broke = w.t;
      if (w.t - action >= 1200) { how = on || watch?.fought || taken ? "held" : "got away after all"; lie += `; twenty minutes after, ${(r / CABLE).toFixed(1)} cables apart, she making ${toKnots(v.ship.u).toFixed(1)} kn${broke ? `, broke off at ${hhmm(broke)}` : ""}`; break; }
    }
    if (past === undefined && pastHer(v.ship, me.ship, FRIENDS) > 0 && r > 8 * CABLE) past = w.t; // and the chase goes on, till the level itself has done with her
    if (up === undefined && rangeTo(f.ship, me.ship) < 6 * CABLE) { up = w.t; if (settled === undefined) gap0 = 0; }
    if (trace && Math.abs(t % 300) < 0.01) console.log(hhmm(w.t), `he ${Math.round(me.ship.x)},${Math.round(me.ship.y)} h${Math.round(me.ship.heading)} ${toKnots(me.ship.u).toFixed(1)}kn; she ${Math.round(v.ship.x)},${Math.round(v.ship.y)} h${Math.round(v.ship.heading)} ${toKnots(v.ship.u).toFixed(1)}kn ${w.picket!.mood}; apart ${(r / CABLE).toFixed(1)} cables; frigate ${w.picket!.friend.mood} ${(rangeTo(f.ship, me.ship) / NAUTICAL_MILE).toFixed(1)} nm h${Math.round(f.ship.heading)} ${toKnots(f.ship.u).toFixed(1)}kn`);
    if (fight && watch?.fought && settled === undefined) { settled = w.t; const c = watch.fought.cost; fought = `${watch.fought.how} after ${watch.fought.minutes} min, ours down ${c.killed + c.wounded}${soldiers ? ` and ${me.soldiers!.killed + me.soldiers!.wounded} soldiers` : ""}, hers ${c.hersDown}, the frigate ${(rangeTo(f.ship, me.ship) / NAUTICAL_MILE).toFixed(1)} nm off`; note("minutes of it", watch.fought.minutes); note("ours down", c.killed + c.wounded); note("the frigate off when it is settled (nm)", rangeTo(f.ship, me.ship) / NAUTICAL_MILE); }
    if (watch?.over) { how = watch.over.how; break; }
  }
  if (fight) console.log(losses.line(w));
  if (!how) how = action ? "still at it" : past ? "still chasing" : "never met";
  ends[how] = (ends[how] ?? 0) + 1;
  const at = (x: number | undefined) => (x === undefined ? "never" : hhmm(x));
  console.log(`${holds ? `${how}: ` : ""}seed ${seed}, wind ${Math.round(w.wind.meanDir)} ${Math.round(toKnots(w.wind.meanSpeed))} kn: he sees her ${at(sighted)}, she him ${at(sheSees)}; nearest ${(least / CABLE).toFixed(1)} cables at ${at(leastAt)}, ${side}, ${lie}; in action ${at(action)}; past ${at(past)}; frigate from aloft ${at(mast)}, deck ${at(deck)}, within six cables ${at(up)}, ${w.picket!.friend.mood}; ${fought ? `${fought}; ` : ""}${how} at ${hhmm(w.t)}`);
  note("nearest (cables)", least / CABLE); note("minutes to the nearest", (leastAt - t0) / 60); note("minutes till the frigate is seen from aloft", mast && (mast - t0) / 60); note("till the frigate is up", up && (up - t0) / 60);
}
console.log(`${plan}${soldiers ? `, ${soldiers} soldiers` : ""}${given ? `, wind ${given.from} at ${given.kn}` : ""}: ${Object.entries(ends).map(([k, n]) => `${k} ${n}`).join(", ")}`);
for (const [k, l] of Object.entries(sums)) { l.sort((a, b) => a - b); console.log(`  ${k}: ${l[0]!.toFixed(1)}, ${l[Math.floor(l.length / 2)]!.toFixed(1)} in the middle, ${l.at(-1)!.toFixed(1)}${l.length < seeds ? ` (${l.length} of ${seeds})` : ""}`); }
