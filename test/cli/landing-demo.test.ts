/**
 * The landing's acceptance test (docs/design/night-and-boats.md, demo script): the level played through the REPL
 * as a player would type it. The ship stands in, is darkened and comes to an anchor off it, the light goes, the
 * light on the shore is answered, the cutter lands the four passengers, and the level ends "landed unseen"; she weighs
 * and stands out (T178 part 1, the user's design: "sail in, drop anchor and then put the cutter in the water").
 */
import { describe, expect, it } from "vitest";
import { landingEpoch, landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { tideHeight } from "../../src/coast/coast.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "../../src/coast/fixture-bay.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
/** Wait some minutes at a time until a line matching `re` has been said. */
const waitFor = (s: Session, re: RegExp, log: string[], limit = 60, step = 5) => {
  for (let i = 0; i < limit && !log.some((l) => re.test(l)); i++) say(s, `wait ${step}`, log);
  expect(log.some((l) => re.test(l)), log.slice(-40).join("\n")).toBe(true);
};

/** A night of light swell (NB18: the swell is the seed's; at seed 1 the surf is too heavy to land until late). */
const DEMO_SEED = 6;

describe("the landing, the demo script", () => {
  it("darkened, stood in, the light answered, the passengers landed by the cutter: landed unseen", () => {
    const s = createSession(landingLevel(DEMO_SEED), { scenario: "landing", seed: DEMO_SEED, autoPause: "normal" });
    const w = () => s.clock.world;
    const log: string[] = [];
    // 1. Hove to three miles off the cove at four in the evening, on the offshore tack, the four passengers aboard.
    expect(ours(w()).ship.y).toBeCloseTo(3 * NAUTICAL_MILE, -1);
    expect(ours(w()).ship.u).toBeLessThan(1);
    // 2. The cables bent, darkened, and she makes for the cove at once. She used to lie where she was till the light went, and
    // then steer south; but the tide runs along this shore (T224), and waiting hove to she was carried a mile and more to the
    // eastward, and came to her anchor three miles along the shore from the cove. Nor will a compass course serve in that
    // water. So the master takes her in, finds the stream by the land and says so, and allows for it.
    say(s, "have the cables bent", log);
    expect(say(s, "darken ship", log).join("\n")).toMatch(/Darken ship, aye aye, sir/);
    expect(ours(w()).lights).toBe("darkened");
    expect(say(s, "where is the cove?", log).join("\n")).toMatch(/Master: The cove bears south.*, by account, sir\./);
    expect(say(s, "make for the cove", log).join("\n")).toMatch(/Make for the cove, aye aye, sir/);
    waitFor(s, /Master: There's a stream setting us to the eastward, sir, .*\./, log, 15, 2);
    expect(say(s, "how is the tide setting?", log).join("\n")).toMatch(/Master: The tide's making, sir.* it sets to the eastward, sir, .*It should turn at high water, or somewhat after\./);
    // 3. Beating under her topsails she gains nothing against the flood, and he says so. The captain says yes to what the
    // officers ask, and does what the first lieutenant advises, till the light on the shore shows: three flashes.
    const light = /Officer of the watch: A light on the shore, sir, .*\. Three flashes\./, seen = () => log.some((l) => light.test(l));
    for (let i = 0, last: string[] = []; i < 90 && !seen(); i++) {
      const advice = last.join("\n").match(/First lieutenant: .*\(([a-z ]+)\)$/m)?.[1];
      last = say(s, w().officers.inquiry ? "yes" : advice ?? "next 20", log);
    }
    expect(seen(), log.slice(-40).join("\n")).toBe(true);
    // 4. The light of day went on the way in, and it was their hour (half past five, as was settled at Jersey, T206).
    expect(log.join("\n")).toMatch(/Officer of the watch: The light's going, sir\./);
    expect(w().t).toBeGreaterThan(9.5 * 3600);
    // 5. Brought to an anchor there, if the master has not done it already: hove to she would not lie.
    if (!ours(w()).crew.moored) { say(s, "come to an anchor", log); waitFor(s, /Brought up in/, log, 30, 2); }
    expect(Math.hypot(ours(w()).ship.x, ours(w()).ship.y)).toBeLessThan(2.5 * NAUTICAL_MILE);
    // 6. Answered with one light.
    expect(say(s, "answer with one light", log).join("\n")).toMatch(/Signal midshipman: One light toward the shore, aye aye, sir\./);
    expect(w().lanterns![0]!.answered).toBeDefined();
    // 7. The cutter hoisted out, and sent in with the passengers.
    say(s, "hoist out the cutter", log);
    waitFor(s, /The cutter's in the water, sir/, log, 20, 2);
    expect(say(s, "Mr Lisle, land the passengers at the cove", log).join("\n"))
      .toMatch(/First lieutenant: Land the passengers at the cove, aye aye, sir\. The four are going down into her with their boxes: she'll shove off at about [a-z' ]+\. Mr Lisle will take them in with muffled oars, and looks to be back by [a-z' ]+ in the evening\./);
    // 8. She comes back: her officer's report, and the level's end.
    waitFor(s, /Mr Lisle reports the passengers landed, all four/, log, 40);
    waitFor(s, /The passengers are ashore, sir, and the boat is back: landed unseen\./, log, 5);
    expect(w().shoreParties![0]).toMatchObject({ where: "ashore", place: "cove" });
    // 9. She weighs and stands out to sea.
    expect(say(s, "weigh anchor", log).join("\n")).toMatch(/aye aye, sir/i);
  });
});

describe("the landing's opening (T87, the agent's UAT)", () => {
  it("carries nothing over from where she was hove to before she was placed: no lead going, no cast, the reckoning from three miles off", () => {
    const w = landingLevel(1), me = ours(w);
    // She was hove to at the beach and then moved: the master's lead was going and he believed four fathoms.
    expect(me.lead?.on ?? false).toBe(false);
    expect(me.sounded).toBeUndefined();
    expect(me.casts ?? []).toEqual([]);
    // The reckoning is out by the landfall error alone, a mile or two (the user's E2), not by where she lay before.
    if (w.reckoned) expect(Math.hypot(w.reckoned.x - me.ship.x, w.reckoned.y - me.ship.y)).toBeLessThan(2 * 1852 + 50);
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "normal" });
    expect(execute(s, "what water have we?").join("\n")).not.toMatch(/Four fathoms/);
    expect(execute(s, "where are we?").join("\n")).toMatch(/48°41′N/);
  });

  it("aground, her status says so (the UAT: it said 'hove to' while she lay on the sand)", () => {
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "normal" });
    expect(execute(s, "status").join("\n")).not.toMatch(/Aground/);
    ours(s.clock.world).ship.aground = { since: s.clock.world.t, at: "forefoot", lacking: 0.3, borne: 180, bottom: "sand" };
    expect(execute(s, "status").join("\n")).toMatch(/Aground forward, on sand\./);
  });
});

describe("the night of the landing", () => {
  it("is the dark of the moon, 29 November 1796, high water about half past six, the tide falling at eight", () => {
    const epoch = landingEpoch(29);
    expect(new Date(epoch).toISOString()).toBe("1796-11-29T08:10:00.000Z");
    const w = { origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: 0, epoch };
    expect(tideHeight(w, 12 * 3600 + 600, { x: 0, y: 0 })).toBeLessThan(tideHeight(w, 12 * 3600, { x: 0, y: 0 }));
  });

  it("is the 28th, the night before, when the career is at it (T170)", () => {
    expect(new Date(landingEpoch(28)).toISOString()).toBe("1796-11-28T08:10:00.000Z");
  });
});
