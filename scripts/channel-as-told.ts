/**
 * The pilot's channel by a captain who does only what his officers tell him (the-pilots-channel.md, "Played as told"): npx tsx scripts/channel-as-told.ts <output prefix> 1,2,3 [outside]
 * With `outside`, by the safe way: anchored outside the sands from the first, and the boats sent in.
 * One line for each evening, and its transcript in <output prefix>-<seed>.txt. About three minutes for five evenings.
 */
import { writeFileSync } from "node:fs";
import { pilotsLevel } from "../src/cli/pilots-level.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { ours } from "../src/orders/world.ts";
import { soldiersOf } from "../src/orders/ferry.ts";
import { marksAsSeen } from "../src/orders/channel-sight.ts";
import { channelStage } from "../src/orders/channel.ts";
/** Does what the officers put to him: yes to a question; the order in brackets; and in the channel the course the pilot gives. */
function obey(s: ReturnType<typeof createSession>, say: (l: string) => string): void {
  const w = s.clock.world, t0 = w.t; let told = "", said = "";
  const spoken = () => said.split("\n").filter((l) => /^\[\d\d:\d\d\]/.test(l));
  const turn = (l: string) => { said = say(l); };
  for (let i = 0; i < 260 && !s.dayEnded && w.t - t0 < 12 * 3600; i++) {
    const last = spoken().at(-1) ?? "", his = spoken().filter((l) => /Pilot\)?:/.test(l)).at(-1) ?? "", steer = his === last ? /[Ss]teer ([a-z -]+?)(?: now| till|,|\.)/.exec(his) : null;
    if (/[Gg]et the sail off her|[Hh]ave the sail off her now/.test(his)) say("take in all sail");
    if (/lost her way/.test(his) && !ours(w).crew.moored && marksAsSeen(w)!.spire < 60) { say("set the topsails"); turn("next 10"); continue; }
    if (/nearing the pool/.test(his)) say("tell me when the spire and the mill are 64 degrees apart");
    if ((/Mark! .* 64 degrees apart/.test(said) || /in the pool, Captain|through the middle of the pool/.test(his) || (/lost her way/.test(his) && marksAsSeen(w)!.spire >= 60)) && !ours(w).crew.moored) { turn("let go the anchor"); continue; }
    if (w.officers.inquiry) { turn("yes"); if (!s.dayEnded && !w.officers.inquiry) turn("next 10"); continue; }
    if (steer) { say(`steer ${steer[1]}`); turn("next 10"); continue; }
    const now = say("what do I do now?"), order = [...now.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; ")[0]!.trim();
    if (order && order !== told && order !== "next") { told = order; said = say(order); if (w.officers.inquiry || s.dayEnded) continue; } else told = "";
    turn("next 10");
  }
}
for (const seed of process.argv[3]!.split(",").map(Number)) {
  const w = pilotsLevel(seed), s = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" }), all: string[] = [];
  let pool = 0, ground = 0; const look = () => { const h = 8 + w.t / 3600; if (!pool && channelStage(w) === "pool" && ours(w).crew.moored) pool = h; if (!ground && ours(w).ship.aground) ground = h; };
  const say = (line: string) => { const said = execute(s, line).join("\n"); all.push(`> ${line}`, said); look(); return said; };
  if (process.argv[4] === "outside") say("anchor outside the sands and send the boats in"); else { say("lay off the entry for me"); say("take us in"); }
  obey(s, say);
  writeFileSync(`${process.argv[2]}-${seed}.txt`, all.join("\n"));
  console.log("SEED", seed, "ended", w.service?.ended, "brought", soldiersOf(w)?.ferried?.aboard, "hurt", soldiersOf(w)?.ferried?.hurtAboard ?? 0, "pool", pool.toFixed(2), "aground", ground.toFixed(2), "at", (8 + w.t / 3600).toFixed(2), "lines", all.length / 2);
}
