/**
 * T185 (the coordinator, 2026-12-21 and 22): a chase plainly getting away. The master says once that we shan't come up
 * with her, by what the watch sees from our deck, and never while she lies within our guns' reach, where a shot at her
 * rigging might yet bring her to. Then the first lieutenant asks whether to give up the chase and go back for the escort
 * that lies struck and not boarded. His offer of a boat names one that can do the work, and says where she lies.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { rangeTo } from "../../src/core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { boatOfficerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatToSend, boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { showColours } from "../../src/orders/colours.ts";
import { PRIZE_WAIT_S } from "../../src/orders/lieutenant.ts";
import { answerQuestion } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** The Vigilante struck a mile to leeward; the Furet knowing us, `up` cables dead to windward; the sloop ordered to close her. */
function scene(up = 9): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  const us = ours(w), f = ship(w, "furet"), vig = ship(w, "vigilante"), from = w.wind.meanDir, r = (from * Math.PI) / 180;
  for (const v of w.ships.slice(1)) if (v !== f && v !== vig) v.ship.x += 100_000;
  showColours(us, "own");
  us.crew.weatherliness = { closeHauledTwa: 67.5, madeGoodTwa: 72 };
  f.crew.weatherliness = { closeHauledTwa: 56.25, madeGoodTwa: 62 };
  us.ship.heading = (from + 292.5) % 360;
  Object.assign(f.ship, { x: us.ship.x + up * CABLE * Math.sin(r), y: us.ship.y + up * CABLE * Math.cos(r), heading: us.ship.heading, u: 2 });
  Object.assign(vig.ship, { x: us.ship.x - NAUTICAL_MILE * Math.sin(r), y: us.ship.y - NAUTICAL_MILE * Math.cos(r), u: 0, v: 0 });
  rulingsOf(vig).beaten = { t: w.t, why: "men" };
  Object.assign(cv(w, "vigilante"), { state: "struck", struckAt: w.t, byUsSince: null });
  cv(w, "furet").believes = "enemy";
  captainOf(f)!.fighting = true;
  beatToQuarters(w);
  beatToQuarters(w, f);
  w.officers.silenced.push("spares-below", "fighting-sail"); // other questions, asked first, which would stand in front of his
  issueOrder(w, { kind: "keep-station", target: "furet", name: "the Furet", mode: "close", until: CABLE });
  return w;
}

function run(w: World, s: number, until?: (e: GameEvent) => boolean, each?: () => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    each?.();
    const e = stepWorld(w);
    out.push(...e);
    if (until && e.some(until)) break;
  }
  return out;
}
/** The Furet sailed for her: close-hauled at `kn`, as high as she lies, whatever her captain orders. */
function leaving(w: World, kn = 5): () => void {
  const f = ship(w, "furet"), heading = (w.wind.meanDir + 360 - 56.25) % 360, h = (heading * Math.PI) / 180;
  const at = { x: f.ship.x, y: f.ship.y };
  return () => { at.x += kn * KNOT * 0.5 * Math.sin(h); at.y += kn * KNOT * 0.5 * Math.cos(h); Object.assign(f.ship, { ...at, heading, u: kn * KNOT, v: 0, r: 0 }); };
}
const hopeless = (e: GameEvent) => e.type === "ChaseHopeless";
const goBack = (e: GameEvent) => e.type === "Inquiry" && e.data?.kind === "give-up-chase";

describe("the master on a chase getting away (T185)", () => {
  it("the range opening beyond our guns, he says once that she lies closer to the wind and we shan't come up with her", () => {
    const w = scene();
    const out = run(w, 45 * 60, undefined, leaving(w)).filter(hopeless);
    expect(out).toHaveLength(1);
    expect(describeEvent(out[0]!, w)).toBe("Master: The Furet lies closer to the wind than we can, sir, and she's leaving us: we shan't come up with her.");
    expect(out[0]!.t).toBeGreaterThanOrEqual(900);
  });

  it("within our guns' reach he does not say it, however long: a shot at her rigging might yet bring her to", () => {
    const w = scene(), us = ours(w), f = ship(w, "furet"), reach = Math.max(...Object.values(reachOf(us.cls)));
    const from = (w.wind.meanDir * Math.PI) / 180;
    const held = () => { const d = 0.9 * reach; f.ship.x = us.ship.x + d * Math.sin(from); f.ship.y = us.ship.y + d * Math.cos(from); };
    expect(run(w, 25 * 60, undefined, held).filter(hopeless)).toHaveLength(0);
  });

  it("nor of a chase we are gaining on", () => {
    const w = scene(), us = ours(w), f = ship(w, "furet");
    const from = (w.wind.meanDir * Math.PI) / 180;
    let d = 3 * NAUTICAL_MILE;
    const gaining = () => { d -= 0.5; f.ship.x = us.ship.x + d * Math.sin(from); f.ship.y = us.ship.y + d * Math.cos(from); };
    expect(run(w, 20 * 60, undefined, gaining).filter(hopeless)).toHaveLength(0);
  });
});

