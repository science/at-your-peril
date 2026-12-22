/**
 * T27 (the pre-UAT playtest, item 11): one name for each vessel at each stage of sighting, the same from every
 * officer, by what the ship knows (known.ts, stages.ts). The Jeune Adèle was "a strange sail", "the lugger" and
 * "a chasse-marée" in one list, "Jeune Adèle" before she was sighted, and her striking was told twice.
 */
import { hookOnWhen } from "../../src/crew/boats.ts";
import { knowTheFrenchIn, knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { bookOf, keepKnown, nameOf, rigStageWords, type Known } from "../../src/orders/known.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { sail } from "./support.ts";

const her = (w: World): Vessel => w.ships.find((v) => v.id === "jeune-adele")!;
/** Her entry in our book, sighted from the deck, with the stages made out so far. */
function sighted(w: World, made: Known["made"] = {}): Known {
  const v = her(w), us = ours(w);
  // Eight cables off: in sight from the deck, too far to read her name.
  v.ship.x = us.ship.x + 8 * CABLE;
  v.ship.y = us.ship.y;
  const range = Math.hypot(v.ship.x - us.ship.x, v.ship.y - us.ship.y);
  const k: Known = { id: v.id, kind: "vessel", first: { t: w.t, by: "deck" }, last: { t: w.t, by: "deck", x: v.ship.x, y: v.ship.y, bearing: 78, range }, deck: true, masthead: true, named: false, made };
  bookOf(us).list[v.id] = k;
  return k;
}
const runs = (w: World): GameEvent => ({ t: w.t, type: "MerchantRuns", significance: 1, data: { vessel: "jeune-adele", name: "Jeune Adèle", why: "colours" } });

describe("one name for each vessel at each stage", () => {
  it("the strange sail, then her rig, then her kind: the same name wherever she is named", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    expect(nameOf(w, sighted(w))).toBe("the strange sail");
    // Lug-rigged, and not "the lugger" while an armed lugger is in the game (T81, the agent's UAT: read as the Furet).
    expect(nameOf(w, sighted(w, { rig: 0 }))).toBe("the lug-rigged sail");
    expect(nameOf(w, sighted(w, { rig: 0, force: 0 }))).toBe("the chasse-marée");
  });

  it("the armed lugger herself, by her rig, is the lugger; the stage is told as lug-rigged for any other", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    const furet = w.ships.find((v) => v.id === "furet")!;
    const k: Known = { id: "furet", kind: "vessel", first: { t: w.t, by: "deck" }, last: { t: w.t, by: "deck", x: furet.ship.x, y: furet.ship.y, bearing: 0, range: 4000 }, deck: true, masthead: true, named: false, made: { rig: 0 } };
    expect(nameOf(w, k)).toBe("the lugger");
    const made: GameEvent = { t: w.t, type: "MadeOut", significance: 1, data: { id: "jeune-adele", detail: "rig", by: "deck", name: "the strange sail", words: rigStageWords(w, her(w)) } };
    expect(describeEvent(made, w)).toMatch(/The strange sail is lug-rigged, sir\./);
  });

  it("an event about a vessel never sighted is not told", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    keepKnown(w, ours(w));
    expect(bookOf(ours(w)).list["jeune-adele"]).toBeUndefined();
    expect(describeEvent(runs(w), w)).toBeNull();
  });

  it("a convoy event about a strange sail names her as the book does", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 });
    expect(describeEvent(runs(w), w)).toBe("Officer of the watch: The chasse-marée has made all sail and is running, sir. She has made out our colours.");
    expect(describeEvent({ t: w.t, type: "MerchantStruck", significance: 2, data: { vessel: "jeune-adele", name: "Jeune Adèle" } }, w))
      .toMatch(/The chasse-marée has struck, sir! Send the cutter/);
  });

  it("her name is read on her stern within a cable from any side, and told (T156: farther only when she shows her stern)", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 });
    const us = ours(w), v = her(w);
    v.ship.x = us.ship.x + 0.8 * CABLE;
    v.ship.y = us.ship.y;
    const said = keepKnown(w, us);
    const k = bookOf(us).list["jeune-adele"]!;
    expect(k.named).toBe(true);
    expect(nameOf(w, k)).toBe("Jeune Adèle");
    const told = said.filter((e) => e.type === "NameRead").map((e) => describeEvent(e, w));
    expect(told).toEqual(["Officer of the watch: The chasse-marée is the Jeune Adèle, sir: I can read her name on her stern."]);
    expect(describeEvent(runs(w), w)).toMatch(/^Officer of the watch: Jeune Adèle has made all sail/);
  });

  it("taken, she is known by her papers, and the report that she is ours says so", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 });
    w.convoy!.vessels.find((x) => x.id === "jeune-adele")!.state = "taken";
    const taken: GameEvent = { t: w.t, type: "PrizeTaken", significance: 2, data: { vessel: "jeune-adele", name: "Jeune Adèle", officer: "Mr Lisle", men: 3 } };
    expect(describeEvent(taken, w)).toMatch(/^First lieutenant: The chasse-marée is ours, sir: her papers name her the Jeune Adèle\. Mr Lisle has put three men aboard her/);
    keepKnown(w, ours(w));
    expect(bookOf(ours(w)).list["jeune-adele"]!.named).toBe(true);
    expect(describeEvent(taken, w)).toMatch(/^First lieutenant: The chasse-marée is ours, sir: her papers name her the Jeune Adèle\./);
    expect(describeEvent(runs(w), w)).toMatch(/^Officer of the watch: Jeune Adèle has made all sail/);
  });

  it("her striking is told once: her colours hauled down are not told again when she has struck", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 });
    w.convoy!.vessels.find((x) => x.id === "jeune-adele")!.state = "struck";
    expect(describeEvent({ t: w.t, type: "MadeOut", significance: 1, data: { id: "jeune-adele", detail: "colours", by: "deck", name: "the chasse-marée", nation: null, was: "fr", words: "no colours" } }, w)).toBeNull();
  });
});

