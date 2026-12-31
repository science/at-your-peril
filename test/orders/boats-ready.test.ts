/**
 * Both boats got ready before the friends' light (found in agents' plays of the landing night, 2026-12-28): at anchor in the pool with time in hand, nobody told the captain that
 * the jolly boat would be wanted too, and she could be lying in the water by then. The first lieutenant offers it once: src/orders/boats-ready.ts.
 */
import { describe, expect, it } from "vitest";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { boatsReadyChecks } from "../../src/orders/boats-ready.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** At anchor in the pool with her head the way out, the passengers aboard, and it light enough yet for their light not to be seen. */
function inPool(t = at(16, 0)): { s: Session; w: World } {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = t; delete w.reckoned; delete w.channel!.planning;
  w.officers.silenced.push("turn-her-out", "sweeps-tiring", "lights-showing");
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "let go the anchor");
  return { s, w };
}
const asks = (w: World) => w.officers.inquiry?.kind === "boats-ready";
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };
const inTow = (w: World, id: string) => { const o = boatOfficerOf(boatVessel(w, id)); return o?.duty === "in-tow" && o.towedBy === ours(w).id; };
const bothReady = (w: World) => inTow(w, "jolly-boat") && boatInPlace(w) === "first-cutter" && !ours(w).boats.work;

describe("the boats got ready before the light", () => {
  it("once she is brought up in the pool, the first lieutenant offers it, and says nothing of the way out", () => {
    const { s, w } = inPool();
    expect(asks(w)).toBe(false);
    const said = until(s, () => asks(w), 15);
    expect(asks(w)).toBe(true); expect(w.officers.inquiry!.role).toBe("first-lieutenant");
    expect(said).toMatch(/We'll want the cutter and the jolly boat once their light's seen.*Shall I hoist them out now/);
    expect(said.split("\n").filter((l) => /1st Lieut|First lieutenant/.test(l) && /the cutter and the jolly boat/.test(l)).join()).not.toMatch(/outside|weigh|meet|stand out|go out/i);
  }, 120_000);

  it.each(["execute", "submit"])("yes: the jolly boat first, veered astern, and then the cutter alongside, and he does not ask again (%s)", async (way) => {
    const { s, w } = inPool();
    until(s, () => asks(w), 15);
    const said = way === "submit" ? (await submit(s, "yes")).join("\n") : say(s, "yes");
    expect(said).toMatch(/aye aye, sir.*jolly boat.*astern.*cutter.*alongside.*ready in (?:six|seven|eight|nine) minutes/s);
    until(s, () => bothReady(w), 12);
    expect(bothReady(w)).toBe(true);
    expect(w.t).toBeLessThan(at(16, 30));
    let again = 0; for (let i = 0; i < 15; i++) { say(s, "wait 1"); if (asks(w)) again++; }
    expect(again).toBe(0);
  }, 120_000);

  it("no: he leaves them where they are, and does not ask again", () => {
    const { s, w } = inPool();
    until(s, () => asks(w), 15);
    expect(say(s, "no")).toMatch(/They'll stay at the davits/);
    let again = 0; for (let i = 0; i < 25; i++) { say(s, "wait 1"); if (asks(w)) again++; }
    expect(again).toBe(0);
    expect(boatVessel(w, "jolly-boat")).toBeFalsy(); expect(boatVessel(w, "first-cutter")).toBeFalsy();
  }, 120_000);

  it("the cutter in the water already, he offers the jolly boat alone, and the cutter keeps her place", () => {
    const { s, w } = inPool();
    say(s, "hoist out the cutter"); until(s, () => boatInPlace(w) === "first-cutter" && !ours(w).boats.work, 8);
    // Whether the four are to go down into her comes first, as soon as she lies manned (T287); then the other boat.
    until(s, () => w.officers.inquiry?.kind === "seats-offered", 8); say(s, "no");
    const said = until(s, () => asks(w), 15);
    expect(said).toMatch(/jolly boat.*Shall I lower her now/);
    expect(say(s, "yes")).toMatch(/jolly boat.*astern/);
    until(s, () => bothReady(w), 8);
    expect(bothReady(w)).toBe(true);
  }, 120_000);

  it("is his answer, if the captain orders the jolly boat out himself", () => {
    const { s, w } = inPool();
    until(s, () => asks(w), 15);
    say(s, "hoist out the jolly boat and tow her astern");
    expect(w.officers.inquiry).toBeNull();
  }, 120_000);

  it("is not made outside the pool, with the light seen or answered, with the passengers landed, or with no soldiers to fetch", () => {
    const { s, w } = inPool();
    until(s, () => boatsReadyChecks(w).length > 0, 15);
    expect(boatsReadyChecks(w)).toHaveLength(1);
    const light = w.lanterns![0]!, watch = light.watch;
    light.watch = { ...watch, reported: w.t } as typeof watch; expect(boatsReadyChecks(w)).toEqual([]); light.watch = watch;
    light.answered = w.t; expect(boatsReadyChecks(w)).toEqual([]); delete light.answered;
    const four = w.shoreParties!.find((p) => p.kind === "passengers")!, where = four.where;
    four.where = "ashore"; expect(boatsReadyChecks(w)).toEqual([]); four.where = where;
    const men = soldiersOf(w)!, count = men.count;
    men.count = 0; expect(boatsReadyChecks(w)).toEqual([]); men.count = count;
    Object.assign(ours(w).ship, onTheLine(-3500, 0)); expect(boatsReadyChecks(w)).toEqual([]);
  }, 120_000);
});

describe("the jolly boat, in the water already", () => {
  it.each([["send the jolly boat for the soldiers", (w: World) => soldiersOf(w)!.ferried!.jolly!.until!], ["send the jolly boat to the bar with a lantern", (w: World) => w.channel!.guide!.ready!]] as const)("is manned in two minutes, and not lowered over again: %s", (line, ready) => {
    const { s, w } = inPool();
    until(s, () => asks(w), 15); say(s, "yes"); until(s, () => bothReady(w), 12);
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    soldiersOf(w)!.place = "cove";
    say(s, line);
    expect(ready(w) - w.t).toBe(120);
    expect(boatOfficerOf(boatVessel(w, "jolly-boat"))?.duty).toBe("at-work"); // off her painter, and hauled up to be manned
  }, 120_000);
});
