/**
 * What the captain is told about the master's work on a vessel (docs/design/alongside-by-hand.md,
 * A2): the answer to "lay her aboard" names the side and the way there, `status` names the stage,
 * and an order that ends his work says that it does.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, hoyUnderWay } from "../orders/support.ts";

/** The frigate heading east under topsails, the wind from the north; the hoy `east` m ahead and `north` m north, steering east at 4 knots. Her weather side is her larboard, to the north. */
function near(east: number, north: number) {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: east, y: north, course: 90, kn: 4 });
  return createSession(w, { autoPause: "off" });
}
const orders = (lines: string[]) => lines.find((l) => l.startsWith("Orders:"));

describe("the answer to lay her aboard names the side and the way there", () => {
  it("astern of her, on her weather side", () => {
    expect(execute(near(150, -40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll range up on her larboard quarter."]);
  });
  it("on her lee quarter: he will pass under her stern to her weather side", () => {
    expect(execute(near(150, 40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll pass under her stern and range up on her larboard quarter."]);
  });
  it("far off", () => {
    expect(execute(near(900, 40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll come up astern of her and range up on her larboard quarter."]);
  });
  it("ahead of her", () => {
    expect(execute(near(-150, -40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll drop back on her larboard bow until she's abreast."]);
  });
  it("abreast of her", () => {
    expect(execute(near(0, -40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: she's abreast of us, and I'll edge in."]);
  });
  it("close under her lee, abreast or ahead of her: he takes the side he is on, and says why", () => {
    expect(execute(near(0, 40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. She's to windward of us: I'll take her lee side; she's abreast of us, and I'll edge in."]);
    expect(execute(near(-150, 40), "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. She's to windward of us: I'll take her lee side, and drop back on her starboard bow until she's abreast."]);
  });
  it("the side named by the captain is said as he named it, by ours", () => {
    // Our larboard side against her: her starboard side.
    expect(execute(near(150, 40), "lay her aboard, larboard side to")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Larboard side to, on her starboard side: I'll range up on her starboard quarter."]);
    expect(execute(near(150, 40), "lay her aboard, starboard side to")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Starboard side to, on her larboard side: I'll pass under her stern and range up on her larboard quarter."]);
  });
});

describe("status names the stage", () => {
  it("while he lays her aboard", () => {
    const s = near(150, -40);
    execute(s, "lay the hoy aboard");
    expect(orders(execute(s, "status"))).toMatch(/^Orders: lay the hoy aboard \(ranging up on her larboard quarter, 1[0-9][05] yards astern; every sail drawing\)/);
  });
  it("and when she lies alongside, with the order done", () => {
    const s = near(150, -40);
    execute(s, "lay the hoy aboard");
    for (let i = 0; i < 30 && !execute(s, "next 1").some((l) => /Alongside, sir/.test(l)); i++);
    expect(orders(execute(s, "status"))).toMatch(/^Orders: keep the hoy alongside \(alongside on her larboard side, \d+ yards? off; /);
  });
});

describe("an order that ends his work says so", () => {
  it("a helm order while he lays her aboard", () => {
    const s = near(150, -40);
    execute(s, "lay the hoy aboard");
    expect(execute(s, "steer 100")).toEqual(["Master: Aye aye, sir. I leave off laying the hoy aboard: you have the ship, sir."]);
  });
  it("a helm order when she lies alongside", () => {
    const s = near(150, -40);
    execute(s, "lay the hoy aboard");
    for (let i = 0; i < 30 && !execute(s, "next 1").some((l) => /Alongside, sir/.test(l)); i++);
    expect(execute(s, "steer 100")).toEqual(["Master: Aye aye, sir. I leave off keeping the hoy alongside: you have the ship, sir."]);
  });
  it("a sail order while he matches her speed", () => {
    const s = near(150, -40);
    execute(s, "match speed with the hoy");
    expect(execute(s, "make sail plain sail")[0]).toMatch(/^Master: Aye aye, sir: plain sail\. All hands to make sail\. I leave off matching the hoy's speed: the sails are yours, sir\.$/);
  });
  it("a sail shivered by hand while he matches her speed", () => {
    const s = near(150, -40);
    execute(s, "match speed with the hoy");
    expect(execute(s, "shiver the main topsail")).toEqual(["Master: Shiver the main topsail, aye aye, sir. I leave off matching the hoy's speed: the sails are yours, sir."]);
    // The sail is the captain's again: his station is ended, and the sail he shivered stays shivered.
    const v = ours(s.clock.world);
    expect(v.crew.station).toBeNull();
    expect(v.sailOrder).toBeNull();
    expect(v.ship.trim.main.mode).toBe("luff");
  });
  it("a helm order while he keeps station on her", () => {
    const s = near(150, -40);
    execute(s, "keep station a cable astern of the hoy");
    expect(execute(s, "steer 100")).toEqual(["Master: Aye aye, sir. I leave off keeping station on the hoy: you have the ship, sir."]);
  });
  it("a helm order while he steers her course", () => {
    const s = near(150, -40);
    execute(s, "match course with the hoy");
    expect(execute(s, "steer 100")).toEqual(["Master: Aye aye, sir. I leave off steering the hoy's course: the helm is yours, sir."]);
  });
  it("heaving to ends both his station's speed and her course", () => {
    const s = near(150, -40);
    execute(s, "match course and speed with the hoy");
    expect(execute(s, "heave to")).toEqual(["Master: Heave to, aye aye, sir. I leave off steering the hoy's course and matching her speed: you have the ship, sir."]);
  });
  it("new work on a vessel in place of the old is not a leaving off", () => {
    const s = near(150, -40);
    execute(s, "keep station a cable astern of the hoy");
    expect(execute(s, "lay the hoy aboard")[0]).not.toMatch(/leave off/);
    expect(execute(s, "match speed with the hoy")[0]).not.toMatch(/leave off/);
  });
  it("a helm order leaves matching her speed be, and says nothing of it", () => {
    const s = near(150, -40);
    execute(s, "match speed with the hoy");
    expect(execute(s, "steer 100")).toEqual(["Master: Aye aye, sir."]);
  });
});
