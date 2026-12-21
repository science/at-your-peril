/**
 * Spare sails in the game (docs/design/balance-and-spares.md, S2 to S6): the master shifts a split sail
 * of himself with the sails his, asks with the captain's or at quarters, a party of topmen comes off the
 * sail trimmers at quarters, and other ships shift theirs.
 */
import { describe, expect, it } from "vitest";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { addVessel, ours, type GameEvent } from "../../src/orders/world.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { describeEvent } from "../../src/present/text.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { frigateAtSea, sail } from "./support.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { CABLE } from "../../src/core/units.ts";
import { goodWorkOf } from "../../src/orders/gun-range.ts";
import { PRINTED_REACH } from "../../src/orders/officers.ts";

const said = (events: GameEvent[], type: string, w: Parameters<typeof describeEvent>[1]) => events.filter((e) => e.type === type).map((e) => describeEvent(e, w));
const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data?.kind === kind);

/**
 * The frigate on a broad reach in force 4 under plain sail, her main topsail split. With no sail order given the sails
 * are the captain's; a plan named (make-sail) is the master's to keep with the plan his ceiling (T160), as all she'll
 * bear (carry-sail) is.
 */
function splitTopsail(order: "carry-sail" | "make-sail" | "none" = "none") {
  const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
  if (order !== "none") issueOrder(w, order === "carry-sail" ? { kind: "carry-sail" } : { kind: "make-sail", preset: "plain sail" });
  w.officers.silenced.push("could-carry-more"); // she would carry more sail in this: not the matter here
  sail(w, 300);
  outOfAction(ours(w).ship, ["main-topsail"]);
  return w;
}

describe("with the sails his, not at quarters", () => {
  it.each(["carry-sail", "make-sail"] as const)("the master has the spare bent of himself, says so, and sets it when it is bent (%s)", (order) => {
    const w = splitTopsail(order);
    const events = sail(w, 40 * 60);
    expect(said(events, "SailShifting", w)[0]).toBe("Master: The main topsail's split, sir: I'm having the spare roused up from the sail room and bent.");
    expect(said(events, "SailBent", w)[0]).toBe("Master: The new main topsail is bent, sir, and I'm setting it.");
    expect(ours(w).ship.sails["main-topsail"]).toMatchObject({ split: false, stage: "set" });
    expect(ours(w).ship.locker?.["main-topsail"]).toBe(0);
  });
});

describe("with the sails the captain's", () => {
  it("the master asks to bend the spare; yes is the order to bend it", () => {
    const w = splitTopsail();
    const events = sail(w, 180, (types) => types.includes("Inquiry"));
    const q = asked(events, "spare-wanted");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toBe("Master: The main topsail's split, sir, and there's a spare in the sail room. Shall I have it bent? About fifteen minutes.");
    const yes = answerInquiry(w, true)!;
    expect(yes).toMatchObject({ kind: "bend", sails: ["main-topsail"] });
    issueOrder(w, yes);
    expect(ours(w).crew.bending?.jobs.map((j) => j.sail)).toEqual(["main-topsail"]);
  });

  it("the order to bend a sail with no spare does nothing", () => {
    const w = splitTopsail();
    outOfAction(ours(w).ship, ["main-royal"]);
    issueOrder(w, { kind: "bend", sails: ["main-royal"] });
    expect(ours(w).crew.bending?.jobs ?? []).toEqual([]);
  });
});

describe("at quarters", () => {
  it("the topmen of the mast come off the sail trimmers while they bend it, and go back when it is done", () => {
    const w = splitTopsail();
    beatToQuarters(w);
    sail(w, 300);
    const me = ours(w), before = me.ship.crew.hands ?? 1;
    issueOrder(w, { kind: "bend", sails: ["main-topsail"] });
    sail(w, 60);
    expect(partyOf(me, "bend:main-topsail")).toBeDefined();
    expect(me.ship.crew.hands ?? 1).toBeLessThan(before);
    sail(w, 40 * 60, (types) => types.includes("SailBent"));
    sail(w, 5);
    expect(partyOf(me, "bend:main-topsail")).toBeUndefined();
    expect(me.ship.crew.hands ?? 1).toBeCloseTo(before, 5);
  });

  it("even with the sails his, at quarters he asks", () => {
    const w = splitTopsail("carry-sail");
    beatToQuarters(w);
    const events = sail(w, 300, (types) => types.includes("Inquiry"));
    expect(said(events, "SailShifting", w)).toEqual([]);
    expect(asked(events, "spare-wanted")).toHaveLength(1);
  });
});

