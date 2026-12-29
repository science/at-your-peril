/**
 * The sweeps ordered as the player types them (docs/design/sweeps.md, S4): the first command's Albatross, the Pelican,
 * becalmed. The master answers; at quarters the first lieutenant names the guns the men come from.
 */
import { flatCalm } from "../../src/weather/wind.ts";
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { sweepsMen, sweepsOut } from "../../src/orders/sweeps.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptGame } from "../support/kept.ts";

/** What was said, without who said it (the first command names its officers). */
const words = (lines: string[]) => lines.map((l) => l.replace(/^[^:]*: /, ""));
/** The speaker of the line saying this: "master", "first lieutenant". */
const who = (lines: string[], said: string) => {
  const by = lines.find((l) => l.endsWith(said))?.slice(0, -said.length).toLowerCase() ?? "";
  return /master/.test(by) ? "master" : /first lieutenant|1st lieut/.test(by) ? "first lieutenant" : by;
};

/** Wait a minute at a time, through whatever pauses the game, until `text` is said or `minutes` have gone. */
function waitFor(s: ReturnType<typeof createSession>, text: string, minutes: number): string {
  let said = "";
  for (let i = 0; i < minutes && !said.includes(text); i++) said += execute(s, "wait 1").join("\n") + "\n";
  return said;
}

/** The first command with the wind gone and the sea flat. */
function calm(): World {
  const w = createFirstCommand(1);
  flatCalm(w); // the level's breeze, which rises from half an hour in, put off (as --calm does)
  return w;
}

describe("the sweeps, ordered on deck", () => {
  it("out sweeps with the watch; reported out and manned; she gathers way; laid in, reported in", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    const ordered = execute(s, "out sweeps");
    expect(words(ordered)).toContain("Out sweeps, aye aye, sir. They'll be out in four minutes.");
    expect(who(ordered, "Out sweeps, aye aye, sir. They'll be out in four minutes.")).toBe("master");
    expect(words(execute(s, "man the sweeps"))).toContain("The sweeps are going out, sir: four minutes yet.");
    const out = execute(s, "wait 15").join("\n");
    expect(out).toContain("Sweeps out and manned, sir.");
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(1.5);
    expect(words(execute(s, "out sweeps"))).toContain("The sweeps are out and manned already, sir, and the men doing all they can.");
    expect(words(execute(s, "lay in the sweeps"))).toContain("In sweeps, aye aye, sir.");
    expect(execute(s, "wait 3").join("\n")).toContain("Sweeps laid in, sir.");
    expect(words(execute(s, "relieve the men at the sweeps"))).toContain("The sweeps are in, sir.");
  });

  it("at quarters the first lieutenant names the guns; half the sweeps cost fewer", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    execute(s, "beat to quarters");
    execute(s, "wait 3");
    const all = execute(s, "out sweeps");
    expect(words(all)).toContain("Out sweeps, aye aye, sir. They'll be out in four minutes.");
    const fl = words(all).find((l) => l.startsWith("The after guns"))!;
    expect(fl).toMatch(/^The after guns' crews are at the sweeps, sir\.(?: Their places at the guns are taken by the idlers(?: and the hands to spare)?(?: as far as they go)?\.)? That leaves the (\w+) aftermost pairs of guns without crews\.$/);
    expect(who(all, fl)).toBe("first lieutenant");
    expect(words(execute(s, "man half the sweeps"))).toEqual(["Half the sweeps, aye aye, sir: the rest of the men back to their stations."]);
  });

  // 75's agent UAT (seed 4, --calm): out at 08:17 with the watch, quarters beaten at 08:28, and the guns kept every man.
  it("out with the watch before the drum: at quarters the men come from the guns, and the first lieutenant says so", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    execute(s, "out sweeps");
    execute(s, "wait 3");
    const us = ours(w);
    const fromGuns = () => Object.entries(partyOf(us, "sweeps")!.from).filter(([k]) => k !== "watch" && k !== "surplus").reduce((n, [, x]) => n + x, 0);
    expect(fromGuns()).toBe(0);
    execute(s, "beat to quarters");
    let said = "";
    for (let i = 0; i < 4 && !said.includes("at the sweeps"); i++) said += execute(s, "wait 1").join("\n") + "\n";
    expect(words(said.split("\n")).join("\n")).toMatch(/The after guns' crews are at the sweeps, sir\.(?: Their places at the guns are taken by the idlers(?: and the hands to spare)?(?: as far as they go)?\.)? That leaves the \w+ aftermost pairs of guns without crews\./);
    expect(partyOf(us, "sweeps")!.from.watch ?? 0).toBe(0);
    expect(fromGuns()).toBeGreaterThan(0);
    expect(partyMen(partyOf(us, "sweeps"))).toBe(sweepsMen(us, "all"));
  });

  // 75's agent UAT (seed 4, --calm): "in fifteen seconds" and "Starboard guns run out, sir", with eight carronades
  // still in for want of crews.
  it("run out with the after guns' crews at the sweeps: the guns with no crews are named in the answer and the report", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    execute(s, "beat to quarters");
    let cleared = "";
    for (let i = 0; i < 15 && !cleared.includes("Cleared for action"); i++) cleared += execute(s, "wait 1").join("\n");
    execute(s, "out sweeps");
    const answer = words(execute(s, "run out the starboard guns")).join(" ");
    expect(answer).toMatch(/They'll be run out in .*\. The \w+ with no crews stay in\./);
    let said = "";
    for (let i = 0; i < 3 && !said.includes("run out, sir"); i++) said += words(execute(s, "wait 1")).join("\n") + "\n";
    expect(said).toMatch(/Starboard guns run out, sir, all but the \w+ with no crews\./);
  });

  // 75's agent UAT: nothing on the status line said the sweeps were out.
  it("the status line says how the sweeps stand: going out, out, half, laying in; nothing once in", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    const status = () => execute(s, "status").join("\n");
    expect(status()).not.toContain("sweeps");
    execute(s, "out sweeps");
    expect(status()).toContain("| getting the sweeps out |");
    execute(s, "wait 6");
    expect(status()).toContain("| sweeps out |");
    execute(s, "man half the sweeps");
    expect(status()).toContain("| half the sweeps out |");
    execute(s, "in sweeps");
    expect(status()).toContain("| laying in the sweeps |");
    execute(s, "wait 6");
    expect(status()).not.toContain("sweeps");
  });

  it("refused in a sea she cannot be pulled in", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    w.sea.waveHeight = 2;
    expect(words(execute(s, "out sweeps"))).toContain("We'll not pull her in this sea, sir.");
  });
});

