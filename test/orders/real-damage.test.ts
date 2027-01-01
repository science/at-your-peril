/**
 * Real damage (docs/design/real-damage.md, steps 1 and 2): with the world's damage "real", no umpire
 * speaks. Each ruling becomes findings, each told by the officer whose matter it is when he would know
 * it: what the quarterdeck sees at once, a gun out of sight by messenger, shot below the water and a
 * wounded mast at the carpenter's rounds. The harm itself acts at once, as with the umpires.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CARPENTER_S, casualtiesOf, findingsOf, gunInSight, KILLED_SHARE, lossesAnswer, MESSENGER_S, noteFindings, QUIET_S, roughWords, SEEN_S, SURGEON_STEP, surgeonWords } from "../../src/orders/damage.ts";
import { countWords } from "../../src/present/view.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { CABLE } from "../../src/core/units.ts";
import { rulingsOf, stepRulings, type Ruling } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "vigilante", kind: "through", men: 0, ...r });
/** Step the rulings alone `s` seconds (no shot): what is told to our ship. */
function tellOver(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) {
    w.t += 0.5;
    for (const e of stepRulings(w, []).ours) { const said = describeEvent(e, w); if (said) out.push(said); }
  }
  return out;
}

describe("real damage: what is known, and when", () => {
  it("the first command is fought with real damage; the sham fight keeps the umpires", async () => {
    expect(createFirstCommand(1).damage).toBe("real");
    const { createTrial } = await import("../../src/exercise/trials.ts");
    expect(createTrial("sham-fight", 1, { par: false }).damage ?? "umpires").toBe("umpires");
  });

  it("from the quarterdeck the captain sees every gun of a flush-decked sloop, and a frigate's upper-deck guns only in her open waist", () => {
    for (const g of ALBATROSS.armament!) expect(gunInSight(ALBATROSS, g.id)).toBe(true);
    const upper = APOLLO.armament!.filter((g) => g.deck === "upper");
    const seen = upper.filter((g) => gunInSight(APOLLO, g.id));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.length).toBeLessThan(upper.length);
    for (const g of APOLLO.armament!.filter((x) => x.deck !== "upper")) expect(gunInSight(APOLLO, g.id)).toBe(true);
  });

  it("each harm is a finding: who tells it, and when", () => {
    const hidden = APOLLO.armament!.find((g) => g.deck === "upper" && !gunInSight(APOLLO, g.id))!.id;
    const seen = APOLLO.armament!.find((g) => g.deck === "quarterdeck")!.id;
    const f = findingsOf(APOLLO, [
      ruling({ kind: "sail", sail: "fore-topsail", away: true }),
      ruling({ kind: "rigging", cut: "main" }),
      ruling({ kind: "rigging", stay: "fore" }),
      ruling({ kind: "through", wheel: true }),
      ruling({ kind: "through", guns: [seen, hidden], gun: seen }),
      ruling({ kind: "through", leak: true }),
      ruling({ kind: "mast", mast: "main", away: false }),
      ruling({ kind: "mast", mast: "fore", away: true }),
      ruling({ kind: "through", men: 3 }),
    ]);
    const of = (what: string) => f.filter((x) => x.what === what).map((x) => ({ by: x.by, after: x.after }));
    expect(of("sail")).toEqual([{ by: "master", after: SEEN_S }]);
    expect(of("braces")).toEqual([{ by: "boatswain", after: SEEN_S }]);
    expect(of("stay")).toEqual([{ by: "boatswain", after: SEEN_S }]);
    expect(of("wheel")).toEqual([{ by: "master", after: SEEN_S }]);
    expect(of("gun")).toEqual([{ by: "first-lieutenant", after: SEEN_S }, { by: "deck-lieutenant", after: MESSENGER_S }]);
    expect(of("leak")).toEqual([{ by: "carpenter", after: CARPENTER_S }]);
    expect(of("mast")).toEqual([{ by: "carpenter", after: CARPENTER_S }, { by: "master", after: SEEN_S }]);
    expect(of("men")).toEqual([{ by: "first-lieutenant", after: SEEN_S }]); // his rough word (step 3)
  });

  it("real: told by the officers, each when due, and nothing by an umpire; the harm acts at once", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    const gun = us.cls.armament![0]!.id;
    noteFindings(w, us, [ruling({ kind: "sail", sail: "fore-topsail", away: true }), ruling({ kind: "through", leak: true }), ruling({ kind: "rigging", cut: "fore" }),
      ruling({ kind: "through", guns: [gun], gun })]);
    const atOnce = tellOver(w, SEEN_S + 1);
    expect(atOnce).toEqual([
      "Master: The fore topsail's shot away, sir: the hands are letting fly its sheets.",
      "Boatswain: The fore braces are cut, sir: my mates are knotting them.",
      "First lieutenant: The number one gun of the larboard battery is dismounted, sir.",
    ]);
    const later = tellOver(w, CARPENTER_S);
    expect(later).toEqual(["Carpenter: A shot hole below the water, sir. I'm plugging it."]);
    expect(tellOver(w, 600)).toEqual([]);
    expect(atOnce.concat(later).some((s) => s.startsWith("Umpire"))).toBe(false);
  });

  it("real: an enemy beaten strikes, told without an umpire; our own ship is never ruled beaten", () => {
    const w = createFirstCommand(1);
    const brig = w.ships.find((v) => v.id === "vigilante")!;
    rulingsOf(brig).out = { "gun-crews": brig.cls.complement };
    // She strikes by her captain's decision, from what he has been told (strike.ts).
    rulingsOf(brig).told = [{ t: 0, items: [{ what: "men", by: "first-lieutenant", after: 0, men: brig.cls.complement }] }];
    const told = stepRulings(w, []);
    const e = told.ours.find((x) => x.type === "RuledBeaten")!;
    expect(describeEvent(e, w)).toMatch(/^First lieutenant: Vigilante has struck her colours, sir! Cease firing! /);
    rulingsOf(ours(w)).out = { "gun-crews": ours(w).cls.complement };
    stepRulings(w, []);
    expect(ours(w).rulings!.beaten).toBeUndefined();
  });

  it("with the umpires, as before: the umpire reports the broadside", () => {
    const w = createFirstCommand(1);
    w.damage = "umpires";
    const r = rulingsOf(ours(w));
    r.unsaid = [ruling({ kind: "sail", sail: "fore-topsail", away: true })];
    expect(tellOver(w, 11)).toEqual(["Umpire: Our fore topsail ruled shot away: the hands are letting fly its sheets."]);
  });
});

