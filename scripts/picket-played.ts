/**
 * Level 3's morning as it is played (docs/design/level-3-the-fight.md): through the session, with every officer speaking. The captain gives Mr Ashby's orders, and answers
 * "shall I?" and "shall we?" by --says. She is held if she is still fighting, within seven cables, twenty minutes after she was brought to action. `scripts/picket.ts` has the officers
 * silent, and so misses what an answer to the master does to the meeting: it gave twenty mornings of twenty-four where this gave fifteen.
 *
 *   npx tsx scripts/picket-played.ts --from <seed> [--says yes|no|none] [--trace]
 */
import { createSession, execute } from "../src/cli/session.ts";
import { picketLevel } from "../src/cli/picket-level.ts";
import { rangeTo } from "../src/core/relative.ts";
import { CABLE, toKnots } from "../src/core/units.ts";
import { norm180 } from "../src/core/angles.ts";
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]!; };
const seed = Number(arg("--from", "1")), says = arg("--says", "yes"), trace = process.argv.includes("--trace");
const s = createSession(picketLevel(seed), { scenario: "picket", seed, autoPause: "normal" }), w = s.clock.world, me = w.ships[0]!, v = w.ships[1]!;
const clock = (of = w.t) => { const t = of - 86400 + 8 * 3600; return `${Math.floor(t / 3600)}.${String(Math.floor(t / 60) % 60).padStart(2, "0")}`; };
const across = () => Math.round(Math.abs(norm180(me.ship.heading - v.ship.heading)));
let angle = 0, met = "", all = "", least = Infinity, asked: string[] = [], tacks: string[] = [], was = false, action: number | undefined, how = "never";
const say = (x: string) => { const r = execute(s, x).join("\n"); all += r; if (trace) console.log(`> ${x}\n${r}`); return r; };
for (let i = 0; i < 12 && !/Now why should she do that/.test(all); i++) say("next");
for (const x of ["beat to quarters", "make all plain sail", "intercept the strange sail", "run out the guns", "fire as they bear"]) say(x);
for (let i = 0; i < 400; i++) {
  const r = rangeTo(me.ship, v.ship); if (r < least) { least = r; angle = across(); }
  const m = me.crew.manoeuvre?.kind === "tack"; if (m && !was) tacks.push(clock()); was = m;
  if (action === undefined && w.picket!.mood === "fighting") { action = w.t; met = `, ${(r / CABLE).toFixed(1)} cables off and ${across()} degrees between their courses`; }
  if (action !== undefined && w.t - action >= 1200) { how = w.picket!.mood === "fighting" && r < 7 * CABLE || w.picket!.watch?.fought ? "held" : "got away after all"; break; }
  if (w.picket!.watch?.over || w.picket!.watch?.fought) { how = w.picket!.watch.fought ? "held" : w.picket!.watch.over!.how; break; }
  if (w.t > 86400 + 2 * 3600) break;
  const out = say("wait 1"), q = out.match(/[^.\n]*\?[^\n]*/g)?.filter((x) => /Shall I|Shall we/.test(x)) ?? [];
  if (q.length) { asked.push(`${clock()} ${q[0]!.trim().slice(0, 110)}`); if (says !== "none") say(says); }
}
console.log(`${how}: seed ${seed}, says ${says}; nearest ${(least / CABLE).toFixed(1)} cables, ${angle} degrees between their courses; in action ${action === undefined ? "never" : clock(action)}${met}; tacks ${tacks.join(" ") || "none"}; asked: ${asked.slice(0, 5).join(" / ")}; order at the end ${me.order?.spec.kind ?? "none"}; courses ${across()} apart, ${toKnots(me.ship.u).toFixed(1)} to ${toKnots(v.ship.u).toFixed(1)} kn`);
