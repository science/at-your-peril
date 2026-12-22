/**
 * T36 in the first command, through the REPL at seed 1, as the demo script plays it (first-command-demo.test.ts):
 * the cutter hoisted out and towed astern before the escorts are engaged, and when the Marie-Jeanne strikes she is
 * sent from tow. She is away in about two minutes from the order: lowered from her davits (T35) she takes about four.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { hoistOnHerBeam, untilSheStandsToUs } from "./ruse.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, type World } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};

/** "wait 1" until `done`, up to `limit` minutes; what was printed meanwhile. */
const until = (s: Session, done: (w: World) => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) say(s, "wait 1", log);
  return log.slice(from).join("\n");
};
/** "wait 1" until `done`, up to `limit` seconds: the time it took is measured to the minute. */
const finely = (s: Session, done: (w: World) => boolean, limit: number) => {
  const end = s.clock.world.t + limit;
  while (!done(s.clock.world) && s.clock.world.t < end) execute(s, "wait 1");
};

const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const away = (w: World) => officerOf(w, "first-cutter")?.duty === "possessing";

function toTheStrike(tow: boolean): { s: Session; log: string[] } {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const s = r.session, log: string[] = [];
  say(s, "hoist French colours", log);
  say(s, "beat to quarters", log);
  say(s, "close the Marie-Jeanne", log);
  untilSheStandsToUs((line) => say(s, line, log));
  say(s, "run out the guns", log);
  say(s, "keep station on the Marie-Jeanne's larboard beam, half a cable off", log);
  // Towed before the escorts are engaged: with way on she is lowered when the way comes off, beside the merchant.
  if (tow) expect(say(s, "hoist out the cutter and tow her astern", log)).toContain("Hoist out the cutter and veer her astern, aye aye, sir.");
  hoistOnHerBeam(s, (x, line) => say(x, line, log));
  // She strikes after running a little (T114): hove to beside her, the cutter is sent with the way off, from tow or davits.
  say(s, "heave to", log);
  until(s, (w) => Math.hypot(ours(w).ship.u, ours(w).ship.v) < 0.5, log, 30);
  // Swayed out while she had way on, the cutter is lowered when it is off.
  if (tow) until(s, () => log.join("\n").includes("veered astern: she tows on her painter"), log, 30);
  return { s, log };
}

describe("the cutter towed astern in the first command (T36)", () => {
  it("towed before the action, she is sent from tow when the Marie-Jeanne strikes: away in about two minutes, not four", () => {
    const { s, log } = toTheStrike(true);
    expect(log.join("\n")).toContain("The cutter's in the water, sir, and veered astern: she tows on her painter, rigged and ready.");
    expect(say(s, "status", log)).toContain("The cutter is in tow astern of us");
    const t0 = s.clock.world.t;
    const sent = say(s, "send the cutter to take possession of the Marie-Jeanne", log);
    expect(sent).toContain("Haul up the cutter, aye aye, sir. She'll be alongside, manned and away in two minutes: Mr Lisle will take possession of Marie-Jeanne.");
    finely(s, away, 600);
    const fromTow = s.clock.world.t - t0;
    expect(fromTow).toBeLessThan(150);
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("is ours, sir");

    // From her davits, as the demo does it: about four minutes to the same moment (lowered, manned, sail made).
    const davits = toTheStrike(false), d0 = davits.s.clock.world.t;
    say(davits.s, "send the cutter to take possession of the Marie-Jeanne", davits.log);
    finely(davits.s, away, 1200);
    expect(davits.s.clock.world.t - d0).toBeGreaterThanOrEqual(180);
    expect(fromTow).toBeLessThanOrEqual((davits.s.clock.world.t - d0) / 2);
  });
});

describe("a boat alongside on the side to fire (T36)", () => {
  it("the first lieutenant says the guns abreast her will hold their fire while she's there", () => {
    const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];
    say(s, "hoist our colours", log);
    say(s, "beat to quarters", log);
    say(s, "heave to", log);
    say(s, "hoist out the cutter", log);
    until(s, (w) => w.ships[0]!.boatRope?.vessel === "first-cutter" && !w.ships[0]!.boats.work, log, 20);
    until(s, () => false, log, 6); // cleared for action meanwhile
    say(s, "run out the guns", log);
    until(s, () => false, log, 1);
    // The Marie-Jeanne put two cables abeam, on the cutter's side and then on the other.
    const w = s.clock.world, me = w.ships[0]!, sign = me.boatRope!.y > 0 ? 1 : -1, side = sign > 0 ? "starboard" : "larboard";
    const abeam = (k: number) => { const at = bodyToWorld(me.ship, 0, k * 2 * CABLE); Object.assign(w.ships.find((v) => v.id === "marie-jeanne")!.ship, { x: at.x, y: at.y }); };
    abeam(sign);
    expect(say(s, `fire a ${side} broadside at the Marie-Jeanne`, log)).toContain(`The cutter lies alongside to ${side}, sir: the guns abreast her will hold their fire while she's there.`);
    abeam(-sign);
    expect(say(s, "fire at the Marie-Jeanne as they bear", log)).not.toContain("lies alongside");
  });
});
