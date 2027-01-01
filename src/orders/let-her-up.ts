/**
 * Letting an enemy come up (docs/design/level-3-the-fight.md, "Played by another"): the captain orders her kept on our beam, closed, or laid aboard, and she is coming
 * up from astern on her own course, with us ahead of her on it. To go to the place ordered the master turned back to meet her: he was stopped in tacking or
 * was raked from ahead, they passed each other once at twice her speed, and she was by. He takes her course instead, on the side of it that he is on, eases
 * sail, and lets her come up; and when she is nearly abreast he goes on with what was ordered.
 *
 * Only where she will be up with us soon. Coming on slowly, he turns toward her unless he holds the weather gauge (the user, 2026-12-11, Q6: station.ts,
 * `lettingHerCome`). An armed enemy only, and our own master's work only, when no coded captain commands her. Nothing is drawn by chance.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { CABLE, KNOT, toKnots } from "../core/units.ts";
import type { HerUp } from "../crew/her-up.ts";
import { LEADS, offTheWind, quarryOf } from "./chase.ts";
import { armedEnemy } from "./enemies.ts";
import { reachOf } from "./tactics.ts";
import { DT, ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** He begins with us so far ahead of our place by her and more, and leaves off so near it (m). */
const FROM = 2 * CABLE, UNTIL = 0.5 * CABLE;
/** Ahead of her by this much of our distance out from her track: within about fifty degrees of her head. */
const BOWS = 0.8;
/**
 * She is coming up astern on our own course: two points or more abaft our beam, and our head within so much of her course (deg). He goes on with it till she is two points before the beam, or
 * turns off by four points: to rake us she turns across our stern, and he is not to wait for that. Left off within her guns' reach, it is not begun again for that order: the approach is over. Without this he "let come up" a ship right ahead and meeting us, and one crossing us (the sham fight over twelve seeds, 2027-01-01).
 */
const ABAFT = 112.5, SAME_WAY = 45, STILL_ABAFT = 67.5;
/** How she has been heading, by her head as it is seen from our deck (the watch's figure of her course is two minutes behind a turn), follows how she heads now by so much (deg/s, six degrees in a minute): bearing away little by little she is coming up still, and putting her helm over she is not. ESTIMATE. */
const KEEPS = 0.1;
/** She has this way or more (kn); he keeps no less than this, in action (ACTION_WAY_KN, judgement.ts); and she is up with us in so long at that (s). ESTIMATES. */
const HER_WAY_KN = 4, LEAST_KN = 3, SOON_S = 20 * 60;
/** He goes so much slower than she does, far ahead of her, and eases to the less as she comes up (kn). */
const SLOWER_KN = 3, LAST_KN = 0.5;
/** He edges in or out to lie so far from her track, by so much at the most (deg), over this much of it (m). */
const EDGE = 30, EDGE_OVER = 1.5 * CABLE;
/** Boarding her, he lies so far out from her track till she is abreast (m). */
const BOARDS_FROM = 0.4 * CABLE;

/** Each step, before the crew's: what he does about her while she comes up, kept on his task; and his word of it, once an order. */
export function letHerUp(world: World, v: Vessel): GameEvent[] {
  const conned = v.crew.station, al = v.crew.task?.kind === "alongside" ? v.crew.task : null;
  const task = conned?.conned && conned.mode !== "separate" && !(conned.at && "astern" in conned.at) ? conned : al;
  if (!task) return [];
  const was = task.herUp, st = v.crew.station;
  delete task.herUp;
  if (task.herUpOver) return [];
  if (v !== ours(world) || v.officer?.kind === "captain" || v.crew.manoeuvre) { if (was && v.crew.manoeuvre) task.herUp = was; return []; }
  const her = world.ships.find((x) => x.id === task.vessel), q = her && armedEnemy(world, v, her) ? quarryOf(world, v, her.id) : null;
  if (!her || !q?.figured || q.lost !== undefined) return [];
  const way = Maths.hypot(q.east, q.north), kn = toKnots(way), course = (Maths.atan2(q.east, q.north) * 180) / Math.PI;
  if (kn < HER_WAY_KN) return [];
  const f = { x: q.east / way, y: q.north / way }, d = { x: v.ship.x - q.x, y: v.ship.y - q.y }, ahead = d.x * f.x + d.y * f.y, out = d.x * f.y - d.y * f.x;
  // His place by her: how far ahead of her middle, and how far out.
  const at = st && task === st && st.at && "bearing" in st.at ? st.at : null, b = ((at?.bearing ?? 0) * Math.PI) / 180;
  const place = at ? at.range * Maths.cos(b) : 0, wide = at ? Math.abs(at.range * Maths.sin(b)) : task === st ? st.until ?? CABLE : BOARDS_FROM;
  const lead = ahead - place;
  const rel = Math.abs(norm180(bearingTo(v.ship, q) - v.ship.heading)), head = task.target.heading, off = norm180(head - (was ? was.head : v.ship.heading)), turned = Math.abs(off) > SAME_WAY;
  // Abreast, or turned off. (Her course lost to the watch for a moment is neither.)
  if (was && (lead < UNTIL || ahead < 0 || turned || rel < STILL_ABAFT)) { if (rangeTo(v.ship, q) <= reachOf(her.cls).long) task.herUpOver = true; return []; }
  if (!was && (turned || rel < ABAFT || lead < FROM || ahead < BOWS * Math.abs(out) || lead > (kn - LEAST_KN) * KNOT * SOON_S)) return [];
  const side = Math.abs(out) < CABLE / 10 && was ? was.side : out < 0 ? -1 : 1;
  const edge = EDGE * Math.max(-1, Math.min(1, (Math.abs(out) - wide) / EDGE_OVER)), round = offTheWind(world, v.ship.heading, norm360(course - side * edge));
  const heading = norm360(v.ship.heading + (Math.abs(round) > LEADS ? Math.sign(round) * LEADS : round));
  const want = Math.max(LEAST_KN, kn - Math.min(SLOWER_KN, LAST_KN + lead / (2 * CABLE)));
  task.herUp = { side, heading, kn: want, head: was ? norm360(was.head + Math.sign(off) * Math.min(Math.abs(off), KEEPS * DT)) : head };
  if (task.herUpTold) return [];
  task.herUpTold = true;
  return [{ t: world.t, type: "LetsHerUp", significance: 2, data: { vessel: her.id, name: her.ship.name, side: side > 0 ? "larboard" : "starboard", kn: Math.round(want), course: norm360(Math.round(course)) } }];
}
