/**
 * Ticket T33: the spare topsails struck down into the sail room after action. With the retreat beaten
 * and spares still in the tops, the first lieutenant offers once to strike them below; "strike the spare
 * topsails below" has a party of the watch do it, and he says when the last is below. At quarters with an
 * enemy in sight he says why they are wanted aloft and asks first. "Get the spare topsails up" given
 * before the drum, with no enemy in sight, needs no offer, and he does not offer it again at quarters.
 */
import { describe, expect, it } from "vitest";
import { sparesBelow } from "../../src/crew/bending.ts";
import { answerInquiry, askStrikeSpares, unsettled } from "../../src/orders/officers.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { FIRST_CUTTER } from "../../src/orders/boats.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { beatRetreat, beatToQuarters } from "../../src/orders/quarters.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { frigateAtSea, sail } from "./support.ts";

const said = (events: GameEvent[], type: string, w: World) => events.filter((e) => e.type === type).map((e) => describeEvent(e, w));
const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data?.kind === kind);
const TOPSAILS = ["fore-topsail", "main-topsail", "mizzen-topsail"];

/** The sham fight at quarters, the Circe in sight, the spare topsails got up into the tops. */
function sparesUpAtQuarters(): World {
  const w = createTrial("sham-fight", 1, { par: false });
  beatToQuarters(w);
  w.officers.silenced.push("spares-below");
  issueOrder(w, { kind: "bend", up: true });
  sail(w, 15 * 60, (types) => types.includes("SparesRoused"));
  expect(Object.keys(ours(w).ship.roused ?? {}).sort()).toEqual(TOPSAILS);
  return w;
}

describe("the spare topsails got up unasked (T33, item 3)", () => {
  it("given before the drum beats, with no enemy in sight, the spares go up into the tops", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    issueOrder(w, { kind: "bend", up: true });
    const events = sail(w, 15 * 60, (types) => types.includes("SparesRoused"));
    expect(said(events, "SparesRoused", w)).toEqual(["First lieutenant: The spare topsails are up in the tops, sir, ready to bend."]);
    expect(Object.keys(ours(w).ship.roused ?? {}).sort()).toEqual(TOPSAILS);
  });

  it("got up before quarters, he does not offer to get them up when the drum beats with the enemy in sight", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    issueOrder(w, { kind: "bend", up: true });
    sail(w, 15 * 60, (types) => types.includes("SparesRoused"));
    beatToQuarters(w);
    expect(asked(sail(w, 600), "spares-below")).toHaveLength(0);
  });
});

describe("the offer to strike the spares below after the retreat (T33, item 1)", () => {
  it("not while she is at quarters, nor with spares aloft and no retreat beaten", () => {
    expect(asked(sail(sparesUpAtQuarters(), 600), "spares-aloft")).toHaveLength(0);
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    issueOrder(w, { kind: "bend", up: true });
    expect(asked(sail(w, 20 * 60), "spares-aloft")).toHaveLength(0);
  });

  it("once the retreat is beaten with spares in the tops, he offers once when things have settled; yes is the order", () => {
    const w = sparesUpAtQuarters();
    beatRetreat(w);
    expect(asked(sail(w, 9 * 60), "spares-aloft")).toHaveLength(0); // T48: ten minutes or more after the retreat
    const events = sail(w, 5 * 60, (types) => types.includes("Inquiry"));
    const q = asked(events, "spares-aloft");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toBe("First lieutenant: The spare topsails are still in the tops, sir. Shall I have them struck down into the sail room?");
    expect(answerInquiry(w, true)).toMatchObject({ kind: "bend", down: true });
  });

  it("told no, he does not ask again; after the next retreat he does", () => {
    const w = sparesUpAtQuarters();
    beatRetreat(w);
    sail(w, 15 * 60, (types) => types.includes("Inquiry"));
    answerInquiry(w, false);
    expect(asked(sail(w, 20 * 60), "spares-aloft")).toHaveLength(0);
    beatToQuarters(w);
    sail(w, 60);
    beatRetreat(w);
    expect(asked(sail(w, 15 * 60, (types) => types.includes("Inquiry")), "spares-aloft")).toHaveLength(1);
  });
});

