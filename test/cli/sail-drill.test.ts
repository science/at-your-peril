/**
 * The sail drill, played through the REPL as a player would type it
 * (docs/design/working-the-sails.md, "Demo script", R7). The scenario's wind rises from force 4
 * to force 7 within the hour; here the rise is cleared and each force is set when the script
 * reaches it, so every step is tried in the wind it is meant for.
 */
import { describe, expect, it } from "vitest";
import { sailDrill } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { knots } from "../../src/core/units.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { perceive } from "../../src/present/view.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import { ours } from "../../src/orders/world.ts";

const SEED = 1;

/** Type a command; returns what was printed. */
const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};

/** Let `minutes` of game time pass, whatever stops the clock on the way; returns what was printed. */
const pass = (s: Session, minutes: number, log: string[]) => {
  const from = log.length, end = s.clock.world.t + minutes * 60;
  for (let i = 0; i < 4 * minutes + 8 && s.clock.world.t < end - 1; i++) say(s, `wait ${Math.max(0.5, Math.ceil((end - s.clock.world.t) / 30) / 2)}`, log);
  return log.slice(from).join("\n");
};

/** Keep typing `wait 1` until `done`, up to `limit` minutes; returns what was printed. */
const until = (s: Session, done: () => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done() && s.clock.world.t < end) say(s, "wait 1", log);
  return log.slice(from).join("\n");
};

