/**
 * Plays the first command through, by one plan at one seed, in real damage, and keeps the finished world: what the
 * evening scene is tried against (docs/design/scenes-in-pictures.md). A day is a real one, never written by hand.
 *
 *   npx tsx tools/scene/days/play.ts <straight|ruse>[-board][-brig] <seed> <out.json>
 *
 * `-board`: each escort that strikes is taken possession of by the cutter. `-brig`: only the gun-brig is fought.
 */
import { writeFileSync } from "node:fs";
import { startLevel } from "../../../src/cli/game.ts";
import { execute, type Session } from "../../../src/cli/session.ts";
import { ours, type World } from "../../../src/orders/world.ts";

const [plan, seed, out] = [process.argv[2]!, Number(process.argv[3]), process.argv[4]!];
const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null });
if ("error" in r) throw new Error(r.error);
const s: Session = r.session, w: World = s.clock.world, log: string[] = [];
w.damage = "real";
const say = (line: string) => { const o = execute(s, line); log.push(`> ${line}`, ...o); };
const until = (done: () => boolean, limit: number) => {
  const end = w.t + limit * 60;
  for (let t = -1; !done() && !w.convoy!.ended && w.t < end && w.t !== t;) { t = w.t; say("wait 1"); }
};
const state = (id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const beaten = (id: string) => !!w.ships.find((v) => v.id === id)?.rulings?.beaten;
const range = (id: string) => { const a = ours(w).ship, b = w.ships.find((v) => v.id === id)!.ship; return Math.hypot(a.x - b.x, a.y - b.y); };

if (plan.startsWith("ruse")) {
  for (const l of ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns", "keep station on her larboard beam, half a cable off"]) say(l);
  until(() => /On station, sir: half a cable on/.test(log.join("\n")), 60);
  say("hoist our colours");
  until(() => state("marie-jeanne") === "struck", 30);
  say("send the cutter to take possession of the Marie-Jeanne");
  until(() => state("marie-jeanne") === "taken", 30);
  say("wait 5");
} else for (const l of ["hoist our colours", "beat to quarters"]) say(l);
for (const id of plan.includes("-brig") ? ["Vigilante"] : ["Vigilante", "Furet"]) {
  const key = id.toLowerCase();
  if (id === "Vigilante") { say("close the Vigilante"); until(() => range(key) < 600, 90); say("run out the starboard guns"); say("run out the larboard guns"); }
  say(`fire at the ${id} as they bear`);
  say(`keep station on the ${id}'s larboard beam, half a cable off`);
  until(() => beaten(key), 150);
  if (plan.includes("-board") && beaten(key)) { say(`send the cutter to take possession of the ${id}`); until(() => state(key) === "taken", 40); }
}
until(() => false, 360);
writeFileSync(out, JSON.stringify({ plan, seed, world: w, log }));
const u = ours(w).rulings, c = w.convoy!;
console.log(plan, seed, "ended", c.ended, "killed", u?.killed ?? 0, "wounded", u?.wounded ?? 0, "beaten", c.vessels.filter((x) => beaten(x.id)).map((x) => x.id).join() || "-", "taken", c.vessels.filter((x) => x.state === "taken").map((x) => x.id).join() || "-",
  "\n  through", (u?.log ?? []).filter((x) => x.kind === "through").map((x) => `${x.sweep?.from.x.toFixed(1)}/${x.sweep?.from.y.toFixed(1)}${x.rakedFrom ? `(${x.rakedFrom})` : ""}`).join(" "), "\n  holes", JSON.stringify((u?.holes ?? []).map((h) => [h.z.toFixed(1), h.side, h.plugged !== undefined])));
