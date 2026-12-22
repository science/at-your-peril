/**
 * Records a few minutes of the anchorage level's gale at its height, the brig clear of the land and under close-reefed topsails, for the
 * new view's heavy weather (docs/design/the-naval-view.md). Kept out of git.
 *
 *   npx tsx tools/deck/fine/record-gale.ts [out file]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { startLevel } from "../../../src/cli/game.ts";
import { execute } from "../../../src/cli/session.ts";
import { captainFrame, type PovFrame } from "../../../src/present/captain-frame.ts";

const out = process.argv[2] ?? "tools/deck/fine/raw/days/gale.json.gz";
const r = startLevel("anchorage", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
if ("error" in r) throw new Error(r.error);
const s = r.session, frames: PovFrame[] = [], words: { t: number; lines: string[] }[] = []; let keeping = false;
s.observers.push((w) => { if (keeping) frames.push(captainFrame(w)); });
const say = (line: string) => { const l = execute(s, line); if (keeping) words.push({ t: s.clock.world.t, lines: l }); console.log(Math.round(s.clock.world.t), line, "|", l.join(" / ").slice(0, 260)); };
for (const l of ["full and by", "wait 60", "close reef the topsails", "wait 60", "wait 60", "wait 60"]) say(l);
keeping = true; for (let i = 0; i < 4; i++) say("wait 1");
mkdirSync(dirname(out), { recursive: true });
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e3) / 1e3 : v);
writeFileSync(out, gzipSync(JSON.stringify({ day: "gale", frames, words }, round)));
const f = frames.at(-1)!; console.log(out, frames.length, JSON.stringify({ wind: f.wind, sea: f.sea, heading: f.own.heading, speed: f.own.speed, heel: f.own.heel, sky: f.sky, set: f.own.sails.filter((x) => x.stage === "set").map((x) => `${x.id} ${x.reef}`), things: f.things.length }));
