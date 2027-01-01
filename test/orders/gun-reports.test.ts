/**
 * The officers at the guns (gunnery.md, section 8; D10): what is reported of our guns and of the
 * ship we fight, without being asked.
 */
import { describe, expect, it } from "vitest";
import { LAID_OFF_AGAIN, REBEAR, SLACK_WINDOW, stepGunReports } from "../../src/orders/gun-reports.ts";
import { runOut } from "../../src/orders/guns.ts";
import { closeInquiry } from "../../src/orders/officers.ts";
import { beatRetreat } from "../../src/orders/quarters.ts";
import { DT, ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { engaged, hold, sail } from "./support.ts";
import { norm180 } from "../../src/core/angles.ts";
import { inquiryWords } from "../../src/present/text.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type);
const words = (w: World, events: GameEvent[], type: string) => of(events, type).map((e) => describeEvent(e, w));
/** Move the clock alone, the ships where they are, with the reports stepped each half second. */
function wait(w: World, seconds: number, hers: (i: number) => GameEvent[] = () => [], mine: (i: number) => GameEvent[] = () => []): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < seconds / DT; i++) { w.t += DT; out.push(...stepGunReports(w, mine(i), hers(i))); }
  return out;
}

describe("the lieutenant of the main deck: she bears", () => {
  it("says once that she bears on a side run out", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    const e = sail(w, 2);
    expect(words(w, e, "GunsBear")).toEqual(["Lieutenant of the main deck: Starboard guns bear, sir."]);
    expect(of(sail(w, 30), "GunsBear")).toEqual([]);
  });

  it("says too when she bears on the side not run out, and which side is", () => {
    const w = engaged({ south: 900 });
    runOut(w, "larboard");
    expect(words(w, sail(w, 2), "GunsBear")).toEqual(["Lieutenant of the main deck: The Target bears to starboard, sir, and our guns are run out to larboard. (run out the starboard guns)"]);
  });

  it("is silent when the guns fire as they bear on that side: the guns say it", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    w.ships[0]!.guns!.fire = "as-they-bear";
    expect(of(wait(w, 2), "GunsBear")).toEqual([]);
  });

  it("does not say it beyond the guns' reach, nor when she lies ahead, nor at the retreat", () => {
    expect(of(wait(engaged({ south: 4000 }), 2), "GunsBear")).toEqual([]);
    expect(of(wait(engaged({ east: 900, south: 0 }), 2), "GunsBear")).toEqual([]);
    const w = engaged({ south: 900 });
    ours(w).quarters!.readyAt = w.t;
    beatRetreat(w);
    expect(of(wait(w, 2), "GunsBear")).toEqual([]);
  });

  it("says it again only after she has been out of the arc a minute", () => {
    const w = engaged({ south: 900 });
    expect(of(wait(w, 1), "GunsBear")).toHaveLength(1);
    const her = target(w).ship, y = her.y;
    her.x += 3000; // out of the arc, ahead
    wait(w, 20);
    her.x -= 3000;
    expect(of(wait(w, 1), "GunsBear")).toEqual([]);
    her.x += 3000;
    wait(w, 70);
    her.x -= 3000;
    her.y = y;
    expect(of(wait(w, 1), "GunsBear")).toHaveLength(1);
  });
});

describe("she bears, with two enemies (T127, the agent's UAT: 'Larboard guns bear, sir.' at 10:26 and 10:32, the second of the Furet)", () => {
  it("names her when she is not the ship last said to bear; not when she is", async () => {
    const { addVessel } = await import("../../src/orders/world.ts");
    const { setGunTarget } = await import("../../src/orders/firing.ts");
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    runOut(w, "larboard");
    expect(words(w, sail(w, 2), "GunsBear")).toEqual(["Lieutenant of the main deck: Starboard guns bear, sir."]);
    const me = ours(w).ship;
    addVessel(w, { id: "furet", cls: target(w).cls, name: "Furet", preset: "bare poles", heading: 90, speedKn: 0, x: me.x, y: me.y + 900, weatherliness: target(w).crew.weatherliness });
    ours(w).known!.list.furet = { ...ours(w).known!.list.target!, id: "furet", named: true }; // known by name: a stranger's is not said (T184)
    setGunTarget(w, "furet");
    expect(words(w, sail(w, 2), "GunsBear")).toEqual(["Lieutenant of the main deck: Larboard guns bear on the Furet, sir."]);
    // Back to the first, after she has been out of the arc a while: named, for she is not the last said to bear.
    setGunTarget(w, "target");
    expect(words(w, sail(w, 2), "GunsBear")).toEqual(["Lieutenant of the main deck: Starboard guns bear on the Target, sir."]);
  });
});

