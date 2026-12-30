/**
 * Off the pilot's entry before there is water on the bar (an evening played by a captain who does only what he is told, 2026-12-28). The pilot had him
 * stand off, the first lieutenant had him stand in, and the master asked for three knots "down into the channel" as she was being put about: he said yes to
 * all of it, crept about the offing at three knots, and lost the light.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { compassWords, norm360 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { ENTRY } from "../../src/orders/channel-entry.ts";
import { channelChecks, paceChecks } from "../../src/orders/channel.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { sandChecks } from "../../src/orders/channel-sand.ts";
import { tideLostWords } from "../../src/present/sand-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const put = (along: number, off: number, t: number, heading = PILOTS_LINE): World => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading, u: 5.5 * KNOT, v: 0, r: 0 }); w.t = t; delete w.reckoned;
  return w;
};

describe("off the entry before there is water on the bar", () => {
  it("the first lieutenant has her stand off, as the pilot does, in words that the parser reads", () => {
    const w = put(-2700, 0, at(14, 55)), step = channelStep(w)!;
    expect(step.aim).toMatch(/Stand off .*quarter to four/);
    expect(step.remind).toMatch(/isn't the water .*Shall we stand off till then\? \(full and by on the larboard tack\)/);
    expect(interpretOffline("full and by on the larboard tack", contextFor(w)).unresolved).toBeFalsy();
  });

  it("standing off by order, he has nothing to do but wait for the pilot's word", () => {
    const w = put(-2700, 0, at(15, 0)), out = norm360(PILOTS_LINE + 180);
    ours(w).ship.heading = out; issueOrder(w, { kind: "steer", heading: out });
    const step = channelStep(w)!;
    expect(step.aim).toMatch(/Stand on .*pilot will say when|Stand off the entry till there is water/); expect(step.remind).toBeUndefined();
  });

  // The order was done as soon as she was full and by, and he had her stand in again: the pilot put her about a second time (played as told, 2026-12-28).
  it("full and by as she was told, the order done, he still has her stand on till the pilot calls her", () => {
    const w = put(-3300, 300, at(14, 58)), me = ours(w); me.ship.heading = 330; me.crew.helm.order = { kind: "wind", twa: -67.5, full: true }; me.order = null;
    const step = channelStep(w)!; expect(step.aim).toMatch(/Stand on .*pilot will say when/); expect(step.remind).toBeUndefined();
  });

  it("with the water there by the time she is, or a long way off yet, she is to stand in for it", () => {
    expect(channelStep(put(-2700, 0, at(16, 10), 100))!.remind).toMatch(/\(make for the entry\)/);
    expect(channelStep(put(-7000, 0, at(15, 5)))!.remind).toMatch(/\(make for the entry\)/);
  });

  it("a long way off, bringing her to it, he names the hour of the water too; and once there is water, no more of it", () => {
    expect(channelStep(put(-7000, 0, at(14, 57)))!.remind).toMatch(/no water on the bar .*before a quarter to four.*\(make for the entry\)/);
    expect(channelStep(put(-7000, 0, at(15, 45)))!.remind).not.toMatch(/water on the bar/);
  });

  it("the master asks for no three knots into a channel she is not going into yet, nor as she is put about", () => {
    expect(paceChecks(put(-2800, 0, at(15, 9)))).toEqual([]);
    const w = put(-2800, 0, at(15, 33)); expect(paceChecks(w)[0]?.kind).toBe("channel-pace");
    const s: Session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "wear ship");
    expect(paceChecks(w)).toEqual([]);
  });
});

describe("at the entry, with the water there", () => {
  it("heading in, he is to keep the marks in one, and no more to make for the entry", () => {
    const step = channelStep(put(-2700, 40, at(16, 9)))!;
    expect(step.aim).toMatch(/Keep the white rock and the mill in one/); expect(step.remind).toBeUndefined();
    expect(channelStep(put(-2700, 40, at(16, 16), 100))!.remind).toMatch(/make for the entry/);
  });

  it("the ground rises there, and the pilot has the way in: the master does not ask to put her about for the lead", () => {
    const shoaling = (w: World) => { ours(w).casts = [14, 12, 10, 8].map((fathoms, i) => ({ t: w.t - 90 + 30 * i, x: ours(w).ship.x, y: ours(w).ship.y + 300 - 100 * i, fathoms }) as never); return pilotageChecks(w).map((f) => f.kind); };
    expect(shoaling(put(-2700, 40, at(16, 9)))).not.toContain("shoaling-fast");
    expect(shoaling(put(-2700, 700, at(16, 16)))).toContain("shoaling-fast"); // well off his line, the lead is all there is
  });

  it("the pilot's own line in is no shoal to him, a minute before the water as after it", () => {
    const kinds = (w: World) => pilotageChecks(w).map((f) => f.kind);
    for (const t of [at(16, 11), at(16, 14)]) for (const off of [-100, 0, 100]) expect(kinds(put(-2200, off, t)), `${off}`).not.toContain("shoal-water");
  });

  it("nor does he turn her back for the lead while he is taking her up to it by order (evening 7, which lost the light so)", () => {
    const w = put(-3300, 60, at(16, 7)); issueOrder(w, { kind: "make-for", target: ENTRY, name: "the entry" });
    ours(w).casts = [14, 12, 10, 8].map((fathoms, i) => ({ t: w.t - 90 + 30 * i, x: ours(w).ship.x, y: ours(w).ship.y + 300 - 100 * i, fathoms }) as never);
    expect(pilotageChecks(w).map((f) => f.kind)).not.toContain("shoaling-fast");
  });

  it("nor on the way up to it before the water is there, the pilot having asked him to stand in so early; with five fathoms or less he does", () => {
    // Evenings 7 and 8: at eight minutes to four, in nine fathoms, the pilot's "shall we stand in?" just answered yes. Turned back twice, he lost the light.
    const kinds = (fathoms: number[]) => {
      const w = put(-2360, 357, at(15, 17), 189); ours(w).ship.u = 4.5 * KNOT; issueOrder(w, { kind: "make-for", target: ENTRY, name: "the entry" });
      ours(w).casts = fathoms.map((f, i) => ({ t: w.t - 90 + 30 * i, x: ours(w).ship.x, y: ours(w).ship.y + 300 - 100 * i, fathoms: f }) as never);
      return pilotageChecks(w).map((f) => f.kind);
    };
    expect(kinds([12.5, 11, 10, 9.25])).not.toContain("shoaling-fast");
    expect(kinds([9, 7, 6, 4.5])).toContain("shoaling-fast");
  });

  it("to windward of the line, steered to allow for the stream, she is not leaving it: the pilot cons her across, and nobody asks to heave to (evening 31)", () => {
    const at431 = (heading: number) => { const w = put(-2150, -321, at(16, 30), heading); ours(w).ship.u = 4 * KNOT; return w; };
    const w = at431(181); // twelve degrees off the line by her head, three over the ground
    expect(channelChecks(w).map((f) => f.kind)).toContain("off-the-line");
    expect(channelStep(w)!.aim).toMatch(/Keep the white rock and the mill in one/);
    expect(pilotageChecks(w).map((f) => f.kind)).not.toContain("shoal-water");
  });

  it("wide of the line to windward, he has her steer more across it before he says that she'll not win back (evening 71, sent about with room to spare, and the light lost)", () => {
    const call = (along: number, off: number, heading: number) => {
      const w = put(along, off, at(16, 33), 160); ours(w).ship.u = 2; ours(w).crew.helm.order = { kind: "course", heading };
      return channelChecks(w).find((f) => f.kind === "off-the-line")?.facts;
    };
    // Four cables outside the bar and the marks four breadths of the rock open: three points across the line is too little, and four are enough.
    expect(call(-2022, -388, 169)).toMatchObject({ steer: "124" }); expect(call(-2022, -388, 169)!.late).toBeUndefined();
    expect(call(-2022, -388, 135)).toMatchObject({ steer: "124" }); // southeast was his own word before, and is not enough
    expect(call(-2022, -388, 124)).toBeUndefined(); // steered so, he is content
    expect(call(-2150, -321, 169)).toMatchObject({ steer: "135" }); // with room, no more across than he need
    expect(call(-1720, -388, 169)!.late).toBe("yes"); // and nearer in it is too late in earnest
  });

  it("inside the mouth and very wide of the line, somebody always speaks: the pilot if he has the conning of her, and the master if he has not", () => {
    for (const off of [-560, -450, -350, -320, 320, 350, 450, 560]) for (const along of [-1900, -1700, -1560]) for (const heading of [135, 169, 200]) {
      const w = put(along, off, at(16, 33), heading); ours(w).ship.u = 2; ours(w).crew.helm.order = { kind: "course", heading: 169 };
      const said = [...channelChecks(w), ...pilotageChecks(w)].map((f) => f.kind);
      expect(said.some((k) => k === "off-the-line" || k === "shoal-water"), `${along} ${off} ${heading}: ${said}`).toBe(true);
    }
  });

  it("sent about by the pilot, the first lieutenant says the same and not \"make for the entry\", though she is setting to leeward (evening 81, told both in one minute three times)", () => {
    const w = put(-2050, 260, at(16, 20), 172); ours(w).ship.u = 0.8; ours(w).crew.helm.order = { kind: "course", heading: 191 };
    w.channel!.tooLate = w.t - 5; // the pilot has just said it
    expect(channelStep(w)!.remind).toMatch(/not win back to the line.*\(full and by on the larboard tack\)/);
  });

  it("put about to leeward of the line, she is not called in again till she has it to windward of her, while there is light for it (evening 81)", () => {
    const calls = (off: number, t: number, along = -2200) => { const w = put(along, off, t, 325); ours(w).ship.u = 2.2; ours(w).crew.helm.order = { kind: "wind", twa: -67, full: true }; return { open: channelChecks(w).some((f) => f.matter === "open"), step: channelStep(w)! }; };
    const lee = calls(180, at(16, 18)); expect(lee.open).toBe(false); expect(lee.step.remind).toBeUndefined(); expect(lee.step.aim).toMatch(/^Stand on .* to windward of the line/);
    expect(calls(-150, at(16, 18)).open).toBe(true);
    expect(calls(180, at(16, 36)).open).toBe(true); // the light going, it is now or tomorrow
  });

  it("steered as the pilot has just said, but not come round to it yet, she is not taken for leaving the line (evening 83)", () => {
    const w = put(-2150, -330, at(16, 34), 200); ours(w).ship.u = 2; ours(w).crew.helm.order = { kind: "course", heading: 135 };
    expect(channelStep(w)!.aim).toMatch(/Keep the white rock and the mill in one/); expect(channelStep(w)!.remind).toBeUndefined();
  });

  it("close-hauled to windward of the line with no order for the entry, the pilot speaks, and nobody asks to heave to or to put her about (evening 83)", () => {
    const w = put(-2250, -330, at(16, 26), 193); ours(w).ship.u = 2.5; ours(w).crew.helm.order = { kind: "course", heading: 191 };
    ours(w).casts = [9, 8, 7, 6].map((fathoms, i) => ({ t: w.t - 90 + 30 * i, x: ours(w).ship.x, y: ours(w).ship.y + 300 - 100 * i, fathoms }) as never);
    expect(channelChecks(w).map((f) => f.kind)).toContain("off-the-line"); const kinds = pilotageChecks(w).map((f) => f.kind);
    expect(kinds).not.toContain("shoaling-fast"); expect(kinds).not.toContain("shoal-water");
  });

  it("the marks lost with the light, he goes by which side they were open to when he last had them (evening 79)", () => {
    const steer = (off: number) => {
      const w = put(-1200, off, at(16, 36), 172); ours(w).ship.u = 2.5; channelChecks(w);
      Object.assign(ours(w).ship, onTheLine(-1150, off)); w.t = at(16, 52); return Number(channelChecks(w).find((x) => x.facts.dark)!.facts.steer);
    };
    expect(steer(70)).toBeGreaterThan(steer(-10));
  });

  it("the marks gone, the first lieutenant names the course the pilot has given and no other, and nothing when she is steered so (evening 123, put on the bank between the two)", () => {
    const w = put(-1200, 40, at(16, 36), 180); ours(w).ship.u = 1.6; channelChecks(w); w.t = at(16, 52);
    const steer = Number(channelChecks(w).find((x) => x.facts.dark)!.facts.steer);
    ours(w).crew.helm.order = { kind: "course", heading: PILOTS_LINE };
    expect(channelStep(w)!.remind).toContain(`(steer ${compassWords(steer)};`);
    ours(w).crew.helm.order = { kind: "course", heading: steer }; expect(channelStep(w)!.remind).toBeUndefined();
  });

  it("eased to three knots for the channel and then sent out again, the master asks to give her her sail back (evening 81, which stood out and in at three knots till dark)", () => {
    const w = put(-2300, 100, at(15, 50), PILOTS_LINE); ours(w).ship.u = 3 * KNOT;
    issueOrder(w, { kind: "keep-speed", kn: 3 }); expect(paceChecks(w)).toEqual([]); // standing in at it, that is what it was for
    ours(w).ship.heading = 325; w.t += 120;
    const f = paceChecks(w); expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ kind: "channel-pace", matter: "out", proposal: { kind: "make-sail", preset: "plain sail" } });
  });

  it("slowed by the captain as she stands out, or while there is no water for her yet, she is as he wants her, and nothing is said of it (the user's UAT, 2026-12-28)", () => {
    const slowed = (t: number, heading: number) => { const w = put(-2300, 100, t, heading); ours(w).ship.u = 3 * KNOT; paceChecks(w); issueOrder(w, { kind: "keep-speed", kn: 3 }); paceChecks(w); ours(w).ship.heading = 325; w.t += 60; return paceChecks(w); };
    expect(slowed(at(15, 50), 325)).toEqual([]); expect(slowed(at(15, 5), 325)).toEqual([]); expect(slowed(at(15, 5), PILOTS_LINE)).toEqual([]);
  });

  it("with the order in hand already, he says that it is in hand and does not ask for it again", () => {
    const w = put(-3300, 60, at(15, 38), 100); expect(channelStep(w)!.remind).toMatch(/\(make for the entry\)/);
    issueOrder(w, { kind: "make-for", target: ENTRY, name: "the entry" });
    expect(channelStep(w)).toMatchObject({ aim: expect.stringMatching(/^She is standing in for the entry/) }); expect(channelStep(w)!.remind).toBeUndefined();
    const off = put(-2700, 300, at(15, 5)); expect(channelStep(off)!.remind).toMatch(/\(full and by on the larboard tack\)/);
    const s = createSession(off, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "full and by on the larboard tack");
    expect(channelStep(off)!.aim).toMatch(/^Stand off the entry till there is water/); expect(channelStep(off)!.remind).toBeUndefined();
    ours(off).crew.helm.order = { kind: "wind", twa: -70, full: true }; ours(off).order = null; expect(channelStep(off)?.remind).toBeUndefined(); // settled on it
    ours(off).crew.helm.order = { kind: "wind", twa: 70, full: true }; expect(channelStep(off)!.remind).toMatch(/larboard tack/); // and on the other, he asks
  });

  it("a few minutes too soon at five knots and in time at three, she is not turned back for it", () => {
    const told = (t: number) => channelChecks(put(-2250, 100, t)).map((f) => `${f.kind}:${f.matter}`);
    expect(told(at(15, 32))).not.toContain("bar-water:early");
    expect(told(at(15, 20))).toContain("bar-water:early");
  });

  it("told by the pilot that she must go round again, he hears the same from the first lieutenant", () => {
    const w = put(-1900, 120, at(16, 15)); w.channel!.tooLate = w.t;
    expect(channelStep(w)!.remind).toMatch(/not win back to the line.*\(full and by on the larboard tack\)/);
  });

  it("standing in a few minutes early, she stands on; turned back from the entry, it was for more than that", () => {
    expect(channelStep(put(-2900, 0, at(16, 2)))!.remind ?? "").not.toMatch(/stand off/);
  });
});

describe("at anchor outside when the water comes", () => {
  it("the pilot has the captain weigh for it, and the first lieutenant does not have him sleep till the friends' light", () => {
    const w = put(-3200, -300, at(15, 50)), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    ours(w).ship.u = 0.3; execute(s, "take in all sail"); execute(s, "darken ship");
    let said = execute(s, "let go the anchor").join("\n");
    for (let i = 0; i < 8 && w.officers.inquiry?.facts.weigh === undefined; i++) said += `\n${execute(s, w.officers.inquiry ? "no" : "wait 5").join("\n")}`;
    expect(said).toMatch(/Shall we weigh, and stand in for the entry/); expect(said).not.toMatch(/call you when it shows/);
    execute(s, "yes"); for (let i = 0; i < 8 && ours(w).crew.moored; i++) execute(s, w.officers.inquiry ? "no" : "wait 5");
    expect(ours(w).crew.moored).toBeFalsy();
  }, 60_000);
});

describe("at the entry, but wide of the line", () => {
  const said = (w: World) => channelChecks(w).map((f) => `${f.kind}:${f.matter}`);
  it("the pilot gives a course for the marks, and nobody tells the captain to make for the entry again", () => {
    const w = put(-2400, 230, at(15, 45), PILOTS_LINE + 5);
    const f = channelChecks(w).find((x) => x.kind === "off-the-line")!;
    expect(f.facts.toward).toBe("west"); expect(Number(f.facts.steer)).toBeGreaterThan(PILOTS_LINE + 10); expect(f.facts.near).toBeUndefined();
    expect(said(w)).not.toContain("bar-water:open"); expect(channelStep(w)!.remind).toBeUndefined();
  });

  it("coming to the line at a slant out there, he says in time to steer along it", () => {
    const w = put(-2300, -40, at(15, 45), PILOTS_LINE - 45); ours(w).ship.u = 4 * KNOT;
    expect(said(w)).toContain("coming-in-one:from the west");
  });

  it("nor as she is being put about, nor with the order given already", () => {
    const off = () => put(-3600, 0, at(15, 36), 100);
    expect(said(off())).toContain("bar-water:open");
    const w = off(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "wear ship");
    expect(said(w)).not.toContain("bar-water:open");
    const q = off(); ours(q).queue = { after: 1, specs: [{ kind: "make-for", target: ENTRY, name: "the entry" }] } as never;
    expect(said(q)).not.toContain("bar-water:open");
  });
});

describe("off and on for the water, the pilot aboard and his marks in sight", () => {
  it("the master does not have her anchored under his lee, as he does once the marks are gone", () => {
    const kinds = (t: number) => {
      const w = put(-2700, 200, t), me = ours(w);
      me.leeRoom = Array.from({ length: 21 }, (_, i) => ({ t: w.t - 600 + 30 * i, x: me.ship.x + 20 * (i - 20), y: me.ship.y, room: 900 - 20 * i, working: true })) as never;
      me.ship.heading = norm360(w.wind.meanDir - me.crew.weatherliness.closeHauledTwa);
      return pilotageChecks(w).map((f) => f.kind);
    };
    expect(kinds(at(15, 40))).not.toContain("lee-shore");
    expect(kinds(at(17, 30))).toContain("lee-shore");
  });

  it("nor just gone about on the way up to it by order, with half a knot on her (evening 31, which lost the light so)", () => {
    const kinds = (bound: boolean) => {
      const w = put(-2700, -300, at(16, 35), 193), me = ours(w);
      if (bound) issueOrder(w, { kind: "make-for", target: ENTRY, name: "the entry" });
      me.ship.u = 0.5 * KNOT;
      me.leeRoom = Array.from({ length: 21 }, (_, i) => ({ t: w.t - 600 + 30 * i, x: me.ship.x + 20 * (i - 20), y: me.ship.y, room: 900 - 20 * i, working: true })) as never;
      return pilotageChecks(w).map((f) => f.kind);
    };
    expect(kinds(false)).toContain("lee-shore"); // stopped there with no order for the entry, he asks
    expect(kinds(true)).not.toContain("lee-shore");
  });
});

describe("the entry not laid off yet", () => {
  it("the master having shown how it is done, the first lieutenant names the order that does it first", () => {
    const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    expect(channelStep(w)!.remind).toMatch(/\(ask the master for help; or lay off the entry for me\)/);
    execute(s, "ask the master for help");
    expect(channelStep(w)!.remind).toMatch(/\(lay off the entry for me\)/);
  });
});

/** Left by the captain who played from the page alone (docs/review/pilots-channel-page.md, "Left"; 2026-12-28). */
describe("what nobody said, and what was said too often", () => {
  const anchored = (t: number): World => { const w = put(0, 0, t); Object.assign(ours(w).ship, { u: 0 }); for (const s of Object.values(ours(w).ship.sails)) s.stage = "furled"; execute(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), "let go the anchor"); return w; };
  it("shut in with the four aboard yet: the first lieutenant says so, and the landing goes on", () => {
    // The bar shuts at a quarter past seven, and at about half past the water leaves the beach (T277).
    const w = anchored(at(19, 20)), lost = () => sandChecks(w).filter((x) => x.kind === "tide-lost"), words = () => tideLostWords(lost()[0]!.facts as Record<string, string>);
    expect(lost()).toMatchObject([{ proposal: null, facts: { yet: "yes" } }]);
    expect(words()).toMatch(/bar's shut.*turned back by the mud.*no landing the four, nor bringing any of the soldiers off/); expect(words()).not.toMatch(/bring men off|stand out/);
    // A boat with the four turns back at the mud (the user, 2026-12-30): he does not ask for what cannot be done.
    w.lanterns![0]!.answered = at(19, 21); w.t = at(20, 10);
    expect(lost()).toMatchObject([{ proposal: null, facts: { yet: "yes", dry: "yes" } }]); expect(words()).toMatch(/water has left that beach too: there's no landing the four now/); expect(words()).not.toMatch(/time to land them/);
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    expect(lost()).toMatchObject([{ proposal: { kind: "morning-tide" } }]);
  });
  it("shut in, the four aboard, and their light never answered while there was water: there is no landing now, and nobody asks to stand out to sea over a bar that is shut", () => {
    const w = anchored(at(20, 10));
    expect(sandChecks(w).filter((x) => x.kind === "tide-lost")).toMatchObject([{ proposal: { kind: "morning-tide" } }]);
    const step = channelStep(w)!; expect(step.aim).toMatch(/no water left for a boat.*bar is shut till .*morning tide/); expect(`${step.aim} ${step.remind ?? ""}`).not.toMatch(/stand out to sea/i);
  });
  it("the men at the sweeps are not to be relieved while she lies at anchor", () => {
    const w = anchored(at(18, 0)), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    execute(s, "out sweeps"); execute(s, "wait 6"); ours(w).sweeps!.fresh = w.t - 2 * 3600; w.officers.inquiry = null;
    execute(s, "wait 1");
    expect(w.officers.findings.map((f) => f.kind)).not.toContain("sweeps-tiring");
  });
});

describe("brought to the entry by the master before there is water on the bar", () => {
  it("he stands her off as the pilot has it, and does not hand her over steering for the bar; the first lieutenant and he say nothing against it", () => {
    const w = put(-2500, 60, at(15, 17), 190), s: Session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    execute(s, "make for the entry"); let said = "";
    for (let i = 0; i < 6 && !/We should be near the entry/.test(said); i++) said += `${execute(s, "wait 2").join("\n")}\n`;
    expect(said).toMatch(/We should be near the entry.*no water on the bar.*quarter to four.*full and by on the larboard tack/); expect(said).not.toMatch(/I'll steer south/);
    said = ""; for (let i = 0; i < 4; i++) said += `${execute(s, "wait 1").join("\n")}\n`;
    expect(ours(w).crew.helm.order.kind).toBe("wind"); expect(said).not.toMatch(/stand back the way we came|Stand off to windward|The line in is|stand on, and you'll/);
    expect(channelStep(w)!.aim).toMatch(/Stand on .*pilot will say when|Stand off the entry till there is water/);
  });
  it("with the water there by the time she is, he steers her in, and says no more of south when she steers south", () => {
    const w = put(-2500, 60, at(15, 39), 190), s: Session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    execute(s, "make for the entry"); let said = "";
    for (let i = 0; i < 6 && !/We should be near the entry/.test(said); i++) said += `${execute(s, "wait 2").join("\n")}\n`;
    expect(said).toMatch(/I'll steer/); expect(said).not.toMatch(/full and by/);
  });
});
