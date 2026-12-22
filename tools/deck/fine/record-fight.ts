/**
 * Records the first command's fight, by its own demo plan (test/cli/first-command-real.test.ts), from the approach to the gun-brig until she
 * has struck and a few minutes more, for the new view to be watched through (docs/design/the-naval-view.md). Large, so kept out of git.
 *
 *   npx tsx tools/deck/fine/record-fight.ts [out file]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { startLevel } from "../../../src/cli/game.ts";
import { execute } from "../../../src/cli/session.ts";
import type { World } from "../../../src/orders/world.ts";
import { captainFrame, type PovFrame } from "../../../src/present/captain-frame.ts";

const out = process.argv[2] ?? "tools/deck/fine/raw/days/fight.json.gz";
const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
if ("error" in r) throw new Error(r.error);
const s = r.session, w0 = s.clock.world; w0.damage = "real";
const frames: PovFrame[] = [], words: { t: number; lines: string[] }[] = []; let keeping = false, all = "";
s.observers.push((w) => { if (keeping) frames.push(captainFrame(w)); });
const say = (line: string) => { const l = execute(s, line); all += `${l.join("\n")}\n`; if (keeping) words.push({ t: s.clock.world.t, lines: l }); };
const until = (done: (w: World) => boolean, limit: number) => { const end = s.clock.world.t + limit * 60; while (!done(s.clock.world) && s.clock.world.t < end) { const t = s.clock.world.t; say("wait 1"); if (s.clock.world.t === t) break; } };
const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state, ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const range = (w: World, id: string) => Math.hypot(w.ships[0]!.ship.x - ship(w, id).ship.x, w.ships[0]!.ship.y - ship(w, id).ship.y);

for (const l of ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns", "keep station on her larboard beam, half a cable off"]) say(l);
until(() => /On station, sir: half a cable on [^.]*'s larboard beam\./.test(all), 60);
say("hoist our colours"); until((w) => state(w, "marie-jeanne") === "struck", 30);
say("send the cutter to take possession of the Marie-Jeanne"); until((w) => state(w, "marie-jeanne") === "taken", 30);
say("wait 5"); say("close the Vigilante"); until((w) => range(w, "vigilante") < 900, 90); keeping = true; until((w) => range(w, "vigilante") < 600, 30);
for (const l of ["run out the starboard guns", "run out the larboard guns", "fire at the Vigilante as they bear", "keep station on the Vigilante's larboard beam, half a cable off"]) say(l);
until((w) => !!ship(w, "vigilante").rulings?.beaten, 150); say("wait 4");

mkdirSync(dirname(out), { recursive: true });
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e3) / 1e3 : v);
writeFileSync(out, gzipSync(JSON.stringify({ day: "fight", frames, words }, round)));
const t0 = frames[0]!.t; console.log(out, frames.length, "frames,", Math.round((frames.at(-1)!.t - t0) / 6) / 10, "minutes");
let was = ""; for (const f of frames) { const her = f.things.find((t) => t.id === "vigilante") as Record<string, unknown> | undefined, now = JSON.stringify({ own: f.own.sails.length, lost: (f.own as { lost?: unknown }).lost, hers: her && { set: her.set, colours: her.colours, harm: her.harm, lost: her.lost, struck: her.struck } }); if (now !== was) { was = now; console.log(Math.round(f.t - t0), her ? Math.round(Math.hypot(her.dx as number, her.dy as number)) : "-", now.slice(0, 330)); } }
for (const x of words) for (const l of x.lines) if (/^\[/.test(l)) console.log(Math.round(x.t - t0), l.slice(0, 170));