describe("the first lieutenant: she will bear", () => {
  it("says, by dead reckoning, when she will come into the arc", () => {
    const w = engaged({ east: 460, south: 655 }); // on the starboard bow, short of the arc
    const her = target(w).ship;
    her.heading = 270;
    her.u = 3; // crossing toward our beam
    const e = wait(w, 1);
    expect(of(e, "GunsBear")).toEqual([]);
    expect(words(w, e, "WillBear")).toEqual([expect.stringMatching(/^First lieutenant: The Target will bear on our starboard side in (a minute|two minutes), sir, and those guns are not run out\.$/)]);
    expect(of(wait(w, 5), "WillBear")).toEqual([]);
  });

  // Ticket T30, the playtest: "She'll bear on our starboard side in two minutes, sir" every three minutes, naming no
  // vessel; and said as we swung hove to, with "Larboard guns bear" in the same minute.
  // She does not come as he reckoned (here she keeps her way and does not move): he says it once more, and no more.
  it("says it once for her coming; not again while she has not borne, though she is later than he said, in the same words (T127)", () => {
    const w = engaged({ east: 460, south: 655 });
    const her = target(w).ship;
    her.heading = 270;
    her.u = 3;
    expect(of(wait(w, 1), "WillBear")).toHaveLength(1);
    expect(of(wait(w, 9 * 60), "WillBear")).toEqual([]);
  });

  // The play of seed 27205: "The Vigilante will bear on our starboard side in two minutes" three times in ten minutes,
  // she bearing on our larboard side between. Once for each coming to that side; again only when the time it will be
  // changes by more than half, or she is lost and found. `wait` moves the clock alone: she is moved by hand.
  const coming = (w: World) => {
    const her = target(w).ship;
    her.heading = 270;
    her.u = 3;
    for (let i = 0; i < 300; i++) { her.x -= 3; if (of(wait(w, 1), "WillBear").length) return i; }
    throw new Error("never told");
  };

  it("not again when she bears on the other side meanwhile, while the time she will bear holds", () => {
    const w = engaged({ east: 1200, south: 655 });
    const her = target(w).ship, me = ours(w).ship;
    coming(w);
    const at = { x: her.x, y: her.y };
    // A moment on our larboard beam, then away out of reach past the minute that silences him after she ceases to
    // bear, then back on her track where she would be by now, coming on as before.
    her.x = me.x; her.y = me.y + 500;
    expect(of(wait(w, 5), "GunsBear").map((e) => e.data!.side)).toEqual(["larboard"]);
    her.x = me.x - 20000;
    wait(w, REBEAR + 5);
    her.x = at.x - 3 * (REBEAR + 10); her.y = at.y;
    expect(of(wait(w, 3), "WillBear")).toEqual([]);
  });

  // Mission 1 by a stranger (docs/review/mission-1-newcomer.md): "in two minutes", "in a minute", "in two minutes" and "in a minute" within the one minute.
  it("sooner, then later, then sooner again within the minute: the last is not told", () => {
    const w = engaged({ east: 1200, south: 655 }), her = target(w).ship;
    coming(w);
    her.u = 9;
    expect(of(wait(w, 5), "WillBear")).toHaveLength(1);
    her.u = 3.2;
    expect(of(wait(w, 5), "WillBear")).toHaveLength(1);
    her.u = 9;
    expect(of(wait(w, 5), "WillBear")).toEqual([]);
  });

  it("again when the time she will bear changes by more than half", () => {
    const w = engaged({ east: 1200, south: 655 });
    const her = target(w).ship;
    coming(w);
    expect(of(wait(w, 5), "WillBear")).toEqual([]);
    // She makes sail: she will be there in a third of the time.
    her.u = 9;
    expect(of(wait(w, 1), "WillBear")).toHaveLength(1);
  });

  it("not again in the same words: sooner still, but 'in a minute' as before (21's nerve playtest, 2026-12-19: said twice in one minute)", () => {
    const w = engaged({ east: 1200, south: 655 });
    const her = target(w).ship;
    coming(w);
    her.u = 8;
    expect(of(wait(w, 1), "WillBear").map((e) => e.data!.minutes)).toEqual([1]);
    her.u = 20;
    expect(of(wait(w, 1), "WillBear")).toEqual([]);
  });

  it("once more when she is later than he said, in other words", () => {
    const w = engaged({ east: 1200, south: 655 });
    const her = target(w).ship;
    coming(w);
    // She makes sail: "in a minute"; then shortens it again, and will bear in two.
    her.u = 9;
    expect(of(wait(w, 1), "WillBear").map((e) => e.data!.minutes)).toEqual([1]);
    her.u = 3.2;
    expect(of(wait(w, 1), "WillBear").map((e) => e.data!.minutes)).toEqual([2]);
    expect(of(wait(w, 60), "WillBear")).toEqual([]);
  });

  it("not again in the same words when she is later than he said (T127, the agent's UAT: 'will bear on our larboard side in two minutes' at 09:02 and 09:03)", () => {
    const w = engaged({ east: 1200, south: 655 });
    coming(w);
    // She hangs where she is for eighty seconds: she will bear later than he said by more than half his lead, and the
    // forecast is in the same minutes as before.
    expect(of(wait(w, 80), "WillBear")).toEqual([]);
  });

  // Level 3 played from the page (2027-01-01): twenty-five times in one fight, the two ships circling and each turn a new coming.
  it("not again for the same side, each time the two ships turn, till she has borne on the other side since", () => {
    const w = engaged({ east: 1200, south: 655 }), her = target(w).ship, me = ours(w).ship;
    coming(w);
    const r = ours(w).guns!.reports!, again = () => { delete r.forecast; her.x = me.x + 460; her.y = me.y - 655; her.heading = 270; her.u = 3; return of(wait(w, 2), "WillBear").length; };
    expect(again()).toBe(0);
    // She bears to larboard, and her next coming to starboard is another.
    her.x = me.x; her.y = me.y + 500; wait(w, 5); her.x = me.x + 9000; wait(w, REBEAR + 5);
    expect(again()).toBe(1);
  });

  it("says nothing of it while we are turning: the reckoning holds our head where it is", () => {
    const w = engaged({ east: 460, south: 655 });
    const her = target(w).ship;
    her.heading = 270;
    her.u = 3;
    ours(w).ship.r = (2 * Math.PI) / 180; // two degrees a second
    expect(of(wait(w, 1), "WillBear")).toEqual([]);
  });
});

