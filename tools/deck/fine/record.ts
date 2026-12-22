/**
 * Records the morning the new view of the deck is drawn from (docs/design/the-naval-view.md): the Pelican under way in force 5 with a
 * French gun-brig two cables to leeward, as the game's own engine sails and fights it, on a real date so that the sky has a sun in it.
 * It keeps the captain's frames only, ten to the second of the engine's twenty, with the words said.
 *
 *   npx tsx tools/deck/fine/record.ts [forenoon|dusk|night|fog] [out file]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { estimateWeatherliness, issueOrder } from "../../../src/orders/orders.ts";
import { addVessel, createWorld } from "../../../src/orders/world.ts";
import { showColours } from "../../../src/orders/colours.ts";
import { beatToQuarters } from "../../../src/orders/quarters.ts";
import { fireBroadside, fireAsTheyBear, setGunTarget } from "../../../src/orders/firing.ts";
import { runOut } from "../../../src/orders/guns.ts";
import { createSession, execute } from "../../../src/cli/session.ts";
import { captainFrame, type PovFrame } from "../../../src/present/captain-frame.ts";
import { ALBATROSS } from "../../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../../src/ship/classes/gun-brig.ts";
import { CABLE } from "../../../src/core/units.ts";

const which = process.argv[2] ?? "forenoon", out = process.argv[3] ?? `tools/deck/fine/days/${which}.json.gz`;
const WIND = { from: 255, kn: which === "fog" ? 9 : 19 }, HEADING = 345;
/** Minutes of preparation before the recording: cleared for action, on station, guns run out. */
const BEFORE = 14;
const start = which === "dusk" ? 10.12 * 3600 : which === "night" ? 13.5 * 3600 : 0.6 * 3600;

const world = createWorld({
  cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: HEADING, speedKn: 6, wind: WIND, seed: 5, t: start - BEFORE * 60,
  origin: { lat: 48.6, lon: -5.6 }, epoch: Date.UTC(1796, 2, 24, 8, 22),
  weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND.kn),
});
world.damage = "real";
if (which === "fog") world.visibility = { clear: 700 };
issueOrder(world, { kind: "steer", heading: HEADING });
const beam = ((HEADING + 82) * Math.PI) / 180;
const her = addVessel(world, { id: "vigilante", cls: GUN_BRIG, name: "Vigilante", preset: "topsails", heading: HEADING, speedKn: 5, x: Math.sin(beam) * 2 * CABLE, y: Math.cos(beam) * 2 * CABLE, weatherliness: estimateWeatherliness(GUN_BRIG, "plain sail", WIND.kn) });
her.nation = "french";
showColours(her, "own");
issueOrder(world, { kind: "steer", heading: HEADING }, her);

const session = createSession(world, { autoPause: "off", seed: 5 });
const say = (line: string) => { const r = execute(session, line); if (process.env.SAY) console.log(`> ${line}`, r); return r; };
const frames: PovFrame[] = [], words: { t: number; lines: string[] }[] = [];
let keeping = false;
session.observers.push((w) => { if (keeping) frames.push(captainFrame(w)); });

say("hoist our colours");
say("beat to quarters");
beatToQuarters(world, her);
say("keep station on her larboard beam, two cables off");
say(`wait ${BEFORE - 5}`);
say("run out the starboard guns");
runOut(world, "larboard", her);
setGunTarget(world, "pelican", her);
say("wait 5");
keeping = true;
const go = (minutes: number) => { const lines = say(`wait ${minutes}`); words.push({ t: world.t, lines }); };
go(1);
words.push({ t: world.t, lines: say("fire a broadside at the Vigilante") });
go(0.5);
fireBroadside(world, "larboard", her);
go(0.5);
words.push({ t: world.t, lines: say("fire as they bear at the Vigilante") });
fireAsTheyBear(world, her);
go(2);

mkdirSync(dirname(out), { recursive: true });
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v);
writeFileSync(out, gzipSync(JSON.stringify({ day: which, frames, words }, round)));
const f = frames[0]!, t = f.things[0];
console.log("she shows", her.colours, her.nation);
console.log(out, frames.length, "frames", `${f.t}..${frames.at(-1)!.t}`, "wind", f.wind.force, "sea", f.sea, "sky", f.sky, "own", { speed: f.own.speed, heel: f.own.heel }, "her", t && { bearing: (Math.atan2(t.dx, t.dy) * 180) / Math.PI, range: Math.hypot(t.dx, t.dy), set: t.set?.length, name: t.name });
console.log("shot in flight in", frames.filter((x) => x.shot.length).length, "frames; first", frames.find((x) => x.shot.length)?.t);
