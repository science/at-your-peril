/**
 * T174, items 2 and 3 (the user's interview, 2026-12-21; journal 2026-12-21T04-28-56, t 3669 and 6490 to 6573):
 * "follow us" by signal and by hail, for the cutter and for every manned prize. The cutter makes for our wake and keeps
 * a cable or two astern, and the officer of the watch says so when she drops more than half a mile astern. Our own boat
 * is never "not ours to order"; a struck vessel with no prize crew of ours has no one to answer a signal, and the signal
 * midshipman says so.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { prizeDuty } from "../../src/orders/prizes.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { cutterAway } from "../support/cutter-away.ts";

const intentOf = async (w: World, line: string) => JSON.stringify((await interpret(line, contextFor(w), {})).reply);
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const range = (w: World, id: string) => Math.hypot(ship(w, id).ship.x - ours(w).ship.x, ship(w, id).ship.y - ours(w).ship.y);
/** How far she lies abaft our beam (m): positive astern. */
const astern = (w: World, id: string) => {
  const me = ours(w).ship, b = ship(w, id).ship, h = (me.heading * Math.PI) / 180;
  return -((b.x - me.x) * Math.sin(h) + (b.y - me.y) * Math.cos(h));
};

/** Known by name, as after studying her. */
function named(w: World, id: string): void {
  const k = ours(w).known?.list[id];
  if (!k) throw new Error(`${id} is not in sight`);
  k.named = true;
}

/** Run on, collecting what is said; stop early when `until` is said. */
function run(w: World, seconds: number, until?: RegExp): string[] {
  const said: string[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    for (const e of stepWorld(w)) { const t = describeEvent(e, w); if (t) said.push(t); }
    if (until && said.some((l) => until.test(l))) break;
  }
  return said;
}

describe("follow us (T174, item 2)", () => {
  it("reads the user's line and its other forms as the cutter's follow", async () => {
    const w = cutterAway();
    for (const line of ["signal the cutter to follow us", "cutter, follow us", "hail the cutter to follow", "signal the cutter to keep in our wake"]) {
      expect(await intentOf(w, line), line).toMatch(/"intent":\{"kind":"signal-vessel","to":\["first-cutter"\],"steps":\[\{"kind":"follow"\}\]/);
    }
  });

  it("by flags: she answers, makes for our wake and keeps a cable or two astern of us as we sail", () => {
    const w = cutterAway(), s = createSession(w);
    const said = execute(s, "signal the cutter to follow us").join("\n");
    expect(said).toMatch(/Aye aye, sir: the cutter's pendant, and eighty-eight, keep in my wake\. She'll keep a cable or two astern of us\./);
    issueOrder(w, { kind: "make-sail", preset: "close-reefed topsails" });
    run(w, 20 * 60);
    expect(officerOf(w)!.signalled?.kind).toBe("follow");
    expect(astern(w, "first-cutter")).toBeGreaterThan(0.5 * CABLE);
    expect(range(w, "first-cutter")).toBeLessThan(3 * CABLE);
  }, 240000);

  it("more than half a mile astern, the officer of the watch says she cannot keep up, once", () => {
    const w = cutterAway(), s = createSession(w), boat = boatVessel(w)!;
    execute(s, "signal the cutter to follow us");
    // She comes up from where she lay by the Deux Frères, half a mile off, sailing at under two knots in this air.
    expect(run(w, 20 * 60).join("\n")).not.toMatch(/dropping astern/);
    expect(range(w, "first-cutter")).toBeLessThan(3 * CABLE);
    // Outsailed: in this light air she pulls nearly as fast as we sail, so she is put where a fresher breeze would leave her.
    const at = bodyToWorld(ours(w).ship, -0.6 * NAUTICAL_MILE, 0);
    Object.assign(boat.ship, { x: at.x, y: at.y });
    const said = run(w, 15 * 60);
    expect(said.filter((l) => /The cutter is dropping astern, sir: she cannot keep up with us\./.test(l))).toHaveLength(1);
    expect(officerOf(w)!.signalled?.kind).toBe("follow");
  }, 240000);

  it("within a cable the cutter is hailed to follow", () => {
    const w = cutterAway(), s = createSession(w), boat = boatVessel(w)!;
    const at = bodyToWorld(ours(w).ship, -40, 60);
    Object.assign(boat.ship, { x: at.x, y: at.y });
    const said = execute(s, "hail the cutter to follow us").join("\n");
    expect(said).toMatch(/Hailing the cutter, sir\./);
    expect(said).toMatch(/Cutter ahoy! Keep in our wake!/);
    expect(officerOf(w)!.signalled?.kind).toBe("follow");
  });

  it("a prize within a cable is hailed to follow and follows at once; beyond it, flags", () => {
    const w = cutterAway(), s = createSession(w), df = ship(w, "deux-freres");
    const at = bodyToWorld(ours(w).ship, 0, 0.8 * CABLE);
    Object.assign(df.ship, { x: at.x, y: at.y });
    named(w, "deux-freres");
    const said = execute(s, "hail the deux freres to follow us").join("\n");
    expect(said).toMatch(/Deux Frères ahoy! Keep in our wake!/);
    expect(prizeDuty(df).kind).toBe("follow");
    const far = bodyToWorld(ours(w).ship, 0, 3 * CABLE);
    Object.assign(df.ship, { x: far.x, y: far.y });
    expect(execute(s, "signal the deux freres to heave to").join("\n")).toMatch(/the Deux Frères' pendant, and ninety-two/);
  });
});

describe("the false answers (T174, item 3)", () => {
  it("our cutter is never 'not ours to order', away or aboard", () => {
    const away = cutterAway();
    expect(execute(createSession(away), "signal the cutter to follow us").join("\n")).not.toMatch(/not ours/);
    const aboard = createFirstCommand(1);
    expect(execute(createSession(aboard), "signal the cutter to follow us").join("\n")).not.toMatch(/not ours/);
  });

  it("a struck vessel with no prize crew: the signal midshipman says there is no one to answer", () => {
    for (const w of [cutterAway(), createFirstCommand(1)]) {
      const mj = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, 0, 0.3 * NAUTICAL_MILE);
      Object.assign(mj.ship, { x: at.x, y: at.y, u: 0 });
      Object.assign(w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!, { state: "struck", believes: "enemy", weighAt: Infinity });
      showColours(mj, "none");
      for (let i = 0; i < 240; i++) stepWorld(w);
      named(w, "marie-jeanne");
      expect(execute(createSession(w), "signal the marie-jeanne to follow us").join("\n"))
        .toMatch(/Signal midshipman: The Marie-Jeanne has no prize crew in her, sir: there is no one to answer our signal\./);
    }
  });
});