describe("the sail drill, played through the REPL", () => {
  it("plays through end to end", () => {
    const s = createSession(sailDrill(SEED), { scenario: "sail-drill", seed: SEED });
    const world = s.clock.world;
    world.wind.pending = []; // the forces are set by the script
    const blow = (kn: number) => { world.wind.meanSpeed = knots(kn); };
    const stage = (id: string) => ours(world).ship.sails[id]!.stage;
    const log: string[] = [];
    const speed = () => perceive(world).speedKn;

    // 1. Under all plain sail, full and by, about 5.5 knots in force 4.
    pass(s, 3, log);
    const start = perceive(world);
    expect(start.sails).toBe("all plain sail");
    expect(start.pointOfSail).toMatch(/close-hauled/);
    expect(start.wind.force).toBe(4);
    expect(start.speedKn).toBeGreaterThan(4.5);
    expect(start.speedKn).toBeLessThan(6.5);

    // 2. Spill the sails: every sail lifts, nothing is taken in, she loses way. Fill: she gathers way again.
    const set = ours(world).cls.sails.filter((x) => stage(x.id) === "set").map((x) => x.id);
    expect(say(s, "spill the sails", log)).toMatch(/^Master: Spill the sails, aye aye, sir\./);
    pass(s, 1.5, log);
    const spilled = speed();
    expect(spilled).toBeLessThan(start.speedKn - 1.5);
    for (const id of set) expect(stage(id)).toBe("set");
    expect(say(s, "fill the sails", log)).toMatch(/^Master: Fill the sails, aye aye, sir\./);
    pass(s, 3, log);
    expect(speed()).toBeGreaterThan(spilled + 1);

    // 3. Clew up the courses: hauled up within a minute, and she slows.
    pass(s, 3, log);
    const underAll = speed();
    say(s, "clew up the courses", log);
    expect(pass(s, 1, log)).toMatch(/Courses hauled up, sir\./);
    expect([stage("fore-course"), stage("main-course")]).toEqual(["gear", "gear"]);
    pass(s, 3, log);
    expect(speed()).toBeLessThan(underAll);

    // 4. Set the courses: sheeted home from their gear within a minute, nobody aloft.
    say(s, "set the courses", log);
    expect(pass(s, 1, log)).toMatch(/Courses set, sir\./);
    expect([stage("fore-course"), stage("main-course")]).toEqual(["set", "set"]);

    // 5. Storm staysails: everything else spilled and clewed up within a minute, then furled mast by
    //    mast. Halfway through, plain sail: what is not yet furled is sheeted home from its gear, and
    //    what is furled is loosed first. The work already done is kept. No one takes it for aback.
    expect(say(s, "storm staysails", log)).toMatch(/All hands to shorten sail\./);
    pass(s, 1.25, log);
    const storm = resolvePreset(ours(world).cls, "storm staysails");
    for (const x of ours(world).cls.sails) if (!storm[x.id]?.set) expect(stage(x.id), x.id).not.toBe("set");
    pass(s, 3, log);
    const furled = ours(world).cls.sails.filter((x) => stage(x.id) === "furled" && !x.studding).map((x) => x.id);
    const inGear = ours(world).cls.sails.filter((x) => stage(x.id) === "gear").map((x) => x.id);
    expect(furled.length).toBeGreaterThan(0);
    expect(inGear.length).toBeGreaterThan(0);
    say(s, "plain sail", log);
    pass(s, 1, log);
    const plain = resolvePreset(ours(world).cls, "plain sail");
    for (const id of inGear) if (plain[id]?.set) expect(stage(id), id).toBe("set");
    expect(until(s, () => !ours(world).sailOrder, log, 15)).toMatch(/She's under plain sail, sir\./);
    expect(log.join("\n")).not.toMatch(/taken aback/);

    // 6. Force 6: under reefed topsails and topgallants she is over-pressed close-hauled, and the master, who keeps the
    //    sails under the plan named (T160), shortens sail himself and hands the topgallants. Set again by the captain's
    //    order they are his: loosed and set when the topmen have the second reef in (six minutes at this seed), and he
    //    leaves them so.
    blow(19);
    say(s, "reefed topsails and topgallants", log);
    until(s, () => !ours(world).sailOrder, log, 15);
    blow(23);
    expect(pass(s, 2, log)).toMatch(/Shortening sail to double-reefed topsails, sir\./);
    pass(s, 2, log);
    for (const id of ["fore-topgallant", "main-topgallant", "mizzen-topgallant"]) expect(stage(id), id).toBe("furled");
    expect(say(s, "set the topgallants", log)).toMatch(/The topgallants are yours, sir; I keep the rest\./);
    expect(until(s, () => ours(world).sailOrder?.status !== "active", log, 10)).toMatch(/Topgallants set, sir\./);

    // 7. Force 7, a squall: let fly the topgallant sheets. They stop drawing within seconds and the
    //    hands clew them up at once; in this wind they may or may not survive. Then furled, and the
    //    topsails close-reefed.
    blow(31);
    expect(say(s, "let fly the topgallant sheets!", log)).toMatch(/Let go the sheets!/);
    const topgallants = ["fore-topgallant", "main-topgallant", "mizzen-topgallant"];
    pass(s, 0.5, log);
    // (T50: since the rudder's drag and the helm's dampener, at this seed all three split in the first half minute, before
    // their sheets are clear: a split sail draws nothing either.)
    for (const id of topgallants) expect(stage(id) !== "set" || ours(world).ship.sails[id]!.split || ours(world).ship.sails[id]!.lost, id).toBe(true);
    pass(s, 1.5, log);
    for (const id of topgallants) expect(stage(id) === "gear" || ours(world).ship.sails[id]!.split || ours(world).ship.sails[id]!.lost, id).toBe(true);
    say(s, "furl the topgallants", log);
    say(s, "close-reefed topsails", log); // no courses: the main course would shiver with its topsail
    until(s, () => !ours(world).sailOrder, log, 20);

    // 8. Shiver a topsail in a near gale, to hold her back. A minute later the master asks to fill it; the captain says
    //    no, and within minutes it splits. The god view marks it torn. (T50: since the rudder's drag and the helm's
    //    dampener, at this seed the squall of step 7 splits the main and mizzen topsails as well as the topgallants, so
    //    the fore topsail, the one left whole, is shivered; the master's offer to bend the spares is declined first.)
    blow(28);
    if (world.officers.inquiry) say(s, "no", log);
    const topsail = (["main-topsail", "fore-topsail"] as const).find((id) => !ours(world).ship.sails[id]!.split)!;
    const name = topsail.replace("-", " ");
    expect(say(s, `shiver the ${name}`, log)).toMatch(new RegExp(`^Master: Shiver the ${name}, aye aye, sir\\.`));
    expect(until(s, () => world.officers.inquiry?.kind === "shaking-canvas", log, 3))
      .toMatch(new RegExp(`Master: The ${name}(?: and the [a-z ]+)? (?:is shaking itself|are shaking themselves) to pieces, sir\\. Shall I fill (?:it|them)\\?`));
    say(s, "no", log);
    expect(until(s, () => !!ours(world).ship.sails[topsail]!.split, log, 40)).toMatch(new RegExp(`The ${name} has split, sir!`));
    expect(snapshot(world).ships[0]!.sails.find((x) => x.id === topsail)).toMatchObject({ split: true });
  });
});
