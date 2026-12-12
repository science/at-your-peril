/**
 * "Damage report" (the user, 2026-12-11): a report on all the damage to the ship, and the repairs in hand. Each
 * officer whose matter it is speaks: the first lieutenant of the men and the guns, the boatswain of the rigging and
 * the helm, the carpenter of the hull, the well, the pumps and the masts, the master of the sails. In real damage
 * each knows only what he has found; with the umpires, everything the umpires have ruled.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { bendSails } from "../../src/orders/spares.ts";
import { manPumps } from "../../src/orders/water.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { damageReport, describeEvent } from "../../src/present/text.ts";
import { lossesAnswer } from "../../src/orders/damage.ts";

/** The sloop an hour into her fight: harm found and told, harm not yet found, and repairs in hand. */
function hurt(): World {
  const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
  w.t = 3600;
  r.dismounted = ["upper-larboard-3", "upper-larboard-5"];
  r.cut = [{ group: "main", done: w.t + 150 }, { group: "fore", done: w.t + 400 }];
  r.wheel = { tackles: w.t - 60, repaired: w.t + 1200 };
  r.holes = [
    { z: -0.4, side: "larboard", d: 0.13, at: w.t - 900, plugged: w.t - 600 },
    { z: -0.6, side: "larboard", d: 0.13, at: w.t - 900, unreachable: true },
    { z: -0.5, side: "larboard", d: 0.13, at: w.t - 100 },
  ];
  r.sounded = { t: w.t - 300, feet: 2.5, gain: 0.5, rising: 1 };
  r.killed = 4; r.wounded = 11; r.counted = 12; r.countedAs = { killed: 3, wounded: 9 };
  v.ship.sails["main-topsail"]!.split = true;
  v.ship.wounded = { main: 0.3 };
  r.told = [{ t: w.t - 600, items: [
    { what: "gun", by: "deck-lieutenant", after: 0, gun: "upper-larboard-3" },
    { what: "braces", by: "boatswain", after: 0, group: "main" },
    { what: "wheel", by: "master", after: 0 },
    { what: "leak", by: "carpenter", after: 0 },
    { what: "leak", by: "carpenter", after: 0, unreachable: true },
    { what: "sail", by: "master", after: 0, sail: "main-topsail" },
    { what: "mast", by: "carpenter", after: 0, mast: "main", shots: 2 },
    { what: "sail", by: "master", after: 0, sail: "fore-topsail" },
    { what: "sail", by: "master", after: 0, sail: "jib" },
  ] }];
  // Found and not yet told: the fore braces, kept for the boatswain's next report; the second gun not yet found.
  r.found = [{ what: "braces", by: "boatswain", after: 30, due: w.t - 5, group: "fore" }, { what: "gun", by: "deck-lieutenant", after: 30, due: w.t + 60, gun: "upper-larboard-5" }];
  manPumps(w, v, 12);
  bendSails(w, v, ["main-topsail"]);
  return w;
}