describe("the first lieutenant asks whether to go back for the struck escort (T185)", () => {
  it("asked once the master has said it; yes closes the Vigilante, and the boat is offered when we are near him", () => {
    const w = scene();
    const out = run(w, 60 * 60, goBack, leaving(w)), asked = out.find(goBack)!;
    expect(asked).toBeDefined();
    expect(out.some(hopeless)).toBe(true);
    expect(describeEvent(asked, w)).toMatch(/^First lieutenant: The Vigilante lies struck and not boarded, sir, [^?]+ off\. Shall we give up the chase and go back for her\?$/);
    const specs = answerQuestion(w, "yes")!;
    expect(specs).toMatchObject([{ kind: "keep-station", target: "vigilante", mode: "close" }]);
    for (const s of specs) issueOrder(w, s);
    // The boat is offered from where we are, and, told she'll keep, again when we have come back to her.
    const offer = (e: GameEvent) => e.type === "Inquiry" && e.data?.kind === "prize-waiting";
    const near = () => rangeTo(ours(w).ship, ship(w, "vigilante").ship) <= 5 * CABLE;
    expect(run(w, 30 * 60, offer).some(offer)).toBe(true);
    expect(near()).toBe(false);
    answerQuestion(w, "no");
    expect(run(w, 90 * 60, offer).some(offer)).toBe(true);
    expect(near()).toBe(true);
  });

  it("told no, he does not ask again while nothing has changed", () => {
    const w = scene();
    run(w, 60 * 60, goBack, leaving(w));
    answerQuestion(w, "no");
    expect(w.officers.inquiry).toBeNull();
    expect(run(w, 40 * 60, undefined, leaving(w)).filter(goBack)).toHaveLength(0);
  });

  it("not asked with the Vigilante already ours", () => {
    const w = scene();
    cv(w, "vigilante").state = "taken";
    expect(run(w, 45 * 60, undefined, leaving(w)).filter(goBack)).toHaveLength(0);
  });
});

