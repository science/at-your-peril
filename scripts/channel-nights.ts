/**
 * The pilot's channel played by plain captains over many nights (docs/design/the-pilots-channel.md, B7): how often each way in and each way out comes off.
 *
 *   npx tsx scripts/channel-nights.ts in|out|find [--seeds 1-6] [--every 20|60] [--west 0|15|30] [--out sweeps|lights|sail] [--short 900] [-v]
 *
 * `find`: from the start to the entry, as the pilot's directions say. `in`: on from there to the pool. `out`: begun at anchor in the pool with the passengers landed.
 * The captain knows nothing but what he could see: a mark's bearing, the angle between two, and how far the marks in line are open.
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { pilotsLevel } from "../src/cli/pilots-level.ts";
import { angleBetween, byTheLine, ENTRY_BEARINGS, onTheLine, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS } from "../src/coast/pilots-bay.ts";
import { streamAt } from "../src/coast/streams.ts";
import { norm180, norm360 } from "../src/core/angles.ts";
import { ours } from "../src/orders/world.ts";

const arg = (name: string, or: string): string => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const what = process.argv[2] ?? "in", every = Number(arg("every", "20")) / 60, west = Number(arg("west", "0")), way = arg("out", "sweeps"), loud = process.argv.includes("-v");
const [lo, hi] = arg("seeds", "1-6").split("-").map(Number) as [number, number | undefined];

const say = (s: Session, line: string): string => execute(s, line).join("\n");
const me = (s: Session) => ours(s.clock.world);
const line = (s: Session) => byTheLine(me(s).ship);
const hour = (s: Session): number => 8 + s.clock.world.t / 3600;
const at = (h: number): string => `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
const bears = (s: Session, id: string): number => { const m = PILOTS_MARKS.find((x) => x.id === id)!, p = me(s).ship; return norm360((Math.atan2(m.x - p.x, m.y - p.y) * 180) / Math.PI); };

/** A course over the ground, laid into the stream, ordered when it has changed by three degrees. */
function helm(s: Session) {
  let last = -99;
  return (track: number): string => {
    const st = streamAt(s.clock.world, me(s).ship), a = (track * Math.PI) / 180, across = st.east * Math.cos(a) - st.north * Math.sin(a);
    const h = Math.round(norm360(track - (Math.asin(Math.max(-0.9, Math.min(0.9, across / Math.max(1, me(s).ship.u)))) * 180) / Math.PI));
    if (Math.abs(norm180(h - last)) < 3) return "";
    last = h;
    return say(s, `steer ${h}`);
  };
}

/** Where he would come to the spire's line: so far short of the entry (m), up the line from it. */
const SHORT = Number(arg("short", "900"));

/** As the directions say: off to the north-west till she will come to the spire's line on the other tack, about, and down that bearing till the tree is 84 degrees from it. */
function toTheEntry(s: Session): { about: string; turned: string; off: number; along: number; at: string } {
  const steer = helm(s);
  let turned = "", about = "";
  const w = s.clock.world, a = (ENTRY_BEARINGS.spire + 180) * Math.PI / 180, to = { x: PILOTS_ENTRY.x + Math.sin(a) * SHORT, y: PILOTS_ENTRY.y + Math.cos(a) * SHORT };
  say(s, "full and by on the larboard tack");
  for (let i = 0; i < 200 && hour(s) < 17; i++) {
    const b = bears(s, "spire");
    if (!about) {
      // On the other tack: her course by the wind, and the stream with it.
      const p = me(s).ship, st = streamAt(w, p), h = (w.wind.meanDir - 64) * Math.PI / 180, track = Math.atan2(Math.sin(h) * p.u + st.east, Math.cos(h) * p.u + st.north);
      if (norm180(Math.atan2(to.x - p.x, to.y - p.y) * 180 / Math.PI - track * 180 / Math.PI) <= 0) { about = at(hour(s)); say(s, "tack"); }
      say(s, "wait 0.5"); continue;
    }
    if (!turned && b <= ENTRY_BEARINGS.spire + 3) turned = at(hour(s));
    if (turned) steer(ENTRY_BEARINGS.spire + Math.max(-30, Math.min(30, norm180(b - ENTRY_BEARINGS.spire) * 6)));
    if (turned && angleBetween("spire", "tree", me(s).ship) >= 84) break;
    say(s, "wait 0.5");
  }
  const { along, off } = line(s);
  return { about, turned, along: Math.round(along), off: Math.round(off), at: at(hour(s)) };
}

