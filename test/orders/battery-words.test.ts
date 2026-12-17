/**
 * The battery's and the fire's words, and the officers' advice before a battery (batteries.md, models 6 and 7; BA6).
 */
import { describe, expect, it } from "vitest";
import { batteryOf, placeBattery } from "../../src/orders/battery.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { startFire } from "../../src/orders/fire.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { showColours } from "../../src/orders/colours.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";
import { describeEvent } from "../../src/present/text.ts";
import { HEADLAND_BATTERY, underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

const said = (w: World, e: GameEvent) => ({ who: eventSpeaker(e, w), line: describeEvent(e, w) });
const first = (events: GameEvent[], type: string) => events.find((e) => e.type === type)!;
/** The officers on, and the cables bent, as a master has them in soundings (else he asks it first, anchor-watch.ts). */
function officersOn(w: World): World {
  w.officers.enabled = true;
  for (const a of tackleOf(ours(w))) a.bent = true;
  return w;
}
const remarks = (events: GameEvent[], kind: string) => events.filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data?.kind === kind);

describe("the battery's words (BA6)", () => {
  it("the officer of the watch: the battery has opened on us; the furnace's smoke", () => {
    const w = underTheBattery({ south: 1852, still: true });
    batteryOf(w, "battery")!.furnace = {};
    const events = hold(w, 8 * 60);
    expect(said(w, first(events, "BatteryOpened"))).toEqual({ who: "officer-of-the-watch", line: expect.stringMatching(/The battery has opened on us, sir/) });
    expect(said(w, first(events, "FurnaceSmoke"))).toEqual({ who: "officer-of-the-watch", line: expect.stringMatching(/furnace.*heating shot/) });
    // The alarm and each gun fired are not told: the deck learns of them by the guns.
    expect(describeEvent(first(events, "BatteryAlarmed"), w)).toBeNull();
    expect(describeEvent(first(events, "BatteryFired"), w)).toBeNull();
  });

  it("the first lieutenant: their fire slackening, the battery silent", () => {
    const w = underTheBattery({ still: true });
    const ev = (type: string): GameEvent => ({ t: w.t, type, significance: 2, data: { battery: "battery", name: "the battery on the headland" } });
    expect(said(w, ev("BatterySlackened"))).toEqual({ who: "first-lieutenant", line: expect.stringMatching(/slacken/) });
    expect(said(w, ev("BatterySilenced"))).toEqual({ who: "first-lieutenant", line: expect.stringMatching(/silent/) });
  });

  it("the fire: found where it is, spreading, out, at the magazine", () => {
    const w = underTheBattery({ still: true });
    beatToQuarters(w);
    startFire(w, ours(w), "forward", true);
    const events = hold(w, 10 * 60);
    expect(said(w, first(events, "FireFound"))).toEqual({ who: "first-lieutenant", line: expect.stringMatching(/Fire, sir! In the fore hold\. The firemen are at it/) });
    expect(said(w, first(events, "FireOut"))).toEqual({ who: "first-lieutenant", line: expect.stringMatching(/fire's out/) });
    const ev = (type: string, place = "aft"): GameEvent => ({ t: w.t, type, significance: 2, data: { ship: ours(w).id, place, quarters: false } });
    expect(describeEvent(ev("FireFound"), w)).toMatch(/after hold.*I'm turning the hands up to it/);
    expect(describeEvent(ev("FireSpreading"), w)).toMatch(/spreading/);
    expect(describeEvent(ev("FireLost"), w)).toMatch(/magazine/);
  });
});

describe("the officers' advice before a battery (BA6)", () => {
  it("the first lieutenant, once, as she stands into reach of a battery on a height and alarmed", () => {
    const w = underTheBattery({ south: 3000, still: true });
    officersOn(w);
    batteryOf(w, "battery")!.alarm = { t: 0, why: "coast" };
    expect(remarks(hold(w, 60), "battery-height")).toEqual([]);
    ours(w).ship.y = -1500;
    const events = hold(w, 5 * 60);
    const r = remarks(events, "battery-height");
    expect(r.length).toBe(1);
    expect(describeEvent(r[0]!, w)).toMatch(/Their height gives them the advantage of us, sir/);
    expect(describeEvent(r[0]!, w)).not.toMatch(/fool to fight a fort/);
  });

  it("the first lieutenant says it once for all the batteries on the heights, not once for each (T90: three times in a second)", () => {
    const w = underTheBattery({ south: 1500, still: true });
    officersOn(w);
    placeBattery(w, { ...HEADLAND_BATTERY, id: "battery-2", name: "the battery above the town", x: 300 });
    for (const b of w.batteries!) b.alarm = { t: 0, why: "coast" };
    expect(remarks(hold(w, 5 * 60), "battery-height").length).toBe(1);
  });

  it("the first lieutenant, of a battery on a height not yet alarmed, once our guns are laid on it (T90)", () => {
    const w = underTheBattery({ south: 1500, still: true });
    officersOn(w);
    showColours(ours(w), "french"); // within three cables of French colours he raises no alarm
    beatToQuarters(w);
    expect(remarks(hold(w, 60), "battery-height")).toEqual([]);
    expect(batteryOf(w, "battery")!.alarm).toBeUndefined();
    setGunTarget(w, "battery");
    expect(remarks(hold(w, 60), "battery-height").length).toBe(1);
  });

  it("the master, of a battery on low ground in reach: we can knock it about", () => {
    const w = underTheBattery({ south: 1500, still: true });
    officersOn(w);
    w.batteries = [];
    placeBattery(w, { id: "battery", name: "the gun on the point", x: 0, y: 20, platform: 8, facing: 180, arc: 60, works: "none", guns: [{ id: "g1", kind: "french-long-24", along: 0 }], gunners: 11 });
    for (let i = 0; i < w.coast!.depth.length; i++) if (w.coast!.depth[i]! < 0) w.coast!.depth[i] = -8;
    const r = remarks(hold(w, 5 * 60), "battery-low");
    expect(r.length).toBe(1);
    // T90: named, for nothing has been said of it before ("That one has no works round it").
    expect(describeEvent(r[0]!, w)).toMatch(/(^|: )The gun on the point has no works round it, sir\. We can knock it about/);
  });

  it("at quarters within a battery's reach, the first lieutenant does not offer to beat the retreat (T90: 'There's nothing to engage')", () => {
    const w = underTheBattery({ south: 1500, still: true });
    officersOn(w);
    beatToQuarters(w);
    expect(remarks(hold(w, 10 * 60), "stand-down")).toEqual([]);
    batteryOf(w, "battery")!.silenced = w.t;
    expect(remarks(hold(w, 5 * 60), "stand-down").length).toBe(1);
  });
});