describe("the boat he offers (T185)", () => {
  /** A vessel struck to us `cables` off on the starboard beam, long enough ago that he speaks of her. */
  function struckBy(w: World, id: string, cables: number): void {
    const v = ship(w, id), at = bodyToWorld(ours(w).ship, 0, cables * CABLE);
    Object.assign(v.ship, { x: at.x, y: at.y, u: 0, v: 0 });
    Object.assign(v.crew, { manoeuvre: null });
    Object.assign(cv(w, id), { state: "struck", believes: "enemy", struckAt: w.t - PRIZE_WAIT_S - 10, byUsSince: null, weighAt: Infinity });
    showColours(v, "none");
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  }

  /** The cutter has put three men into the Marie-Jeanne and lies by her, two miles off with seven left; the jolly boat is aboard. */
  function cutterAway(): World {
    const w = knowTheFrenchIn(createFirstCommand(1)), us = ours(w);
    showColours(us, "own");
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    us.ship.u = 0;
    w.officers.enabled = false;
    expect(hoistOut(w).ok).toBe(true);
    run(w, 1200, (e) => e.type === "BoatHoistedOut");
    struckBy(w, "marie-jeanne", 3);
    possess(w, "marie-jeanne");
    run(w, 1800, (e) => e.type === "PrizeTaken");
    run(w, 60);
    const boat = boatVessel(w, "first-cutter")!, mj = ship(w, "marie-jeanne");
    expect(boatOfficerOf(boat)).toMatchObject({ duty: "lying-by", men: 7 });
    for (const v of [boat, mj]) v.ship.y += 2 * NAUTICAL_MILE;
    return w;
  }

  const offer = (w: World): string => {
    w.officers.enabled = true;
    const e = run(w, 120, (x) => x.type === "Inquiry" && x.data?.kind === "prize-waiting").at(-1)!;
    return describeEvent(e, w)!;
  };

  it("for a small merchant near us, the jolly boat aboard and not the cutter two miles away; and she takes her", () => {
    const w = cutterAway();
    struckBy(w, "sainte-anne", 2);
    expect(boatToSend(w, "sainte-anne")).toMatchObject({ boat: "jolly-boat", men: 3, need: 3 });
    expect(offer(w)).toMatch(/^First lieutenant: .+ has struck, sir, and lies .+ off: shall I send the jolly boat\?$/);
    w.officers.inquiry = null;
    w.officers.enabled = false;
    expect(hoistOut(w, "jolly-boat").ok).toBe(true);
    run(w, 1200, (e) => e.type === "BoatHoistedOut");
    expect(possess(w, "sainte-anne", "jolly-boat")).toMatchObject({ ok: true });
    expect(run(w, 2400, (e) => e.type === "PrizeTaken" && e.data?.vessel === "sainte-anne").at(-1)).toMatchObject({ type: "PrizeTaken" });
  });

  it("for the gun-brig, the cutter, whose men are enough: he says where she lies, and that the jolly boat's three are too few", () => {
    const w = cutterAway();
    struckBy(w, "vigilante", 2);
    rulingsOf(ship(w, "vigilante")).beaten = { t: w.t, why: "men" };
    expect(boatToSend(w, "vigilante")).toMatchObject({ boat: "first-cutter", men: 7, need: 5 });
    expect(offer(w)).toMatch(/^First lieutenant: The .+ has struck, sir, and lies .+ off\. The cutter's by the Marie-Jeanne, .+ off, and the jolly boat's three men are too few to hold a man-of-war: shall I signal the cutter to her\?$/);
  });

  it("with no boat that has men enough, he offers the one there is and says she is short", () => {
    const w = cutterAway();
    boatOfficerOf(boatVessel(w, "first-cutter"))!.men = 0;
    struckBy(w, "vigilante", 2);
    rulingsOf(ship(w, "vigilante")).beaten = { t: w.t, why: "men" };
    expect(offer(w)).toMatch(/ off\. The jolly boat carries only three men, sir, few enough to hold a man-of-war: shall I send her\?$/);
  });
});

describe("a chase that gains nothing (level-3-the-fight.md)", () => {
  const noNearer = (e: GameEvent) => e.type === "ChaseNoNearer";
  const at = (w: World, d: () => number) => { const us = ours(w), f = ship(w, "furet"), from = (w.wind.meanDir * Math.PI) / 180; return () => { const r = d(); f.ship.x = us.ship.x + r * Math.sin(from); f.ship.y = us.ship.y + r * Math.cos(from); }; };
  it("half an hour after her and no nearer, the master says so, once, and `next` stops for it", () => {
    const w = scene(), out = run(w, 75 * 60, undefined, at(w, () => 2 * NAUTICAL_MILE)).filter(noNearer);
    expect(out).toHaveLength(1); expect(out[0]!.significance).toBeGreaterThanOrEqual(2);
    expect(describeEvent(out[0]!, w)).toMatch(/^Master: We've been half an hour after the Furet, sir, and we're no nearer her: .* off still\.$/);
  });
  it("gaining on her, he says nothing", () => {
    const w = scene(); let d = 3 * NAUTICAL_MILE;
    expect(run(w, 40 * 60, undefined, at(w, () => (d -= 0.2))).filter(noNearer)).toHaveLength(0);
  });
  it("told that she is leaving us and held on after her, he says it half an hour later", () => {
    const w = scene(), out = run(w, 75 * 60, undefined, leaving(w)), told = out.filter(hopeless)[0]!, again = out.filter(noNearer);
    expect(again).toHaveLength(1); expect(again[0]!.t - told.t).toBeGreaterThanOrEqual(1800); expect(describeEvent(again[0]!, w)).toMatch(/Another half an hour after the Furet/);
  });
});
