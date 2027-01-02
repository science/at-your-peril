/** The corvette struck, and what the captain is told to do next, with every order in it an order that works (an independent play of level 3, 2027-01-01: docs/design/level-3-the-fight.md). */
import { describe, expect, it } from "vitest";
import { ordersPut } from "../../src/cli/laid.ts";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { knownOf } from "../../src/orders/known.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { prizeStage } from "../../src/orders/picket-aims.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { homeAnswer, prizeAnswer } from "../../src/present/prize-answer.ts";
import { asOurs, taskAnswer } from "../../src/present/service-answers.ts";

const run = (w: World, secs: number): void => { const end = w.t + secs; while (w.t < end) stepWorld(w); };
function morning(nm = 0.3): World {
  const w = picketLevel(1, { wind: { from: 0, kn: 14 } }), me = ours(w).ship;
  w.officers.enabled = false; w.t = 86_400 + 1800; w.picket!.next = w.picket!.friend.next = 0;
  Object.assign(w.ships[1]!.ship, { x: me.x + nm * NAUTICAL_MILE, y: me.y }); run(w, 20);
  return w;
}
const struck = (): World => { const w = morning(); rulingsOf(w.ships[1]!).beaten = { t: w.t, why: "men" }; run(w, 20); return w; };
const taken = (): World => { const w = struck(); w.picket!.watch!.possess = w.t + 5; run(w, 20); return w; };
const understood = (x: string, w: World): boolean => { const it = interpretOffline(x, contextFor(w)); return !it.unresolved && it.reply.kind === "directive"; };
/** The orders in brackets at the end of what he says: all of them understood, or it fails. */
function buttons(said: string, w: World): string[] {
  const at = /\(([^()]*)\)$/.exec(said)?.[1]; expect(at, said).toBeDefined(); if (at === "next" || at === "wait 3") return [];
  const b = ordersPut(said, (x) => understood(x, w)).answers; expect(b.length, said).toBe(at!.split("; or ").length); return b;
}
const say = (s: Session, line: string): string => execute(s, line).join("\n");

