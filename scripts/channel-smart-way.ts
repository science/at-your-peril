/**
 * The pilot's channel by a captain who has thought of it (the-pilots-channel.md, "The smart way"): npx tsx scripts/channel-smart-way.ts <output prefix> 1,2,3 [cutter|both|quick|pool]
 * As told, till the first lieutenant keeps the boat alongside for the tide. Then the boat is sent in once more, the ship weighs at once and goes out, and she meets her outside.
 * `both`: the jolly boat goes for a load as well, and lights nothing. `quick`: both boats at it from the first, and then the same. `pool`: both boats from the first, and no plan: as told
 * from when they are kept alongside. Compare scripts/channel-as-told.ts at the same seeds.
 */
import { writeFileSync } from "node:fs";
import { pilotsLevel } from "../src/cli/pilots-level.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { ours } from "../src/orders/world.ts";
import { marksAsSeen } from "../src/orders/channel-sight.ts";
import { channelStage } from "../src/orders/channel.ts";
import { soldiersOf } from "../src/orders/ferry.ts";
for (const seed of process.argv[3]!.split(",").map(Number)) {
  const way = process.argv[4] ?? "cutter", first = way === "quick" || way === "pool", both = way === "both" || way === "quick";
  const w = pilotsLevel(seed), s = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" }), all: string[] = [];
  let ground = 0, told = "", said = "", sent = false;
  const say = (line: string) => { const t = execute(s, line).join("\n"); all.push(`> ${line}`, t); if (!ground && ours(w).ship.aground) ground = 8 + w.t / 3600; return t; };
  const spoken = () => said.split("\n").filter((l) => /^\[\d\d:\d\d\]/.test(l)), turn = (l: string) => { said = say(l); };
  say("lay off the entry for me"); say("take us in");
  for (let i = 0, t0 = w.t; i < 260 && !s.dayEnded && w.t - t0 < 12 * 3600; i++) {
    const last = spoken().at(-1) ?? "", his = spoken().filter((l) => /Pilot\)?:/.test(l)).at(-1) ?? "", steer = his === last ? /[Ss]teer ([a-z -]+?)(?: now| till|,|\.)/.exec(his) : null;
    if (/[Gg]et the sail off her|[Hh]ave the sail off her now/.test(his)) say("take in all sail");
    if (/lost her way/.test(his) && !ours(w).crew.moored && marksAsSeen(w)!.spire < 60) { say("set the topsails"); turn("next 10"); continue; }
    if (/nearing the pool/.test(his)) say("tell me when the spire and the mill are 64 degrees apart");
    if ((/Mark! .* 64 degrees apart/.test(said) || /in the pool, Captain|through the middle of the pool/.test(his) || (/lost her way/.test(his) && marksAsSeen(w)!.spire >= 60)) && !ours(w).crew.moored) { turn("let go the anchor"); continue; }
    // The plan: the last load fetched while she goes out.
    if (way !== "pool" && !sent && /kept her alongside/.test(said) && channelStage(w) === "pool") {
      sent = true; say(both ? "send both boats back for one more load and meet them outside the bar" : "send the cutter for one more load and meet her outside the bar"); say("weigh anchor"); turn("steer north by west"); continue;
    }
    if (w.officers.inquiry) {
      const jolly = /pilot would go in the jolly boat/.test(said) && both;
      turn(jolly ? "no" : "yes"); if (!s.dayEnded && !w.officers.inquiry) turn("next 10"); continue;
    }
    if (steer) { say(`steer ${steer[1]}`); turn("next 10"); continue; }
    const now = say("what do I do now?"), order = [...now.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; ")[0]!.trim();
    if (order && order !== told && order !== "next") { told = order; said = say(first && order === "bring off the soldiers" ? "send both boats for the soldiers" : order); if (w.officers.inquiry || s.dayEnded) continue; } else told = "";
    turn("next 10");
  }
  writeFileSync(`${process.argv[2]}-${seed}.txt`, all.join("\n"));
  console.log("SEED", seed, "ended", w.service?.ended, "aboard", soldiersOf(w)?.ferried?.aboard, "sent", sent, "aground", ground.toFixed(2), "at", (8 + w.t / 3600).toFixed(2));
}