describe("real damage: the killed and the wounded (step 3)", () => {
  it("each man struck is killed or wounded by her own dice, about a quarter killed (Blane's 1 to 3; the fleet returns' 26 per cent)", () => {
    expect(KILLED_SHARE).toBeCloseTo(0.27);
    const w = createFirstCommand(1);
    for (let i = 0; i < 40; i++) noteFindings(w, ours(w), [ruling({ men: 5 })]);
    const c = casualtiesOf(ours(w));
    expect(c.killed + c.wounded).toBe(200);
    expect(c.killed).toBeGreaterThan(35);
    expect(c.killed).toBeLessThan(75);
  });

  it("the first lieutenant's rough word: a man or two is not told; several and a good many are", () => {
    expect(roughWords(2)).toBeNull();
    expect(roughWords(4)).toBe("Several men down at the guns, sir: the wounded are being carried below.");
    expect(roughWords(9)).toBe("A good many men down, sir! The guns are short-handed: I'm making up the crews from the others.");
    const w = createFirstCommand(1); ours(w).quarters = { since: w.t, readyAt: w.t };
    noteFindings(w, ours(w), [ruling({ men: 4 })]);
    expect(tellOver(w, SEEN_S + 1)).toEqual(["First lieutenant: Several men down at the guns, sir: the wounded are being carried below."]);
  });

  it("the surgeon's count when the action is over: no harm for QUIET_S; once, and again only after more", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ men: 2 })]);
    const said = tellOver(w, QUIET_S + 1);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^Surgeon: (?:\w+ killed, sir, and \w+ wounded|No man killed, sir, and \w+ wounded|\w+ killed, sir, and none wounded)\. The wounded are in the cockpit, and I am doing what I can for them\.$/);
    expect(tellOver(w, QUIET_S)).toEqual([]);
  });

  it("asked how many men we have lost: in action, the first lieutenant's rough word; after it, the surgeon's count", () => {
    const w = createFirstCommand(1);
    expect(lossesAnswer(w)).toEqual(["First lieutenant: We've lost no men, sir."]);
    noteFindings(w, ours(w), [ruling({ men: 5 })]);
    expect(lossesAnswer(w)).toEqual(["First lieutenant: I can't give you a count in the thick of it, sir: several men down, by what I've seen. The surgeon will know when it's over."]);
    w.t += QUIET_S;
    const c = casualtiesOf(ours(w));
    expect(lossesAnswer(w)[0]).toContain(`Surgeon: `);
    expect(lossesAnswer(w)[0]).toContain(c.wounded === 0 ? "none wounded" : "wounded");
  });

  // Ticket T30, the playtest: "I can't give you a count in the thick of it" after the surgeon had given one; the
  // surgeon counting with the Vigilante two cables off; a line said twice; "Three killed, sir, and 13 wounded".
  it("in action again after the surgeon's count, the first lieutenant gives that count, and says if more are down since", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ men: 5 })]);
    tellOver(w, QUIET_S + 1);
    const c = { ...casualtiesOf(ours(w)) };
    noteFindings(w, ours(w), [ruling({ men: 0 })]);
    expect(lossesAnswer(w)).toEqual([`First lieutenant: By the surgeon's count, ${countWords(c.killed)} killed and ${countWords(c.wounded)} wounded, sir.`]);
    noteFindings(w, ours(w), [ruling({ men: 3 })]);
    expect(lossesAnswer(w)).toEqual([`First lieutenant: By the surgeon's count, ${countWords(c.killed)} killed and ${countWords(c.wounded)} wounded, sir, and more are down since.`]);
  });

  it("the surgeon does not count while an enemy lies within her guns' reach of us, however long the lull", () => {
    const w = createFirstCommand(1);
    const vig = w.ships.find((v) => v.id === "vigilante")!, at = bodyToWorld(ours(w).ship, 0, 2 * CABLE);
    Object.assign(vig.ship, { x: at.x, y: at.y });
    noteFindings(w, ours(w), [ruling({ men: 2 })]);
    expect(tellOver(w, QUIET_S + 1).filter((x) => x.startsWith("Surgeon"))).toEqual([]);
    expect(lossesAnswer(w)[0]).toMatch(/^First lieutenant: I can't give you a count/);
  });

  it("men down in two broadsides told together are said once, by the whole", () => {
    const w = createFirstCommand(1); ours(w).quarters = { since: w.t, readyAt: w.t };
    noteFindings(w, ours(w), [ruling({ men: 4 })]);
    w.t += 3; // a second broadside within the gathering of the first lieutenant's report
    noteFindings(w, ours(w), [ruling({ men: 5 })]);
    expect(tellOver(w, SEEN_S + 1)).toEqual(["First lieutenant: A good many men down, sir! The guns are short-handed: I'm making up the crews from the others."]);
  });

  it("the surgeon's figures are words throughout: three killed and thirteen wounded", () => {
    expect(surgeonWords(3, 13)).toBe("Three killed, sir, and thirteen wounded. The wounded are in the cockpit, and I am doing what I can for them.");
    expect(surgeonWords(21, 0)).toMatch(/^Twenty-one killed, sir, and none wounded\./);
  });

  it("the letter to the admiral gives the sloop's loss", async () => {
    const { firstCommandReport } = await import("../../src/exercise/first-command.ts");
    const w = createFirstCommand(1);
    w.convoy!.ended = "fog";
    expect(firstCommandReport(w).join(" ")).toContain("I am happy to say the sloop sustained no loss in men.");
    const r = casualtiesOf(ours(w));
    r.killed = 2; r.wounded = 5;
    expect(firstCommandReport(w).join(" ")).toContain("Our loss is two killed and five wounded.");
  });
});

