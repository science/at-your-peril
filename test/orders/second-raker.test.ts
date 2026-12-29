/**
 * The master warns of a rake by any enemy able to rake us, not only the ship we are fighting (T171, 4; the coordinator,
 * 2026-12-21): the lugger comes down across our stern while we fight the brig. He names her; he says nothing of one who
 * cannot fire on us; and he offers no turn that would lay us open to the other.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { answerQuestion, closeInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { rakeOf } from "../../src/orders/tactics.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { createSession, execute } from "../../src/cli/session.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
type Berth = { rel: number; cables: number; across: number };
const ABEAM: Berth = { rel: 90, cables: 3, across: 0 }, ASTERN: Berth = { rel: 180, cables: 2, across: 90 };

/** We fight the brig, broadside to broadside three cables off; the lugger lies where `lugger` puts her (her bow `across` our course). */
function scene(o: { lugger?: Berth; brig?: Berth } = {}) {
  const w = knowTheFrenchIn(createFirstCommand(1)), us = ours(w);
  for (const v of w.ships.slice(1)) if (!["vigilante", "furet"].includes(v.id)) v.ship.x += 100_000;
  const h = (w.wind.meanDir + 90) % 360;
  us.ship.heading = h;
  issueOrder(w, { kind: "steer", heading: Math.round(h) });
  const berths: Record<string, Berth> = { vigilante: o.brig ?? ABEAM, furet: o.lugger ?? ASTERN };
  const hold = () => {
    for (const [id, b] of Object.entries(berths)) {
      const r = ((us.ship.heading + b.rel) * Math.PI) / 180;
      Object.assign(ship(w, id).ship, { x: us.ship.x + b.cables * CABLE * Math.sin(r), y: us.ship.y + b.cables * CABLE * Math.cos(r), heading: (us.ship.heading + b.across) % 360, u: 1, v: 0, r: 0 });
    }
  };
  hold();
  for (const v of [us, ship(w, "vigilante"), ship(w, "furet")]) { beatToQuarters(w, v); v.quarters!.readyAt = w.t; ensureGuns(v); }
  for (const id of ["vigilante", "furet"]) {
    w.convoy!.vessels.find((x) => x.id === id)!.believes = "enemy";
    captainOf(ship(w, id))!.fighting = true;
  }
  setGunTarget(w, "vigilante", us);
  /** Run `s` seconds with both held in their berths, every other question put by: his warnings of a rake, asked with a turn or said without. */
  const asked = (s: number, before?: () => void): GameEvent[] => {
    const out: GameEvent[] = [];
    for (let i = 0; i < 2 * s; i++) {
      hold();
      before?.();
      for (const e of stepWorld(w)) if ((e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === "rake-coming") out.push(e);
      if (w.officers.inquiry && w.officers.inquiry.kind !== "rake-coming") closeInquiry(w);
    }
    return out;
  };
  return { w, us, lugger: ship(w, "furet"), brig: ship(w, "vigilante"), berths, asked };
}

describe("a rake by the ship we are not fighting (T171, 4)", () => {
  it("the lugger across our stern while we fight the brig: he warns, and names her", () => {
    const s = scene(), [q] = s.asked(20);
    expect(q).toBeDefined();
    expect(describeEvent(q!, s.w)).toMatch(/^Master: The Furet is raking us across the stern, sir!/);
  });

  it("not when she lies on our beam, nor out of her guns' reach", () => {
    expect(scene({ lugger: { rel: -90, cables: 3, across: 0 } }).asked(20)).toEqual([]);
    expect(scene({ lugger: { ...ASTERN, cables: 7 } }).asked(20)).toEqual([]);
  });

  it("not of one who cannot fire on us: struck, not at quarters, or with no gun left on the side that bears", () => {
    const struck = scene();
    rulingsOf(struck.lugger).beaten = { t: struck.w.t, why: "men" };
    expect(struck.asked(20)).toEqual([]);

    const housed = scene();
    delete housed.lugger.officer; // nobody aboard who would beat to quarters for us
    delete housed.lugger.quarters;
    expect(housed.asked(20)).toEqual([]);

    const disarmed = scene();
    const side = norm180((Math.atan2(disarmed.us.ship.x - disarmed.lugger.ship.x, disarmed.us.ship.y - disarmed.lugger.ship.y) * 180) / Math.PI - disarmed.lugger.ship.heading) > 0 ? "starboard" : "larboard";
    for (const g of disarmed.lugger.cls.armament!) if (g.side === side) ensureGuns(disarmed.lugger).state[g.id]!.dismounted = true;
    expect(disarmed.asked(20)).toEqual([]);
  });

  it("he knows only what shows from our deck: he warns of her as soon as her people are at quarters, ready to fire or not (the user, 2026-12-28)", () => {
    const clearing = scene();
    clearing.lugger.quarters!.readyAt = clearing.w.t + 600;
    expect(clearing.asked(20)).toHaveLength(1);

    const crewless = scene(), st = ensureGuns(crewless.lugger);
    expect(crewless.asked(20, () => { st.men = Object.fromEntries(Object.values(billFor(crewless.lugger.cls).crewOf).map((c) => [c, 0])); })).toHaveLength(1);
  });

  it("the turn he offers does not lay us open to the other: no turn, and he only warns", () => {
    // Open to her astern: abeam of the lugger we should lie bow or stern on to the brig on our beam.
    const s = scene(), [q] = s.asked(20);
    expect(q!.type).toBe("Remark"); // said, and nothing asked
    expect(describeEvent(q!, s.w)).toBe("Master: The Furet is raking us across the stern, sir!");
    // The brig ahead on the bow, past her broadside's arc: a turn that serves is offered.
    const t = scene({ brig: { rel: 0, cables: 3, across: 0 } }), [r] = t.asked(20);
    const p = r!.data!.proposal as { kind: string; heading: number } | null;
    expect(p?.kind).toBe("steer");
    expect(rakeOf(t.brig.ship, { ...t.us.ship, heading: p!.heading })).toBeNull();
  });

  it("each ship is her own matter: told no of the lugger, he still warns of the brig", () => {
    const s = scene({ brig: { rel: 0, cables: 3, across: 0 } });
    expect(s.asked(20)).toHaveLength(1);
    answerQuestion(s.w, false);
    expect(s.asked(60)).toEqual([]);
    const both = scene({ brig: { rel: 0, cables: 3, across: 90 } });
    const names = new Set<string>();
    for (let i = 0; i < 6; i++) { for (const e of both.asked(20)) names.add((e.data!.facts as Record<string, string>).name!); if (both.w.officers.inquiry) answerQuestion(both.w, false); }
    expect(names.size).toBe(2);
  });

  it("his question about one is dropped when she no longer rakes us, though the other does", () => {
    const brig: Berth = { rel: 0, cables: 3, across: 90 }, s = scene({ brig, lugger: { rel: -90, cables: 3, across: 0 } });
    expect(s.asked(20)).toHaveLength(1);
    expect(s.w.officers.inquiry?.matter).toBe("rake-coming|vigilante");
    Object.assign(brig, ABEAM);
    Object.assign(s.berths.furet!, ASTERN);
    s.asked(5);
    expect(s.w.officers.inquiry?.matter).not.toBe("rake-coming|vigilante");
  });
});

describe("his turn from the ship we fight, with the other in reach (T171, 4; the coordinator, 2026-12-21)", () => {
  const AHEAD: Berth = { rel: 0, cables: 3, across: 90 }; // the brig across our bow, raking us
  const words = (lugger: Berth) => {
    const s = scene({ brig: AHEAD, lugger }), q = s.asked(20).find((e) => (e.data!.facts as Record<string, string>).name === "Vigilante")!;
    return { q, said: describeEvent(q, s.w)!, s };
  };

  it("it would bring the lugger across our stern, or our bow: he offers it still, and says what it costs", () => {
    // The wind on our larboard beam: the turn is to starboard.
    expect(words({ rel: -90, cables: 3, across: 0 }).said).toBe("Master: The Vigilante is raking us across the bow, sir! If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so; but that opens our stern to the Furet.");
    expect(words({ rel: 90, cables: 3, across: 0 }).said).toBe("Master: The Vigilante is raking us across the bow, sir! If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so; but that opens our bow to the Furet.");
  });

  it("the lugger out of reach, or with no gun to serve: his words as they always were", () => {
    const plain = "Master: The Vigilante is raking us across the bow, sir! If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so.";
    expect(words({ rel: -90, cables: 7, across: 0 }).said).toBe(plain);
    const s = scene({ brig: AHEAD, lugger: { rel: -90, cables: 3, across: 0 } });
    for (const g of s.lugger.cls.armament!) ensureGuns(s.lugger).state[g.id]!.dismounted = true;
    expect(describeEvent(s.asked(20)[0]!, s.w)).toBe(plain);
  });

  it("the other turn is never the safer: they are opposite headings, and she who rakes us on one rakes us on the other", () => {
    const { s } = words({ rel: -90, cables: 3, across: 0 }), at = s.us.ship.heading;
    for (let h = 0; h < 180; h += 5) {
      const one = rakeOf(s.lugger.ship, { ...s.us.ship, heading: at + h }), other = rakeOf(s.lugger.ship, { ...s.us.ship, heading: at + h + 180 });
      expect(one === null, `${h}`).toBe(other === null);
    }
  });
});

describe("two of them raking us in turn (first-command, seed 2: starboard and larboard, seventeen yeses in half an hour)", () => {
  const AHEAD: Berth = { rel: 0, cables: 3, across: 90 }, OFF: Berth = { rel: -90, cables: 3, across: 0 };
  /** Turned from the brig by the captain's yes; and now the lugger, whom we fight, rakes us, and the turn from her gives us to the brig again. */
  function turnedFromTheBrig() {
    const s = scene({ brig: { ...AHEAD }, lugger: { ...OFF } });
    expect(s.asked(20)[0]!.type).toBe("Inquiry");
    answerQuestion(s.w, true);
    Object.assign(s.berths.vigilante!, OFF);
    Object.assign(s.berths.furet!, AHEAD);
    setGunTarget(s.w, "furet", s.us);
    return s;
  }

  it("he gives one answer, that it is the one or the other, and asks no more about either", () => {
    const s = turnedFromTheBrig(), first = s.asked(20);
    expect(first.map((e) => [e.type, describeEvent(e, s.w)])).toEqual([["Remark", "Master: The Furet is raking us across the bow, sir! Turn from her and the Vigilante has us again: we'll have to take it from the one or the other, unless you give me a course."]]);
    for (let turn = 0; turn < 4; turn++) {
      const brig = turn % 2 === 0;
      Object.assign(s.berths.vigilante!, brig ? AHEAD : OFF);
      Object.assign(s.berths.furet!, brig ? OFF : AHEAD);
      expect(s.asked(240).filter((e) => e.type === "Inquiry")).toEqual([]);
    }
  });

  it("the captain may have the turn for all that, by asking for it", () => {
    const s = turnedFromTheBrig();
    s.asked(20);
    expect(execute(createSession(s.w, { autoPause: "off" }), "turn away from the fire").join("\n")).toMatch(/I'll steer/);
  });

  it("the brig gone out of reach since, he asks of the lugger as of any other", () => {
    const s = turnedFromTheBrig();
    Object.assign(s.berths.vigilante!, { cables: 9 });
    expect(s.asked(20)[0]!.type).toBe("Inquiry");
  });

  it("no turn to offer, he does not say that nobody is raking us", () => {
    const s = scene(); // the lugger astern, the brig abeam: a turn from her opens us to the brig
    s.asked(20);
    expect(execute(createSession(s.w, { autoPause: "off" }), "turn away from the fire").join("\n")).toBe("Mr Josiah Penhallow, master: I've no turn to clear us of it, sir. Give me a course, and I'll turn her.");
  });
});
