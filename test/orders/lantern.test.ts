/**
 * The lantern signal (docs/design/night-and-boats.md, model 5): three flashes from the shore, repeated every ten
 * minutes until answered; the watch counts them and reports the light; "answer the signal" shows one light aimed
 * at the shore, which the party there sees if it is within range and the arc of the aim.
 */
import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { answerReminder, lanternLit, type Lantern } from "../../src/orders/lanterns.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;
const ERQUY = { lat: 48.636, lon: -2.47 };
const HOUR = 3600;

/** Our frigate hove to, heading east, on the night of the new moon, 29 November 1796, the ship's clock at `hour`. */
function darkNight(hour = 19.95): World {
  const w = frigateAtSea({ speedKn: 0, preset: "bare poles", windKn: 8, heading: 90 });
  w.origin = { ...ERQUY };
  w.epoch = Date.UTC(1796, 10, 29, 8, 10);
  w.t = (hour - 8) * HOUR;
  return w;
}

/** A lantern on the shore `nm` miles to the north of our ship (on her larboard beam), flashing from 20:00. */
function lanternNorth(w: World, nm: number, flashes = 3): Lantern {
  const me = ours(w).ship;
  const l: Lantern = { id: "shore-light", name: "the light on the shore", x: me.x, y: me.y + miles(nm), height: 2, from: 12 * HOUR, flashes };
  (w.lanterns ??= []).push(l);
  return l;
}

const reports = (w: World, seconds: number) => sail(w, seconds).filter((e) => e.type === "ShoreLight").map((e) => describeEvent(e, w));

describe("the lantern's flashes", () => {
  it("three short flashes a few seconds apart, the group repeated every ten minutes", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1);
    const at = (s: number) => lanternLit(l, 12 * HOUR + s);
    expect([at(-1), at(0.5), at(2), at(5.5), at(8), at(10.5), at(13)]).toEqual([false, true, false, true, false, true, false]);
    expect(at(600.5)).toBe(true);
    expect(at(300)).toBe(false);
  });

  it("stops once it has been answered", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1);
    l.answered = 12 * HOUR + 100;
    expect(lanternLit(l, 12 * HOUR + 0.5)).toBe(true);
    expect(lanternLit(l, 12 * HOUR + 600.5)).toBe(false);
  });
});

describe("the lantern's friends (T87)", () => {
  it("stops once the party it waits for is ashore with its friends (T87)", () => {
    // The agent's UAT of the landing: the light went on flashing, and the watch reporting it, every ten minutes after
    // the passengers had landed.
    const w = darkNight();
    const l = lanternNorth(w, 1);
    l.party = "passengers";
    l.met = 12 * HOUR + 100;
    expect(lanternLit(l, 12 * HOUR + 0.5)).toBe(true);
    expect(lanternLit(l, 12 * HOUR + 600.5)).toBe(false);
  });
});

describe("the watch on the shore", () => {
  it("counts the flashes and reports the light with its bearing", () => {
    const w = darkNight();
    lanternNorth(w, 1.5);
    const heard = reports(w, 0.2 * HOUR);
    expect(heard[0]).toMatch(/^Officer of the watch: A light on the shore, sir, [a-z ]*larboard [a-z]+\. Three flashes\.$/);
  });

  it("reports the count it saw", () => {
    const w = darkNight();
    lanternNorth(w, 1.5, 2);
    expect(reports(w, 0.2 * HOUR)[0]).toMatch(/Two flashes\.$/);
  });

  it("sees nothing beyond the lantern's range, nor by day", () => {
    const far = darkNight();
    lanternNorth(far, 3);
    expect(reports(far, 0.2 * HOUR)).toEqual([]);
    const day = darkNight(11.9);
    const l = lanternNorth(day, 1.5);
    l.from = 4 * HOUR;
    expect(reports(day, 0.2 * HOUR)).toEqual([]);
  });

  it("told once, is told again each half hour and not at every group, so that a long wait does not repeat it (a playtest heard it fifteen times)", () => {
    const w = darkNight();
    lanternNorth(w, 1.5);
    const heard = reports(w, 0.4 * HOUR);
    expect(heard).toHaveLength(1);
    heard.push(...reports(w, 0.8 * HOUR)); expect(heard).toHaveLength(3);
    expect(heard[1]).toBe("Officer of the watch: The light again, sir: three flashes.");
  });
});