describe("other ships", () => {
  it("shift their split sails of themselves, and nothing of it is told to us", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    const her = addVessel(w, { id: "circe", cls: ours(w).cls, name: "Circe", preset: "plain sail", heading: 120, speedKn: 7, x: 4000, y: 0, weatherliness: ours(w).crew.weatherliness });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" }, her);
    sail(w, 60);
    outOfAction(her.ship, ["fore-topsail"]);
    const events = sail(w, 40 * 60);
    expect(events.some((e) => e.type === "SailShifting" || e.type === "SailBent")).toBe(false);
    expect(her.ship.sails["fore-topsail"]).toMatchObject({ split: false, stage: "set" });
  });

  it("a ship with nothing split has no bending made for her", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    sail(w, 300);
    expect(ours(w).crew.bending).toBeUndefined();
  });
});

describe("the god view (S7)", () => {
  it("marks a sail being bent with the seconds to go and the spares left; a sound sail carries no mark", () => {
    const w = splitTopsail();
    issueOrder(w, { kind: "bend", sails: ["main-topsail"] });
    sail(w, 1);
    const sails = snapshot(w).ships[0]!.sails;
    const top = sails.find((x) => x.id === "main-topsail")!, jib = sails.find((x) => x.id === "jib")!;
    expect(top.bending).toBeGreaterThan(600);
    expect(top.spares).toBe(0);
    expect("bending" in jib || "spares" in jib || "balance" in jib).toBe(false);
  });
});

describe("the merchants carry no spares (C2, the user's answer to Q9)", () => {
  it("a merchant's split sail stays split; an escort's with a spare is shifted", () => {
    const w = createFirstCommand(1);
    const merchant = w.ships.find((v) => w.convoy!.vessels.some((x) => x.id === v.id && x.role === "merchant"))!;
    const brig = w.ships.find((v) => v.cls.id === "gun-brig")!;
    const ms = "jib", bs = "fore-topsail";
    outOfAction(merchant.ship, [ms]);
    outOfAction(brig.ship, [bs]);
    sail(w, 60);
    expect(merchant.crew.bending?.jobs ?? []).toEqual([]);
    expect(merchant.ship.locker?.[ms]).toBe(0);
    expect(brig.crew.bending?.jobs.map((j) => j.sail)).toEqual([bs]);
  });
});

describe("the spare topsails got up before action (C5, the user's answer to Q13)", () => {
  /** The sham fight at quarters, the Circe in sight. */
  function atQuarters() {
    const w = createTrial("sham-fight", 1, { par: false });
    beatToQuarters(w);
    return w;
  }

  it("the order rouses every topsail's spare into its top, by hands off the sail trimmers; the first lieutenant says when they are up", () => {
    const w = atQuarters(), v = ours(w);
    w.officers.silenced.push("spares-below");
    issueOrder(w, { kind: "bend", up: true });
    expect(v.crew.bending?.rousing?.map((r) => r.sail).sort()).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    expect(partyOf(v, "rouse-spares")).toBeDefined();
    expect(snapshot(w).ships[0]!.sails.find((x) => x.id === "fore-topsail")!.roused).toBeGreaterThan(60); // the god view: coming up
    const events = sail(w, 15 * 60, (types) => types.includes("SparesRoused"));
    expect(said(events, "SparesRoused", w)).toEqual(["First lieutenant: The spare topsails are up in the tops, sir, ready to bend."]);
    expect(v.ship.roused).toEqual({ "fore-topsail": true, "main-topsail": true, "mizzen-topsail": true });
    expect(snapshot(w).ships[0]!.sails.find((x) => x.id === "fore-topsail")!.roused).toBe(0); // in the top
    sail(w, 2);
    expect(partyOf(v, "rouse-spares")).toBeUndefined();
  });

  it("the first lieutenant offers it once on beating to quarters with an enemy in sight; yes is the order", () => {
    const w = atQuarters();
    const events = sail(w, 120, (types) => types.includes("Inquiry"));
    const q = asked(events, "spares-below");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toBe("First lieutenant: The spare topsails are below in the sail room, sir. Shall I have them got up into the tops, ready to bend?");
    expect(answerInquiry(w, true)).toMatchObject({ kind: "bend", up: true });
  });

  it("told no, he does not ask again while she stays at quarters", () => {
    const w = atQuarters();
    sail(w, 120, (types) => types.includes("Inquiry"));
    answerInquiry(w, false);
    expect(asked(sail(w, 600), "spares-below")).toHaveLength(0);
  });

  it("not offered with no enemy in sight", () => {
    const w = splitTopsail();
    beatToQuarters(w);
    expect(asked(sail(w, 180), "spares-below")).toHaveLength(0);
  });
});

