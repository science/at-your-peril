/**
 * The sailing master lays her aboard a vessel under way (docs/design/the-hoy.md, model 4), as
 * Steel describes it (Seamanship, 1794, pp. 340–342): come up in her wake, range up on her
 * quarter, and close her side to side at her speed.
 *
 * Far off, he steers for where she will be. Close, he steers her course, edging in or out to put
 * the frigate's side a couple of metres off hers, abreast of her; and he matches her speed by
 * shivering topsails and filling them again, a sail at a time, waiting each time for the ship to
 * answer. When she lies close alongside at the hoy's speed he reports it once ("Alongside"), and
 * keeps her there until she is lashed alongside or he is given another order.
 *
 * The world refreshes the vessel's place (`target`) each step: the crew cannot see the sea objects.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import type { Hand } from "../core/marks.ts";
import type { Env } from "../sailing/step.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { NO_CURRENT } from "../sea/effects.ts";
import type { ShipState, TrimGroupId } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder } from "./helmsman.ts";
import type { CrewState } from "./master.ts";
import { navigateTo } from "./pilot.ts";

export interface AlongsideTask {
  kind: "alongside";
  /** The vessel's id: the world refreshes her place each step. */
  vessel: string;
  /** The vessel as she is now: position, heading, speed through the water (m/s), half her beam (m). */
  target: { x: number; y: number; heading: number; speed: number; halfBeam: number };
  /** Which of her sides the frigate lies on. */
  side: Hand;
  /** How many of the spill steps are in force (0: every sail drawing), and when that last changed (s since the task began). */
  spill: number;
  changed: number;
  /** Seconds since the task began. */
  t: number;
  /** Reported alongside (once). */
  reported: boolean;
  /** Half the frigate's own beam (m). */
  ownHalfBeam: number;
}

type Spill = readonly { group: TrimGroupId; mode: "luff" | "aback" }[];
/**
 * The sails he spills, in order, to slow her. On her lee side: the main topsail first, then the
 * mizzen, so the sails still drawing are forward and the frigate tends to fall off, away from her.
 * On her weather side: the fore topsail first, so she tends to luff up, away from her to leeward.
 * The mizzen topsail backed is the last of all.
 */
const SPILL_LEE: Spill = [
  { group: "main", mode: "luff" }, { group: "mizzen", mode: "luff" }, { group: "fore", mode: "luff" },
  { group: "spanker", mode: "luff" }, { group: "mizzen", mode: "aback" },
];
const SPILL_WEATHER: Spill = [
  { group: "fore", mode: "luff" }, { group: "main", mode: "luff" }, { group: "spanker", mode: "luff" },
  { group: "mizzen", mode: "luff" }, { group: "mizzen", mode: "aback" },
];
const SPILL_GROUPS: readonly TrimGroupId[] = ["fore", "main", "mizzen", "spanker"];
const GAP = 2; // m: rail to rail he aims for
const ABAFT = 3; // m: the frigate's middle this far abaft hers ("exactly a-breast or a little abaft", Steel p. 340)
const ABREAST = 6; // m: within this of his place fore and aft, he closes her side
const STAND_OFF = 15;
const CROSS_ASTERN = 60; // m: crossing her wake from the wrong side, he makes for a point this far astern of her // m: the most he keeps off her side while coming up from astern
const QUARTER_ASTERN = 80, QUARTER_OUT = 40; // m: the point on her quarter he chases for
const FAR = 400; // m: beyond this he chases her; inside, he ranges up
const SETTLE = 25; // s: he waits this long for the ship to answer a change of sail before the next
const SLACK = 0.15;
const STEP_KN = 0.6; // knots: about what one more sail spilled takes off her speed // knots: speed close enough to the speed he wants
const CLOSE_GAP = 4, CLOSE_AT = 10, CLOSE_KN = 0.5; // alongside: within 4 m rail to rail, 10 m of abreast, half a knot

export function layAboard(crew: CrewState, vessel: string, target: AlongsideTask["target"], side: Hand, ownHalfBeam: number): void {
  crew.route = null;
  crew.task = { kind: "alongside", vessel, target, side, spill: 0, changed: -SETTLE, t: 0, reported: false, ownHalfBeam };
}

