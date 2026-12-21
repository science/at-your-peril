/**
 * T155 item 2 (the user's UAT, journal 2026-12-21T04-28-56, t 3303.5: "signal the cutter to head w for six cables"): a
 * course and a distance for our boat away. She makes for the point that far along the course from where she lies when
 * she has the order, under oars where it lies up to windward, and lies on her oars there to wait for the next. By
 * flags, the boat's "course" with the distance in cables under the number pendant; within hail (a cable), hailed,
 * the first lieutenant saying so (item 5).
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { cutterAway } from "../support/cutter-away.ts";

const intentOf = async (w: World, line: string) => JSON.stringify((await interpret(line, contextFor(w), {})).reply);

describe("a course and a distance for our boat (T155, item 2)", () => {
  it("reads the user's line and its other forms as the boat's course west for six cables", async () => {
    const w = cutterAway();
    for (const line of ["signal the cutter to head w for six cables", "signal the cutter to pull west six cables", "cutter, west six cables",
      "send the cutter six cables to the westward", "hail the cutter to pull west for six cables"]) {
      expect(await intentOf(w, line), line).toMatch(/"intent":\{"kind":"signal-vessel","to":\["first-cutter"\],"steps":\[\{"kind":"course","heading":270,"miles":0\.6\}\]/);
    }
  });

  it("by flags: she pulls six cables west of where she read it and lies on her oars there", () => {
    const w = cutterAway(), s = createSession(w), boat = boatVessel(w)!;
    const said = execute(s, "signal the cutter to pull west six cables").join("\n");
    expect(said).toMatch(/Aye aye, sir: the cutter's pendant, and eighty-seven with the west quarter flag, the course W, and six under the number pendant for the cables\. She'll lie on her oars at the end of it\./);
    let from: { x: number; y: number } | null = null, told = "";
    for (let i = 0; i < 2 * 1800 && !told; i++) {
      for (const e of stepWorld(w)) {
        if (e.type === "BoatAnswersSignal") from = { x: boat.ship.x, y: boat.ship.y };
        if (e.type === "BoatCourseRun") told = describeEvent(e, w) ?? "";
      }
    }
    expect(from).not.toBeNull();
    expect(told).toMatch(/The cutter has run her six cables, sir, and lies on her oars\.$/);
    // West of where she read it, six cables, within half a cable either way (the stream and the leeway have her).
    expect(from!.x - boat.ship.x).toBeGreaterThan(5.5 * CABLE);
    expect(from!.x - boat.ship.x).toBeLessThan(6.5 * CABLE);
    expect(Math.abs(from!.y - boat.ship.y)).toBeLessThan(CABLE);
    expect(officerOf(w)!.signalled).toEqual({ kind: "heave-to" });
    for (let i = 0; i < 120; i++) stepWorld(w);
    expect(boat.ship.u).toBeLessThan(0.3);
  });

  it("within hail: hailed, and the first lieutenant says so", () => {
    const w = cutterAway(), s = createSession(w), boat = boatVessel(w)!;
    const at = bodyToWorld(ours(w).ship, 0, 0.6 * CABLE);
    Object.assign(boat.ship, { x: at.x, y: at.y, u: 0 });
    const said = execute(s, "signal the cutter to pull west six cables");
    expect(said.join("\n")).toMatch(/Hailing the cutter, sir\./);
    expect(said.join("\n")).toMatch(/“Cutter ahoy! Pull west six cables, and lie on your oars!” She answers the hail, sir\./);
    expect(officerOf(w)!.signalled).toMatchObject({ kind: "course", heading: 270 });
  });
});