describe("the lieutenant of the deck: what the heel does to his guns", () => {
  const fired = (over: number, short: number): GameEvent => ({ t: 0, type: "ShotsFired", significance: 1, data: { side: "starboard", broadside: true, guns: 10, over, short, shots: [] } });

  it("says the weather guns fire over her and the lee guns fall short, each once in a while", () => {
    const w = engaged({ south: 900 });
    wait(w, 1);
    const e = wait(w, 1, undefined, (i) => (i === 0 ? [fired(3, 0)] : []));
    expect(words(w, e, "LaidOff")).toEqual(["Lieutenant of the main deck: We're firing over her, sir: with this heel the starboard guns won't depress enough to bear on her hull."]);
    expect(of(wait(w, 1, undefined, (i) => (i === 0 ? [fired(3, 2)] : [])), "LaidOff").map((x) => x.data!.how)).toEqual(["short"]);
    expect(of(wait(w, 1, undefined, (i) => (i === 0 ? [fired(3, 2)] : [])), "LaidOff")).toEqual([]);
    wait(w, LAID_OFF_AGAIN);
    expect(of(wait(w, 1, undefined, (i) => (i === 0 ? [fired(3, 0)] : [])), "LaidOff")).toHaveLength(1);
  });

  // Ticket T30, the playtest's seed 1: "with this heel they won't elevate enough" at a heel of 0 to 3 degrees in force 3.
  it("with the deck near level, the guns are at the edge of their reach, not held by the heel", () => {
    const w = engaged({ south: 900 });
    wait(w, 1);
    const tilted = (tilt: number): GameEvent => ({ t: 0, type: "ShotsFired", significance: 1, data: { side: "starboard", broadside: true, guns: 2, over: 0, short: 2,
      shots: [{ laid: "short", carriage: 8, elevation: 8 + tilt, wanted: 7.5 }, { laid: "short", carriage: 8, elevation: 8 + tilt, wanted: 7.9 }] } });
    expect(words(w, wait(w, 1, undefined, (i) => (i === 0 ? [tilted(-1.5)] : [])), "LaidOff")).toEqual(["Lieutenant of the main deck: Our starboard guns are falling short, sir: she's at the edge of their reach, and they're laid as high as they'll go."]);
    wait(w, LAID_OFF_AGAIN);
    expect(words(w, wait(w, 1, undefined, (i) => (i === 0 ? [tilted(-7)] : [])), "LaidOff")).toEqual(["Lieutenant of the main deck: Our starboard guns are falling short, sir: with this heel they won't elevate enough to reach her."]);
  });

  it("blames the heel only when the heel is the cause: not a ship beyond the guns' reach on an even keel (P9 matches)", async () => {
    const { fireBroadside } = await import("../../src/orders/firing.ts");
    const { runOut } = await import("../../src/orders/guns.ts");
    const w = engaged({ south: 2600 }); // beyond the long guns' first graze at full elevation
    runOut(w, "starboard");
    hold(w, 150);
    expect(fireBroadside(w, "starboard")).toMatchObject({ ok: true });
    const e = hold(w, 60);
    const shots = e.filter((x) => x.type === "ShotsFired");
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.reduce((n, x) => n + Number(x.data!.short), 0)).toBe(0);
    expect(of(e, "LaidOff")).toEqual([]);
  });
});

