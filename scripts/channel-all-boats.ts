/**
 * A night in the pool with the boats sent in as early as may be (docs/design/all-her-boats.md): how many of the soldiers come off, by what hour, and in which boat.
 *
 *   npx tsx scripts/channel-all-boats.ts [--boats cutter,jolly|cutter,jolly,launch] [--from aboard|cleared|towed] [--at 16.25] [--seeds 1-3] [--told] [-v]
 *
 * Begun at anchor in the pool at `--at`, the boats aboard, cleared away, or in tow. Each is sent in with her crew alone as soon as she lies ready, before the friends' light; the four go in the cutter
 * when it has been seen. After that the captain does what his first lieutenant puts to him, till the water has left the beach. With `--told` he sends nobody early and does only what he is told.
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { pilotsLevel } from "../src/cli/pilots-level.ts";
import { onTheLine, PILOTS_LINE } from "../src/coast/pilots-bay.ts";
import { boatVessel } from "../src/orders/boats.ts";
import { boatOfficerOf } from "../src/orders/boat-officer.ts";
import { soldiersOf } from "../src/orders/ferry.ts";
import { FOUND } from "../src/orders/hurt-first.ts";
import { ours } from "../src/orders/world.ts";

const arg = (name: string, or: string): string => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const boats = arg("boats", "cutter,jolly").split(","), from = arg("from", "aboard"), begins = Number(arg("at", "16.25")), told = process.argv.includes("--told"), loud = process.argv.includes("-v");
const [lo, hi] = arg("seeds", "1-3").split("-").map(Number) as [number, number | undefined];
const NAME: Record<string, string> = { cutter: "cutter", jolly: "jolly boat", launch: "launch" }, ID: Record<string, string> = { cutter: "first-cutter", jolly: "jolly-boat", launch: "launch" };
const clock = (h: number): string => `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

function night(seed: number): string {
  const w = pilotsLevel(seed), me = ours(w), s: Session = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" });
  const hour = () => 8 + w.t / 3600, all: string[] = [];
  const say = (line: string): string => { const said = execute(s, line).join("\n"); all.push(`[${clock(hour())}] > ${line}`, said); return said; };
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  delete w.reckoned; delete w.channel!.planning;
  // Readied or put in tow beforehand: the clock is set to the hour of her anchoring when it is done, as if it had been done outside.
  w.t = (begins - 9) * 3600;
  if (from !== "aboard") for (const b of boats) {
    say(from === "towed" ? `tow the ${NAME[b]}` : `clear away the ${NAME[b]}`);
    for (let i = 0; i < 60 && !(from === "towed" ? boatOfficerOf(boatVessel(w, ID[b]))?.duty === "in-tow" : me.boats.boats[ID[b]!]!.stage === "cleared away"); i++) say(w.officers.inquiry ? "no" : "wait 0.5");
  }
  w.t = (begins - 8) * 3600;
  say("let go the anchor");
  const men = () => soldiersOf(w);
  // One line for each time that the count of those aboard went up.
  const came: string[] = []; let last = men()?.ferried?.aboard ?? 0, four = 0, light = 0, sent = "", done = "", end = 0;
  const look = (): void => {
    const n = men()?.ferried?.aboard ?? 0;
    if (n > last) { came.push(`${clock(hour())} ${n}`); end = hour(); last = n; }
    if (!light && w.lanterns?.[0]?.watch?.reported !== undefined) light = hour();
    if (!four && w.shoreParties!.find((p) => p.kind === "passengers")?.where === "ashore") four = hour();
  };
  const turn = (line: string): string => { const x = say(line); look(); return x; };
  const early = new Set<string>();
  for (let i = 0; i < 900 && !s.dayEnded && hour() < 21; i++) {
    if (!told && !light) for (const b of boats) {
      const id = ID[b]!;
      if (early.has(id)) continue;
      const said = turn(`send the ${NAME[b]} in with her crew alone`), v = boatVessel(w, id);
      if (/aye aye/i.test(said) || (v && boatOfficerOf(v)?.duty !== "in-tow" && me.boatRope?.vessel !== id)) { early.add(id); sent += ` ${NAME[b]} ${clock(hour())}`; }
    }
    if (w.officers.inquiry) { turn("yes"); continue; }
    const now = say("what do I do now?"), order = [...now.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; ")[0]!.trim();
    if (order && order !== done && !/^next|weigh|stand out|sweeps|turn her/.test(order)) { done = order; turn(order); if (w.officers.inquiry) continue; } else done = "";
    turn("wait 1");
  }
  if (loud) console.log(all.join("\n"));
  return `seed ${seed}: ${last} of ${FOUND.count} aboard, ${men()?.ferried?.hurtAboard ?? 0} of them hurt, the last at ${clock(end)}; light seen ${light ? clock(light) : "never, for the boats had met their friends"}, the four ashore ${clock(four)}; sent early:${sent || " none"}; ${came.join(", ")}`;
}
console.log(`${told ? "as told" : "as early as may be"}: ${boats.join(", ")}, ${from}, at anchor at ${clock(begins)}`);
for (let seed = lo; seed <= (hi ?? lo); seed++) console.log(night(seed));
