/**
 * The officers at anchor (anchoring.md, "The officers' part"; A9a): the master's anchor watch, riding hard and
 * driving, each with his advice; the first lieutenant offering the stream anchor when she is aground; and nothing
 * said of her sail while she lies at anchor.
 */
import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { floorDepth, rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

const ANCHOR_KINDS = new Set(["riding-hard", "anchor-driving", "stream-offered"]);
const asked = (events: GameEvent[], kind: string) => events.find((e) => e.type === "Inquiry" && e.data?.kind === kind);

describe("the officers at anchor (anchoring.md, A9)", () => {
  it("the master says nothing of her sail while she lies at anchor", () => {
    const { w } = riding({ windKn: 12, scope: 5 });
    const events = rideFor(w, 40);
    const said = events.filter((e) => (e.type === "Inquiry" || e.type === "Remark") && !ANCHOR_KINDS.has(String(e.data?.kind)));
    expect(said.map((e) => e.data?.kind)).toEqual([]);
  });

  it("riding hard in a strong breeze at the common scope: he says so, and offers to veer to the long service", () => {
    const { w, a } = riding({ windKn: 25, scope: 5 });
    const events = rideFor(w, 30);
    const q = asked(events, "riding-hard")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "veer", scope: "long" } });
    expect(describeEvent(q, w)).toBe("Master: She's riding hard, sir. Shall I veer to the long service?");
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    expect(a.work?.kind).toBe("veer");
  });

  it("driving at a short scope: he warns her, and offers the long service", () => {
    const { w } = riding({ windKn: 40, scope: 3, sea: 5 });
    const q = asked(rideFor(w, 30), "anchor-driving")!;
    expect(describeEvent(q, w)).toMatch(/^Master: She's driving, sir: the lead shows it\. .*Shall I veer to the long service\?$/);
  });

  it("driving at the long service: he offers to let go the small bower", () => {
    const { w, v } = riding({ windKn: 40, scope: 7, sea: 5 });
    const small = tackleOf(v)[1]!;
    small.bent = true;
    small.where = "cock-billed";
    const q = asked(rideFor(w, 45), "anchor-driving")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "let-go", anchor: "small-bower" } });
    expect(describeEvent(q, w)).toMatch(/Shall I let go the small bower\?$/);
  });

  it("aground, the first lieutenant offers to carry out the stream anchor astern, the way she came on", () => {
    const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
    const v = w.ships[0]!;
    setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
    const z0 = v.cls.hull.draught - 0.1 - floorDepth(v.ship.y - v.cls.hull.lwl / 2);
    w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
    for (const a of tackleOf(v)) a.bent = true;
    const q = asked(rideFor(w, 3), "stream-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "kedge", anchor: "stream", astern: true } });
    expect(describeEvent(q, w)).toBe("First lieutenant: She's fast aground, sir. Shall I carry out the stream anchor astern, the way she came on?");
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    expect(tackleOf(v).find((a) => a.id === "stream")!.where).toBe("laying-out");
  });
});