/** One step of laying her aboard. */
export function stepAlongside(crew: CrewState, task: AlongsideTask, ship: ShipState, env: Env, dt: number): CrewEvent[] {
  const halfBeam = task.ownHalfBeam;
  task.t += dt;
  const h = task.target, H = (h.heading * Math.PI) / 180;
  const f = { x: Math.sin(H), y: Math.cos(H) }, r = { x: Math.cos(H), y: -Math.sin(H) }; // her forward and her starboard
  const s = task.side === "starboard" ? 1 : -1;
  const off = halfBeam + h.halfBeam + GAP;
  // Where the frigate lies from her: ahead (+) or astern, and to her starboard (+) or larboard.
  const fx = (ship.x - h.x) * f.x + (ship.y - h.y) * f.y, fy = (ship.x - h.x) * r.x + (ship.y - h.y) * r.y;
  // On the wrong side of her: he makes for a point well astern of her on the right side, crossing her wake clear of her stern.
  const wrongSide = Math.sign(fy) !== s;
  const back = wrongSide ? CROSS_ASTERN : ABAFT;
  const place = { x: h.x + r.x * s * off - f.x * back, y: h.y + r.y * s * off - f.y * back };
  const toPlace = { x: place.x - ship.x, y: place.y - ship.y };
  const along = toPlace.x * f.x + toPlace.y * f.y; // + : her place abreast lies ahead of the frigate
  // He keeps off her side until he is nearly abreast of his place, so the bow never meets her quarter (Steel: "range up").
  // Right side but in her wake (the hulls overlap athwartships): out to the side first, gaining nothing on her.
  const inWake = !wrongSide && fy * s < halfBeam + h.halfBeam - 2 && fx < 0;
  const standOff = wrongSide ? 0 : inWake ? STAND_OFF : Math.max(0, Math.min(STAND_OFF, (Math.abs(along) - ABREAST) * 0.5));
  const want = { x: place.x + r.x * s * standOff, y: place.y + r.y * s * standOff };
  const e = { x: want.x - ship.x, y: want.y - ship.y };
  const lat = e.x * r.x + e.y * r.y; // + : the place lies to her starboard of the frigate
  const dist = Math.hypot(e.x, e.y);
  const gv = groundVelocity(ship, NO_CURRENT);
  const vAlong = gv.east * f.x + gv.north * f.y; // the frigate's speed along her course (m/s)
  const vLat = gv.east * r.x + gv.north * r.y; // and across it, + to her starboard

  if (dist > FAR) {
    // The chase: every sail drawing, steering for her quarter on the side he means to lay her (astern of her and out
    // to that side), as it will be when the frigate gets there, so that he comes up from astern and never across her wake.
    setSpill(ship, task, 0, SPILL_LEE);
    const quarter = { x: place.x + r.x * s * QUARTER_OUT - f.x * QUARTER_ASTERN, y: place.y + r.y * s * QUARTER_OUT - f.y * QUARTER_ASTERN };
    const closing = Math.max(0.5, Math.hypot(gv.east, gv.north) - h.speed * 0.5);
    const lead = Math.min(900, Math.hypot(quarter.x - ship.x, quarter.y - ship.y) / closing) * h.speed;
    navigateTo(crew, ship, env, { x: quarter.x + f.x * lead, y: quarter.y + f.y * lead }, 1852);
    return [];
  }

  // Ranging up: her course, edged toward the place abreast of her; the nearer it, the slower she closes it.
  // (She makes no way across her own course, so the frigate's speed across it is the closing speed.)
  // Near the place he edges in by only a few degrees: at four knots, seven degrees closes her at half a knot.
  // (Only toward her: away from her he turns as much as he needs.)
  const most = Math.min(25, 3 + 2 * Math.abs(lat));
  const raw = Math.max(-25, Math.min(25, 0.6 * lat - 25 * vLat));
  const edge = -s * raw > most ? -s * most : raw; // -s: the turn toward her side
  steerCourse(crew, norm360(h.heading + edge), env);
  // Speed: hers, and more while she is astern of her place, less while ahead of it.
  const wantKn = h.speed / KNOT + Math.max(-1.5, Math.min(inWake ? 0 : 1.5, along / 40));
  const errKn = vAlong / KNOT - wantKn;
  const weather = norm180(env.wind.dir - h.heading) > 0 ? "starboard" : "larboard"; // her weather side
  const order = task.side === weather ? SPILL_WEATHER : SPILL_LEE;
  if (task.t - task.changed >= SETTLE) {
    // A sail for each half knot or so: more than one at once when she is well off the speed he wants.
    const steps = Math.max(1, Math.round(Math.abs(errKn) / STEP_KN));
    if (errKn > SLACK && task.spill < order.length) setSpill(ship, task, Math.min(order.length, task.spill + steps), order);
    else if (errKn < -SLACK && task.spill > 0) setSpill(ship, task, Math.max(0, task.spill - steps), order);
  }
  const close = Math.abs(along) < CLOSE_AT && Math.abs(lat) < CLOSE_GAP && Math.abs(vAlong / KNOT - h.speed / KNOT) < CLOSE_KN;
  if (close && !task.reported) {
    task.reported = true;
    return [{ type: "Alongside", side: task.side }];
  }
  return [];
}

/** Put the spill steps in force: the first `n` sails spilled, the rest drawing. */
function setSpill(ship: ShipState, task: AlongsideTask, n: number, order: Spill): void {
  if (n === task.spill && task.changed > -SETTLE) return;
  task.spill = n;
  task.changed = task.t;
  for (const g of SPILL_GROUPS) ship.trim[g].mode = "auto";
  for (const x of order.slice(0, n)) ship.trim[x.group].mode = x.mode;
}

/** Steer a course, changing the helm order's heading in place so the helmsman's correction carries on. */
function steerCourse(crew: CrewState, heading: number, env: Env): void {
  // Never into the dead angle: no closer to the wind than close-hauled.
  const twa = norm180(env.wind.dir - heading), close = crew.weatherliness.closeHauledTwa;
  const safe = Math.abs(twa) < close ? norm360(env.wind.dir - Math.sign(twa || 1) * close) : heading;
  const o = crew.helm.order;
  if (o.kind === "course") o.heading = safe;
  else setHelmOrder(crew.helm, { kind: "course", heading: safe });
}
