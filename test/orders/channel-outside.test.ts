/** Outside the sands with the light gone (docs/design/the-night-joined.md, "One night"): she cannot be taken in by the marks, there is no other night, and the officers say to anchor her and send the boats. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const fresh = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const said = (w: World) => { const step = channelStep(w)!; return `${step.aim}\n${step.remind ?? ""}`; };
/** So far out along the line, nearly stopped. */
function off(along: number, t: number): World {
  const w = fresh(), me = ours(w); Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 }); for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; w.t = t; delete w.reckoned; delete w.channel!.planning; return w;
}

it("under way outside, he would let go the anchor, and wait there for their light", () => {
  const words = said(off(-2300, at(17))); expect(words).toMatch(/\(let go the anchor\)/); expect(words).toMatch(/boats/); expect(words).not.toMatch(/tomorrow|night of the three/);
});

it("their light showing, he offers the boats; and while there is water on the bar the lead is still the captain's to choose", () => {
  const w = off(-2350, at(17, 25)); ours(w).lights = "darkened"; const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "let go the anchor"); say(s, "wait 12");
  const words = said(s.clock.world); expect(words).toMatch(/cutter/); expect(words).toMatch(/one light/); expect(words).toMatch(/soldiers/); expect(words).toMatch(/lead/); expect(words).not.toMatch(/tomorrow|night of the three/);
});

it("the water gone from the beach, there is nobody to go in for: he would stand out to sea", () => {
  const words = said(off(-2300, at(19, 40))); expect(words).toMatch(/\(stand out to sea\)/); expect(words).not.toMatch(/tomorrow|let go the anchor/);
});
