/**
 * The pickup played in the pilot's bay (docs/design/the-pilots-channel.md, "The pickup in the same bay"): the ship outside the sands after dark, the
 * cutter in by the channel for the four, on each of the nights of 6 to 9 December. The hours are the tide's.
 */
import { describe, expect, it } from "vitest";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { doAsTold } from "../../scripts/plain-captain.ts";
import { startLevel } from "../../src/cli/game.ts";
import { PICKUP_NIGHTS, type PickupNight } from "../../src/cli/landing-level.ts";
import { LEVELS } from "../../src/cli/levels.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { byTheLine, onTheLine, PILOTS_BAR } from "../../src/coast/pilots-bay.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { watchSurf } from "../../src/orders/surf-counsel.ts";
import { shoreAwaitsAnswer } from "../../src/orders/lanterns.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { ordersText } from "../../src/present/written-orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

describe("the pickup in the pilot's bay", () => {
  it("is the same bay as the channel's, the four ashore at the head of the line and the ship in deep water outside the sands", () => {
    const w = pickupBayLevel(1);
    expect(w.coast!.name).toBe("the pilot's bay");
    expect(w.shoreParties![0]).toMatchObject({ id: "passengers", count: 4, where: "ashore", place: "cove" });
    expect(w.service).toMatchObject({ party: "passengers", place: "cove", how: "take-off" });
    expect(depthAt(w, ours(w).ship)).toBeGreaterThan(20);
    // Their light and the beach stand on the channel's line, so that the bearing of the light is the way in.
    for (const p of [w.shorePlaces![0]!, w.lanterns![0]!]) expect(Math.abs(byTheLine(p).off)).toBeLessThan(2);
    expect(LEVELS.map((l) => l.name)).not.toContain("pickup-bay");
  });

  it("goes by the tide: on every night the light is shown after dark, with water for the cutter on the bar from then for four hours and more", () => {
    for (const night of PICKUP_NIGHTS) {
      const w = pickupBayLevel(1, night), light = w.lanterns![0]!.from, h = w.service!.water!, bar = onTheLine(PILOTS_BAR.along);
      stepWorld(w); stepWorld(w);
      expect(w.sky!.dark, `${night}`).toBe(true);
      expect(w.t, `${night}`).toBeLessThan(light);
      expect(h.from, `${night}`).toBeLessThanOrEqual(light);
      expect(h.until - light, `${night}`).toBeGreaterThan(4 * 3600);
      expect(depthAt(w, bar, light), `${night}`).toBeGreaterThan(1);
    }
  });

  it("takes the career's facts: three when the nephew is dead, the week's wind, and the royalists aboard in a line of the orders", () => {
    const w = pickupBayLevel(1, 7, { wind: { from: 200, kn: 14 } }, { nephewKilled: true }, 64);
    expect(w.shoreParties![0]).toMatchObject({ count: 3 });
    expect(w.shoreParties![0]!.names).not.toContain("his nephew");
    expect(w.wind.meanDir).toBeCloseTo(200);
    const said = ordersText(w).join(" ");
    expect(said).toMatch(/three to fetch/);
    expect(said).toMatch(/sixty-four royalists/i);
    expect(ordersText(pickupBayLevel(1)).join(" ")).not.toMatch(/royalist|three to fetch/i);
  });
});

/** A night played by a captain who does as his officers tell him, and where the cutter lay on the sand while they came into her. */
function asTold(night: PickupNight, seed: number) {
  const r = startLevel("pickup-bay", { seed, autoPause: "normal", station: null, save: null, replay: null, damage: null, night, par: false } as Parameters<typeof startLevel>[1]);
  if ("error" in r) throw new Error(r.error);
  const s = r.session, w = s.clock.world, began = w.t, lines: string[] = [], sand: { along: number; off: number }[] = [];
  s.observers.push((x) => { for (const v of x.ships.slice(1)) if (boatOfficerOf(v)?.landing?.stage === "beached") sand.push(byTheLine(v.ship)); });
  doAsTold(s, (line) => { const said = execute(s, line).join("\n"); lines.push(`> ${line}`, said); return said; });
  return { s, w, lines, said: lines.join("\n"), sand, hours: (w.t - began) / 3600 };
}