/** In by the marks, `west` metres to the west of them. */
function inBy(s: Session): { ended: string; widest: number; at: string } {
  const steer = helm(s);
  let widest = 0, said = "", furled = false, touched = "";
  while (line(s).along < -90 && hour(s) < 17.5) {
    const { along, off } = line(s);
    if (along > -1900) widest = Math.abs(off + west) > Math.abs(widest) ? Math.round(off + west) : widest;
    if (!furled && /have the sail off her now/.test(said)) { furled = true; say(s, "take in all sail"); }
    said += steer(PILOTS_LINE + Math.max(-25, Math.min(25, (off + west) * 0.4)));
    said += say(s, `wait ${every}`);
    if (me(s).ship.aground && !touched) touched = `${at(hour(s))} ${Math.round(-along)} m short, ${Math.round(off)} m`;
    if (touched && hour(s) > 17.4) break;
  }
  if (loud) console.log(said);
  const pool = line(s).along >= -170;
  return { ended: `${pool ? "in the pool" : me(s).ship.aground ? "aground" : "not in"}${touched ? `, touched ${touched}` : ""}`, widest, at: at(hour(s)) };
}

/** Out from the pool, begun at anchor with the work done, at ten past six. */
function outBy(s: Session): { ended: string; at: string } {
  const w = s.clock.world, v = ours(w);
  Object.assign(v.ship, onTheLine(0, 0)); Object.assign(v.ship, { heading: 348, u: 0, v: 0, r: 0 });
  w.t = 9.6 * 3600; w.shoreParties![0]!.where = "ashore";
  say(s, "take in all sail"); say(s, "let go the anchor"); say(s, "out sweeps"); say(s, "wait 6"); say(s, "steer north by west");
  if (way === "lights") say(s, "send the jolly boat to the bar with a lantern");
  while (hour(s) < 18.17) say(s, "wait 1");
  say(s, "weigh anchor");
  for (let i = 0; i < 14 && v.crew.moored; i++) say(s, "wait 1");
  if (way === "sail" && /Shall I\?/.test(say(s, "set the topsails"))) say(s, "yes");
  const steer = helm(s);
  let last = "";
  for (let i = 0; i < 260 && line(s).along > -2110 && !v.ship.aground; i++) {
    if (way === "lights") {
      const l = say(s, "how do the lights stand?"), to = /to the west/.test(l) ? "steer NW by N" : /to the east/.test(l) ? "steer N by E" : "steer N by W";
      if (to !== last) say(s, (last = to));
    } else steer(norm360(PILOTS_LINE + 180 - Math.max(-25, Math.min(25, (line(s).off + west) * 0.4))));
    say(s, `wait ${way === "lights" ? 1 : every}`);
  }
  return { ended: v.ship.aground ? `aground ${Math.round(line(s).along)} along, ${Math.round(line(s).off)} m` : line(s).along <= -2100 ? "out" : `still in at ${Math.round(line(s).along)}`, at: at(hour(s)) };
}

for (let seed = lo; seed <= (hi ?? lo); seed++) {
  const s = createSession(pilotsLevel(seed), { scenario: "pilots-channel", seed, autoPause: "off" });
  if (what === "out") { console.log(`seed ${seed}`, JSON.stringify(outBy(s))); continue; }
  const found = toTheEntry(s);
  console.log(`seed ${seed}`, JSON.stringify(found), ...(what === "in" ? [JSON.stringify(inBy(s))] : []));
}
