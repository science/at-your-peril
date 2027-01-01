/**
 * The pilot's channel as a second newcomer played it (docs/review/pilots-channel-newcomer.md, "The second newcomer", 2026-12-28): what was told him that was
 * not so, asked of him twice, or came to nothing. Each test is one of them.
 */
import { untilOr } from "../support/pool.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { boatOfficerOf, ridingToAnchor } from "../../src/orders/boat-officer.ts";
import { callChecks } from "../../src/orders/call-offer.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { sandChecks } from "../../src/orders/channel-sand.ts";
import { channelChecks } from "../../src/orders/channel.ts";
import { tillWords } from "../../src/core/clock.ts";
import { marksStand } from "../../src/orders/marks.ts";
import { leadCall } from "../../src/orders/lead.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { JOLLY, soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

interface There { along?: number; off?: number; t?: number; heading?: number; ashore?: boolean; anchored?: boolean }
/** Under bare poles so far along the line and to the east of it, the ship darkened; the four ashore and the soldiers on the beach, or nobody landed yet. */
function there(o: There = {}): Session {
  const w: World = start(), me = ours(w), { along = 0, off = 0, t = at(18, 30), heading = PILOTS_LINE + 180, ashore = true, anchored = false } = o;
  Object.assign(me.ship, onTheLine(along, off), { heading, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; w.channel!.shortAsked = true;
  if (ashore) {
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    w.service!.ended = "landed";
    Object.assign(soldiersOf(w)!, { place: "cove" });
  }
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  if (anchored) { say(s, "let go the anchor"); say(s, "wait 1"); }
  w.officers.inquiry = null;
  return s;
}

describe("a boat coming back to the ship fast on the sand", () => {
  it("is pulled to her, as to a ship at anchor, and not left beating about in shoal water under her lugs", () => {
    const s = there({ along: 156, off: -75, t: at(19, 4), heading: PILOTS_LINE }); // while there is water for the boat at the beach
    say(s, "wait 1");
    expect(ours(s.clock.world).ship.aground).toBeTruthy();
    say(s, "bring off the soldiers");
    const boat = () => boatOfficerOf(s.clock.world.ships[1] ?? null);
    let said = "", pulled = false;
    for (let i = 0; i < 60 && !/hurt up the side/.test(said); i++) {
      said += say(s, "wait 0.5"); if (leaveWanted(s.clock.world)) said += say(s, AS_YOU_SEND);
      if (boat()?.duty === "returning" && boat()!.oars) pulled = true;
    }
    expect(said).toMatch(/Thirteen of the hurt up the side/);
    expect(pulled).toBe(true);
  }, 60_000);
});

describe("the jolly boat sent for, with soldiers in her", () => {
  it("is not asked for again when the captain has said yes, and she only waits to put them aboard", () => {
    const s = there({ anchored: true, t: at(18, 29) });
    say(s, "send both boats for the soldiers");
    expect(say(s, "wait 16")).toMatch(/lie at the bar.*Shall I send her\?/s);
    expect(say(s, "yes")).toMatch(/as soon as she has put her soldiers aboard/);
    const said = untilOr(s, () => false, 14);
    expect(said).toMatch(/Nine of the hurt up the side/);
    expect(said).not.toMatch(/Shall I send her\?/);
  }, 60_000);

  it("the men aboard are none, and not no", () => {
    expect(say(there({ anchored: true }), "how many are aboard?")).toMatch(/with none aboard/);
  }, 60_000);
});

describe("a boat kept off, with the ship fast to an anchor laid out to heave on", () => {
  it("is told of, and nobody would run down to her", () => {
    const w = there({ off: 60 }).clock.world, me = ours(w);
    me.anchors = [{ ...tackleOf(me)[0]!, id: "stream", where: "down", lead: "bow", at: { x: me.ship.x - 180, y: me.ship.y }, out: 180 }];
    expect(ridingToAnchor(me)).toBe(true);
  });
});

describe("the light gone, and she outside yet", () => {
  const dark = (o: There = {}) => there({ ashore: false, along: -2600, off: 60, t: at(17), ...o });

  it("asked what he would advise, the master speaks of the channel, and does not send her in to the cove", () => {
    const said = say(dark(), "what would you advise?");
    expect(said).toMatch(/the marks/);
    expect(said).toMatch(/send the boats in/); expect(said).not.toMatch(/tomorrow/);
    expect(said).not.toMatch(/keep the offing|ten fathoms|the cove bears/);
  });

  it("nor when she is among the sands on her way in", () => {
    const said = say(dark({ along: -900, off: 60 }), "what would you advise?");
    expect(said).toMatch(/by the compass/);
    expect(said).not.toMatch(/ten fathoms|the cove bears/);
  });

  it("at the entry by his reckoning, he does not promise marks through the glass that nobody can see", () => {
    const s = dark({ heading: PILOTS_LINE });
    say(s, "lay off the entry for me"); say(s, "set the topsails"); say(s, "make for the entry");
    let said = "";
    for (let i = 0; i < 40 && !/We should be near the entry/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(/We should be near the entry[^\n]*the marks are gone with the light[^\n]*compass/);
    expect(said).not.toMatch(/through the glass/);
  }, 60_000);

  it("the ship is to be darkened now, and not before a dusk gone by", () => {
    const w = landingLevel(1); w.t = at(19); delete w.reckoned;
    const said = say(createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }), "what would you advise?");
    if (/darken/.test(said)) expect(said).not.toMatch(/before dusk/);
  });
});

describe("what he and the pilot say of the marks", () => {
  const seen = (along: number, off: number, heading = PILOTS_LINE) => {
    const w = there({ ashore: false, along, off, heading, t: at(15, 50) }).clock.world;
    for (const k of ["main-topsail", "fore-topsail"] as const) if (ours(w).ship.sails[k]) ours(w).ship.sails[k]!.stage = "set";
    ours(w).ship.u = 1.5;
    return w;
  };
  it("is the same: open by enough for the pilot to speak, they are not in one to the master", () => {
    for (const along of [-1900, -1500, -1000, -500]) {
      expect(marksStand(seen(along, 23))).not.toMatch(/are in one/);
      expect(marksStand(seen(along, 23))).toMatch(/go to the west/);
      expect(marksStand(seen(along, -36))).toMatch(/go to the east/);
    }
  });

  it("the pilot, to the west of the line, has her come back till they are near one, for that is the side to be on", () => {
    expect(pilotWords("off-the-line", { go: "left", toward: "east", steer: "150", away: "180" })).toMatch(/near one/);
    expect(pilotWords("off-the-line", { go: "right", toward: "west", steer: "190", away: "168" })).toMatch(/till they're in one/);
  });

  it("the marks opening on, and the sand close, he speaks again", () => {
    const line = (off: number) => channelChecks(seen(-1400, off)).find((f) => f.kind === "off-the-line")!;
    expect(line(-62).matter).not.toBe(line(-40).matter);
    expect(pilotWords("off-the-line", line(-62).facts)).toMatch(/sand/);
  });

  it("nor does he say it when she is going about already", () => {
    const w = seen(-1900, 160);
    ours(w).crew.manoeuvre = { kind: "tack", done: false } as never;
    expect(channelChecks(w).some((f) => f.kind === "off-the-line")).toBe(false);
  });
});

describe("the bar's hours", () => {
  it("are not given as later than they are", () => {
    const until = at(19, 54);
    expect(tillWords(until)).toBe("a little before eight o'clock in the evening");
    expect(tillWords(at(20, 2))).toBe("eight o'clock in the evening");
    expect(say(there({ anchored: true }), "how long have we over the bar?")).not.toMatch(/until eight|till eight/);
  });
});

describe("on the sand", () => {
  it("heaving off to an anchor laid out, there is something to do, and nobody offers to call the captain", () => {
    const w = there({ ashore: false, along: -900, off: 75, t: at(17, 11), heading: PILOTS_LINE }).clock.world, me = ours(w);
    me.lights = "darkened";
    const kedge = me.anchors!.find((a) => a.id === "stream")!;
    Object.assign(kedge, { where: "down", lead: "bow", bent: true, bitten: true, at: { x: me.ship.x - 150, y: me.ship.y }, out: 180 });
    expect(callChecks(w)).toEqual([]);
    delete kedge.lead;
    expect(callChecks(w)).not.toEqual([]);
  });

  it("the tide lost with her on the bank, she is on the sand in what is told, though the bar is shut", () => {
    const s = there({ along: 156, off: -60, t: at(19, 31), heading: PILOTS_LINE });
    say(s, "wait 1");
    expect(ours(s.clock.world).ship.aground).toBeTruthy();
    expect(sandChecks(s.clock.world).find((f) => f.kind === "tide-lost")!.facts.sand).toBe("yes");
  });

  it("the aim does not have the passengers landed when they are in the boat", () => {
    const s = there({ ashore: false, along: 156, off: -75, t: at(19, 10), heading: PILOTS_LINE });
    say(s, "wait 1");
    expect(channelStep(s.clock.world)!.aim).toMatch(/land the passengers/);
    say(s, "land the passengers at the cove"); say(s, "wait 8");
    expect(channelStep(s.clock.world)!.aim).not.toMatch(/when the friends' light shows/);
  }, 60_000);
});

describe("the jolly boat, in the water already", () => {
  it("goes herself when she is sent for the soldiers, and does not lie astern of us as well", () => {
    const s = there({ anchored: true, t: at(18, 0) });
    say(s, "hoist out the jolly boat"); say(s, "wait 12");
    expect(s.clock.world.ships.some((v) => v.id === JOLLY)).toBe(true);
    say(s, "send the jolly boat for the soldiers"); say(s, "wait 1");
    expect(s.clock.world.ships.filter((v) => v.id === JOLLY).map((v) => boatOfficerOf(v)?.duty)).toEqual(["at-work"]);
    expect(say(s, "where is the jolly boat?")).toMatch(/jolly boat/);
  }, 60_000);

  it("and so when she takes the pilot to the bar", () => {
    const s = there({ anchored: true, t: at(18, 0) });
    say(s, "hoist out the jolly boat"); say(s, "wait 12");
    say(s, "send the jolly boat to the bar with a lantern"); say(s, "wait 1");
    expect(s.clock.world.ships.filter((v) => v.id === JOLLY).map((v) => boatOfficerOf(v)?.duty)).toEqual(["at-work"]);
  }, 60_000);
});

it("the leadsman with less than a fathom under his hand calls the feet, and not a half of nothing", () => {
  for (const fm of [0.25, 0.5, 0.75]) expect(leadCall(fm)).not.toMatch(/\bno\b/);
});

it("standing out over the ground by the bar with water enough on it, nobody asks to heave her to on it", () => {
  const w = there({ along: -1600, off: 340, t: at(15, 58), heading: PILOTS_LINE + 180 }).clock.world, me = ours(w);
  me.ship.u = 2;
  for (let off = 310; off <= 700; off += 30) {
    Object.assign(me.ship, onTheLine(-1600, off)); delete w.reckoned; delete me.pilotSeen;
    const f = pilotageChecks(w).find((x) => x.kind === "shoal-water");
    if (f) expect(Number(f.facts.fathoms), `${off} m`).toBeLessThan(2.5);
  }
});

describe("what any captain would say, on the way in and out", () => {
  const out = () => { const s = there({ ashore: false, along: -3200, off: 300, t: at(15, 5) }); say(s, "lay off the entry for me"); return s; };
  it("is understood by the lexicon alone", () => {
    const s = out();
    for (const line of ["hold the course", "keep her as she goes", "when should we tack for the entry?", "can we lay the entry on this tack?", "can she fetch the entry?", "when does the bar shut?", "when must we be out?",
      "how deep is the channel?", "how does the tide run?", "what are the marks?", "ask the pilot what to do", "ask the pilot for help", "ask the first lieutenant what he thinks", "what should I steer?", "how do we go out?", "how do we get under way?"]) {
      expect(say(s, line), line).not.toMatch(/don't understand/);
    }
  });

  it("asked if she can lay the entry, or when to tack for it, the master gives the boards; asked when the bar shuts, the pilot gives the hour", () => {
    const s = out();
    expect(say(s, "can we lay the entry on this tack?")).toBe(say(s, "how do we beat up to the entry?"));
    expect(say(s, "when should we tack for the entry?")).toBe(say(s, "how do we beat up to the entry?"));
    expect(say(s, "when does the bar shut?")).toMatch(/until (?:about )?(?:twenty past seven|a quarter past seven|half past seven)/);
  });
});

describe("lying by the entry for the water", () => {
  /** No way on her a cable short of the entry, her head in, or by the mouth of the channel. */
  const lying = (h: number, m: number, along = -2250) => {
    const w = there({ ashore: false, along, heading: PILOTS_LINE, t: at(h, m) }).clock.world;
    ours(w).ship.u = 0.3; delete ours(w).pilotSeen;
    return w;
  };
  const drifts = (w: World) => pilotageChecks(w).some((f) => f.kind === "setting-down");

  it("he would have her stand off when the water is long in coming, and not when it is due before she is near the sand", () => {
    expect(drifts(lying(15, 20, -1980))).toBe(true);
    expect(drifts(lying(15, 36, -1980))).toBe(false);
  });

  it("the water come, the pilot says so though she lies at the entry with her head in", () => {
    const w = lying(15, 41), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    say(s, "lay off the entry for me");
    expect(channelChecks(w).find((f) => f.kind === "bar-water")?.facts.now).toBe("yes");
  });
});

describe("the light gone with her in the channel", () => {
  it("the pilot gives her the line by the compass, and how the marks stood when he lost them, once: he has no more to tell her by", () => {
    const s = there({ ashore: false, along: -1073, off: -5, t: at(16, 41), heading: 180 }), me = ours(s.clock.world);
    me.lights = "darkened"; me.ship.u = 1.5; say(s, "out sweeps"); say(s, "steer south");
    const said = say(s, "wait 9");
    expect(said).toMatch(/I've lost the marks, Captain\. The pool was [^\n]* on when I had them last[^\n]*by the compass: steer south[^\n]*the lead going/);
    expect(said.match(/I've lost the marks/g)).toHaveLength(1);
    expect(say(s, "wait 4")).not.toMatch(/Pilot\)?: (?:I've lost the marks|Steer)/);
  }, 60_000);

  it("and says nothing of it going out", () => {
    const w = there({ along: -1073, off: -5, t: at(18, 35) }).clock.world;
    ours(w).ship.u = 1.5;
    expect(channelChecks(w).some((f) => f.facts.dark)).toBe(false);
  });
});

it("she stands out as he told her to, and he does not call her back to the marks before she is clear", () => {
  const w = there({ ashore: false, along: -1600, off: 75, t: at(15, 53), heading: PILOTS_LINE + 160 }).clock.world;
  ours(w).ship.u = 1; ours(w).crew.helm.order = { kind: "wind", twa: -60 };
  expect(channelChecks(w).some((f) => f.kind === "off-the-line")).toBe(false);
});
