/**
 * What is shown and said of our own boats is so (the user's play, and an independent player's nights, 2027-01-01): "The jolly boat last seen 489 min ago" stood on the page beside her own light; and with the ship
 * sitting on the dry sand the launch was "in tow astern", the cutter "alongside, manned", and the leadsman called "No water, sir!" for half an hour.
 */
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ours } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { at, sessionOf } from "../support/pool.ts";
import { JOLLY, threeInTow } from "../support/three-in-tow.ts";

describe("the jolly boat at the bar with her light", () => {
  const w = threeInTow(), s = sessionOf(w), say = (l: string) => execute(s, l).join("\n");
  it("has the one mark, her light, and none of where she was last seen", () => {
    w.t = at(18, 5); say("wait 1"); say("send the jolly boat to the bar with a light");
    for (let i = 0; i < 60 && w.channel!.guide?.stage !== "lying"; i++) say("wait 0.5");
    say("wait 4"); const f = captainFrame(w);
    expect(ours(w).known!.list[JOLLY]).toBeTruthy(); expect(f.things.map((x) => x.id)).not.toContain(JOLLY);
    expect(f.lights?.map((l) => l.id)).toContain(JOLLY); expect(f.ghosts.map((g) => g.id)).not.toContain(JOLLY);
  });
  it("and hoisted in, she is marked nowhere on the water", () => {
    say("hoist in the jolly boat"); for (let i = 0; i < 90 && boatVessel(w, JOLLY); i++) say("wait 0.5");
    expect(boatVessel(w, JOLLY)).toBeFalsy(); expect(captainFrame(w).ghosts.map((g) => g.id)).not.toContain(JOLLY);
  });
});

describe("the ship on the sand at low water, and the boats beside her", () => {
  const w = threeInTow(), s = sessionOf(w), say = (l: string) => execute(s, l).join("\n");
  it("are on the sand too, and not in tow or afloat alongside", () => {
    say("man the cutter"); say("wait 3"); w.t = at(21, 30); say("wait 2"); expect(ours(w).ship.aground).toBeTruthy();
    const said = say("where are the boats?"); expect(said).toMatch(/The launch(?:'s| is) on the sand astern of us/); expect(said).toMatch(/The cutter's on the sand to (larboard|starboard)/);
    expect(said).not.toMatch(/in tow|alongside/); expect(say("status")).not.toMatch(/in tow astern|lies alongside/);
  });
  it("and the leadsman calls that there is no water once", () => {
    let calls = 0; say("keep the lead going"); for (let i = 0; i < 40; i++) calls += (say("wait 1").match(/No water, sir|No water to spare/g) ?? []).length;
    expect(calls).toBeLessThanOrEqual(2);
  });
});
