/**
 * "Next" while the first lieutenant's question about the night's one task stands: he asks again till he has a yes or a no, and a no ends it (the rehearsal of
 * mission 2, docs/review/mission-2-rehearsal.md: the second "next" ran two hours past the light they had answered, with the four still aboard).
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { REMIND_AFTER, stepLevelOrders } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** At anchor in the pool after dark, their light seen: the four aboard, or landed with the soldiers on the beach. */
function inPool(t = at(18, 30), landed = false): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(tackleOf(me)[0]!, { where: "down", x: me.ship.x, y: me.ship.y, scope: 60, bitted: true, brokenOut: false });
  me.crew.moored = { x: me.ship.x, y: me.ship.y } as never;
  const l = w.lanterns![0]!; l.watch = { ...(l.watch ?? {}), reported: t - 60, at: t } as never; l.answered = t - 30;
  if (landed) {
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    w.service!.ended = "landed"; soldiersOf(w)!.place = "cove";
  }
  stepLevelOrders(w);
  return createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
}
/** So long gone by with nothing said by the captain: whether he is reminded. */
const reminded = (s: Session, after: number) => { s.clock.world.t += after; return stepLevelOrders(s.clock.world).length; };

describe("next, with the night's one task before him", () => {
  it("their light answered and the four aboard: he asks at every next, and the clock stands", () => {
    const s = inPool(), t = s.clock.world.t;
    expect(say(s, "next")).toMatch(/shall we hoist out the cutter/i);
    for (let i = 0; i < 3; i++) expect(say(s, "next")).toMatch(/I must have a yes or a no to this, sir\. Their light's answered: shall we hoist out the cutter.*\(hoist out the cutter\)/);
    expect(s.clock.world.t).toBe(t);
    say(s, "yes"); expect(ours(s.clock.world).boats.work?.kind).toBe("hoist-out");
  });

  it("the soldiers on the beach: the same", () => {
    const s = inPool(at(18, 30), true), t = s.clock.world.t;
    expect(say(s, "next")).toMatch(/Shall we send the boats\?/);
    expect(say(s, "next")).toMatch(/I must have a yes or a no to this, sir\. .*Shall we send the boats\?/);
    expect(s.clock.world.t).toBe(t);
  });

  // The anchor was coming up and the bar was to shut in four minutes: "I must have a yes or a no to this, sir ... every trip is about twenty-five minutes" (an independent player's nights, 2027-01-01).
  it("the soldiers on the beach and the bar shutting before a boat could be back: he presses for no answer about the boats", () => {
    const s = inPool(at(19, 8), true);
    for (let i = 0; i < 2; i++) expect(say(s, "next")).not.toMatch(/Shall we send|send the boats|for the soldiers\)/);
  });

  it("a no ends it: next runs on, and he does not remind him of it again", () => {
    const s = inPool(), t = s.clock.world.t; say(s, "next");
    expect(say(s, "no")).toMatch(/Very good, sir/);
    expect(say(s, "next")).not.toMatch(/hoist out the cutter/); expect(s.clock.world.t).toBeGreaterThan(t);
    const u = inPool(); say(u, "next"); say(u, "no");
    // But for the one warning, while there is time for one trip with them (test/orders/four-warned.test.ts).
    const more: string[] = []; for (let i = 0; i < 6; i++) { u.clock.world.t += REMIND_AFTER; more.push(...stepLevelOrders(u.clock.world).map((e) => String(e.data!.words))); }
    expect(more).toHaveLength(1); expect(more[0]).toMatch(/there's time to land them but no time to lose/);
  });

  /** Refused the hoisting out, and then the cutter hoisted out by his own order: she lies alongside, manned. */
  const cutterOut = () => {
    const s = inPool(); say(s, "next"); say(s, "no");
    say(s, "hoist out the cutter"); for (let i = 0; i < 20 && ours(s.clock.world).boats.work; i++) say(s, "wait 1");
    return s;
  };
  const OF_THE_FOUR = /shall the four go down into her|take the passengers in\?|passengers are aboard yet|hoist out the cutter/i;
  it("and is put again when the thing itself is another: the cutter in the water and manned, by whoever's order", () => {
    const s = cutterOut(), t = s.clock.world.t;
    expect(say(s, "next")).toMatch(/The cutter's manned, sir\. Shall the four go down into her\?/); expect(s.clock.world.t).toBe(t);
  });
  it("once only: no to that, and neither next nor the time going by brings it up again in other words", () => {
    const s = cutterOut(); say(s, "next");
    expect(say(s, "no")).toMatch(/They'll stay aboard till you send them/);
    for (let i = 0; i < 3; i++) expect(say(s, "next")).not.toMatch(OF_THE_FOUR);
    const u = cutterOut(); say(u, "next"); say(u, "no");
    for (let i = 0; i < 2; i++) { u.clock.world.t += REMIND_AFTER; expect(JSON.stringify(stepLevelOrders(u.clock.world))).not.toMatch(OF_THE_FOUR); }
  });
  it("kept aboard by his own word, the same", () => {
    const s = cutterOut(); say(s, "keep the four aboard");
    for (let i = 0; i < 3; i++) expect(say(s, "next")).not.toMatch(OF_THE_FOUR);
  });
  it("but a no from before their light was answered is not an answer to it: then he is asked", () => {
    const s = inPool(), w = s.clock.world, l = w.lanterns![0]!; delete l.answered; delete l.watch;
    say(s, "hoist out the cutter"); for (let i = 0; i < 20 && ours(w).boats.work; i++) say(s, "wait 1");
    say(s, "keep the four aboard"); say(s, "wait 1");
    l.watch = { reported: w.t, at: w.t } as never; l.answered = w.t + 1; say(s, "wait 1");
    expect(say(s, "next")).toMatch(/The cutter's in the water, sir: shall Mr Lisle take the passengers in\?/);
  });

  it("the soldiers refused, he asks once more when there is time for one trip and no other", () => {
    const s = inPool(at(17, 20), true), w: World = s.clock.world; say(s, "next"); say(s, "no");
    let words = ""; const from = w.t;
    for (; w.t < from + 3 * 3600 && !words; w.t += 60) for (const e of stepLevelOrders(w)) words = String((e.data as { words: string }).words);
    expect(words).toMatch(/time for one trip more, and no other/); expect(w.t - from).toBeGreaterThan(1800);
    say(s, "no"); expect(reminded(s, 60)).toBe(0);
  });

  it("the night's work done and no to standing out: next asks whether to run on, and not that again", () => {
    const s = inPool(at(19), true), w = s.clock.world; soldiersOf(w)!.where = "ship";
    Object.assign(ours(w).ship, onTheLine(-5000, 0)); delete w.reckoned; ours(w).crew.moored = null as never; tackleOf(ours(w))[0]!.where = "aboard" as never;
    let said = say(s, "next"); if (!/nothing here to wait for/.test(said)) said = say(s, "next");
    expect(said).toMatch(/Shall we stand out to sea\?/);
    say(s, "no"); expect(say(s, "next")).toMatch(/Run on until something turns up/);
  });
});