describe("things settled before he offers (T48)", () => {
  /** The first command after an action: the retreat beaten, the sloop's spares in the tops. */
  function afterAction(): World {
    const w = createFirstCommand(1);
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    beatToQuarters(w);
    w.officers.silenced.push("spares-below");
    issueOrder(w, { kind: "bend", up: true });
    sail(w, 15 * 60, (types) => types.includes("SparesRoused"));
    beatRetreat(w);
    sail(w, 1);
    return w;
  }

  it("settled: the retreat ten minutes past, the guns secured, no boat away on a possession, no prize waiting to be taken", () => {
    const w = afterAction();
    expect(unsettled(w)).toBe("retreat");
    sail(w, 10 * 60);
    expect(unsettled(w)).toBeNull();
    const gun = Object.values(ours(w).guns!.state)[0]!;
    gun.stage = "cast-loose";
    expect(unsettled(w)).toBe("guns");
    gun.stage = "secured";
    ours(w).boats.sendTo = { boat: FIRST_CUTTER, vessel: "marie-jeanne" };
    expect(unsettled(w)).toBe("possession");
    ours(w).boats.sendTo = null;
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "struck";
    expect(unsettled(w)).toBe("prize");
  });

  it("a merchant struck and not yet taken: he waits; once she is taken, he offers", () => {
    const w = afterAction();
    const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    cv.state = "struck";
    // Her master does not run while she is left (T151): this is about the first lieutenant waiting on her.
    cv.weighAt = Infinity;
    expect(asked(sail(w, 15 * 60), "spares-aloft")).toHaveLength(0);
    cv.state = "taken";
    expect(asked(sail(w, 2 * 60, (types) => types.includes("Inquiry")), "spares-aloft")).toHaveLength(1);
  });
});

describe("the order to strike the spare topsails below (T33, item 2)", () => {
  it("a party of the watch strikes them down; the first lieutenant says when the last is below, and they may be got up again", () => {
    const w = sparesUpAtQuarters(), v = ours(w);
    beatRetreat(w);
    w.officers.silenced.push("spares-aloft");
    issueOrder(w, { kind: "bend", down: true });
    expect(v.crew.bending?.striking?.map((r) => r.sail).sort()).toEqual(TOPSAILS);
    expect(partyOf(v, "strike-spares")).toBeDefined();
    const events = sail(w, 15 * 60, (types) => types.includes("SparesStruck"));
    expect(said(events, "SparesStruck", w)).toEqual(["First lieutenant: The spare topsails are struck down into the sail room, sir."]);
    expect(Object.keys(v.ship.roused ?? {})).toEqual([]);
    expect(sparesBelow(v.cls, v.ship, v.crew.bending).sort()).toEqual(TOPSAILS);
    sail(w, 2);
    expect(partyOf(v, "strike-spares")).toBeUndefined();
  });

  it("at quarters with the enemy in sight he says why they are wanted aloft and asks first; yes is the order", () => {
    const w = sparesUpAtQuarters();
    expect(askStrikeSpares(w)).toBe(true);
    expect(inquiryWords(w.officers.inquiry!, w)).toBe("We're at quarters with the Circe in sight, sir, and they'll be wanted aloft if a topsail's shot away. Shall I strike them below all the same?");
    expect(answerInquiry(w, true)).toMatchObject({ kind: "bend", down: true });
  });

  it("with no enemy in sight, or the retreat beaten, he does not ask", () => {
    const w = sparesUpAtQuarters();
    beatRetreat(w);
    expect(askStrikeSpares(w)).toBe(false);
  });

  it("a spare on its way up when the order comes goes back down in the time it has been going up", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 }), v = ours(w);
    issueOrder(w, { kind: "bend", up: true });
    sail(w, 60);
    issueOrder(w, { kind: "bend", down: true });
    expect(v.crew.bending?.rousing ?? []).toEqual([]);
    const left = Math.max(...(v.crew.bending?.striking ?? []).map((r) => r.left));
    expect(left).toBeGreaterThan(55);
    expect(left).toBeLessThan(65);
  });
});