describe("at quarters, a no stands (the play of seed 27205)", () => {
  // The master asked again after each no as each new sail split: four times in six minutes.
  it("is not asked again when another sail splits, while she is at quarters", () => {
    const w = splitTopsail("carry-sail");
    beatToQuarters(w);
    const first = sail(w, 300, (types) => types.includes("Inquiry"));
    expect(asked(first, "spare-wanted")).toHaveLength(1);
    answerInquiry(w, false);
    outOfAction(ours(w).ship, ["fore-topsail"]);
    const after = sail(w, 600);
    expect(asked(after, "spare-wanted")).toHaveLength(0);
  });

  it("one offer covers every sail split since: the one asked names them all", () => {
    const w = splitTopsail("carry-sail");
    beatToQuarters(w);
    outOfAction(ours(w).ship, ["fore-topsail"]);
    const events = sail(w, 300, (types) => types.includes("Inquiry"));
    const q = asked(events, "spare-wanted");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toMatch(/fore topsail and the main topsail|main topsail and the fore topsail/);
  });
});

describe("the first lieutenant's foresight (K6c, the-ships-company-plan.md; T140)", () => {
  /** The sham fight at quarters, the Circe in sight. */
  function atQuarters() {
    const w = createTrial("sham-fight", 1, { par: false });
    beatToQuarters(w);
    return w;
  }

  it("a poor one does not think of the spare topsails at quarters", () => {
    const w = atQuarters();
    w.skills = { "first-lieutenant": -1 };
    expect(asked(sail(w, 600), "spares-below")).toHaveLength(0);
    expect(ours(w).crew.bending?.rousing?.length ?? 0).toBe(0);
  });

  it("a good one has them sent up without asking, and says so", () => {
    const w = atQuarters();
    w.skills = { "first-lieutenant": 1 };
    const events = sail(w, 120);
    expect(asked(events, "spares-below")).toHaveLength(0);
    expect(said(events, "SparesSent", w)).toEqual(["First lieutenant: I've sent hands to get the spare topsails up into the tops, sir, ready to bend."]);
    expect(ours(w).crew.bending?.rousing?.map((r) => r.sail).sort()).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    expect(said(sail(w, 600), "SparesSent", w)).toEqual([]); // once
  });
});

describe("the officers of the quarters (K6d, the-ships-company-plan.md; T140)", () => {
  /** The sham fight at quarters, the Circe placed `cables` off on our beam. */
  function circeAt(cables: number, skill?: number) {
    const w = createTrial("sham-fight", 1, { par: false });
    beatToQuarters(w);
    if (skill !== undefined) w.skills = { "second-lieutenant": skill };
    const us = ours(w).ship, her = w.ships.find((v) => v.id !== ours(w).id)!.ship;
    const h = ((us.heading + 90) * Math.PI) / 180;
    her.x = us.x + Math.sin(h) * cables * CABLE; her.y = us.y + Math.cos(h) * cables * CABLE;
    return w;
  }
  const reach = (w: ReturnType<typeof circeAt>) => goodWorkOf(ours(w), "round") / CABLE;
  const told = (w: ReturnType<typeof circeAt>) => said(sail(w, 1), "WithinReach", w);

  it("at par he says nothing of the range, as before", () => {
    const w = circeAt(1);
    expect(told(w)).toEqual([]);
  });

  it("a poor one trusts the printed tables: twice the true reach, and he would open fire", () => {
    const r = reach(circeAt(1));
    expect(told(circeAt(r * PRINTED_REACH + 0.5, -1))).toEqual([]);
    const w = circeAt(r * PRINTED_REACH - 0.5, -1);
    expect(told(w)).toEqual(["Lieutenant of the main deck: Circe's within range of the guns, sir: we might open fire."]);
    expect(said(sail(w, 60), "WithinReach", w)).toEqual([]); // once
  });

  it("a good one says when she is truly within their reach", () => {
    const r = reach(circeAt(1));
    expect(told(circeAt(r + 0.5, 1))).toEqual([]);
    expect(told(circeAt(r - 0.5, 1))).toEqual(["Lieutenant of the main deck: Circe's within reach of the guns now, sir."]);
  });
});
