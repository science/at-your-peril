/**
 * Automated acceptance tests of the first command (the user, 2026-12-11: "experiment with multiple scenarios
 * that you play through with different strategies ... and record those as tests"). Each plays the level through
 * the REPL as a player would type it, by one plan, and checks what a player of that plan should see. The ruse
 * under French colours is the demo script (first-command-demo.test.ts); the plans here are the others found by
 * the automated playtest of 2026-12-11 (docs/review/overnight-2026-12-11-questions.md).
 */
import { engage, takeTheMarieJeanne } from "./ruse.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { compassName } from "../../src/core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { belowParMet, parMet } from "../../src/orders/convoy.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { spokenName } from "../../src/orders/known.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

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

/** The seed the brig-first plan is first tried at: the first of those from 5 whose game runs as the plan is known by (2026-12-28; 5 and 6 are played whole and passed over). */
const FIRST = 7;
/** Said when the lugger runs to windward. */
const HAULS = "The Furet's hauling her wind, sir: she means to keep the weather gauge of us.";

describe("the first command, played by other plans", () => {
  it("the warning shot: on her beam, a shot across her bows, she strikes, the cutter takes her, and her prize master is signalled for Plymouth", () => {
    // She is laid two cables off our starboard beam, going our way, her escorts too far off to cover her. (Until T222 the
    // sloop closed her from the start of the day, and the seed was chosen anew, eight times, whenever a ship's track moved:
    // the plan caught her on our beam at one seed in ten or twenty, and at the rest she ran or an escort covered her. It is the shot and
    // what follows it that are looked at here; coming up with her is station.test.ts's.)
    const g = play(3), w = g.s.clock.world, me = ours(w).ship;
    for (const v of w.ships.slice(1)) if (v.id !== "marie-jeanne") v.ship.x += 20 * NAUTICAL_MILE;
    const mj = w.ships.find((v) => v.id === "marie-jeanne")!, abeam = bodyToWorld(me, 0, 2 * CABLE);
    Object.assign(mj.ship, { x: abeam.x, y: abeam.y, heading: me.heading, u: me.u });
    for (const v of w.ships) delete v.known;
    say(g, "hoist our colours");
    say(g, "wait 1");
    say(g, `fire a warning shot at ${called(w, "marie-jeanne")}`);
    let struck = until(g, () => state(w, "marie-jeanne") === "struck", 4);
    // Another shot while she will not strike, as a player would: her master's choice has its dice, and a gun bears on
    // the point ahead of her only while she lies near our beam (the first lieutenant says so, and he is asked again).
    // (The long six has fired: the hands to quarters, and any loaded gun on her side will serve.)
    if (state(w, "marie-jeanne") !== "struck") say(g, "beat to quarters");
    for (let shot = 0; shot < 4 && state(w, "marie-jeanne") !== "struck"; shot++) {
      let answer = say(g, `fire another warning shot at ${called(w, "marie-jeanne")}`);
      for (let i = 0; i < 10 && /No gun (?:of ours (?:will bear|bears)|that bears is loaded)/.test(answer); i++) { say(g, "wait 1"); answer = say(g, `fire another warning shot at ${called(w, "marie-jeanne")}`); }
      expect(answer).toMatch(/A shot across her bows, aye aye, sir/);
      struck += until(g, () => state(w, "marie-jeanne") === "struck", 4);
    }
    // Struck on our beam, her stern not shown: her name not read yet (T156), she is called as our people know her.
    expect(struck).toMatch(/(?:Marie-Jeanne|chasse-marée) has struck, sir! Send the cutter/);
    expect(say(g, `send the cutter to take possession of ${called(w, "marie-jeanne")}`)).toMatch(/Mr Lisle will take her to /);
    say(g, "heave to"); // the boat is lowered when the way is off the ship
    expect(until(g, () => state(w, "marie-jeanne") === "taken", 40)).toMatch(/Marie-Jeanne is ours, sir|is ours, sir: her papers name her the Marie-Jeanne/);
    expect(say(g, "signal the Marie-Jeanne to make for Plymouth")).toMatch(/the Marie-Jeanne's pendant, and seventy-six with the number for Plymouth/);
    expect(until(g, () => false, 6)).toMatch(/Marie-Jeanne (answers|has answered)/);
  });

  it("the straight fight in real damage (seed 5): our colours, quarters, close the gun-brig and fire on her; her captain strikes by his own decision, and our loss is told", () => {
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
    // with no shot of hers on our masts, so nothing for the carpenter to tell. Seed 5 since shot that skips keeps its
    // way and the brigs' sides are thinner (2027-01-01): over seeds 1 to 8 she strikes at every seed but 1, in 11 to 35
    // minutes. At 1 and 2 the sloop is carried by boarders, at 2 by the lugger's six minutes after the brig has struck: this
    // captain gives no orders once he has opened fire, and lets Mr Ashby ask in vain whether to call away the boarders.
    // At 3 the brig strikes in 13 minutes and no shot of hers has touched a mast.)
    const g = play(5, "real"), w = g.s.clock.world;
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
    // (Asked of the whole game: she may be struck while we are still closing, T222.)
    if (signifies) expect(g.log.join("\n")).toMatch(mastSaid);
    else expect(g.log.join("\n")).not.toMatch(/Carpenter: [^\n]*mast/);
    // The rigging and the sails, by whichever was struck: the boatswain for a rope cut, the master for canvas.
    expect(`${fight}\n${after}`).toMatch(/[Bb]oatswain\)?: The [\w ]+ (is|are) cut, sir|[Mm]aster\)?: Our canvas is holed|[Mm]aster\)?: The [\w ]+ shot away, sir/);
    // Not said over and over: holed canvas at most every five minutes.
    const holed = fight.split("\n").filter((l) => /Our canvas is holed/.test(l)).map((l) => l.slice(1, 6));
    expect(new Set(holed).size).toBe(holed.length);
  });

  it("the brig first: he strikes, the lugger runs to windward and is not caught, and the day is won in part", async () => {
    // The commonest first try, and the demo's plan until T171: over seeds 1 to 20 in real damage the lugger got away in 14.
    // About half the games run so (at the others the brig beats us, or the lugger is beaten too): played on, a seed at a
    // time, until one does (T192), and then what she does and what is said of the day is checked.
    let g = play(FIRST, "real"), chase = "", at = FIRST, idle: number[] = [];
    for (let seed = FIRST; seed < FIRST + 8; seed++) {
      await new Promise((r) => setImmediate(r)); // the worker answers vitest between two long games
      g = play((at = seed), "real");
      const w = g.s.clock.world;
      takeTheMarieJeanne(g);
      engage(g, "Vigilante", "half a cable");
      if (!struck(w, "vigilante") || struck(w, "furet")) continue;
      say(g, "close the Furet");
      say(g, "fire at the Furet as they bear");
      // Each time he says she shows no harm, whether a gun had been fired between us since he last said it.
      const furet = w.ships.find((v) => v.id === "furet")!;
      let read = g.log.length, saidAt = -Infinity;
      idle = [];
      chase = until(g, () => {
        const said = g.log.slice(read).some((l) => l.includes("The Furet shows no harm that I can see, sir"));
        read = g.log.length;
        if (said) {
          if (Math.max(ours(w).guns?.lastFired ?? -Infinity, furet.guns?.lastFired ?? -Infinity) < saidAt) idle.push(w.t);
          saidAt = w.t - 60; // some time in this minute
        }
        return !!w.convoy!.ended;
      }, 360);
      // Two other games are passed over since T222, which moved every track: she turns to fight at long shot (seed 5 then), or
      // she retakes the Marie-Jeanne on her way (seed 7 then), and then nothing is held to win the day in part with.
      const retaken = w.convoy!.vessels.some((x) => x.retakenBy);
      if (w.convoy!.ended !== "taken" && !struck(w, "furet") && chase.includes(HAULS) && !retaken) break;
    }
    const w = g.s.clock.world;
    expect(struck(w, "vigilante")).toBe(true);
    expect(chase).toContain(HAULS);
    // Run out of gunshot unhurt, she is not reported on every ten minutes (seen.ts): only when a gun has been fired since.
    // (Until T222 a count, under four; but in a chase at long shot, firing all the way, he rightly says it oftener.)
    expect(idle).toEqual([]);
    expect(struck(w, "furet")).toBe(false);
    expect(w.convoy!.ended).not.toBe("taken");
    expect(parMet(w)).toBe(false);
    expect(belowParMet(w), `seed ${at}`).toBe(true);
    // The letter and the Admiral's answer say it as it was.
    expect(chase).toMatch(/Vigilante struck to the sloop/);
    expect(chase).toMatch(/Furet did not strike, and (?:was lost to sight in the fog|[^.]+)\./);
    expect(chase).toContain("One of the escort struck is something; he had hoped to hear of both.");
  }, 900_000);

  it("the lugger hunted first (seed 22): the Marie-Jeanne taken by the ruse, then the lugger beaten with round shot before the brig, and par", () => {
    // T171 (the user, 2026-12-21: "likely the lugger will escape if she is not hunted before the vigilante"). The brig
    // struck, the lugger runs to windward where the sloop cannot follow; while he fights she stays to support him,
    // within the carronades' reach. The demo's plan since (first-command-demo.test.ts), here at another seed, the
    // lugger stood towards until she is made out.
    // At nine of seeds 21 to 32 it makes par (all but 24, 26 and 27, where the brig takes the sloop after). Counted again
    // 2027-01-01, when shot that skips came to keep its way and the brigs' sides to be thinner: it was nine before T222
    // too, by other seeds, and this one was 26.
    const g = play(22, "real"), w = g.s.clock.world;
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