describe("a night of it, doing as he is told", () => {
  const first = (() => { let kept: ReturnType<typeof asTold> | null = null; return () => (kept ??= asTold(6, 1)); })();
  it("fetches the four, the cutter going in by the channel to the edge of the water below the beach, and coming out by it", { timeout: 300_000 }, () => {
    const p = first();
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("taken-off");
    expect(p.s.dayEnded).toBe(true);
    expect(p.sand.length).toBeGreaterThan(0);
    // Inside the pool, and not on the edge of the bank at the mouth, a mile from anybody who was waiting for her.
    for (const at of p.sand) expect(at.along).toBeGreaterThan(80);
    expect(p.hours).toBeLessThan(5);
  });
  it("has the officers go by this night's tide, and not by eight o'clock", { timeout: 300_000 }, () => {
    expect(first().said).toMatch(/by half past seven, when their light should show/);
    expect(first().said).not.toMatch(/eight o'clock/);
  });
});

/** The night opened, the ship put outside the sands where she would lie, and at an hour of it. */
function outside(night: PickupNight, hours: number) {
  const w = pickupBayLevel(1, night, {}, {}, 64), s = createSession(w, { scenario: "pickup-bay", seed: 1, autoPause: "off" }), at = onTheLine(-2600);
  Object.assign(ours(w).ship, at); Object.assign(w.reckoned!, at);
  w.t = w.service!.water!.from + hours * 3600;
  stepWorld(w); stepWorld(w);
  return { w, s, say: (line: string) => execute(s, line).join("\n") };
}

describe("the tide shut", () => {
  it("the boat is not sent in to a bar she could not come out over, and the captain may leave it for tomorrow", () => {
    const p = outside(6, 5.5);
    Object.assign(p.w.lanterns![0]!, { answered: p.w.t, answer: 1 });
    expect(pickupStep(p.w)!.remind).toMatch(/\(come back tomorrow\)/);
    expect(p.say("take off the passengers")).toMatch(/no water for her on the bar .*come out/i);
    expect(p.w.ships.slice(1).some((v) => boatOfficerOf(v)?.duty === "landing") || !!ours(p.w).boats.landAfter).toBe(false);
    expect(p.say("come back tomorrow")).toMatch(/two lights/); // questioned once, for they would look for her all night
    expect(p.say("go without")).toMatch(/the passengers are left for tomorrow/);
    expect(p.s.dayEnded).toBe(true);
  });
  it("eight miles off with the night before her, she is only too far, and is asked to stand in and not to give the night up", () => {
    const p = outside(6, 3), at = onTheLine(-2600), far = { x: at.x, y: at.y + 8 * 1852 };
    Object.assign(ours(p.w).ship, far); Object.assign(p.w.reckoned!, far);
    Object.assign(p.w.wind, { meanDir: 255, meanSpeed: 8 });
    expect(pickupStep(p.w)!.remind).toMatch(/too far to send a boat.*There's time yet, if we stand in for it now\. Shall we\? \(make for the cove\)/);
    Object.assign(p.w.lanterns![0]!, { answered: p.w.t, answer: 1 });
    expect(p.say("take off the passengers")).toMatch(/too far to send her from here, sir\..*\(make for the cove\)/);
    expect(p.say("when does the bar shut?")).toMatch(/must stand in first/);
    p.w.t = p.w.service!.water!.until - 1800;
    expect(pickupStep(p.w)!.remind).toMatch(/too late in the tide/);
  });
  it("on the last night there is no tomorrow to offer", () => {
    const p = outside(9, 6);
    Object.assign(p.w.lanterns![0]!, { answered: p.w.t, answer: 1 });
    expect(pickupStep(p.w)!.remind).toMatch(/last night.*\(stand out to sea\)/);
  });
  it("on the last night, too late in the tide, standing out ends it wherever she is, and he is not told that there is time (a newcomer's play, 2026-12-30: it could not be ended)", () => {
    for (const miles of [0, 9]) {
      const p = outside(9, 6), at = onTheLine(-2600), far = { x: at.x, y: at.y + miles * 1852 };
      Object.assign(ours(p.w).ship, far); Object.assign(p.w.reckoned!, far);
      expect(p.say("come back tomorrow")).toMatch(/There's no other night, sir.*too late.*\(stand out to sea\)/);
      const said = p.say("stand out to sea");
      expect(said, `${miles}`).toMatch(/I'll stand her out to sea[^]*This was the last of the four nights[^]*they are still ashore/);
      expect(p.w.service!.ended).toBe("left-ashore");
      expect(p.s.dayEnded).toBe(true);
    }
  });
  it("on the last night, with time yet, there is no talk of tomorrow, and standing out does not end it", () => {
    const p = outside(9, 1);
    expect(p.say("come back tomorrow")).toMatch(/last night that we were given, sir, and we've time to fetch them yet/);
    p.say("stand out to sea");
    expect(p.s.dayEnded).toBe(false);
  });
  it("in good time he is told that there is time, and two lights shown them are for tomorrow", () => {
    const p = outside(6, 1);
    expect(p.say("come back tomorrow")).toMatch(/time to fetch them yet.*water for the cutter over the bar now, sir, until/);
    expect(p.s.dayEnded).toBe(false);
    Object.assign(p.w.lanterns![0]!, { answered: p.w.t, answer: 2 });
    expect(pickupStep(p.w)!.remind).toMatch(/\(come back tomorrow\)/);
    p.say("come back tomorrow");
    expect(p.s.dayEnded).toBe(true);
  });
});

describe("the ship fast aground outside the sands", () => {
  const fast = (aboard: boolean) => {
    const p = outside(6, 1), me = ours(p.w).ship;
    me.aground = { since: p.w.t, at: "midships", lacking: 0.3, borne: 1, bottom: "sand" } satisfies NonNullable<typeof me.aground>;
    p.w.people = [{ role: "first-lieutenant", short: "Mr Lisle" }] as unknown as NonNullable<typeof p.w.people>;
    if (aboard) { Object.assign(p.w.shoreParties![0]!, { where: "ship" }); p.w.service!.ended = "taken-off"; }
    return p;
  };
  it("asked what to do, the first lieutenant speaks of getting her off, and then of the four", () => {
    expect(fast(false).say("what do I do now?")).toMatch(/She's fast on the sand, sir/);
    const said = fast(true).say("what do I do now?");
    expect(said).toMatch(/She's fast on the sand, sir/); expect(said).not.toMatch(/nothing to keep us here|stand out to sea before daylight/);
    expect(pickupStep(fast(true).w)!.aim).toMatch(/aboard.*fast aground/);
  });
  it("told to stand out with the four aboard, nobody speaks of coming back tomorrow; the order again leaves her to the officers", () => {
    const p = fast(true), once = p.say("stand out to sea");
    expect(once).toMatch(/fast ashore/); expect(once).not.toMatch(/tomorrow/); expect(p.s.dayEnded).toBe(false);
    const again = p.say("stand out to sea");
    expect(again).toMatch(/Mr Lisle has every man on deck/); expect(again).not.toMatch(/Ashby/);
    expect(p.s.dayEnded).toBe(true);
  });
});

describe("the friends' light, when nobody is waiting for an answer to it", () => {
  it("is not laid before him again with the four aboard, nor while the boat is away to fetch them", () => {
    const p = outside(6, 1), w = p.w; Object.assign(w.lanterns![0]!, { watch: { seen: 3, reported: w.t, bearing: 170, at: w.t } });
    expect(shoreAwaitsAnswer(w)).toBe(true);
    Object.assign(w.shoreParties![0]!, { where: "ship" }); expect(shoreAwaitsAnswer(w)).toBe(false);
    Object.assign(w.shoreParties![0]!, { where: "boat" }); expect(shoreAwaitsAnswer(w)).toBe(false);
    Object.assign(w.shoreParties![0]!, { where: "ashore" }); w.service!.ended = "left-ashore"; expect(shoreAwaitsAnswer(w)).toBe(false);
  });
});

describe("the hour of their light, and the wind (played on the page, 2026-12-30)", () => {
  it("the first lieutenant asks to be off the cove by the hour when the master can have her there, and does not when he cannot", () => {
    const at = (from: number, kn: number) => { const w = pickupBayLevel(1, 6, { wind: { from, kn } }, {}, 64), s = createSession(w, { scenario: "pickup-bay", seed: 1, autoPause: "off" }); stepWorld(w); return execute(s, "what now?").join("\n"); };
    const fair = at(0, 14), foul = at(150, 6);
    expect(fair).toMatch(/We should be off it, darkened, by half past seven, when their light should show/);
    expect(foul).toMatch(/We'll not be off it by half past seven, when their light should show, with the wind as it is, and the sooner we begin the better\. \(darken ship; then make for the cove\)/);
    expect(foul).not.toMatch(/We should be off it/);
  });
});

describe("the surf judged when it is too late in the tide for a boat", () => {
  it("nobody says that it can be done", () => {
    const told = (hours: number) => { const p = outside(6, hours); delete p.w.service!.surfTold; Object.assign(p.w.lanterns![0]!, { watch: { reported: p.w.t } }); return watchSurf(p.w).map((e) => e.type); };
    expect(told(1)).toEqual(["SurfSeen", "SurfFair"]);
    expect(told(6)).toEqual(["SurfSeen"]);
  });
});

describe("two lights shown from too far off to be seen", () => {
  it("nobody says that theirs is still showing, which cannot be seen from there", () => {
    const p = outside(6, 5.5), said = (off: number) => { p.w.service!.twoUnseen = { t: p.w.t, off }; return pickupStep(p.w)!.remind; };
    p.w.service!.tellTomorrow = true;
    expect(said(20_000)).toMatch(/^They can't have made out our two, sir, from so far off\. We might close them/);
    expect(said(3000)).toMatch(/^Their light's still showing, sir/);
  });
});

describe("the night over, and its last paper put away", () => {
  it("whatever he orders then, the way out is laid before him again", () => {
    const p = outside(6, 5.5);
    Object.assign(p.w.lanterns![0]!, { answered: p.w.t, answer: 2 });
    p.say("come back tomorrow"); expect(p.s.dayEnded).toBe(true);
    p.say("next");
    expect(p.s.readings.at(-1)).toMatchObject({ title: "The day is done", buttons: [{ words: "Leave the level", line: "quit" }] });
  });
});

describe("asked of the channel", () => {
  it("the master will not have the ship taken in, and says why", () => {
    const p = outside(6, 1);
    for (const line of ["can the ship go in?", "take her in by the channel", "take the ship into the channel", "shall we go in through the channel?", "is there water for us on the bar?", "make for the pool", "enter the channel", "how close can we get?"])
      expect(p.say(line), line).toMatch(/Master: I'd not take her in, sir\..*hardly a foot of water under her on the bar/);
    expect(ours(p.w).order?.spec.kind).not.toBe("make-for");
  });
  it("and he has the hours of the boat's water, and how she finds her way", () => {
    const p = outside(6, 1);
    for (const line of ["when does the bar shut?", "what about the tide?", "how will the boat find the channel?", "will the boat have enough water?", "is there water for the cutter?"])
      expect(p.say(line), line).toMatch(/water for the cutter over the bar .*until a little before a quarter to two.*light south by east/);
  });
  it("the royalists aboard are counted apart from the four ashore", () => {
    expect(outside(6, 1).say("how many royalists have we aboard?")).toMatch(/Sixty-four, sir/);
  });
});
