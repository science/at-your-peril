/**
 * The pilot's channel, the pilot and the master in it (docs/design/the-pilots-channel.md, PC2): what he says of the marks and
 * the bar in place of the chart's shoals, her head turned at her anchor by the sweeps, and the aims of the evening.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ENTRY_BEARINGS, byTheLine, onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { channelChecks, barWater, channelStage, paceChecks } from "../../src/orders/channel.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** She stands on the line, or `off` metres to the east of it, going in. */
function put(along: number, off = 0, t = at(16, 25)): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + 12, u: 2, v: 0 });
  w.t = t;
  return w;
}
const kinds = (w: World) => [...pilotageChecks(w), ...pilotChecks(w)].map((f) => f.kind);

describe("the pilot in his channel", () => {
  it("does not cry shoal water there, nor on the way to it, with water on the bar", () => {
    for (const m of [-2050, -1500, -1000, -300]) expect(kinds(put(m))).not.toEqual(expect.arrayContaining(["shoal-water"]));
    expect(kinds(put(-1000))).not.toContain("setting-down");
  });

  it("says which way when the marks have opened, and nothing while she is near the line", () => {
    expect(kinds(put(-1000, 10))).not.toContain("off-the-line");
    const east = [...pilotChecks(put(-1000, 40))].find((f) => f.kind === "off-the-line")!;
    expect(east.facts.go).toBe("right");
    expect([...pilotChecks(put(-1000, -40))].find((f) => f.kind === "off-the-line")!.facts.go).toBe("left");
  });

  it("would have her a little to the west side, from where the wind blows her clear: he speaks sooner of the other, and says why (the user, 2026-12-27)", () => {
    expect(kinds(put(-1000, 25))).toContain("off-the-line");
    expect(kinds(put(-1000, -25))).not.toContain("off-the-line");
    const word = (off: number) => { const w = put(-1000, off); ours(w).crew.helm.order = { kind: "wind", twa: 68 }; return pilotWords("off-the-line", [...pilotChecks(w)].find((f) => f.kind === "off-the-line")!.facts); };
    expect(word(40)).toMatch(/the bank she'd not come off.*more to the west/s);
    expect(word(-40)).toMatch(/west is the side to be on, but that's far enough/);
    const s = session(put(-1000, -22)); // twenty-two metres to the west
    expect(say(s, "how do the marks stand?")).toMatch(/open to the left.*a little to the west of the line, and that's the side to be on/);
    expect(say(session(put(-1000, 22)), "how do the marks stand?")).toMatch(/wants to go to the west/);
    // That the bank is near, which a degree on the marks does not tell a stranger (the user's grounding, 2026-12-28); and no yards to it, which nobody aboard can see (T257).
    expect(say(session(put(-600, 40, at(16, 25))), "how do the marks stand?")).toMatch(/The sand's that way, to the east, and not far\./);
    expect(say(session(put(-600, 0, at(16, 25))), "how do the marks stand?")).not.toMatch(/The sand/);
  });

  it("gives a course to close them, and says so again if she is put on one that does not (the user's game, 2026-12-26: told \"more to the west\", he ordered the line's own course)", () => {
    const line = (w: World) => { delete w.pilot!.seen; return [...pilotChecks(w)].find((f) => f.kind === "off-the-line")!; }, w = put(-1000, 40), byTheWind = { kind: "wind", twa: 68 } as const;
    ours(w).crew.helm.order = byTheWind;
    expect(line(w)).toMatchObject({ matter: "right", facts: { steer: "191" } }); expect(line(w).facts.away).toBeUndefined();
    ours(w).crew.helm.order = { kind: "course", heading: PILOTS_LINE };
    expect(line(w)).toMatchObject({ matter: "right:away", facts: { away: "169", steer: "191" } });
    ours(w).crew.helm.order = { kind: "course", heading: 191 };
    expect(line(w)).toBeUndefined(); // he is doing it, and need not be told to
  });

  // The user's game, 2026-12-28: south by west at four knots and a half to win back to the line, dead on it at 16:28, and on the west bank by half past, with nothing said between.
  it("tells him as she comes on to the line, in time to turn her along it, and not when she is already steered so or only drawing near it slowly", () => {
    const call = (off: number, heading: number, u = 2.2) => { const w = put(-900, off, at(16, 27)); Object.assign(ours(w).ship, { heading, u }); ours(w).crew.helm.order = { kind: "course", heading }; return pilotChecks(w).find((f) => f.kind === "coming-in-one"); };
    const c = call(18, 192)!;
    expect(c).toMatchObject({ proposal: null });
    expect(Math.abs(norm180(Number(c.facts.steer) - PILOTS_LINE))).toBeLessThan(10);
    expect(pilotWords("coming-in-one", c.facts)).toMatch(/^They're coming in one, Captain: steer south(?: by east)?(?:, a little .*)? now, and hold them so\.$/);
    expect(call(60, 192)).toBeUndefined(); // time enough yet
    expect(call(18, 170)).toBeUndefined(); // along it already
    expect(call(-18, 192)).toBeUndefined(); // going from it: that is the marks opening
    expect(call(-20, 145)).toBeDefined(); // from the other side
  });

  it("the marks very wide open to leeward so near the bar: she'll not win back to the line, and he says to stand out", () => {
    const w = put(-1950, 200, at(16, 16)); ours(w).ship.u = 2.2; ours(w).crew.helm.order = { kind: "wind", twa: 68 };
    expect([...pilotChecks(w)].find((f) => f.kind === "off-the-line")).toMatchObject({ matter: "right:late", facts: { late: "yes", toward: "west" } });
    ours(w).crew.helm.order = { kind: "course", heading: PILOTS_LINE }; // told to stand out, and still standing in: said again
    delete w.pilot!.seen;
    expect([...pilotChecks(w)].find((f) => f.kind === "off-the-line")!.matter).toBe("right:late:169");
    const near = put(-1900, 60, at(16, 16)); ours(near).ship.u = 1.5;
    expect([...pilotChecks(near)].find((f) => f.kind === "off-the-line")!.facts.late).toBeUndefined();
  });

  it("nor does he call her in again from where he has put her about for them, with no light left to work up in (the page, 2026-12-30)", () => {
    const asks = (t: number, off: number, called: boolean) => {
      const w = put(-2300, off, at(16, t)), me = ours(w); delete w.reckoned; delete w.channel!.planning; layOffEntry(w); Object.assign(me.ship, { heading: PILOTS_LINE + 168, u: 1.2 }); me.crew.helm.order = { kind: "wind", twa: -68, full: true } as never;
      if (called) w.channel!.tooLate = w.t - 180;
      return channelChecks(w).some((f) => f.kind === "bar-water" && f.matter === "open");
    };
    expect(asks(31, 330, true)).toBe(false); expect(asks(36, 330, true)).toBe(false);
    expect(asks(31, 330, false)).toBe(true); expect(asks(31, 60, true)).toBe(true);
    expect(asks(40, 60, false)).toBe(true); expect(asks(40, 60, true)).toBe(false); // called off once, and a minute or two of the light left
  });

  it("does not say in one minute that she'll not win back to the line, and in the same how to steer for it (a newcomer's play, 2026-12-27)", () => {
    const call = (w: World) => { delete w.pilot!.seen; return [...pilotChecks(w)].find((f) => f.kind === "off-the-line")?.facts.late; };
    const w = put(-1950, 200, at(16, 16)); ours(w).ship.u = 2.2; ours(w).crew.helm.order = { kind: "wind", twa: 68 };
    expect(call(w)).toBe("yes");
    const near = () => Object.assign(ours(w).ship, onTheLine(-1950, 100), { u: 4 });
    near(); w.t += 5; expect(call(w), "a moment after").toBe("yes");
    w.t += 70; expect(call(w), "a minute and more after").toBeUndefined();
    // And within the channel's own width it is no longer true at all.
    Object.assign(ours(w).ship, onTheLine(-1950, 200), { u: 2.2 }); expect(call(w)).toBe("yes");
    Object.assign(ours(w).ship, onTheLine(-1900, 60)); w.t += 5; expect(call(w)).toBeUndefined();
  });

  it("cannot tell the marks after dark", () => {
    expect(kinds(put(-1000, 40, at(18, 30)))).not.toContain("off-the-line");
  });

  describe("the master, on how fast to take her in (the user's game, 2026-12-26: she ran far up the channel before he knew where he was)", () => {
    const pace = (w: World, kn: number) => { ours(w).ship.u = kn * KNOT; return paceChecks(w)[0]; };
    it("asks to ease her to three knots as she heads down into it, with the light to do it by", () => {
      expect(pace(put(-2800, 0, at(16, 8)), 6)).toMatchObject({ kind: "channel-pace", facts: { kn: "3", now: "6" }, proposal: { kind: "keep-speed", kn: 3 } });
    });
    it("later, to four: at three the marks would be gone before the pool", () => {
      expect(pace(put(-2800, 0, at(16, 18)), 6)).toMatchObject({ facts: { kn: "4", light: "yes" }, proposal: { kind: "keep-speed", kn: 4 } });
    });
    it("with no time to go slower, he says why she must run on; and nothing when she goes slowly already, is ordered a speed, is not standing in, or is outward bound", () => {
      expect(pace(put(-2800, 0, at(16, 32)), 6)).toMatchObject({ proposal: null, facts: { haste: "yes", now: "6" } });
      expect(pace(put(-2800, 0, at(16, 32)), 4)).toBeUndefined();
      expect(pace(put(-2800, 0, at(16, 8)), 3.4)).toBeUndefined();
      const s = session(put(-2800, 0, at(16, 8))); say(s, "make 3 knots");
      expect(pace(s.clock.world, 6)).toBeUndefined();
      const across = put(-2800, 0, at(16, 8)); ours(across).ship.heading = 80;
      expect(pace(across, 6)).toBeUndefined();
      const out = put(-1000, 0, at(18, 30)); ours(out).ship.heading = norm360(PILOTS_LINE + 180);
      expect(pace(out, 6)).toBeUndefined();
    });
    it("a yes has the master make it so, and he offers no more sail after", () => {
      const w = put(-3300, -40, at(16, 4)); ours(w).ship.u = 1.5; const s = session(w);
      let said = say(s, "steer 180");
      for (let i = 0; i < 24 && !/Shall we make/.test(said); i++) said += `\n${say(s, "wait 0.5")}`;
      expect(said).toMatch(/standing in for the sands, sir, at (four|five|six) knots/);
      expect(say(s, "yes")).toMatch(/three knots/i);
      const after = say(s, "wait 8");
      expect(ours(s.clock.world).ship.u / KNOT).toBeLessThan(3.8);
      expect(after).not.toMatch(/carry more|more sail/);
    });
  });

  it("gives the hours of the bar: from about a quarter to four to about a quarter to eight", () => {
    const b = barWater(start())!;
    expect(b.from).toBeGreaterThan(at(15, 30));
    expect(b.from).toBeLessThan(at(15, 50));
    expect(b.until).toBeGreaterThan(at(18, 55));
    expect(b.until).toBeLessThan(at(19, 20));
  });

  it("warns her off the bar while it wants water", () => {
    const w = put(-2100, 0, at(15, 20));
    expect(kinds(w)).toContain("bar-water");
    expect(kinds(put(-2100, 0, at(15, 55)))).not.toContain("bar-water");
  });
});

describe("made for the entry", () => {
  it("he takes her to it, not seven cables short, and puts her head on the pilot's line without heaving to", () => {
    const w = start(), a = ((ENTRY_BEARINGS.spire + 180) * Math.PI) / 180;
    // The beat done: on the spire's line, five cables short of it, with water on the bar.
    Object.assign(ours(w).ship, { x: PILOTS_ENTRY.x + Math.sin(a) * 1200, y: PILOTS_ENTRY.y + Math.cos(a) * 1200, heading: ENTRY_BEARINGS.spire, u: 2, v: 0 }); w.t = at(16, 10); delete w.reckoned;
    const s = session(w), me = () => ours(s.clock.world);
    say(s, "lay off the entry for me");
    let said = say(s, "make for the entry");
    for (let i = 0; i < 45 && !/We should be near the entry/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(/We should be near the entry by my reckoning, sir.*I'll steer south( by west)?, to go south by east with this set.*marks/);
    expect(said).not.toMatch(/short of the entry/);
    // Within a cable of it, and his reckoning's error (23 to 291 metres when measured over eight nights).
    expect(Math.hypot(me().ship.x - PILOTS_ENTRY.x, me().ship.y - PILOTS_ENTRY.y)).toBeLessThan(500);
    said = say(s, "wait 2");
    expect(me().crew.manoeuvre).toBeNull();
    // The set allowed for: she goes down the line, and the pilot has nothing to put right.
    const off = byTheLine(me().ship).off;
    say(s, "wait 1");
    expect(Math.abs(byTheLine(me().ship).off - off)).toBeLessThan(25);
    expect(said).not.toMatch(/The tide sets|let go the anchor|keep her off|not lie here/);
  });
});

describe("the evening's stages", () => {
  it("go from the entry to the line, the pool, and the way out", () => {
    expect(channelStage(start())).toBe("offing");
    expect(channelStage(put(-1000))).toBe("line");
    expect(channelStage(put(0))).toBe("pool");
    expect(levelStep(start())!.aim).toMatch(/entry/);
    expect(levelStep(put(-1000))!.aim).toMatch(/white rock.*mill/);
    expect(levelStep(put(0))!.aim).toMatch(/[Aa]nchor/);
  });
});

describe("her head turned at her anchor", () => {
  it("by a course ordered with the sweeps manned, and held there; without them the master still refuses it", () => {
    const w = put(-40, 0, at(16, 40)), s = session(w);
    say(s, "let go the anchor"); say(s, "take in all sail"); say(s, "wait 8");
    expect(ours(s.clock.world).crew.moored).toBeTruthy();
    expect(say(s, "steer north by west")).toMatch(/can't be sailed/);
    say(s, "out sweeps"); say(s, "wait 4");
    expect(say(s, "steer north by west")).toMatch(/turn her head/);
    const me = () => ours(s.clock.world), off = () => Math.abs(norm180(me().ship.heading - 348.75));
    say(s, "wait 15");
    // The wind blows on her side as she rides, and the sweeps hold her within three points of it.
    for (let i = 0; i < 5; i++) { say(s, "wait 1"); expect(off()).toBeLessThan(34); }
    expect(me().crew.moored).toBeTruthy();
    // The cable coming in, she comes to it, and she is pointing out when the anchor leaves the ground, with no sail set.
    say(s, "weigh anchor");
    for (let i = 0; i < 12 && me().crew.moored; i++) say(s, "wait 1");
    expect(me().crew.moored).toBeFalsy();
    say(s, "wait 1");
    expect(off()).toBeLessThan(12);
  }, 60_000);
});

describe("the master's advice at anchor in the pool (PC6)", () => {
  const anchored = (): Session => {
    const s = session(put(-40, 0, at(16, 40)));
    say(s, "darken ship"); say(s, "let go the anchor"); say(s, "take in all sail");
    return s;
  };
  const heard = (s: Session, re: RegExp, minutes = 25) => { let all = ""; for (let i = 0; i < minutes && !re.test(all); i++) all += `\n${say(s, "wait 1")}`; return all; };
  const off = (s: Session) => Math.abs(norm180(ours(s.clock.world).ship.heading - 348.75));

  it("he leaves her head as it lies while the boats are at work: turned now, she would have to be held there by the men at the sweeps (the user, 2026-12-31)", () => {
    const s = anchored(), said = heard(s, /turn her head|wrong way/, 50);
    expect(said).not.toMatch(/turn her head|wrong way/);
  }, 60_000);

  it("ordered to weigh, he asks to turn her first; and one yes gets the sweeps out, turns her and weighs", () => {
    const s = anchored(); say(s, "wait 5");
    const asked = say(s, "weigh anchor");
    expect(asked).toMatch(/Penhallow \(Master\): She lies head to wind, sir, and the sand is close on either hand: .*sweeps out, and turn her head to north by west before I weigh\?/);
    say(s, "yes"); for (let i = 0; i < 30 && ours(s.clock.world).crew.moored; i++) say(s, "wait 1");
    expect(ours(s.clock.world).crew.moored).toBeFalsy(); expect(off(s)).toBeLessThan(45);
  }, 60_000);

  it("lying to the tide with her head the wrong way he asks it too, though her sails would draw; and not when she is ordered round, or points out", () => {
    const asked = (heading: number, first?: string) => { const s = anchored(); say(s, "wait 1"); if (first) { say(s, "out sweeps"); say(s, "wait 5"); say(s, first); } ours(s.clock.world).ship.heading = heading; return say(s, "weigh anchor"); };
    expect(asked(180)).toMatch(/Penhallow \(Master\): She lies with her head to the south, sir, the wrong way for going out, and the sand is close on either hand: .*Shall I/);
    expect(asked(340)).not.toMatch(/Shall I (?:get the sweeps out, and )?turn her head/);
    expect(asked(180, "steer north by west")).not.toMatch(/Shall I (?:get the sweeps out, and )?turn her head/);
  }, 60_000);

  it("the aim tells what is left of the tide", () => {
    const s = anchored();
    say(s, "wait 5");
    expect(levelStep(s.clock.world)!.aim).toMatch(/water on the bar for about two hours and a half/);
  }, 60_000);
});
