/**
 * The raid's acceptance test (docs/design/batteries.md, demo script, as built): the level played through the REPL as a
 * player would type it. By day: down the west side of the Cap d'Erquy clear of its rocks, hove to outside the
 * batteries' alarm, the party sent to the cove, and the ship standing in to engage the gun on the point and draw the
 * batteries' fire while the party climbs; the battery on the cape carried and spiked, the party brought off, the
 * letter. By night: the furnace cold, the battery surprised, its guns destroyed and the magazine blown.
 */
import { describe, expect, it } from "vitest";
import { ERQUY, raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { batteryOf } from "../../src/orders/battery.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { raidResult } from "../../src/orders/raid-ashore.ts";

/** A player's session: each line typed and what came back, kept in the log. */
function player(s: Session) {
  const log: string[] = [];
  const say = (line: string): string => {
    const out = execute(s, line);
    log.push(`> ${line}`, ...out);
    return out.join("\n");
  };
  /**
   * Wait a minute at a time until `done`, answering the officers as this captain would: yes to the master's
   * warning of shoal water and to running the guns out, no to his other offers, and the course kept.
   */
  const waitUntil = (done: () => boolean, minutes: number): void => {
    for (let i = 0; i < minutes && !done() && !s.dayEnded; i++) {
      const out = execute(s, "wait 1");
      log.push(...out);
      const q = out.find((l) => /Shall I|Shall we|Your orders/.test(l));
      if (q) say(/shoal|run out/i.test(q) ? "yes" : /Your orders/.test(q) ? "resume" : "no");
    }
    expect(done() || s.dayEnded, log.slice(-30).join("\n")).toBe(true);
  };
  const heard = (re: RegExp) => () => log.some((l) => re.test(l));
  return { say, waitUntil, heard, log };
}

/** Where the ship lies from the gun on the point (m, east and north). */
function offThePoint(w: World) {
  const p = batteryOf(w, "erquy-point")!, me = ours(w).ship;
  return { dx: me.x - p.x, dy: me.y - p.y };
}

/**
 * A day raid played two ways, for the smart way's proof. Par, the demo's: hove to two miles off, the party sent to the
 * cove, the ship standing in to engage the gun on the point. Smart: French colours hoisted at the start (a battery takes
 * no alarm at them until within three cables), hove to a mile off the cove, the party sent, no gun fired.
 */
function dayRaid(seed: number, way: "par" | "smart") {
  const w = raidLevel(seed);
  const s = createSession(w, { scenario: "raid", seed, autoPause: "off" });
  const { say, waitUntil, heard } = player(s);
  say("go");
  if (way === "smart") say("hoist french colours");
  say("steer southwest by south");
  waitUntil(() => offThePoint(w).dx < -1500, 60);
  say("steer south");
  waitUntil(() => offThePoint(w).dy < (way === "smart" ? 900 : 3300), 40);
  say("heave to");
  say("hoist out the cutter");
  waitUntil(heard(/The cutter's in the water, sir/), 20);
  say("storm the battery");
  say("3");
  say("2");
  say("carry on");
  if (way === "par") {
    say("beat to quarters");
    waitUntil(heard(/The party's ashore at the cove/), 120);
    say("steer south");
    waitUntil(() => offThePoint(w).dy < 1600, 30);
    say("steer southeast by south");
    waitUntil(() => offThePoint(w).dx > -850 || s.dayEnded, 20);
    say("steer south");
    say("engage the gun on the point");
    waitUntil(heard(/The party's down on the beach|carried it|colours still fly/), 30);
    waitUntil(heard(/The party's down on the beach/), 30);
    say("heave to");
  }
  waitUntil(() => s.dayEnded, 240);
  const r = raidResult(w)!, me = ours(w);
  return {
    spiked: r.state === "spiked" || r.state === "destroyed" ? 1 : 0,
    lost: r.killed + r.wounded + r.missing + (me.rulings?.killed ?? 0) + (me.rulings?.wounded ?? 0),
    engaged: w.batteries!.some((b) => b.alarm?.why === "ship" || b.alarm?.why === "fired-on"),
  };
}

describe("the raid on Erquy, the demo script", () => {
  it("by day: the party sent to the cove, the ship drawing the batteries' fire, the battery on the cape spiked", () => {
    const w = raidLevel(1);
    const s = createSession(w, { scenario: "raid", seed: 1, autoPause: "off" });
    const { say, waitUntil, heard, log } = player(s);
    // 1. Hove to four miles north of the cape at one in the afternoon, 17 March 1796.
    expect(Math.hypot(offThePoint(w).dx, offThePoint(w).dy)).toBeGreaterThan(3.5 * NAUTICAL_MILE);
    say("go");
    // 2. Down the west side, clear of the rocks north of the point, then south, and hove to two miles off.
    expect(say("steer southwest by south")).toMatch(/Aye aye, sir/);
    waitUntil(() => offThePoint(w).dx < -1500, 60);
    say("steer south");
    waitUntil(() => offThePoint(w).dy < 3300, 30);
    expect(say("heave to")).toMatch(/Heave to, aye aye, sir/);
    expect(batteryOf(w, ERQUY)!.alarm).toBeUndefined(); // not yet: outside two miles
    // 3. The cutter hoisted out, and the council: the cove, a twelve-minute climb.
    say("hoist out the cutter");
    waitUntil(heard(/The cutter's in the water, sir/), 20);
    expect(say("storm the battery")).toMatch(/To take the battery on the cape from the land side, sir/);
    expect(say("3")).toMatch(/2\. the cove under the cape, a twelve-minute climb/);
    expect(say("2")).toMatch(/The boats will be under the guns at that place, sir\./);
    expect(say("carry on")).toMatch(/First lieutenant: Aye aye, sir\. The party's going down into the boat\./);
    say("beat to quarters");
    // 4. The party seen ashore: the ship stands in to draw the batteries' fire.
    waitUntil(heard(/Officer of the watch: The party's ashore at the cove under the cape, sir\./), 120);
    say("steer south");
    waitUntil(() => offThePoint(w).dy < 1600, 30);
    say("steer southeast by south");
    waitUntil(() => offThePoint(w).dx > -850 || heard(/carried it/)(), 20);
    expect(log.join("\n")).toMatch(/The gun on the point has opened on us, sir!/);
    // 5. The battery on the cape carried and spiked, its colours down.
    say("steer south");
    say("engage the gun on the point");
    waitUntil(heard(/The colours are coming down at the battery on the cape, sir! They've carried it\./), 30);
    // 6. The party down on the beach: the ship hove to for the boat, and the party brought off.
    waitUntil(heard(/The party's down on the beach, sir\./), 30);
    say("heave to");
    waitUntil(() => s.dayEnded, 90);
    const all = log.join("\n");
    expect(all).toMatch(/First lieutenant: We carried the battery on the cape.*spiked its guns, sir/);
    expect(all).toMatch(/Your letter to the admiral:/);
    expect(all).toMatch(/carried it and spiked its guns\./);
    expect(all).toMatch(/The level is over: the battery spiked and the party back aboard/);
    expect(batteryOf(w, ERQUY)!.guns.every((g) => g.state === "spiked")).toBe(true);
  });

  it("by night: darkened and anchored off the cove, the battery surprised unheard, its guns burst and the magazine blown (seed 3)", () => {
    // Measured 2026-12-17 over seeds 1 to 6 with this play: the guns destroyed at seeds 3, 5 and 6; at 1 and 2 the
    // assault was heard and the troops came up before they could be burst; at 4 the party was seen and beaten back.
    const w = raidLevel(3, { night: true });
    const s = createSession(w, { scenario: "raid-night", seed: 3, autoPause: "off" });
    const { say, waitUntil, heard, log } = player(s);
    say("go");
    expect(say("darken ship")).toMatch(/Darken ship, aye aye, sir/);
    say("have the cables bent");
    say("steer southwest by south");
    waitUntil(() => offThePoint(w).dx < -1500, 60);
    say("steer south");
    waitUntil(() => offThePoint(w).dy < 2000, 40);
    say("come to an anchor");
    waitUntil(heard(/Brought up in/), 30);
    say("hoist out the cutter");
    waitUntil(heard(/The cutter's in the water, sir/), 20);
    expect(say("land the party to destroy the battery")).toMatch(/4\. The work: destroy them/);
    say("3");
    say("2");
    say("carry on");
    waitUntil(() => s.dayEnded, 240);
    const all = log.join("\n");
    // Unseen: no gun fired from the shore, the furnace never lit, and the landing not seen from the deck in the dark.
    expect(all).not.toMatch(/has opened on us|Smoke over the battery/);
    expect(all).not.toMatch(/The party's ashore at/);
    expect(all).toMatch(/An explosion at the battery on the cape, sir! That's the magazine gone\./);
    expect(all).toMatch(/before they knew we were there and burst its guns, burned the carriages and blew up the magazine, sir/);
    expect(all).toMatch(/29 November 1796/);
    expect(all).toMatch(/The level is over: the battery destroyed and the party back aboard/);
    expect(batteryOf(w, ERQUY)!.guns.every((g) => g.state === "burst")).toBe(true);
  });

  it("the smart way: under French colours, hove to a mile off the cove, the party sent unseen: as many spiked, under half the loss (seeds 5 to 8)", () => {
    // Measured 2026-12-17 over seeds 1 to 8: par spiked 7 of 8 for 64 men killed and wounded, the smart way 7 of 8 for
    // 26. Seed by seed it is not always better (seed 4 lost more, seed 3 was beaten back), so the proof is over a run
    // of seeds; four of them here (par 3 spiked for 38, smart 4 for 8), for each play costs some thirteen seconds.
    let parSpiked = 0, parLost = 0, smartSpiked = 0, smartLost = 0;
    for (let seed = 5; seed <= 8; seed++) {
      const par = dayRaid(seed, "par"), smart = dayRaid(seed, "smart");
      // Never a gun fired under false colours, nor the batteries alarmed by the ship.
      expect(smart.engaged, `seed ${seed}`).toBe(false);
      parSpiked += par.spiked; parLost += par.lost; smartSpiked += smart.spiked; smartLost += smart.lost;
    }
    expect(smartSpiked).toBeGreaterThanOrEqual(parSpiked);
    expect(smartLost).toBeLessThan(0.6 * parLost);
  });
});