/** Fifty-five minutes at the sweeps, by the normal auto-pause: played once, and the two tests of the men tiring go on from there. */
const nearlyTired = keptGame(() => createSession(calm(), { autoPause: "normal" }), (s) => {
  execute(s, "out sweeps");
  while (s.clock.world.t - ours(s.clock.world).sweeps!.fresh < 55 * 60) expect(execute(s, "wait 1").join("\n")).not.toContain("tiring");
});

describe("the officers offer the sweeps when they matter (S6)", () => {
  it("becalmed with no way on, the master asks to get the sweeps out; yes gets them out", () => {
    const w = calm(), s = createSession(w, { autoPause: "normal" });
    ours(w).ship.u = 0;
    expect(waitFor(s, "Shall I get the sweeps out?", 5)).toContain("She'll not answer her helm in this, sir. Shall I get the sweeps out?");
    expect(words(execute(s, "yes")).join(" ")).toContain("Out sweeps, aye aye, sir.");
    expect(sweepsOut(ours(w))).toBe(true);
  });

  it("with a breeze come and the sails drawing, the master asks to lay them in", () => {
    const w = calm(), s = createSession(w, { autoPause: "normal" });
    execute(s, "out sweeps");
    execute(s, "wait 6");
    w.wind.meanSpeed = knots(14);
    expect(waitFor(s, "Shall I lay in the sweeps?", 20)).toContain("The sails are doing the work now, sir. Shall I lay in the sweeps?");
  });

  // The station keeper making and shortening sail every few minutes in the breeze, his clock ran from the latest change
  // and the offer never came due (found in the demo): it runs from when he saw it, as for flogging canvas.
  it("the sails drawing, he asks to lay them in though the sail is changed every minute", () => {
    const w = calm(), s = createSession(w, { autoPause: "normal" });
    execute(s, "out sweeps");
    execute(s, "wait 6");
    w.wind.meanSpeed = knots(14);
    let said = "";
    for (let i = 0; i < 12 && !said.includes("Shall I lay in the sweeps?"); i++) {
      execute(s, i % 2 ? "make all sail" : "make plain sail");
      said += execute(s, "wait 1").join("\n") + "\n";
    }
    expect(said).toContain("The sails are doing the work now, sir. Shall I lay in the sweeps?");
  });

  it("the men tiring, he asks to relieve them though the sail is changed every minute", () => {
    const { s } = nearlyTired(), w = s.clock.world;
    while (w.t - ours(w).sweeps!.fresh < 58 * 60) execute(s, "wait 1");
    let said = "";
    for (let i = 0; i < 12 && !said.includes("tiring"); i++) {
      execute(s, i % 2 ? "make all sail" : "make plain sail");
      said += execute(s, "wait 1").join("\n") + "\n";
    }
    expect(said).toContain("The men at the sweeps are tiring, sir.");
  });

  it("after an hour at the sweeps, the first lieutenant asks to relieve the men; yes sends fresh hands", () => {
    const { s } = nearlyTired(), w = s.clock.world;
    expect(waitFor(s, "tiring", 20)).toContain("The men at the sweeps are tiring, sir. Shall I relieve them with fresh hands?");
    expect(words(execute(s, "yes")).join(" ")).toContain("Fresh hands to the sweeps, aye aye, sir.");
    expect(w.t - ours(w).sweeps!.fresh).toBeLessThan(1);
  });

  it("at quarters, yes to relieving the men says what it costs the guns, as the order does (the agent's UAT, 2026-12-19: eight guns a side silenced, untold)", () => {
    const w = calm(), s = createSession(w, { autoPause: "normal" });
    execute(s, "beat to quarters");
    execute(s, "no"); // the spare topsails
    execute(s, "wait 7");
    execute(s, "out sweeps");
    expect(waitFor(s, "tiring", 75)).toContain("tiring");
    const yes = words(execute(s, "yes")).join(" ");
    expect(yes).toContain("Fresh hands to the sweeps, aye aye, sir.");
    // Only the pairs this draw leaves without a crew are named (T131 item 5), not those the sweeps already had.
    expect(yes).toMatch(/Fresh men from the after guns' crews are at the sweeps, sir\.(?: Their places at the guns are taken by the idlers(?: and the hands to spare)?(?: as far as they go)?\.)? That leaves the (?:aftermost pair of guns without a crew|\w+ aftermost pairs of guns without crews)\./);
  });

  it("at quarters in a calm, a French brig with long guns beyond our carronades' reach: the first lieutenant offers to sweep down on her", () => {
    const w = calm(), s = createSession(w, { autoPause: "normal" });
    const me = ours(w), her = w.ships.find((v) => v.id === "vigilante")!;
    her.ship.x = me.ship.x; her.ship.y = me.ship.y + 0.6 * reachOf(her.cls).long + 0.4 * reachOf(me.cls).carronade;
    expect(Math.hypot(her.ship.x - me.ship.x, her.ship.y - me.ship.y)).toBeGreaterThan(reachOf(me.cls).carronade);
    execute(s, "beat to quarters");
    // The first lieutenant asks first whether to get the spare topsails up: one question at a time.
    expect(waitFor(s, "spare topsails", 3)).toContain("Shall I have them got up into the tops");
    execute(s, "no");
    expect(waitFor(s, "has the range of us", 5)).toContain("The Vigilante has the range of us, sir, and there's no wind to close her. Shall we sweep down on her? It will cost the after guns' crews.");
  });
});

describe("closing under sweeps in a calm", () => {
  it("ordered to close the Vigilante, the master steers for her under the sweeps: no going about, and she gathers way", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    const us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!;
    // A mile and a quarter from her, the whole French squadron brought nearer together.
    const d = Math.hypot(vig.ship.x - us.ship.x, vig.ship.y - us.ship.y), k = 1 - (12 * 185.2) / d;
    const dx = (vig.ship.x - us.ship.x) * k, dy = (vig.ship.y - us.ship.y) * k;
    for (const v of w.ships) if (v !== us && v.officer?.kind !== "boat") { v.ship.x -= dx; v.ship.y -= dy; }
    execute(s, "out sweeps");
    execute(s, "wait 5");
    execute(s, "close the Vigilante");
    // Under sweeps there is no wind's eye: no tacking her, and the sweeps' push goes into way, not into turning her
    // back and forth (before, closing her made half a knot).
    const way: number[] = [];
    for (let i = 0; i < 30; i++) {
      execute(s, "wait 1");
      expect(us.crew.manoeuvre).toBeNull();
      way.push(toKnots(us.ship.u));
    }
    expect(Math.max(...way.slice(15))).toBeGreaterThan(1.2);
    expect(us.crew.manoeuvre).toBeNull();
  });
});
