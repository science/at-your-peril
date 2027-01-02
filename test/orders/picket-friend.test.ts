/** The frigate coming for the corvette, told of as the time shortens, and what is advised with her guns on us (level-3-the-fight.md, "Played by another"). */
import { describe, expect, it } from "vitest";
import { ordersPut } from "../../src/cli/laid.ts";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { SIGNAL } from "../../src/orders/picket.ts";
import { picketStep } from "../../src/orders/picket-aims.ts";
import { makeHoist } from "../../src/orders/signals.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { gunsAdvice } from "../../src/present/boarding-words.ts";
import { frigateSoon, picketAdvice, picketReport } from "../../src/present/picket-words.ts";
import { notYetOurs } from "../../src/present/taking.ts";
import { describeEvent } from "../../src/present/text.ts";

/** The fight on, the corvette held half a mile off and the frigate carried along by hand: so far to the south of us, and coming at so many knots, with her head so (end-on to us at 0), her flags flying and the corvette's. */
function fight(nm: number, kn: (t: number) => number, o: { heading?: number; wind?: number } = {}) {
  const w = picketLevel(1, { wind: { from: o.wind ?? 0, kn: 14 }, soldiers: 0 }), me = ours(w).ship, her = w.ships[1]!, f = w.ships.find((v) => v.id === w.picket!.frigate)!, p = w.picket!;
  w.officers.enabled = false; w.t = 86_400 + 1800; p.next = p.friend.next = 0; p.action = w.t; p.signal = w.t;
  p.friend.mood = "comes"; p.friend.from = w.t; her.officer = null; f.officer = null; p.guns.left = 0;
  for (const v of [her, f]) makeHoist(w, v, { kind: "signal", flags: SIGNAL });
  const from = w.t; let off = nm * NAUTICAL_MILE;
  const run = (secs: number): GameEvent[] => {
    const out: GameEvent[] = [];
    for (const end = w.t + secs; w.t < end;) {
      const v = kn(w.t - from) * KNOT; off = Math.max(2 * CABLE, off - v / 2); p.friend.next = Infinity;
      Object.assign(f.ship, { x: me.x, y: me.y - off, heading: o.heading ?? 0, u: v, v: 0, r: 0 }); Object.assign(her.ship, { x: me.x + 640, y: me.y + 640, u: 0, v: 0, r: 0 });
      Object.assign(me, { u: 0, v: 0, r: 0 }); out.push(...stepWorld(w));
    }
    return out.filter((e) => e.type === "Picket" && /^friend/.test(String(e.data!.what)));
  };
  return { w, run, her, f };
}
const buttons = (said: string, w: World) => ordersPut(said, (x) => { const it = interpretOffline(x, contextFor(w)); return !it.unresolved && it.reply.kind === "directive"; }).answers;

