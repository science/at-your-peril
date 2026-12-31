/** The fight on deck as the captain sees it from his own quarterdeck (docs/design/boarding-while-fighting.md, B9): what is in his frame, and what is not. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { callBand, CLOSES_S, marinesAloft, post, seenIn, sendBand, stepBoarding } from "../../src/orders/boarding.ts";
import { partyBy, type Party, type Place, type Spot } from "../../src/orders/deck-fight.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { deckSeen, type DeckSeen } from "../../src/present/deck-seen.ts";

const run = (w: World, seconds: number): World => { for (let i = 0; i < seconds * 2; i++) { w.t += 0.5; stepBoarding(w, 0.5); } return w; };
/** No gun goes off, and she has been laid alongside, as the first step does. */
const quiet = (w: World) => { for (const g of w.handToHand!.fight.guns) g.ready = Infinity; return run(w, 0.5); };
const seen = (w: World): DeckSeen => deckSeen(w)!;
const party = (w: World, id: string): Party => partyBy(w.handToHand!.fight, id)!;
const at = (deck: Spot["deck"], place: Place): Spot => ({ deck, place });

describe("the fight on deck in the captain's frame", () => {
  it("is in the frame only while there is one", () => {
    const w = quiet(boardersLevel(1));
    expect(captainFrame(w).fight).toEqual(expect.objectContaining({ enemy: "hermine" }));
    delete w.handToHand;
    expect(captainFrame(w)).not.toHaveProperty("fight");
  });

  it("changes nothing in the game, and is the same however often it is asked", () => {
    const w = run(boardersLevel(2), 30), before = JSON.stringify(w.handToHand), one = JSON.stringify(captainFrame(w));
    expect(JSON.stringify(captainFrame(w))).toBe(one);
    expect(JSON.stringify(w.handToHand)).toBe(before);
  });

  it("counts our own people as they are, those at the braces too", () => {
    const w = quiet(boardersLevel(1)), s = seen(w);
    expect(s.bodies.find((b) => b.id === "guns")).toMatchObject({ side: "ours", at: at("ours", "waist"), men: party(w, "guns").men, doing: "guns", look: "seamen" });
    expect(s.bodies.find((b) => b.id === "marines")).toMatchObject({ look: "marines", arms: "bayonet" });
    expect(s.bodies.find((b) => b.id === "trimmers")!.men).toBe(w.handToHand!.trimmers);
  });

  it("gives hers as the first lieutenant makes them out, and never how their hearts are", () => {
    const w = quiet(boardersLevel(1)), s = seen(w), theirs = s.bodies.filter((b) => b.side === "hers");
    const aft = theirs.filter((b) => b.at.place === "quarterdeck").reduce((n, b) => n + b.men, 0);
    expect(Math.abs(aft - seenIn(w.handToHand!, at("hers", "quarterdeck")))).toBeLessThanOrEqual(1);
    expect(theirs.some((b) => b.look === "soldiers")).toBe(true);
    expect(JSON.stringify(s)).not.toMatch(/nerve|jolts|tired|temper|guess/);
  });

  it("shows a party massing, crossing by its way, and at it hand to hand", () => {
    const w = quiet(boardersLevel(1));
    callBand(w, "first"); run(w, 61);
    expect(seen(w).bodies.find((b) => b.id === "first")).toMatchObject({ doing: "ready", at: at("ours", "waist"), lead: "Mr Lisle" });
    sendBand(w, "first");
    expect(seen(w).bodies.find((b) => b.id === "first")!.doing).toBe("massing");
    run(w, 12);
    const p = party(w, "first"), b = seen(w).bodies.find((x) => x.id === "first")!;
    expect(b).toMatchObject({ doing: "crossing", crossing: { way: "gangway", to: at("hers", "quarterdeck") } });
    expect(b.men - b.crossing!.over).toBe(p.crossing!.left);
    // All of them over, and her people still there.
    delete p.crossing; p.at = at("hers", "quarterdeck");
    expect(seen(w).bodies.find((x) => x.id === "first")).toMatchObject({ doing: "fighting", at: at("hers", "quarterdeck") });
    // It is settled while some were still at our rail: they go no farther.
    w.handToHand!.fight.over = { how: "struck", side: "hers" };
    expect(seen(w).bodies.find((x) => x.id === "first")!.doing).toBe("standing");
  });

  it("shows men lying down, driven back, and giving themselves up", () => {
    const w = quiet(boardersLevel(1)), aft = party(w, "aft"), marines = party(w, "marines"), theirs = party(w, "their soldiers");
    aft.lying = true;
    Object.assign(marines, { at: at("hers", "quarterdeck"), broken: true, task: { kind: "home" } });
    Object.assign(theirs, { at: at("ours", "waist"), gone: "taken", taken: theirs.men });
    const by = (id: string) => seen(w).bodies.find((b) => b.id === id)!;
    expect(by("aft").doing).toBe("lying");
    expect(by("marines").doing).toBe("running");
    expect(by("their soldiers")).toMatchObject({ doing: "given-up", at: at("ours", "waist") });
  });

  it("says who lie on each deck, and not those who were down before it began", () => {
    const w = quiet(boardersLevel(1)), f = w.handToHand!.fight;
    expect(seen(w).down).toEqual([]);
    f.decks.ours.down += 7; party(w, "marines").fallen = 3;
    expect(seen(w).down).toEqual([{ side: "ours", deck: "ours", men: 4 }, { side: "ours", deck: "hers", men: 3 }]);
  });

  it("gives the round of grape that has just been fired, and the smoke of it takes the edge off what is seen there", () => {
    const w = quiet(boardersLevel(1)), f = w.handToHand!.fight, g = f.guns.find((x) => x.id === "ours-waist")!;
    f.aim.ours = { grape: "quarterdeck" }; g.ready = f.t;
    expect(seen(w).guns).toEqual([]);
    run(w, 3);
    const s = seen(w), [shot] = s.guns;
    expect(shot).toMatchObject({ id: "ours-waist", side: "ours", at: "waist", bears: at("hers", "quarterdeck") });
    expect(shot!.ago).toBeGreaterThan(1); expect(shot!.ago).toBeLessThan(4);
    expect(s.bodies.filter((b) => b.side === "hers" && b.at.place === "quarterdeck").every((b) => b.rough)).toBe(true);
    run(w, 30);
    expect(seen(w).guns).toEqual([]);
    expect(seen(w).bodies.filter((b) => b.side === "hers" && b.at.place === "quarterdeck").some((b) => b.rough)).toBe(false);
  });

  it("shows nobody in her in fog that hides her, and by night only those nearest", () => {
    const w = quiet(boardersLevel(1)), day = seen(w);
    expect(day.unseen).toEqual([]);
    w.epoch = Date.UTC(1796, 9, 3, 22, 0) - w.t * 1000;
    const night = seen(w);
    expect(night.bodies.some((b) => b.side === "hers" && b.at.place === "forecastle")).toBe(false);
    expect(night.unseen).toContainEqual(at("hers", "forecastle"));
    expect(night.bodies.some((b) => b.side === "ours")).toBe(true);
    // What cannot be seen there may change, and his frame does not.
    const before = JSON.stringify(captainFrame(w));
    party(w, "their forecastle men").men -= 5;
    expect(JSON.stringify(captainFrame(w))).toBe(before);
  });

  it("shows her people gathering as she comes, roughly, and that she has not touched", () => {
    const w = quiet(boardersLevel(3, { repel: true }));
    expect(seen(w).touching).toBe(false);
    run(w, 5);
    const b = seen(w).bodies.find((x) => x.id === "their boarders")!;
    expect(b).toMatchObject({ doing: "massing", rough: true });
    expect(b.men % 5).toBe(0);
    post(w, "first", "quarterdeck");
    run(w, CLOSES_S - 3);
    expect(seen(w).touching).toBe(true);
    expect(seen(w).bodies.find((x) => x.id === "first")).toMatchObject({ doing: "ready", at: at("ours", "quarterdeck") });
  });

  it("shows the men in the tops, and those on the way up", () => {
    const w = quiet(boardersLevel(1));
    delete w.handToHand!.fight.tops;
    marinesAloft(w);
    expect(seen(w).tops).toEqual([{ side: "ours", men: 0, climbing: expect.any(Number) }]);
    run(w, 61);
    expect(seen(w).tops[0]).toMatchObject({ side: "ours", climbing: 0 });
    expect(seen(w).tops[0]!.men).toBeGreaterThan(4);
  });

  it("shows the men at the ropes, with axes or passing a lashing", () => {
    const w = quiet(boardersLevel(1)), me = ours(w).id;
    w.holds = { list: [], next: 1, met: {}, phase: {}, work: [
      { by: "hermine", other: me, what: "cut", next: 0, at: [{ x: -9, y: -4, place: "quarterdeck", side: "larboard" }] },
      { by: me, other: "hermine", what: "lash", next: 0, at: [{ x: 2, y: 4, place: "waist", side: "starboard" }] },
    ] };
    expect(seen(w).ropes).toEqual([{ side: "hers", at: at("hers", "quarterdeck"), what: "axes", x: -9, y: -4 }, { side: "ours", at: at("ours", "waist"), what: "passing", x: 2, y: 4 }]);
  });

  it("shows a beaten crew laying down their arms, and her colours down", () => {
    const w = quiet(boardersLevel(1)), f = w.handToHand!.fight;
    f.over = { how: "struck", side: "hers" }; f.decks.hers.colours = false;
    run(w, 1);
    const s = seen(w);
    expect(s.over).toBe("hers");
    expect(s.coloursDown).toEqual(["hers"]);
    expect(s.bodies.filter((b) => b.side === "hers").every((b) => b.doing === "given-up")).toBe(true);
  });
});