describe("the officer of the watch: what can be seen of her", () => {
  it("sees her sails flying loose when their sheets are let fly", () => {
    const w = engaged({ south: 900 });
    wait(w, 1);
    target(w).ship.sails["fore-topsail"] = { stage: "set", reef: 0, lost: false, split: true, letFly: true };
    expect(words(w, wait(w, 1), "HerSailsLetFly")).toEqual(["Officer of the watch: The Target's fore topsail is flying loose, sir: she has let fly the sheets."]);
    expect(of(wait(w, 5), "HerSailsLetFly")).toEqual([]);
  });

  it("sees her fire slacken: half the shot of the last few minutes, she bearing on us throughout", () => {
    const w = engaged({ south: 900 }); // she heads east too: her larboard battery bears on us
    const shots = (n: number) => (i: number): GameEvent[] => (i % 30 === 0 ? [{ t: 0, type: "ShotsFired", significance: 1, data: { side: "larboard", guns: n } }] : []);
    expect(of(wait(w, SLACK_WINDOW + 1, shots(2)), "HerFireSlackens")).toEqual([]);
    expect(of(wait(w, SLACK_WINDOW, shots(2)), "HerFireSlackens")).toEqual([]);
    const e = wait(w, SLACK_WINDOW, shots(0.5));
    expect(words(w, e, "HerFireSlackens")).toEqual(["Officer of the watch: The Target's fire is slackening, sir."]);
    expect(of(wait(w, SLACK_WINDOW, shots(0.25)), "HerFireSlackens")).toEqual([]);
  });

  it("her fire told slackening by the first lieutenant a minute ago: the officer of the watch does not say it again (T81, 7)", () => {
    const w = engaged({ south: 900 });
    const shots = (n: number) => (i: number): GameEvent[] => (i % 30 === 0 ? [{ t: 0, type: "ShotsFired", significance: 1, data: { side: "larboard", guns: n } }] : []);
    wait(w, SLACK_WINDOW + 1, shots(2));
    wait(w, SLACK_WINDOW, shots(2));
    rulingsOf(target(w)).seenFromUs = { upTo: 0, fire: 1, low: false, next: 0, fireAt: w.t + SLACK_WINDOW - 60 };
    expect(of(wait(w, SLACK_WINDOW, shots(0.5)), "HerFireSlackens")).toEqual([]);
  });

  it("does not take her silence out of the arc for her fire slackening", () => {
    const w = engaged({ south: 900 });
    const shots = (i: number): GameEvent[] => (i % 30 === 0 ? [{ t: 0, type: "ShotsFired", significance: 1, data: { side: "larboard", guns: 2 } }] : []);
    wait(w, SLACK_WINDOW * 2 + 1, shots);
    target(w).ship.heading = 0; // her bow toward us: no battery bears
    expect(of(wait(w, SLACK_WINDOW), "HerFireSlackens")).toEqual([]);
  });
});

