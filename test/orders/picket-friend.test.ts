/** The frigate coming for the corvette, told of as the time shortens, and what is advised with her guns on us (level-3-the-fight.md, "Played by another"). */
import { describe, expect, it } from "vitest";
import { ordersPut } from "../../src/cli/laid.ts";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { gunsAdvice } from "../../src/present/boarding-words.ts";
import { picketAdvice } from "../../src/present/picket-words.ts";
import { notYetOurs } from "../../src/present/taking.ts";
import { describeEvent } from "../../src/present/text.ts";

/** The fight on, the corvette held half a mile off and the frigate carried along by hand: so far to the south of us, and coming at so many knots. */
function fight(nm: number, kn: (t: number) => number) {
  const w = picketLevel(1, { wind: { from: 0, kn: 14 }, soldiers: 0 }), me = ours(w).ship, her = w.ships[1]!, f = w.ships.find((v) => v.id === w.picket!.frigate)!, p = w.picket!;
  w.officers.enabled = false; w.t = 86_400 + 1800; p.next = p.friend.next = 0; p.action = w.t; p.signal = w.t;
  p.friend.mood = "comes"; p.friend.from = w.t; her.officer = null; f.officer = null;
  const from = w.t; let off = nm * NAUTICAL_MILE;
  const run = (secs: number): GameEvent[] => {
    const out: GameEvent[] = [];
    for (const end = w.t + secs; w.t < end;) {
      const v = kn(w.t - from) * KNOT; off = Math.max(2 * CABLE, off - v / 2); p.friend.next = Infinity;
      Object.assign(f.ship, { x: me.x, y: me.y - off, heading: 0, u: v, v: 0, r: 0 }); Object.assign(her.ship, { x: me.x + 900, y: me.y, u: 0, v: 0, r: 0 });
      Object.assign(me, { u: 0, v: 0, r: 0 }); out.push(...stepWorld(w));
    }
    return out.filter((e) => e.type === "Picket" && /^friend/.test(String(e.data!.what)));
  };
  return { w, run, her, f };
}
const buttons = (said: string, w: World) => ordersPut(said, (x) => { const it = interpretOffline(x, contextFor(w)); return !it.unresolved && it.reply.kind === "directive"; }).answers;

describe("the frigate, as the time shortens", () => {
  it("is told of at an hour, half an hour, a quarter and within gunshot, each once, stopping `next`; what it means, and nothing advised", () => {
    const { w, run } = fight(9, () => 6), es = run(6000), said = es.map((e) => describeEvent(e, w)!);
    const marks = es.filter((e) => e.data!.what === "friend-in").map((e) => e.data!.mark);
    expect(marks).toEqual([60, 30, 15, 0]);
    expect(es.every((e) => e.data!.stop === true)).toBe(true);
    const at = (m: number) => said[es.findIndex((e) => e.data!.mark === m)]!;
    expect(at(60)).toMatch(/Master: The frigate will be up with us in an hour, sir, as we're going now\./); expect(at(30)).toMatch(/in half an hour/); expect(at(15)).toMatch(/in a quarter of an hour.*two of them to fight/);
    expect(at(0)).toMatch(/within gunshot of us, sir.*two of them on us/);
    for (const x of said) expect(x).not.toMatch(/\(|must|should|leave her|finish/i);
  });
  it("first seen with half an hour to run, she is told of then, and next at a quarter", () => {
    const { run } = fight(4, () => 6.8), es = run(1900);
    expect(es[0]!.data!.what).toBe("friend"); expect(es.filter((e) => e.data!.what === "friend-in").map((e) => e.data!.mark)).toEqual([15, 0]);
  });
  it("told that she would be up in half an hour, he says it when she comes no nearer after all, and says it once", () => {
    const { w, run } = fight(4.5, (t) => (t < 120 ? 7 : 0)), es = run(3600).filter((e) => e.data!.what === "friend-level");
    expect(es).toHaveLength(1); expect(es[0]!.data!.stop).toBe(true); expect(describeEvent(es[0]!, w)).toMatch(/no nearer than she was ten minutes ago/);
  });
});

describe("asked in the fight, with the frigate half an hour off", () => {
  it("the first lieutenant says what he would do next, and how long there is before she is up", () => {
    const { w, run } = fight(4, () => 6.8); run(300); w.handToHand = { enemy: w.picket!.her, open: {}, guns: 1, band: {} } as unknown as World["handToHand"];
    expect(gunsAdvice(w)).toMatch(/The frigate will be up with us in half an hour\. \(/);
  });
});

describe("with the frigate's guns on us", () => {
  const upon = (struck: boolean) => {
    const g = fight(0.4, () => 0); g.run(600); // (made out from our deck for what she is)
   
    if (struck) { rulingsOf(g.her).beaten = { t: g.w.t, why: "men" }; g.run(20); expect(g.w.convoy!.vessels[0]!.state).toBe("struck"); }
    return g;
  };
  it("nobody advises putting our people into the corvette, struck: the fact, and the choice", () => {
    const { w, her } = upon(true), said = picketAdvice(w)!;
    expect(said).toMatch(/nobody of ours in her.*frigate has us under her guns/); expect(said).not.toMatch(/possession|lay .* aboard/); expect(buttons(said, w)).toHaveLength(2);
    const taking = notYetOurs(w, her.id, "the corvette"); expect(taking).toMatch(/frigate has us under her guns/); expect(taking).not.toMatch(/\(/);
  });
  it("and with the corvette still fighting he says that there are two of them, and names what can be done about each", () => {
    const { w } = upon(false), said = picketAdvice(w)!;
    expect(said).toMatch(/two of them on us now/); expect(buttons(said, w)).toHaveLength(3);
  });
});

describe("guns first, and then in to board (the user, 2027-01-01)", () => {
  it("she hardly hurt and we badly, he would get clear and put things to rights, and does not offer to board her; she ripe for it, he does", () => {
    const { w, run, her } = fight(9, () => 0); run(5); w.handToHand = { enemy: "hermine", open: { judge: 1 }, guns: 1, band: {} } as unknown as World["handToHand"];
    const hurt = (v: World["ships"][number], n: number) => { rulingsOf(v).out = { trimmers: n }; };
    hurt(ours(w), 50); expect(gunsAdvice(w)).toMatch(/worst of it/); expect(gunsAdvice(w)).not.toMatch(/\(.*board/);
    hurt(ours(w), 0); hurt(her, 90); expect(gunsAdvice(w)).toMatch(/boarded.*\(board her on the quarter; or stand by to board\)/);
  });
});
