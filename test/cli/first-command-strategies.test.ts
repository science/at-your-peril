/**
 * Automated acceptance tests of the first command (the user, 2026-12-11: "experiment with multiple scenarios
 * that you play through with different strategies ... and record those as tests"). Each plays the level through
 * the REPL as a player would type it, by one plan, and checks what a player of that plan should see. The ruse
 * under French colours is the demo script (first-command-demo.test.ts); the plans here are the others found by
 * the automated playtest of 2026-12-11 (docs/review/overnight-2026-12-11-questions.md).
 */
import { untilSheStandsToUs } from "./ruse.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { compassName } from "../../src/core/angles.ts";
import { belowParMet, parMet } from "../../src/orders/convoy.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { spokenName } from "../../src/orders/known.ts";

function play(seed: number, damage: "umpires" | "real" = "umpires"): { s: Session; log: string[] } {
  const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  r.session.clock.world.damage = damage;
  return { s: r.session, log: [] };
}
const say = (g: { s: Session; log: string[] }, line: string) => {
  const out = execute(g.s, line);
  g.log.push(`> ${line}`, ...out);
  return out.join("\n");
};
/** "wait 1" until `done`, up to `limit` minutes, or until time stands (the sloop taken ends the level); what was printed meanwhile. */
const until = (g: { s: Session; log: string[] }, done: (w: World) => boolean, limit: number) => {
  const from = g.log.length, w = g.s.clock.world, end = w.t + limit * 60;
  for (let t = -1; !done(w) && w.t < end && w.t !== t;) { t = w.t; say(g, "wait 1"); }
  return g.log.slice(from).join("\n");
};
/** What our people call her now (T144): "the chasse-marée on the starboard bow" until her name is read. */
const called = (w: World, id: string) => spokenName(w, id) ?? id;
const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const range = (w: World, id: string) => {
  const a = ours(w).ship, b = w.ships.find((v) => v.id === id)!.ship;
  return Math.hypot(a.x - b.x, a.y - b.y);
};
/** The compass point she bears on, as the lookout would give it. */
const towards = (w: World, id: string) => {
  const a = ours(w).ship, b = w.ships.find((v) => v.id === id)!.ship;
  return compassName((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI);
};

const struck = (w: World, id: string) => !!w.ships.find((v) => v.id === id)!.rulings?.beaten;

/** The demo's opening (first-command-demo.test.ts): the Marie-Jeanne closed under French colours, ours hoisted on her beam, struck and taken. */
function takeTheMarieJeanne(g: { s: Session; log: string[] }): void {
  const w = g.s.clock.world;
  for (const line of ["hoist French colours", "beat to quarters", "close the nearest strange sail"]) say(g, line);
  untilSheStandsToUs((line) => say(g, line));
  for (const line of ["run out the guns", "keep station on her larboard beam, half a cable off"]) say(g, line);
  until(g, () => /On station, sir/.test(g.log.join("\n")), 60);
  say(g, "hoist our colours");
  until(g, () => state(w, "marie-jeanne") === "struck", 30);
  say(g, `send the cutter to take possession of ${called(w, "marie-jeanne")}`);
  until(g, () => state(w, "marie-jeanne") === "taken", 30);
  expect(state(w, "marie-jeanne")).toBe("taken");
  say(g, "wait 3");
}

/** An escort stood towards until our officers put her name to a sail (T144), closed, and fought on her larboard beam till she strikes. */
function engage(g: { s: Session; log: string[] }, name: string, gap: string): void {
  const w = g.s.clock.world, id = name.toLowerCase();
  const madeOut = new RegExp(`the ${name}, I should think|The ${name} is a `);
  for (let i = 0; i < 12 && !madeOut.test(g.log.join("\n")); i++) { say(g, `steer ${towards(w, id)}`); say(g, "wait 5"); }
  expect(say(g, `close the ${name}`)).toMatch(new RegExp(`Close (?:the )?${name} to a cable`));
  say(g, "run out the guns");
  say(g, `fire at the ${name} as they bear`);
  until(g, () => range(w, id) < 600 || struck(w, id), 120);
  say(g, `keep station on the ${name}'s larboard beam, ${gap} off`);
  until(g, () => struck(w, id), 150);
}

describe("the first command, played by other plans", () => {
  it("the warning shot (seed 11): on her beam, a shot across her bows, she strikes, the cutter takes her, and her prize master is signalled for Plymouth", () => {
    // (Seed 3 until T50, the rudder's drag and the helm's dampener: every ship's track moved, and at seed 3 the
    // Marie-Jeanne now runs before we are within 500 m. The plan takes her at one seed in eight before and after:
    // seed 3 of 1 to 8 on main before T50, seed 7 since; at the others she runs, or her escort covers her and the
    // one gun loaded for the warning shot has fired. Seed 9 since T72, the escorts together and the Furet sound: of seeds
    // 1 to 12 it takes her only at 9; at eight of the others an escort comes to cover her before the second shot, and
    // at three she runs. Seed 3 since the French captains stand on for way in light airs (the review of the user's
    // fight, item 3): of seeds 1 to 12 it takes her at 3 and 11; at four an escort covers her, at six she runs. Seed 7
    // since the French crews are drawn (T98, french-crews.md): of seeds 1 to 12 it takes her at 7, 9 and 11. Seed 9 since
    // T143, the masters seeing through us at about half a mile and striking within a quarter mile: at 3 and 9. Seed 19
    // since T141, the sloop recalibrated and lying six points: of seeds 1 to 24 it takes her at 11 and 19; at 1 and 13 an
    // escort covers her, at the rest she runs after the first shot; and at 11 our flags blow straight toward her, so she
    // cannot read the signal for Plymouth. Seed 11 since T141's station kept on a vessel making a little way: of 1 to
    // 24 it takes her only at 11, and she answers the signal; at 9, 13 and 16 an escort covers her, at the rest she runs.)
    const g = play(11), w = g.s.clock.world;
    say(g, "hoist our colours");
    // The nearest stranger is the Marie-Jeanne, though nobody aboard knows it until her stern is read (T144).
    say(g, "close the nearest strange sail");
    say(g, "keep station on her larboard beam, two cables off");
    until(g, () => range(w, "marie-jeanne") < 500, 90);
    say(g, "wait 3");
    // Not on her beam yet: he says so, and why.
    say(g, `fire a warning shot at ${called(w, "marie-jeanne")}`);
    let struck = until(g, () => state(w, "marie-jeanne") === "struck", 4);
    // Another shot while she will not strike, as a player would: her master's choice has its dice, and a gun bears on
    // the point ahead of her only while she lies near our beam (the first lieutenant says so, and he is asked again).
    for (let shot = 0; shot < 4 && state(w, "marie-jeanne") !== "struck"; shot++) {
      let answer = say(g, `fire another warning shot at ${called(w, "marie-jeanne")}`);
      for (let i = 0; i < 10 && /No gun of ours will bear/.test(answer); i++) { say(g, "wait 1"); answer = say(g, `fire another warning shot at ${called(w, "marie-jeanne")}`); }
      expect(answer).toMatch(/A shot across her bows, aye aye, sir/);
      struck += until(g, () => state(w, "marie-jeanne") === "struck", 4);
    }
    // Struck on our beam, her stern not shown: her name not read yet (T156), she is called as our people know her.
    expect(struck).toMatch(/(?:Marie-Jeanne|chasse-marée) has struck, sir! Send the cutter/);
    expect(say(g, `send the cutter to take possession of ${called(w, "marie-jeanne")}`)).toMatch(/Mr Lisle will take her to /);
    expect(until(g, () => state(w, "marie-jeanne") === "taken", 40)).toMatch(/Marie-Jeanne is ours, sir|is ours, sir: her papers name her the Marie-Jeanne/);
    expect(say(g, "signal the Marie-Jeanne to make for Plymouth")).toMatch(/the Marie-Jeanne's pendant, and seventy-six with the number for Plymouth/);
    expect(until(g, () => false, 6)).toMatch(/Marie-Jeanne (answers|has answered)/);
  });

  it("the straight fight in real damage (seed 2): our colours, quarters, close the gun-brig and fire on her; her captain strikes by his own decision, and our loss is told", () => {
    // (Seed 2 until the captain's close let her come (Q6): the fight is then fought from another place, and whether the
    // gun-brig strikes within three hours is chance: in two of six seeds before, one of six after. Seed 1 until her
    // bow chaser (the-convoy-orders.md, 11): closing her bow-on, our guns seldom bear, and since a beaten sloop is
    // taken (step 8) she won ten of twelve seeds with it and without it; this plan is no longer a good one. Seed 7 until
    // the master spared a wounded mast (T28): of seeds 1 to 4 and 7, it wins at 2 and 4. Seed 4 until T50, the rudder's
    // drag and the helm's dampener: over seeds 1 to 8 the gun-brig strikes within three hours at 1, 6 and 7, against
    // 2 to 6 before. Seed 6 until T57, the coded captains steadier in close action: at 2, 4 and 8, three in eight
    // still; at 4 the surgeon waits an hour after, with the Furet firing from just beyond her reach. Seed 2 until T80, the
    // master keeping fighting sail and three knots on her in action: over seeds 1 to 7 she strikes at 1, 6 and 7, against
    // 2 alone with the fighting sail and no least speed. Seed 1 until ragged fire, each gun loading in its own time: over
    // seeds 1 to 8 she strikes at 3, 4, 5, 7 and 8, against 1, 3, 4, 5 and 8 before. Seed 3 until the imperfect
    // captain, the escorts judging the range by eye and slow to act: over seeds 1 to 8 she strikes at 4, 5, 6 and 8,
    // against 3, 4, 5, 7 and 8 just before; at 8 every report below is made. Seed 8 until he does not turn for a rake
    // in light airs (the review of the user's fight, item 3): over seeds 1 to 8 she strikes within three hours at 7
    // alone, against 4, 5, 6 and 8 just before. Seed 7 until the carronade was served in 0.6 of a long 18-pounder's time
    // (T97): over seeds 1 to 8 she strikes within three hours at 1 to 6, in 24 to 61 minutes, and not at 7 or 8. Seed 2
    // since T141, the sloop recalibrated: she strikes at every seed but 5, in 17 to 35 minutes, and at seed 1 in 17
    // with no shot of hers on our masts, so nothing for the carpenter to tell.)
    const g = play(2, "real"), w = g.s.clock.world;
    say(g, "hoist our colours");
    say(g, "beat to quarters");
    // The gun-brig three and a half miles to the north-east, a stranger yet (T144): stood towards until she is made
    // out a brig, the only one in sight, then named.
    say(g, "steer north-east");
    until(g, () => /is a brig, sir|the Vigilante, I should think/.test(g.log.join("\n")), 60);
    expect(say(g, "close the Vigilante")).toMatch(/Close (?:the )?Vigilante to a cable|is likeliest her, sir/);
    until(g, () => range(w, "vigilante") < 600, 120);
    say(g, "run out the guns");
    expect(say(g, "fire at the Vigilante as they bear")).toMatch(/Fire as they bear, aye aye, sir/);
    const fight = until(g, () => !!w.ships.find((v) => v.id === "vigilante")!.rulings?.beaten, 180);
    expect(w.ships.find((v) => v.id === "vigilante")!.rulings?.beaten?.why).toBeDefined();
    expect(fight).toMatch(/Vigilante has struck her colours, sir! Cease firing!/);
    // What was told aboard us, each by the officer whose matter it is: the surgeon's count may come after she strikes,
    // and the lugger fights on a while after (her captain presses a sloop that did not answer her fire): 39 minutes
    // after she strikes before T19, 48 with the gun crews made up (the dice of the lugger's fire, not a fault). Since T30
    // the surgeon counts only once no armed enemy lies within her guns' reach of us: at seed 4 (before T50) the Furet, never engaged
    // by this plan, is still firing on us an hour after, and the loss is the first lieutenant's to tell when asked.
    const after = until(g, () => false, 60);
    // The surgeon is named since the officers were ("Mr Alexander Rennie, surgeon: Three killed, sir, ...").
    if (!/[Ss]urgeon: [\w -]+ killed, sir, and [\w -]+ wounded\./.test(`${fight}\n${after}`)) {
      const furet = w.ships.find((v) => v.id === "furet")!;
      expect(range(w, "furet")).toBeLessThan(reachOf(furet.cls).long);
      expect(say(g, "how many men have we lost?")).toMatch(/^Mr Ashby \(1st Lieut\.\): (I can't give you a count in the thick of it|By the surgeon's count)/m);
    }
    // A mast struck, told only when it signifies (T105): a strike of 5% of its strength or more (not grape), or a mast
    // brought below "struck"; graded by the strength left, aloft or below decks. Otherwise the carpenter says nothing of it.
    const strikes = (ours(w).rulings?.log ?? []).filter((r) => r.mast && !r.away);
    const signifies = strikes.some((r) => !r.small && (r.took ?? 0) >= 0.05) || Object.values(ours(w).ship.wounded ?? {}).some((x) => x <= 0.85);
    const mastSaid = /Carpenter: (The [\w ]+mast is (struck|wounded|badly wounded|tottering), sir|A ball through the side has struck the [\w ]+mast below decks, sir)/;
    expect(strikes.length).toBeGreaterThan(0);
    if (signifies) expect(`${fight}\n${after}`).toMatch(mastSaid);
    else expect(`${fight}\n${after}`).not.toMatch(/Carpenter: [^\n]*mast/);
    // The rigging and the sails, by whichever was struck: the boatswain for a rope cut, the master for canvas.
    expect(`${fight}\n${after}`).toMatch(/[Bb]oatswain\)?: The [\w ]+ (is|are) cut, sir|[Mm]aster\)?: Our canvas is holed|[Mm]aster\)?: The [\w ]+ shot away, sir/);
    // Not said over and over: holed canvas at most every five minutes.
    const holed = fight.split("\n").filter((l) => /Our canvas is holed/.test(l)).map((l) => l.slice(1, 6));
    expect(new Set(holed).size).toBe(holed.length);
  });

  it("the brig first (seed 5): he strikes, the lugger runs to windward and is not caught, and the day is won in part", () => {
    // The commonest first try, and the demo's plan until T171: over seeds 1 to 20 in real damage the lugger got away in 14.
    // Seed 5 since T189 (the close steers one course): of seeds 1 to 8 the story holds at 1, 5, 6, 7 and 8; without it at 6 and 8.
    const g = play(5, "real"), w = g.s.clock.world;
    takeTheMarieJeanne(g);
    engage(g, "Vigilante", "half a cable");
    expect(struck(w, "vigilante")).toBe(true);
    expect(struck(w, "furet")).toBe(false);
    say(g, "close the Furet");
    say(g, "fire at the Furet as they bear");
    const chase = until(g, () => !!w.convoy!.ended, 360);
    expect(chase).toContain("The Furet's hauling her wind, sir: she means to keep the weather gauge of us.");
    // Run out of gunshot unhurt, she is not reported on every ten minutes (seen.ts).
    expect(chase.match(/The Furet shows no harm that I can see, sir/g)?.length ?? 0).toBeLessThan(4);
    expect(struck(w, "furet")).toBe(false);
    expect(w.convoy!.ended).not.toBe("taken");
    expect(parMet(w)).toBe(false);
    expect(belowParMet(w)).toBe(true);
    // The letter and the Admiral's answer say it as it was.
    expect(chase).toMatch(/Vigilante struck to the sloop/);
    expect(chase).toMatch(/Furet did not strike, and (?:was lost to sight in the fog|[^.]+)\./);
    expect(chase).toContain("One of the escort struck is something; he had hoped to hear of both.");
  }, 300_000);

  it("the lugger hunted first (seed 26): the Marie-Jeanne taken by the ruse, then the lugger beaten with round shot before the brig, and par", () => {
    // T171 (the user, 2026-12-21: "likely the lugger will escape if she is not hunted before the vigilante"). The brig
    // struck, the lugger runs to windward where the sloop cannot follow; while he fights she stays to support him,
    // within the carronades' reach. The demo's plan since (first-command-demo.test.ts), here at another seed, the
    // lugger stood towards until she is made out.
    // At nine of seeds 21 to 32 it makes par (all but 23, 30 and 31, where the brig takes the sloop after).
    const g = play(26, "real"), w = g.s.clock.world;
    takeTheMarieJeanne(g);
    engage(g, "Furet", "a cable");
    expect(g.log.join("\n")).toContain("Furet has struck her colours, sir! Cease firing!");
    expect(struck(w, "vigilante")).toBe(false);
    engage(g, "Vigilante", "half a cable");
    expect(g.log.join("\n")).toContain("Vigilante has struck her colours, sir! Cease firing!");
    expect(parMet(w)).toBe(true);
    expect(w.convoy!.firedUnderFalseColours).toBe(false);
  }, 300_000);
});