describe("the frigate, as the time shortens", () => {
  it("is told of at an hour, half an hour, a quarter and within gunshot, each once, stopping `next`; what it means, and nothing advised", () => {
    const { w, run } = fight(9, () => 5), es = run(7200), said = es.map((e) => describeEvent(e, w)!);
    const marks = es.filter((e) => e.data!.what === "friend-in").map((e) => e.data!.mark);
    expect(marks).toEqual([60, 30, 15, 0]);
    expect(es.every((e) => e.data!.stop === true)).toBe(true);
    const at = (m: number) => said[es.findIndex((e) => e.data!.mark === m)]!;
    expect(at(60)).toMatch(/Master: That sail will be up with us in an hour, sir, as we're going now\./); expect(at(30)).toMatch(/in half an hour/); expect(at(15)).toMatch(/in a quarter of an hour.*two of them to fight/);
    expect(at(0)).toMatch(/within gunshot of us, sir.*two of them on us/);
    for (const x of said) expect(x).not.toMatch(/\(|must|should|leave her|finish/i);
  });
  it("first seen with half an hour to run, she is told of then, and next at a quarter", () => {
    const { run } = fight(3.5, () => 6.8, { heading: 40 }), es = run(1900);
    expect(es[0]!.data!.what).toBe("friend-made"); expect(es.filter((e) => e.data!.what === "friend-in").map((e) => e.data!.mark)).toEqual([15, 0]);
  });
  it("told that she would be up in half an hour, he says it when she comes no nearer after all, and says it once", () => {
    const { w, run } = fight(4.5, (t) => (t < 300 ? 7 : 0), { heading: 40 }), es = run(3600).filter((e) => e.data!.what === "friend-level");
    expect(es).toHaveLength(1); expect(es[0]!.data!.stop).toBe(true); expect(describeEvent(es[0]!, w)).toMatch(/no nearer than she was ten minutes ago/);
  });
});

describe("the frigate, known by stages (the user, 2027-01-01: \"I think she's a three master but I can't swear to it\"; then as she gets closer, she rises)", () => {
  const near = (e: GameEvent) => Number(e.data!.nm);
  it("first a sail that may be a three-master; then, risen, a frigate by her sails; then her flags, the same that the other had: each once, and nothing before it can be seen", () => {
    const { w, run } = fight(11, () => 8, { heading: 40, wind: 90 }), es = run(4200), stages = es.filter((e) => /^friend(-made|-flags)?$/.test(String(e.data!.what)));
    expect(stages.map((e) => e.data!.what)).toEqual(["friend", "friend-made", "friend-flags"]);
    const [sail, made, flags] = stages as [GameEvent, GameEvent, GameEvent], said = (e: GameEvent) => describeEvent(e, w)!;
    expect(said(sail)).toMatch(/^Lookout: Deck there!.*I think she's a three-master, but I can't swear to it/); expect(near(sail)).toBeGreaterThan(8);
    expect(said(made)).toMatch(/^Master: .*risen.*three masts.*a frigate by her sails/); expect(near(made)).toBeLessThan(6.5);
    expect(said(flags)).toMatch(/^First lieutenant: .*the same three/); expect(near(flags)).toBeLessThan(3.4);
    for (const e of es) {
      if (e.t < made.t) expect(said(e)).not.toMatch(/frigate|ship-rigged|topgallant/i);
      if (e.t < flags.t) expect(said(e)).not.toMatch(/flags|hoist|signal/i);
      expect(said(e)).not.toMatch(/\(|must|should/i);
    }
  });
  it("what she is waits upon seeing her, in whatever else is said: the advice, the time there is, the aim and the day's paper", () => {
    const { w, run, her } = fight(8, () => 6, { heading: 40 }); w.handToHand = undefined; her.officer = null; delete w.picket!.action;
    expect(frigateSoon(w) + picketAdvice(w)).not.toMatch(/frigate|sail will be/); // nobody has reported her
    run(900); expect(frigateSoon(w)).toMatch(/^ That sail will be up with us in/);
    w.convoy!.vessels[0]!.state = "taken"; w.ships[1]!.prize = { officer: "Mr Lisle" } as never;
    expect(picketAdvice(w)).toMatch(/that sail will be up/); expect(picketStep(w)!.aim).not.toMatch(/frigate/);
    for (const how of ["away", "left", "retaken", "by", "taken"] as const) {
      const was = w.picket!.watch!; w.picket!.watch = { ...was, over: { how, t: w.t }, told: {} };
      const said = picketReport(w).join(" "); if (how !== "retaken" && how !== "left") expect(said, how).not.toMatch(/frigate/);
      w.picket!.watch = was;
    }
  });
  it("her flags blowing straight at us or away, he says that he can't make them out, and whose he supposes they are", () => {
    const { w, run } = fight(5, () => 8, { heading: 40 }), es = run(2200).filter((e) => e.data!.what === "friend-flags");
    expect(es).toHaveLength(1); expect(describeEvent(es[0]!, w)).toMatch(/end-on to us.*can't make them out/); expect(describeEvent(es[0]!, w)).not.toMatch(/same/);
  });
  it("the lookout sees no flags in her before he can see what she is, and nobody tells it twice", () => {
    const w = picketLevel(1, { wind: { from: 90, kn: 14 }, soldiers: 0 }), me = ours(w).ship, f = w.ships[2]!; w.t = 86_400 + 1800; w.ships[1]!.officer = null; w.picket!.friend.next = Infinity;
    makeHoist(w, f, { kind: "signal", flags: SIGNAL });
    const at = (nm: number, secs: number) => { const out: GameEvent[] = []; for (const end = w.t + secs; w.t < end;) { Object.assign(f.ship, { x: me.x, y: me.y - nm * NAUTICAL_MILE, heading: 40, u: 0 }); out.push(...stepWorld(w)); } return out.filter((e) => e.data?.vessel === f.id || e.data?.id === f.id); };
    expect(at(9, 900).map((e) => e.type)).toEqual(["Sighted"]);
    const es = at(5, 900); expect(es.filter((e) => e.type === "SignalSeen")).toHaveLength(1);
    expect(es.filter((e) => e.type === "MadeOut" && /rig|character/.test(String(e.data!.detail)))).toEqual([]);
  });
});

describe("what he sees of her through the glass when the game has stopped to tell of her", () => {
  const seen = (nm: number, secs: number, heading = 40) => {
    const { w, run } = fight(nm, () => 8, { heading, wind: 90 }), out: string[] = [];
    for (let t = 0; t < secs; t += 0.5) { for (const e of run(0.5)) out.push(String(e.data!.what)); const p = captainFrame(w).painting; if (p && out.at(-1) !== p) out.push(p); }
    return { w, out: out.filter((x) => /^m3|^friend(-made)?$/.test(x)) };
  };
  it("the far sail with the lookout's words, and the ship risen with the master's; each only at that moment", () => {
    const { w, out } = seen(11, 2700); expect(out).toEqual(["friend", "m3-frigate-far", "friend-made", "m3-frigate"]); expect(captainFrame(w).painting).toBeUndefined();
  });
  it("neither, where she is nearer than she is painted; nor for a captain who is not on deck to look", () => {
    const { w, out } = seen(3, 300); expect(out).toEqual(["friend-made"]);
    w.picket!.watch!.told = { friend: w.t, made: w.t }; Object.assign(w.ships[2]!.ship, { y: ours(w).ship.y - 5.5 * NAUTICAL_MILE }); expect(captainFrame(w).painting).toBe("m3-frigate");
    w.cabin = { at: "below", moving: null }; expect(captainFrame(w).painting).toBeUndefined();
  });
  it("coming end-on with her masts in one, she is known by her height and spread within four miles, and not before", () => {
    const { w, run } = fight(6, () => 8), made = run(1500).find((e) => e.data!.what === "friend-made")!;
    expect(Number(made.data!.nm)).toBeGreaterThan(3.5); expect(describeEvent(made, w)).toMatch(/masts in one.*frigate/); expect(describeEvent(made, w)).not.toMatch(/three masts/);
  });
});

describe("asked in the fight, with the frigate half an hour off", () => {
  it("the first lieutenant says what he would do next, and how long there is before she is up", () => {
    const { w, run } = fight(4, () => 6.8, { heading: 40 }); run(300); w.handToHand = { enemy: w.picket!.her, open: {}, guns: 1, band: {} } as unknown as World["handToHand"];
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
  it("nor does the aim, nor the word that she has struck, nor that she is left behind: to fight the frigate or get clear, as he says", () => {
    const { w, her, f } = upon(true), name = her.ship.name;
    expect(picketStep(w)!.aim).toMatch(/has struck, and nobody of yours is in her\. Fight the frigate, or get clear of her\.$/);
    expect(picketStep(w)!.aim).not.toMatch(/possession|aboard|boat/);
    const cried = describeEvent({ t: w.t, type: "MerchantStruck", significance: 2, data: { vessel: her.id, name, boatName: "cutter", officer: "Mr Lisle" } }, w)!;
    expect(cried).toMatch(/has struck, sir!.*frigate has us under her guns\.$/); expect(cried).not.toMatch(/Send|possession/);
    const left = (): string => describeEvent({ t: w.t, type: "Picket", significance: 3, data: { what: "leaving", who: "first-lieutenant", rel: 120, nm: 1.1 } }, w)!;
    expect(left()).toMatch(/nobody of ours in her.*frigate has us under her guns/); expect(left()).not.toMatch(/possession|\(make for/); expect(buttons(left(), w)).toHaveLength(2);
    // The frigate off again, a boat is the thing to send.
    f.ship.y -= 8 * NAUTICAL_MILE; for (const v of w.convoy!.vessels) delete v.firedAt;
    expect(picketStep(w)!.aim).toMatch(/^Send a boat to take possession/); expect(left()).toMatch(/send the cutter to take possession/);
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
