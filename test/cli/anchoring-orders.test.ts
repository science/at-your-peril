/**
 * The anchoring orders typed on deck (anchoring.md, "The orders, each through the parser"; A10): each read by the
 * lexicon and carried out at once by the master or the first lieutenant, who answer it.
 */
import { describe, expect, it } from "vitest";
import { chartedDepth } from "../../src/coast/coast.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { freeIn, tackleOf } from "../../src/orders/anchors.ts";
import { rideFor, sloopOnTheAnchorage } from "../anchoring/support.ts";

/** The sloop on the test anchorage under topsails, standing north at `kn`; her bowers bent unless `unbent`. */
function onDeck(o: { kn?: number; y?: number; unbent?: boolean; preset?: string } = {}) {
  const w = sloopOnTheAnchorage({ heading: 0, speedKn: o.kn ?? 3, preset: o.preset ?? "topsails", y: o.y ?? 0 });
  const v = w.ships[0]!;
  if (!o.unbent) for (const a of tackleOf(v)) if (a.id === "best-bower" || a.id === "small-bower") { a.bent = true; a.where = "cock-billed"; }
  const s = createSession(w, { autoPause: "off" });
  const say = (line: string) => execute(s, line).join("\n");
  return { w, v, s, say, bower: () => tackleOf(v)[0]! };
}

/** Brought up on her best bower: anchored here, and ridden until she lies to it. */
function atAnchor() {
  const d = onDeck();
  d.say("anchor here");
  rideFor(d.w, 20);
  expect(d.bower().where).toBe("down");
  return d;
}