describe("asking the losses at the REPL (step 3)", () => {
  it("'how many men have we lost?' is read by the lexicon and answered by the first lieutenant", async () => {
    const { createSession, execute } = await import("../../src/cli/session.ts");
    const s = createSession(createFirstCommand(1));
    expect(execute(s, "how many men have we lost?")).toEqual(["Mr Robert Ashby, first lieutenant: We've lost no men, sir."]);
  });
});

describe("status: what has been reported (step 2)", () => {
  it("lists what the officers have told, never what they have not, with how long since the last report", async () => {
    const { damageStatus } = await import("../../src/present/text.ts");
    const w = createFirstCommand(1);
    expect(damageStatus(w)).toBeNull();
    const gun = ours(w).cls.armament![0]!.id;
    noteFindings(w, ours(w), [ruling({ kind: "sail", sail: "fore-topsail", away: true }), ruling({ kind: "through", guns: [gun], gun }), ruling({ kind: "through", leak: true, hole: { z: -0.6, side: "starboard", d: 0.13 } }), ruling({ men: 4 })]);
    tellOver(w, SEEN_S + 1);
    expect(damageStatus(w)).toBe("Damage reported: one gun dismounted, one sail shot away, men down (not yet counted); the last report a few seconds ago.");
    tellOver(w, QUIET_S + 120);
    expect(damageStatus(w)).toMatch(/^Damage reported: one gun dismounted, one sail shot away, one shot hole below the water(?: \(plugged\))?; \w+ killed and \w+ wounded \(the surgeon\); the last report \d+ min ago\.$/);
  });

  // Ticket T30, the playtest's seed 5: the status gave one shot hole where the carpenter had found three.
  it("the status counts the shot holes the carpenter has found, and how many are plugged", async () => {
    const { damageStatus } = await import("../../src/present/text.ts");
    const w = createFirstCommand(1), r = rulingsOf(ours(w));
    w.t = 3600;
    r.told = [{ t: w.t - 60, items: [{ what: "leak", by: "carpenter", after: 0 }] }];
    r.holes = [
      { z: -0.4, side: "larboard", d: 0.13, at: w.t - 900, plugged: w.t - 600 },
      { z: -0.6, side: "larboard", d: 0.13, at: w.t - 900, unreachable: true },
      { z: -0.5, side: "larboard", d: 0.13, at: w.t - 900 },
    ];
    expect(damageStatus(w)).toMatch(/^Damage reported: three shot holes below the water \(one plugged\); /);
  });
});


describe("the surgeon's skill (K6b, the-ships-company-plan.md; T140)", () => {
  const killed = (skill?: number, ship = 0): number => {
    const w = createFirstCommand(1);
    if (skill !== undefined) w.skills = { surgeon: skill };
    const v = w.ships[ship]!;
    for (let i = 0; i < 100; i++) noteFindings(w, v, [ruling({ men: 5 })]);
    return casualtiesOf(v).killed;
  };

  it("a good surgeon saves some of the wounded, a poor one loses them, by the same dice: SURGEON_STEP a step", () => {
    expect(SURGEON_STEP).toBeCloseTo(0.05);
    const par = killed(), good = killed(1), poor = killed(-1);
    expect(killed(0)).toBe(par);
    expect(good).toBeLessThan(par);
    expect(poor).toBeGreaterThan(par);
    expect((poor - good) / 500).toBeGreaterThan(0.06);
    expect((poor - good) / 500).toBeLessThan(0.14);
  });

  it("only ours: the French ship's surgeon is as she was", () => {
    const w = createFirstCommand(1);
    const foe = w.ships.findIndex((v) => v.id === "vigilante");
    expect(killed(1, foe)).toBe(killed(undefined, foe));
  });
});