describe("the master in a fight: a rake coming, and the heel against the guns", () => {
  /** The fixture with the first lieutenant's question from before she had a target answered. */
  const fresh = (o: Parameters<typeof engaged>[0]) => { const w = engaged(o); closeInquiry(w); return w; };
  const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === kind);

  it("warns that she will cross our stern and rake us, and proposes the turn that brings her abeam", () => {
    const w = fresh({ east: -400, south: -120 }); // astern of us, a little to larboard
    const her = target(w).ship;
    her.heading = 180; // crossing our stern, her larboard battery toward us
    her.u = 3;
    const [q] = asked(sail(w, 20), "rake-coming");
    expect(q).toBeDefined();
    expect(q!.data!.role).toBe("master");
    const p = q!.data!.proposal as { kind: "steer"; heading: number };
    expect(p.kind).toBe("steer");
    const bearing = Math.atan2(her.x - ours(w).ship.x, her.y - ours(w).ship.y) * 180 / Math.PI;
    expect(Math.abs(Math.abs(norm180(p.heading - bearing)) - 90)).toBeLessThan(25); // she abeam
    expect(inquiryWords({ kind: "rake-coming", facts: q!.data!.facts as Record<string, string>, proposal: p }, w)).toMatch(/^The [\w-]+ (looks to be on course to rake us, sir\.|is raking us across the stern, sir!) If you intend to close with her, we'll just have to take it\. If you want me to turn away from the fire, just say so\.$/);
  });

  it("does not ask again at once when the captain says yes and she has not yet turned (P9 matches: asked twice, three times in three)", async () => {
    const { answerQuestion } = await import("../../src/orders/officers.ts");
    const w = fresh({ east: -400, south: -120 });
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    const events = sail(w, 20);
    const at = asked(events, "rake-coming");
    expect(at).toHaveLength(1);
    expect(answerQuestion(w, true)).not.toBeNull(); // yes: the turn not yet begun
    expect(asked(sail(w, 30), "rake-coming")).toEqual([]);
  });

  it("says nothing of a rake by a ship hidden in thick fog (fog-for-every-ship.md, model 5)", () => {
    const w = fresh({ east: -400, south: -120 });
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    w.visibility = { clear: 15_000, fog: { banks: [{ x: 0, y: 0, radius: 30_000 }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
    expect(asked(sail(w, 20), "rake-coming")).toEqual([]);
  });

  it("says nothing of a rake while she lies on our beam, broadside to broadside", () => {
    const w = fresh({ south: 600 });
    expect(asked(sail(w, 20), "rake-coming")).toEqual([]);
  });

  it("warns that she heels too much for the lee guns to reach her, and proposes the next sail down", () => {
    const w = fresh({ south: 900, preset: "reefed topsails" });
    runOut(w, "starboard");
    const [q] = asked(hold(w, 30, { heel: 14 }), "heel-against");
    expect(q).toBeDefined();
    expect(q!.data!.proposal).toEqual({ kind: "make-sail", preset: "double-reefed topsails" });
    expect(inquiryWords({ kind: "heel-against", facts: q!.data!.facts as Record<string, string>, proposal: q!.data!.proposal as never }, w))
      .toBe("She's heeling too much for the starboard guns to reach the Target, sir. Shall I shorten sail to double-reefed topsails?");
  });

  it("says nothing of the heel when the guns of that side are not run out, or she heels the other way", () => {
    const w = fresh({ south: 900, preset: "reefed topsails" });
    expect(asked(hold(w, 30, { heel: 14 }), "heel-against")).toEqual([]);
    const x = fresh({ south: 900, preset: "reefed topsails" });
    runOut(x, "starboard");
    expect(asked(hold(x, 30, { heel: -14 }), "heel-against")).toEqual([]);
  });
});