describe("the anchoring orders on deck (anchoring.md, A10)", () => {
  it("'have the cables bent': the first lieutenant says how long it will take", () => {
    const { say, v } = onDeck({ unbent: true });
    expect(say("have the cables bent")).toMatch(/^First lieutenant: .*cables .*bent.*ten minutes/);
    expect(tackleOf(v).filter((a) => a.work?.kind === "bend").map((a) => a.id)).toEqual(["best-bower", "small-bower"]);
  });

  it("'anchor in seven fathoms': the master stands on until the lead gives it, and brings her to there", () => {
    const { w, say, bower } = onDeck({ y: -1100 });
    expect(say("anchor in seven fathoms")).toMatch(/^Master: .*seven fathoms/i);
    rideFor(w, 30);
    expect(bower().where).toBe("down");
    expect(chartedDepth(w, bower().at!) / FATHOM).toBeCloseTo(7, 0);
  });

  it("with the cables not bent, they are bent first, and the master says how long (T247)", () => {
    const { say } = onDeck({ unbent: true });
    expect(say("come to an anchor")).toMatch(/^Master: Aye aye, sir\. I'll bring her to here, once the cables are bent: ten minutes\./);
  });

  it("'veer to the long service' and 'heave in to a short stay'", () => {
    const { w, say, bower } = atAnchor();
    const depth = chartedDepth(w, bower().at!);
    expect(say("veer to the long service")).toMatch(/^Master: /);
    rideFor(w, 10);
    expect(bower().out / depth).toBeGreaterThan(6.5);
    expect(say("heave in to a short stay")).toMatch(/^First lieutenant: /);
    rideFor(w, 30);
    expect(bower().out / depth).toBeLessThan(2.5);
  });

  it("'weigh anchor': the capstan manned, and the time it will take said", () => {
    const { w, say, bower } = atAnchor();
    expect(say("weigh anchor")).toMatch(/^First lieutenant: .*will be a-weigh in about [a-z-]+ minutes?, and catted five minutes after\./);
    // Off the bottom when he said, or a little after, for the strain on the cable: she is free then, and not when it is catted (the newcomer's play).
    const told = freeIn(w, bower()) / 60;
    let took = 0;
    while (bower().where === "down" && took < 60) { rideFor(w, 1); took++; }
    expect(took).toBeGreaterThanOrEqual(told * 0.9);
    expect(took).toBeLessThanOrEqual(told * 1.4 + 1);
    rideFor(w, 20);
    expect(bower().where).toBe("stowed");
  });

  it("'slip the cable' and 'recover the anchor'", () => {
    const { w, say, bower } = atAnchor();
    expect(say("slip and buoy it")).toMatch(/^First lieutenant: /);
    rideFor(w, 2);
    expect(bower().where).toBe("slipped");
    expect(say("recover the anchor")).toMatch(/^First lieutenant: .*minutes/);
  });

  it.each(["slip the cable and put a buoy on it", "buoy the cable, then slip"])("'%s': one piece of work, and no buoy promised for the next anchor", (line) => {
    const { w, v, say, bower } = atAnchor();
    expect(say(line)).toMatch(/^First lieutenant: Slip the cable, aye aye, sir: a buoy on the end[^\n]*$/);
    rideFor(w, 2);
    expect(bower()).toMatchObject({ where: "slipped", buoy: { x: expect.any(Number) } });
    expect(v.buoyNext).toBeUndefined();
  });

  it("'cut the cable': at once", () => {
    const { say, bower } = atAnchor();
    say("cut the cable");
    expect(bower().where).toBe("slipped");
  });

  it("'put a spring on the cable' at anchor: a boat, twenty minutes", () => {
    const { say, bower } = atAnchor();
    expect(say("put a spring on the cable")).toMatch(/^First lieutenant: .*twenty minutes/);
    expect(bower().spring).toBeDefined();
  });

  it("'carry out the kedge astern': the launch (Decided here 23), and the time it will take; asked again, she is away", () => {
    const { w, say, v } = onDeck({ kn: 0, preset: "bare poles" });
    tackleOf(v).find((a) => a.id === "kedge")!.bent = true;
    tackleOf(v).find((a) => a.id === "stream")!.bent = true;
    expect(say("carry out the kedge astern")).toMatch(/^First lieutenant: Aye aye, sir: the launch will have the kedge laid out a cable's length astern in about [a-z-]+ minutes?\./);
    rideFor(w, 12);
    expect(say("carry out the stream anchor ahead")).toMatch(/^First lieutenant: The launch is away, sir: /);
    rideFor(w, 15);
    expect(tackleOf(v).find((a) => a.id === "kedge")!.where).toBe("down");
  });

  it("not at anchor, veering and weighing are answered so", () => {
    const { say } = onDeck();
    expect(say("veer to sixty fathoms")).toMatch(/not at anchor/i);
    expect(say("weigh anchor")).toMatch(/not at anchor/i);
  });
  it("'how is she riding?': the master names the anchor, the depth, the ground and the cable veered, and how she holds", () => {
    const { say } = atAnchor();
    expect(say("how is she riding?")).toMatch(/^Master: The best bower is down in [a-z-]+ fathoms?, sand, with [a-z- ]+ fathoms veered\. She holds, sir\.$/);
    expect(say("is she holding?")).toMatch(/She holds, sir\./);
    expect(say("how much cable have we out?")).toMatch(/fathoms veered/);
  });

  it("'get her under way' at anchor: the master weighs first, then gets her under way", () => {
    const { say, w, v, bower } = atAnchor();
    expect(say("get her under way")).toMatch(/^Master: Aye aye, sir\. I'll weigh first: [a-z- ]+ minutes? at the capstan, then get her under way\.$/);
    expect(bower().work?.kind).toBe("heave");
    const events = rideFor(w, 30);
    const aweigh = events.find((e) => e.type === "AnchorAweigh")!;
    expect(aweigh).toBeDefined();
    expect(events.some((e) => e.type === "UnderWayFailed")).toBe(false);
    expect(v.ship.u / 0.514444).toBeGreaterThan(2);
  });

  it("'anchor in eleven fathoms' while the cables are being bent: the master takes it, and waits for the anchor", () => {
    const { w, say, bower } = onDeck({ unbent: true, y: 600 });
    say("have the cables bent");
    expect(say("anchor in eleven fathoms")).toMatch(/^Master: Aye aye, sir\. I'll bring her to in eleven fathoms, once the cables are bent: [a-z- ]+ minutes?\. I have the ship now, sir\.$/);
    const events = rideFor(w, 30);
    expect(bower().where).toBe("down");
    expect(events.some((e) => e.type === "BroughtUp")).toBe(true);
    expect(events.some((e) => e.type === "Grounded")).toBe(false);
  });

  it("'is she holding?' not at anchor: the master says so", () => {
    const { say } = onDeck();
    expect(say("is she holding?")).toBe("Master: We're not at anchor, sir.");
  });
});