describe("answering the signal", () => {
  it("one light shown toward the shore is seen there, and the lantern stops", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1.5);
    reports(w, 0.1 * HOUR);
    expect(carryOutDeck(w, { kind: "show-light", count: 1 })).toEqual(["Signal midshipman: One light toward the shore, aye aye, sir."]);
    expect(l.answered).toBe(w.t);
    expect(l.answer).toBe(1);
    expect(reports(w, 0.4 * HOUR)).toEqual([]);
  });

  it("\"answer the signal\" with a light ashore waiting is answered with one light", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1.5);
    reports(w, 0.1 * HOUR);
    expect(carryOutDeck(w, { kind: "signal", what: "answer" })).toEqual(["Signal midshipman: One light toward the shore, aye aye, sir."]);
    expect(l.answer).toBe(1);
  });

  it("with no light seen there is nothing to answer", () => {
    const w = darkNight();
    lanternNorth(w, 1.5);
    expect(carryOutDeck(w, { kind: "show-light", count: 1 })).toEqual(["Signal midshipman: We've seen no light to answer, sir."]);
  });

  it("an answer shown from beyond the lantern's range is not seen ashore, and the midshipman doubts it will carry", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1.5);
    reports(w, 0.1 * HOUR);
    l.y = ours(w).ship.y + miles(3);
    // J6's UAT, finding 9: the answer was not seen, and nothing said why.
    expect(carryOutDeck(w, { kind: "show-light", count: 1 })).toEqual([
      "Signal midshipman: One light toward the shore, aye aye, sir. I doubt it will carry so far: theirs is a bigger light than a lantern over the side, and we may need to close them before they see ours. (take us closer to the land)",
    ]);
    expect(l.answered).toBeUndefined();
    expect(l.unseen).toEqual({ t: w.t, why: "far" });
  });

  it("on the last of the three nights, two lights send them home, and not till tomorrow", () => {
    for (const [night, how] of [[28, /tomorrow night/], [30, /two, and they'll go home, and not come down again/]] as const) {
      const w = darkNight(); w.epoch = Date.UTC(1796, 10, night, 8); w.service = { how: "land", since: 0 } as never;
      lanternNorth(w, 1.5); reports(w, 0.1 * HOUR); expect(answerReminder(w)).toMatch(how);
    }
  });

  it("not seen, the first lieutenant's reminder says they have not seen our answer", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1.5);
    reports(w, 0.1 * HOUR);
    expect(answerReminder(w)).toBe("There's their light from the shore, sir, and we've not answered it. One light, and they'll look for the boat; two, and they'll look for us tomorrow night. (answer with one light; or show two lights)");
    l.y = ours(w).ship.y + miles(3);
    carryOutDeck(w, { kind: "show-light", count: 1 });
    expect(answerReminder(w)).toBe("Their light's still showing, sir: they've not seen our answer. We must close them, and show it again. (take us closer to the land; then answer with one light)");
  });

  it("an answer aimed at a bearing far from the lantern is not seen there", () => {
    const w = darkNight();
    const l = lanternNorth(w, 1.5);
    reports(w, 0.1 * HOUR);
    l.x = ours(w).ship.x + miles(1.5);
    l.y = ours(w).ship.y;
    expect(carryOutDeck(w, { kind: "show-light", count: 1 })[0]).toMatch(/aye aye, sir\. We've moved since it showed: I've aimed it where their light last bore, and they may not see it till it shows again\.$/);
    expect(l.answered).toBeUndefined();
  });
});