describe("the damage report", () => {
  it("each officer reports the harm he knows of, and the repairs in hand", () => {
    const report = damageReport(hurt());
    const by = (role: string) => report.find((l) => l.startsWith(`${role}: `)) ?? "";
    expect(by("First lieutenant")).toMatch(/three killed and nine wounded, by the surgeon's count, and more down since/);
    expect(by("First lieutenant")).toMatch(/number three gun of the larboard battery is dismounted/);
    expect(by("First lieutenant")).not.toMatch(/number five/);
    expect(by("Boatswain")).toMatch(/main braces are cut: my mates are knotting them, done in (?:two|three) minutes/);
    expect(by("Boatswain")).toMatch(/fore braces are cut, and wait their turn/);
    expect(by("Boatswain")).toMatch(/steering by the relieving tackles; the wheel will be repaired in twenty minutes/i);
    expect(by("Carpenter")).toMatch(/Two shot holes below the water: one plugged, and one I can't come at/);
    expect(by("Carpenter")).toMatch(/two feet six inches in the well at the last sounding, five minutes ago, and gaining/i);
    expect(by("Carpenter")).toMatch(/twelve men at the pumps/);
    expect(by("Carpenter")).toMatch(/mainmast is wounded, two shots in it: she wants fishing/);
    expect(by("Master")).toMatch(/main topsail is split: the topmen are bending a new one, done in [\w-]+ minutes/);
    expect(by("Master")).toMatch(/The fore topsail and jib are holed, and will stand, sir\./);
  });

  // Ticket T30: the brig's boom mainsail called "the spanker" in an umpire's ruling.
  it("an umpire names our sheet by our own sail: the boom mainsail's, not the spanker's", () => {
    const w = createFirstCommand(1);
    const said = describeEvent({ t: 0, type: "Ruled", significance: 1, data: { on: ours(w).id, name: ours(w).ship.name, ours: true, through: 0, lodged: 0, glanced: 0, men: 0, guns: [], away: [], holed: false, cut: ["spanker"], stays: [], masts: [], wheel: false, leaks: 0 } }, w);
    expect(said).toMatch(/Our boom mainsail sheet ruled cut/);
  });

  // Ticket T30: "the boom mainsail sheet is cut" with the boom mainsail shot away.
  it("a sheet is not reported cut when its sail is shot away", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.t = 3600;
    r.cut = [{ group: "spanker", done: w.t + 150 }];
    r.told = [{ t: w.t - 60, items: [{ what: "braces", by: "boatswain", after: 0, group: "spanker" }] }];
    expect(damageReport(w).join("\n")).toMatch(/boom mainsail sheet is cut/);
    for (const sp of v.cls.sails.filter((x) => x.trim === "spanker")) v.ship.sails[sp.id]!.lost = true;
    expect(damageReport(w).join("\n")).not.toMatch(/boom mainsail sheet/);
  });

  // Ticket T30: "mended in 4 hours 32 minutes 42 seconds".
  it("a long repair is given to the quarter hour", () => {
    const w = hurt(), r = rulingsOf(ours(w));
    r.wheel = { tackles: w.t - 60, repaired: w.t + 4 * 3600 + 32 * 60 + 42 };
    expect(damageReport(w).join("\n")).toMatch(/the wheel will be repaired in four hours and a half/i);
    r.wheel = { tackles: w.t - 60, repaired: w.t + 3600 + 5 * 60 };
    expect(damageReport(w).join("\n")).toMatch(/the wheel will be repaired in an hour/i);
  });

  it("a sound ship: nothing to report", () => {
    expect(damageReport(createFirstCommand(1))).toEqual(["First lieutenant: No damage to report, sir."]);
  });

  it("with the umpires: their rulings, every one", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.damage = "umpires";
    r.dismounted = ["upper-starboard-2"];
    r.out = { "upper-starboard-2": 4 };
    r.leaks = 1;
    const report = damageReport(w).join("\n");
    expect(report).toMatch(/First lieutenant: Four men out of action of /);
    expect(report).toMatch(/number two gun of the starboard battery is dismounted/);
    expect(report).toMatch(/Carpenter: [^\n]*a leak/i);
  });

  // Ticket T30, the playtest's seed 2 umpires: "No damage to report, sir" after "canvas ruled holed", "spanker sheet
  // ruled cut" and five shot lodged; "We've lost no men" with ten ruled out of action.
  it("with the umpires: holed canvas and the shot ruled into her side are reported too", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.damage = "umpires";
    v.ship.sails["fore-topsail"]!.holes = 3;
    for (let i = 0; i < 5; i++) r.log.push({ t: 0, by: "vigilante", kind: "lodged", men: 0 });
    r.log.push({ t: 0, by: "vigilante", kind: "through", men: 0 });
    const report = damageReport(w).join("\n");
    expect(report).not.toMatch(/No damage to report/);
    expect(report).toMatch(/Master: The fore topsail is holed, and will stand, sir\./);
    expect(report).toMatch(/Carpenter: [^\n]*six shot ruled into our side, one of them through/i);
  });

  it("with the umpires: the men they have ruled out of action are our loss", () => {
    const w = createFirstCommand(1), r = rulingsOf(ours(w));
    w.damage = "umpires";
    r.out = { "upper-starboard-2": 4, "upper-larboard-3": 6 };
    expect(lossesAnswer(w)).toEqual(["First lieutenant: The umpires have ruled ten of our people out of action, sir."]);
  });

  it("an umpire's ruling on her names her when nothing before it does", () => {
    const w = createFirstCommand(1);
    const said = describeEvent({ t: 0, type: "Ruled", significance: 1, data: { on: "vigilante", name: "Vigilante", ours: false, through: 0, lodged: 0, glanced: 0, men: 0, guns: [], away: [], holed: false, cut: [], stays: ["main"], masts: [], wheel: false, leaks: 0 } }, w);
    expect(said).toBe("Umpire: The Vigilante's mainstay ruled cut.");
  });

  // Ticket T30, the playtest's seed 1: "The strange sail is a boat, sir.", then "The boat is a boat, and shows no guns".
  it("a boat made out: her force is said without calling the boat a boat", () => {
    const w = createFirstCommand(1);
    expect(describeEvent({ t: 0, type: "MadeOut", significance: 1, data: { id: "x", detail: "force", by: "deck", name: "the boat", words: "a boat, and shows no guns" } }, w)).toBe("Officer of the watch: The boat shows no guns, sir.");
    expect(describeEvent({ t: 0, type: "MadeOut", significance: 1, data: { id: "x", detail: "force", by: "deck", name: "the brig", words: "a gun-brig of 14 guns" } }, w)).toBe("Officer of the watch: The brig is a gun-brig of 14 guns, sir.");
  });

  it("is asked for in the game in a captain's words", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s: Session = r.session;
    for (const line of ["damage report", "what's our damage?", "report the damage", "give me a damage report"]) {
      expect(execute(s, line).join("\n"), line).toContain("No damage to report, sir.");
    }
  });
});