describe("orders by her name", () => {
  const intentOf = (w: World, line: string) => {
    const r = interpretOffline(line, contextFor(w)).reply;
    return r.kind === "directive" ? r.directive.intent : r;
  };
  it("are read once her name is known, accent or none", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 }).named = true;
    for (const line of ["intercept the Jeune Adèle", "intercept the jeune adele", "lay the Jeune Adèle aboard", "send the jolly boat to the Jeune Adèle"]) {
      expect(JSON.stringify(intentOf(w, line)), line).toContain("jeune-adele");
    }
  });

  it("before it is known, her name means nothing to the deck, and her rig and kind do", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    sighted(w, { rig: 0, force: 0 });
    expect(JSON.stringify(intentOf(w, "intercept the chasse-marée"))).toContain("jeune-adele");
    expect(JSON.stringify(intentOf(w, "intercept the Jeune Adèle"))).not.toContain("jeune-adele");
  });
});

describe("a vessel out of sight", () => {
  it("an order about her is answered with where she was last seen, not as a mark the deck cannot find", () => {
    const r = knownLevel(startLevel("first-command", { seed: 3, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world, us = ours(w);
    execute(s, "wait 1");
    const k = bookOf(us).list["sainte-anne"]!;
    expect(k).toBeDefined();
    // She drops out of sight far to the eastward, in clear air: not lost in fog, and no longer reported.
    const v = w.ships.find((x) => x.id === "sainte-anne")!;
    v.ship.x = us.ship.x + 40 * CABLE * 10;
    execute(s, "wait 1");
    expect(k.deck || k.masthead).toBe(false);
    const said = execute(s, "make for the Sainte-Anne").join("\n");
    expect(said).not.toMatch(/hereabouts|Which mark/);
    expect(said).toMatch(/Sainte-Anne (was last seen|is out of sight)/);
  });

  it("a name the ship does not know is not repeated back in lower case, nor called a mark: he names the vessels he can see", () => {
    const r = knownLevel(startLevel("first-command", { seed: 3, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const said = execute(r.session, "make for the Belle Poule").join("\n");
    expect(said).toMatch(/^Officer of the watch: I know of no vessel by that name, sir\. Which vessel, .*Vigilante.*\?$/);
  });
});

describe("our own boats", () => {
  it("are known by name the moment they are seen: never hailed as a sail, nor their names read on their sterns", () => {
    const w = knowTheFrenchIn(createFirstCommand(3));
    keepKnown(w, ours(w));
    expect(hoistOut(w, "jolly-boat")).toMatchObject({ ok: true });
    hookOnWhen(ours(w).boats, "now"); // under way, she would wait at the falls (T187, 5)
    sail(w, 900);
    const boat = w.ships.find((v) => v.id === "jolly-boat")!, us = ours(w);
    expect(boat).toBeDefined();
    // Away a mile and a half (where the playtest's was hailed), then back within a cable.
    delete us.boatRope;
    boat.ship.x = us.ship.x + 15 * CABLE;
    const ours1 = (e: GameEvent) => (e.type === "Sighted" || e.type === "NameRead") && e.data?.id === "jolly-boat";
    const said: GameEvent[] = [];
    said.push(...sail(w, 300));
    boat.ship.x = us.ship.x + CABLE;
    boat.ship.y = us.ship.y;
    said.push(...sail(w, 30));
    expect(said.filter(ours1)).toEqual([]);
  });
});
