/**
 * Repairs in hand are told (ticket T61, the user's UAT of 2026-12-14): the damage report tells each matter as it
 * stands (a mast being fished, who is at it and how long until it is done; a fished mast, fished), the first
 * lieutenant answers a question about the work in hand (every party, its men, where they came from and the time
 * left, the job asked about first), "fish the mainmast" while they are at it says how long, and `status` lists
 * the parties at work.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { FISH_S, FOTHER_S, orderRepair, repairWords } from "../../src/orders/repairs.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { manPumps } from "../../src/orders/water.ts";
import { jobsInHand, workAnswer, workStatus } from "../../src/orders/work.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { damageReport } from "../../src/present/text.ts";

function run(w: World, s: number): void {
  for (let i = 0; i < s * 2; i++) stepWorld(w);
}
const quiet = () => { const w = createFirstCommand(1); w.officers.enabled = false; return w; };

/** The sloop at quarters in real damage, her mainmast wounded (three shots, told by the carpenter), and twelve men sent to fish it. */
function fishing(): World {
  const w = quiet(), v = ours(w), r = rulingsOf(v);
  w.damage = "real";
  r.real = true;
  beatToQuarters(w);
  v.ship.wounded = { "main-lower": 0.4 };
  r.told = [{ t: w.t, items: [{ what: "mast", by: "carpenter", after: 0, mast: "main", shots: 3 }] }];
  expect(orderRepair(w, v, { what: "mast", section: "main-lower" })).toMatchObject({ ok: true, men: 12, spare: 12 });
  return w;
}
const carpenter = (w: World) => damageReport(w).find((l) => l.startsWith("Carpenter: ")) ?? "";

describe("the damage report tells each repair as it stands", () => {
  it("a mast being fished: the carpenter's crew at it, with the men, and the time left; not 'she wants fishing'", () => {
    const w = fishing();
    run(w, 1200);
    const said = carpenter(w);
    expect(said).toContain("The mainmast is wounded, three shots in it: my crew are fishing it with twelve men, about twenty minutes more");
    expect(said).not.toContain("wants fishing");
  });

  it("a fished mast: fished, and what she'll bear", () => {
    const w = fishing();
    run(w, FISH_S.lower + 2);
    const said = carpenter(w);
    expect(said).toContain("The mainmast is fished: she'll carry her full sail again in a breeze, though she's weaker than she was");
    expect(said).not.toContain("wants fishing");
  });

  it("a wounded mast nobody is at still wants fishing", () => {
    const w = quiet(), v = ours(w), r = rulingsOf(v);
    w.damage = "real"; r.real = true;
    v.ship.wounded = { "main-lower": 0.4 };
    r.told = [{ t: w.t, items: [{ what: "mast", by: "carpenter", after: 0, mast: "main", shots: 3 }] }];
    expect(carpenter(w)).toContain("The mainmast is wounded, three shots in it: she wants fishing");
  });

  it("the leak being fothered, then fothered", () => {
    const w = quiet(), v = ours(w), r = rulingsOf(v);
    w.damage = "real"; r.real = true;
    beatToQuarters(w);
    r.holes = [{ z: -0.8, side: "larboard", d: 0.16, at: w.t - 600, unreachable: true }];
    r.told = [{ t: w.t, items: [{ what: "leak", by: "carpenter", after: 0, unreachable: true }] }];
    orderRepair(w, v, { what: "leak" });
    run(w, 600);
    expect(carpenter(w)).toMatch(/one I can't come at, with a sail being fothered over it, about ten minutes more/);
    run(w, FOTHER_S);
    expect(carpenter(w)).toMatch(/one fothered/);
    expect(carpenter(w)).not.toMatch(/can't come at/);
  });

  it("hands lent the boatswain are told with his mates", () => {
    const w = quiet(), v = ours(w), r = rulingsOf(v);
    w.damage = "real"; r.real = true;
    r.cut = [{ group: "main", done: 0 }, { group: "fore", done: 0 }];
    r.told = [{ t: w.t, items: [{ what: "braces", by: "boatswain", after: 0, group: "main" }, { what: "braces", by: "boatswain", after: 0, group: "fore" }] }];
    orderRepair(w, v, { what: "rigging" });
    run(w, 1);
    const said = damageReport(w).find((l) => l.startsWith("Boatswain: ")) ?? "";
    expect(said).toMatch(/my mates and six hands are knotting them, done in/);
  });
});

describe("the work in hand, as the first lieutenant tells it", () => {
  it("every party at work: its men, where they came from, and the time left", () => {
    const w = fishing(), v = ours(w);
    manPumps(w, v, 8, "trimmers");
    run(w, 1200);
    expect(jobsInHand(w, v).map((j) => j.id)).toEqual(["fish:main-lower", "pumps"]);
    expect(workAnswer(w, v)).toBe(
      "Twelve men are fishing the mainmast with the carpenter's crew, of the hands to spare: about twenty minutes more, sir. Eight men are at the pumps, from the sail trimmers.");
  });

  it("a question about one job answers that job first", () => {
    const w = fishing(), v = ours(w);
    manPumps(w, v, 8, "trimmers");
    expect(workAnswer(w, v, { what: "pumps" })).toMatch(/^Eight men are at the pumps, from the sail trimmers, sir\. Twelve men are fishing the mainmast/);
  });

  it("a job asked about that nobody is at: why not, and what it would take", () => {
    const w = quiet(), v = ours(w);
    v.ship.wounded = { "main-lower": 0.4 };
    expect(workAnswer(w, v, { what: "mast", section: "main-lower" })).toBe("Nobody is fishing the mainmast, sir: it wants fishing, and twelve men would do it in forty minutes.");
    expect(workAnswer(w, v, { what: "mast", section: "fore-lower" })).toBe("The foremast is sound, sir: there's nothing to fish.");
  });

  it("once fished, it is said so", () => {
    const w = fishing(), v = ours(w);
    run(w, FISH_S.lower + 2);
    expect(workAnswer(w, v, { what: "mast", section: "main-lower" })).toBe("The mainmast is fished, sir.");
  });

  it("nothing in hand", () => {
    const w = quiet();
    expect(workAnswer(w, ours(w))).toBe("There's no work in hand, sir: every man is at his station.");
  });

  it("the boatswain's mates at the rigging with nobody lent them are work in hand too", () => {
    const w = quiet(), v = ours(w), r = rulingsOf(v);
    r.cut = [{ group: "main", done: 0 }];
    run(w, 1);
    expect(workAnswer(w, v)).toMatch(/^The boatswain's mates are knotting the rigging: about (?:\w+|\w+-\w+) minutes? more, sir\.$/);
  });
});

describe("'fish the mainmast' while they are at it", () => {
  it("says how long they have still to go", () => {
    const w = fishing(), v = ours(w);
    run(w, 1800);
    const o = { what: "mast" as const, section: "main-lower" };
    expect(repairWords(orderRepair(w, v, o), o)).toBe("They're at it already, sir: about ten minutes more.");
  });
});

describe("status", () => {
  it("lists the parties at work with their time left", () => {
    const w = fishing(), v = ours(w);
    manPumps(w, v, 8, "trimmers");
    run(w, 1200);
    expect(workStatus(w, v)).toBe("Work: twelve men fishing the mainmast, twenty minutes more; eight men at the pumps.");
    expect(workStatus(quiet(), ours(quiet()))).toBeNull();
  });
});
