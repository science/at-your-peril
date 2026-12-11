/**
 * Noticing at quarters (docs/design/quarters.md, Q3). At quarters the vessel engaged is meant to be
 * close: the master does not warn of standing into danger about her, and the officer of the watch
 * does not cry out for her, unless the ship will run aboard of her hard. Every other matter is
 * raised once unless it grows worse, more sail she could carry is not raised, and danger from
 * anything else is warned of as before.
 */
import { describe, expect, it } from "vitest";
import { createObject } from "../../src/objects/objects.ts";
import { underWay } from "../../src/objects/motion.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { closeInquiry, reaskWait } from "../../src/orders/officers.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { meantVessels, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

/**
 * The hoy trial begun, the ship far out from the buoys and steady on her course, the hoy `ahead`
 * metres dead ahead on the same course, `closing` m/s slower than the ship: the captain steering
 * for her himself.
 */
function steeringFor(opts: { ahead: number; closing: number; quarters: boolean }): World {
  const w = createTrial("hoy", 1, { par: false });
  const ex = w.exercise!;
  if (ex.kind !== "board") throw new Error("a boarding");
  ex.progress.started = true;
  ex.progress.startT = 0;
  ours(w).ship.x += 20000; // well clear of her buoy and the start line
  const h = ours(w).ship.heading;
  issueOrder(w, { kind: "steer", heading: h });
  sail(w, 120);
  closeInquiry(w); // whatever he asked meanwhile ("Shall I beat to quarters?") has been answered
  if (opts.quarters) beatToQuarters(w);
  const hoy = w.objects.find((o) => o.kind === "hoy")!;
  const r = (ours(w).ship.heading * Math.PI) / 180;
  hoy.x = ours(w).ship.x + opts.ahead * Math.sin(r);
  hoy.y = ours(w).ship.y + opts.ahead * Math.cos(r);
  underWay(hoy, ours(w).ship.heading, ours(w).ship.u - opts.closing);
  return w;
}

const about = (events: GameEvent[], kind: string, object = "hoy") =>
  events.filter((e) => e.type === "Inquiry" && e.data!.kind === kind && (e.data!.facts as Record<string, string>).object === object);
const cries = (events: GameEvent[], object = "hoy") => events.filter((e) => e.type === "CloseQuarters" && e.data!.object === object);

describe("the vessels meant to be close", () => {
  it("at quarters, the quarry of the boarding in hand; not before", () => {
    const w = steeringFor({ ahead: 300, closing: 0.5, quarters: false });
    expect(meantVessels(w).has("hoy")).toBe(false);
    beatToQuarters(w);
    expect(meantVessels(w).has("hoy")).toBe(true);
  });
});

describe("steering for the hoy by hand", () => {
  it("out of quarters, the master warns that she stands into danger of the hoy", () => {
    const w = steeringFor({ ahead: 100, closing: 0.4, quarters: false });
    expect(about(sail(w, 120), "standing-into-danger")).toHaveLength(1);
  });

  it("at quarters, he says nothing of it: she is meant to be close", () => {
    // Gently: she touches her within the 200 s, a firm knock. At 0.4 m/s she grinds along the
    // hoy's side in a run of bumps, and one bump in his reckoning (on guessed gusts) came out
    // on the line of hard, 1.5 knots, once the frigate's staysails were sheeted to leeward.
    const w = steeringFor({ ahead: 100, closing: 0.2, quarters: true });
    const seen = sail(w, 200);
    expect(about(seen, "standing-into-danger")).toHaveLength(0);
    expect(about(seen, "coming-up-hard")).toHaveLength(0); // a firm knock at most
    expect(cries(seen)).toHaveLength(0);
  });

  it("at quarters, running up on her stern too fast: the master warns of a hard blow, and the officer of the watch cries out", () => {
    const w = steeringFor({ ahead: 200, closing: 2.5, quarters: true });
    const seen = sail(w, 60);
    const [q] = about(seen, "coming-up-hard");
    expect(q).toBeDefined();
    expect(q!.data!.role).toBe("master");
    expect(q!.data!.proposal).toEqual({ kind: "shiver", groups: ["main"], name: "the main topsail" });
    expect(cries(seen)).toHaveLength(1);
  });
});

describe("other dangers at quarters", () => {
  it("a buoy dead ahead is warned of as ever", () => {
    const w = frigateAtSea({ heading: 180, speedKn: 8 });
    issueOrder(w, { kind: "steer", heading: 180 });
    beatToQuarters(w);
    w.objects.push(createObject("can", { id: "7", name: "No. 7", x: ours(w).ship.x, y: ours(w).ship.y - 600 }));
    const seen = sail(w, 120);
    expect(about(seen, "standing-into-danger", "7")).toHaveLength(1);
  });
});

describe("raising matters again at quarters", () => {
  it("is once only, unless it grows worse; danger keeps its usual wait", () => {
    expect(reaskWait({ nature: "harm", raises: 1 }, true)).toBe(Infinity);
    expect(reaskWait({ nature: "strain", raises: 1 }, true)).toBe(Infinity);
    expect(reaskWait({ nature: "danger", raises: 1 }, true)).toBe(120);
    expect(reaskWait({ nature: "harm", raises: 1 })).toBe(600);
  });

  it("more sail she could carry is not raised at all", () => {
    const quiet = (quarters: boolean) => {
      const w = frigateAtSea({ preset: "topsails", heading: 90, windKn: 13 });
      issueOrder(w, { kind: "steer", heading: 90 });
      if (quarters) beatToQuarters(w);
      return sail(w, 900).filter((e) => e.type === "Inquiry" && e.data!.kind === "could-carry-more");
    };
    expect(quiet(false).length).toBeGreaterThan(0);
    expect(quiet(true)).toHaveLength(0);
  });
});

describe("what is said and shown", () => {
  it("the master's words, and the order he proposes", async () => {
    const { inquiryWords } = await import("../../src/present/text.ts");
    const w = steeringFor({ ahead: 200, closing: 2.5, quarters: true });
    expect(inquiryWords({ kind: "coming-up-hard", facts: { object: "hoy", name: "the hoy", speedKn: "4.9" }, proposal: { kind: "shiver", groups: ["main"], name: "the main topsail" } }, w))
      .toBe("We're coming up on the hoy too fast, sir. As she goes, we shall run aboard of her hard. Shall I shiver the main topsail, sir?");
    const steer = ours(w).order;
    issueOrder(w, { kind: "shiver", groups: ["main"], name: "the main topsail" });
    expect(ours(w).ship.trim.main.mode).toBe("luff");
    expect(ours(w).order).toBe(steer);
  });

  it("the god view draws no danger on the quarry at quarters", async () => {
    const { snapshot } = await import("../../src/inspect/frame.ts");
    const out = steeringFor({ ahead: 100, closing: 0.4, quarters: false });
    sail(out, 1);
    expect(snapshot(out).officers!.reckoning!.danger?.object).toBe("hoy");
    const at = steeringFor({ ahead: 100, closing: 0.4, quarters: true });
    sail(at, 1);
    expect(snapshot(at).officers!.reckoning!.danger).toBeNull();
  });
});

describe("the first lieutenant's prompts (Q4)", () => {
  const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === kind);

  it("with a boarding in hand and the ship not at quarters, he asks a minute on whether to beat to quarters; once", async () => {
    const { answerInquiry } = await import("../../src/orders/officers.ts");
    const { inquiryWords } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    const seen = sail(w, 90);
    const [q] = asked(seen, "to-quarters");
    expect(q!.data!.role).toBe("first-lieutenant");
    expect(q!.t).toBeGreaterThanOrEqual(60);
    expect(q!.data!.proposal).toEqual({ kind: "quarters", beat: "to" });
    expect(inquiryWords({ kind: "to-quarters", facts: q!.data!.facts as Record<string, string>, proposal: { kind: "quarters", beat: "to" } }, w))
      .toBe("We shall be closing the hoy, sir. Shall I beat to quarters, sir?");
    answerInquiry(w, "no");
    expect(asked(sail(w, 900), "to-quarters")).toHaveLength(0);
  });

  it("at quarters, with the hoy in hand, he asks neither", () => {
    const w = createTrial("hoy", 1, { par: false });
    beatToQuarters(w);
    const seen = sail(w, 300);
    expect(asked(seen, "to-quarters")).toHaveLength(0);
    expect(asked(seen, "stand-down")).toHaveLength(0);
  });

  it("the hoy taken and the boarders back, he asks whether to beat the retreat", async () => {
    const { inquiryWords } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    beatToQuarters(w);
    const ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    ex.progress.taken = true;
    w.grapple = { target: "hoy", phase: "boarding", thrown: 2, fore: 1, aft: 1, next: Infinity, lashed: null };
    expect(asked(sail(w, 200), "stand-down")).toHaveLength(0); // not while the boarders are across
    w.grapple.phase = "taken";
    const [q] = asked(sail(w, 200), "stand-down");
    expect(q!.data!.proposal).toEqual({ kind: "quarters", beat: "retreat" });
    expect(inquiryWords({ kind: "stand-down", facts: q!.data!.facts as Record<string, string>, proposal: { kind: "quarters", beat: "retreat" } }, w))
      .toBe("The hoy is ours, sir. Shall I beat the retreat, sir?");
  });

  it("at quarters with nothing to engage, he asks the same, in other words", async () => {
    const { inquiryWords } = await import("../../src/present/text.ts");
    const w = frigateAtSea();
    issueOrder(w, { kind: "steer", heading: 90 });
    beatToQuarters(w);
    const [q] = asked(sail(w, 200), "stand-down");
    expect(q!.t).toBeGreaterThanOrEqual(120);
    expect(inquiryWords({ kind: "stand-down", facts: q!.data!.facts as Record<string, string>, proposal: { kind: "quarters", beat: "retreat" } }, w))
      .toBe("There's nothing to engage, sir. Shall I beat the retreat, sir?");
  });
});

describe("no retreat with an enemy in sight (UAT, the first command)", () => {
  const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === kind);

  it("at quarters under French colours, the convoy in sight and none of it fighting yet, he does not ask to beat the retreat; with every French sail out of sight, he does", async () => {
    const { createFirstCommand } = await import("../../src/exercise/first-command.ts");
    const { showColours } = await import("../../src/orders/colours.ts");
    const w = createFirstCommand(1);
    showColours(ours(w), "french");
    beatToQuarters(w);
    expect(asked(sail(w, 200), "stand-down")).toHaveLength(0);
    for (const v of w.ships.slice(1)) v.ship.x += 80000;
    expect(asked(sail(w, 200), "stand-down")).toHaveLength(1);
  });

  it("a French vessel struck or taken does not hold him at quarters", async () => {
    const { createFirstCommand } = await import("../../src/exercise/first-command.ts");
    const { enemyInSight } = await import("../../src/orders/quarters.ts");
    const w = createFirstCommand(1);
    sail(w, 10);
    expect(enemyInSight(w)).toBe(true);
    for (const x of w.convoy!.vessels) x.state = "struck";
    expect(enemyInSight(w)).toBe(false);
  });
});
