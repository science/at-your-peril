/**
 * Records three minutes close in under the Cap d'Erquy, on the pilotage level's own day (src/cli/pilotage-level.ts), to see the land in the
 * new view (docs/design/the-naval-view.md): the Pelican's class a mile north-west of the cape, standing south-west along the shore.
 *
 *   npx tsx tools/deck/fine/record-land.ts [metres east] [metres north] [heading]
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createSession, execute } from "../../../src/cli/session.ts";
import { pilotageTrial } from "../../../src/cli/pilotage-level.ts";
import { depthAt } from "../../../src/coast/coast.ts";
import { placeAt } from "../../../src/coast/places.ts";
import { ours } from "../../../src/orders/world.ts";
import { landOf } from "../../../src/present/land.ts";
import { captainFrame, type PovFrame } from "../../../src/present/captain-frame.ts";

const [dx, dy, heading] = [process.argv[2] ?? "-1100", process.argv[3] ?? "700", process.argv[4] ?? "215"].map(Number) as [number, number, number];
const world = pilotageTrial(5, { par: false }), cape = placeAt(world, "cap-erquy"), me = ours(world).ship;
me.x = cape.x + dx; me.y = cape.y + dy; me.heading = heading;
const session = createSession(world, { autoPause: "off", seed: 5 }), frames: PovFrame[] = [], words: { t: number; lines: string[] }[] = [];
execute(session, `steer ${heading}`); execute(session, "wait 1");
session.observers.push((w) => { frames.push(captainFrame(w)); });
words.push({ t: world.t, lines: execute(session, "wait 3") });
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v);
writeFileSync("tools/deck/fine/days/land.json.gz", gzipSync(JSON.stringify({ day: "land", frames, words, land: landOf(world) }, round)));
const f = frames[0]!;
console.log(frames.length, "frames; depth", depthAt(world, me).toFixed(1), "m; speed", f.own.speed, Object.keys(f), "cape bears", (Math.atan2(cape.x - me.x, cape.y - me.y) * 180 / Math.PI).toFixed(0), "aground", JSON.stringify(words[0]!.lines).slice(0, 600));