describe("the aim once she has struck", () => {
  it("is a boat while nobody is in her; then to wait; then to signal her and be off; then to hold on", () => {
    const w = struck(), aim = () => levelStep(w)!.aim;
    expect(prizeStage(w)).toBe("unmanned"); expect(aim()).toMatch(/^Send a boat to take possession of the /); expect(buttons(taskAnswer(w)!, w)).toHaveLength(2);
    w.picket!.watch!.possess = w.t + 200; expect(prizeStage(w)).toBe("through"); expect(aim()).toMatch(/Your people are going through her/); expect(taskAnswer(w)).toMatch(/^Our people are going through her now/);
    run(w, 220); expect(prizeStage(w)).toBe("signal"); expect(aim()).toMatch(/signal her to follow you, and stand to the /);
    const s = createSession(w), [order] = buttons(taskAnswer(w)!, w); say(s, order!); // the signal goes up when she is about and her sail is made
    for (let i = 0; i < 20 && prizeStage(w) !== "going"; i++) say(s, "wait 1"); expect(ours(w).ship.u).toBeGreaterThan(1); expect(prizeStage(w)).toBe("going"); expect(aim()).toMatch(/^Hold on with the .* until you are sure that nothing is after you\.$/); expect(taskAnswer(w)).toMatch(/has her signal/);
  });
  it("under way no longer, the sail and the course are an order; and the frigate in sight, he says how far off and advises nothing upon it", () => {
    const w = taken(); w.ships[1]!.prize!.duty = { kind: "follow" }; ours(w).ship.u = 0;
    expect(prizeStage(w)).toBe("make-sail"); expect(buttons(prizeAnswer(w)!, w)).toHaveLength(1);
    ours(w).ship.u = 3; const f = w.ships[2]!, me = ours(w).ship; expect(levelStep(w)!.aim).toMatch(/until you are sure that nothing is after you/); w.picket!.friend.mood = "comes"; w.picket!.friend.from = w.t; Object.assign(f.ship, { x: me.x, y: me.y - 4 * NAUTICAL_MILE }); for (let i = 0; i < 20 && !knownOf(ours(w), f.id)?.masthead; i++) run(w, 30); ours(w).ship.u = 3;
    // A sail has been hailed, and nobody has made her out: she is that sail to everybody, and it is not said that nothing is after him. Made out by the master, she is the frigate.
    const told = w.picket!.watch!.told; expect(told.made).toBeUndefined();
    expect(levelStep(w)!.aim).toMatch(/until that sail is out of sight/); expect(prizeAnswer(w)).toMatch(/^That sail is .* off, sir/); expect(prizeAnswer(w)).not.toMatch(/should|must|leave her|I'd|frigate/);
    told.friend = told.made = w.t;
    expect(levelStep(w)!.aim).toMatch(/until the frigate is out of sight/); expect(prizeAnswer(w)).toMatch(/^The frigate is .* off, sir/); expect(prizeAnswer(w)).not.toMatch(/should|must|leave her|I'd/);
  });
  it("with our people in her already, no boat is sent, and his own words are an order", () => {
    const w = struck(), s = createSession(w); w.picket!.watch!.possess = w.t + 200;
    for (const line of ["send the cutter to take possession of her", "put our people into the strange sail", "put your people into her"]) expect(say(s, line), line).toMatch(/Our people are in .* already, sir, and going through her\. She'll be ours in .*no boat is wanted/);
    expect(ours(w).boats.sendTo ?? null).toBeNull();
  });
  it("nobody in her, \"put our people into her\" sends the boat", () => {
    const w = struck(), s = createSession(w); expect(say(s, "put our people into her")).toMatch(/cutter/); expect(prizeStage(w)).toBe("boat"); expect(levelStep(w)!.aim).toMatch(/until the boat has put your people into her/);
  });
  it("is cried out upon as she is run down to; and not while our people are in her, nor while a rope holds the two ships", () => {
    const cried = (o: { in?: boolean; rope?: boolean; ours?: number }) => {
      const w = o.ours === undefined ? struck() : taken(), me = ours(w), v = w.ships[1]!; if (o.ours !== undefined) w.picket!.watch!.taken = w.t - o.ours; if (o.in) w.picket!.watch!.possess = w.t + 900;
      if (o.rope) w.holds = { list: [{ id: 1, kind: "lashing", a: me.id, b: v.id, onA: [0, 4], onB: [0, -4], length: 400, strength: 1e6, stiffness: 1, since: w.t, strain: 0, peak: 0 }], work: [], next: 2, met: {}, phase: {} };
      me.ship.u = 3; const a = (me.ship.heading * Math.PI) / 180; Object.assign(v.ship, { x: me.ship.x + 120 * Math.sin(a), y: me.ship.y + 120 * Math.cos(a), u: 0, v: 0 });
      const es: string[] = []; for (let i = 0; i < 20; i++) es.push(...stepWorld(w).map((e) => e.type)); return es.includes("CloseQuarters");
    };
    expect(cried({})).toBe(true); expect(cried({ in: true })).toBe(false); expect(cried({ rope: true })).toBe(false);
    expect(cried({ ours: 60 })).toBe(false); expect(cried({ ours: 900 })).toBe(true); // as they are got clear; and ten minutes after, as of any ship
  });
});

describe("\"make for Plymouth\", his own written order", () => {
  it("is understood in the words a captain would use", () => {
    const w = morning(); for (const x of ["make for Plymouth", "set a course for Plymouth", "take us to Plymouth", "let's go home", "go home", "sail to Plymouth"]) expect(interpretOffline(x, contextFor(w)).reply, x).toMatchObject({ kind: "directive", directive: { intent: { kind: "make-port" } } });
    for (const x of ["go to port", "take her to starboard"]) expect(JSON.stringify(interpretOffline(x, contextFor(w)).reply), x).not.toMatch(/make-port/);
  });
  it("is answered with what it means, before she is seen, while she is there, and when she is ours; and never with a convoy", () => {
    const dark = picketLevel(1); expect(say(createSession(dark), "make for Plymouth")).toMatch(/Plymouth's a hundred and \w+ miles off, sir, and we'll lay it off on the chart when there's light enough/);
    const w = morning(1); for (let i = 0; i < 20 && !knownOf(ours(w), w.picket!.her); i++) run(w, 30); expect(say(createSession(w), "make for Plymouth")).toMatch(/on the chart when we're clear of the .*\(steer .*; make all sail\)/); expect(buttons(homeAnswer(w), w)).toHaveLength(1);
    const t = taken(); expect(homeAnswer(t)).toMatch(/when we're clear of this\. I'd be off .* with the two of us/); expect(homeAnswer(t).match(/, sir/g)).toHaveLength(1); expect(buttons(homeAnswer(t), t)).toHaveLength(1);
    for (const x of [dark, w, t]) expect(homeAnswer(x)).not.toMatch(/convoy|undefined/);
  });
});

describe("the soldiers, with no fight on", () => {
  it("are asked after in the words of his orders, and told of", () => {
    const w = morning(3), s = createSession(w); for (const q of ["how are the soldiers?", "where are the soldiers?"]) expect(say(s, q), q).toMatch(/The soldiers are .*sir/);
  });
});

describe("an aim in an officer's mouth", () => {
  it("is ours, and not half his and half ours", () => {
    expect(asOurs("take what you can master, and keep the ship")).toBe("take what we can master, and keep the ship");
    expect(asOurs("see what the daylight shows you")).toBe("see what the daylight shows us");
    expect(asOurs("signal her to follow you until you are sure that nothing is after you")).toBe("signal her to follow us until we are sure that nothing is after us");
    expect(asOurs("put your people into her with your leave")).toBe("put our people into her with your leave");
    const w = picketLevel(1), said = taskAnswer(w)!; expect(said).toMatch(/take what we can master/); expect(said).not.toMatch(/\byou\b|\byour\b/);
  });
});
