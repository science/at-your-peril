/**
 * The anchorage and raid levels' agent UAT, the faults for anchoring (docs/review/raid-anchorage-agent-uat-2026-12-17.md;
 * tickets.md T90): a kedge ordered out with its hawser not bent, the anchor watch's words aground, the status at
 * anchor, the slip offered before the stranger is made out, a spring by boat in a gale, weighing with two down, the
 * god view's frame.
 */
import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { heaveTo, layOut, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { World } from "../../src/orders/world.ts";
import { floorDepth, rideFor, sloopOnTheAnchorage } from "./support.ts";

/** The sloop aground by the head on the test anchorage's sand, heading south, her forefoot lacking `lack` m; nothing bent. */
function aground(lack = 0.1): World {
  const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
  const v = w.ships[0]!;
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  const z0 = v.cls.hull.draught - lack - floorDepth(v.ship.y - v.cls.hull.lwl / 2);
  w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
  rideFor(w, 1);
  if (!v.ship.aground) throw new Error("not aground");
  return w;
}

describe("the anchoring faults from the raid and anchorage UAT (T90)", () => {
  it("1: 'carry out the kedge astern' with its hawser not bent has it bent, then carried out", () => {
    const w = aground();
    const v = w.ships[0]!;
    const s = createSession(w, { autoPause: "off" });
    const said = execute(s, "carry out the kedge astern").join("\n");
    expect(said).toMatch(/hawser bent first/);
    expect(said).toMatch(/cutter/);
    const kedge = tackleOf(v).find((a) => a.id === "kedge")!;
    expect(kedge.work?.kind).toBe("bend");
    const bent = rideFor(w, 40).find((e) => e.type === "CableBent")!;
    expect(describeEvent(bent, w)).toMatch(/^First lieutenant: The kedge's hawser is bent, sir, and the cutter is carrying it out astern: about [a-z -]+ minutes\.$/);
    expect(kedge.where).toBe("down");
    expect(kedge.lead).toBe("stern");
  });

  it("2: an anchor laid out aground is spoken of as one to heave on, not one she rides to", () => {
    const w = sloopOnTheAnchorage();
    const say = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(say("AnchorBitten", { anchor: "stream", laid: true })).toBe("Master: The stream anchor has bitten, sir: ready to heave.");
    expect(say("AnchorHolding", { anchor: "kedge", laid: true })).toBe("Master: The kedge has bitten again, sir.");
    expect(say("AnchorDragging", { anchor: "stream", laid: true })).toBe("Master: The stream anchor has come home, sir: it will not hold her.");
  });

  it("2: hove in on the stream in sand, it comes home, and the master says so as an anchor laid out", () => {
    const w = aground();
    const v = w.ships[0]!;
    for (const a of tackleOf(v)) a.bent = true;
    const r = layOut(w, v, "stream", { bearing: 0, distance: 150 });
    if (!r.ok) throw new Error(r.why);
    rideFor(w, r.seconds! / 60 + 0.5);
    heaveTo(w, v, "stream", 40);
    const home = rideFor(w, 60).find((e) => e.type === "AnchorDragging")!;
    expect(describeEvent(home, w)).toMatch(/has come home, sir: it will not hold her/);
  });

  it("2: hove taut on a bower with her hard and fast, the first lieutenant says she won't come", () => {
    const w = aground(0.6);
    const v = w.ships[0]!;
    for (const a of tackleOf(v)) a.bent = true;
    const r = layOut(w, v, "best-bower", { bearing: 0, distance: 150 });
    if (!r.ok) throw new Error(r.why);
    rideFor(w, r.seconds! / 60 + 0.5);
    heaveTo(w, v, "best-bower", 40);
    const events = rideFor(w, 30);
    expect(v.ship.aground).toBeDefined();
    const stand = events.filter((e) => e.type === "CapstanStand");
    expect(stand).toHaveLength(1);
    expect(describeEvent(stand[0]!, w)).toMatch(/^First lieutenant: She won't come, sir: /);
  });
});
