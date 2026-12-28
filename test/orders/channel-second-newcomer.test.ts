/**
 * The pilot's channel as a second newcomer played it (docs/review/pilots-channel-newcomer.md, "The second newcomer", 2026-12-28): what was told him that was
 * not so, asked of him twice, or came to nothing. Each test is one of them.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { boatOfficerOf, ridingToAnchor } from "../../src/orders/boat-officer.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

interface There { along?: number; off?: number; t?: number; heading?: number; ashore?: boolean; anchored?: boolean }
/** Under bare poles so far along the line and to the east of it, the ship darkened; the four ashore and the soldiers on the beach, or nobody landed yet. */
function there(o: There = {}): Session {
  const w: World = start(), me = ours(w), { along = 0, off = 0, t = at(18, 30), heading = PILOTS_LINE + 180, ashore = true, anchored = false } = o;
  Object.assign(me.ship, onTheLine(along, off), { heading, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; w.channel!.shortAsked = true;
  if (ashore) {
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    w.service!.ended = "landed";
    Object.assign(soldiersOf(w)!, { place: "cove" });
  }
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  if (anchored) { say(s, "let go the anchor"); say(s, "wait 1"); }
  w.officers.inquiry = null;
  return s;
}

describe("a boat coming back to the ship fast on the sand", () => {
  it("is pulled to her, as to a ship at anchor, and not left beating about in shoal water under her lugs", () => {
    const s = there({ along: 156, off: -42, t: at(20, 6), heading: PILOTS_LINE });
    say(s, "wait 1");
    expect(ours(s.clock.world).ship.aground).toBeTruthy();
    say(s, "bring off the soldiers");
    const boat = () => boatOfficerOf(s.clock.world.ships[1] ?? null);
    let said = "", pulled = false;
    for (let i = 0; i < 60 && !/up the side/.test(said); i++) {
      said += say(s, "wait 0.5");
      if (boat()?.duty === "returning" && boat()!.oars) pulled = true;
    }
    expect(said).toMatch(/Sixteen of them up the side/);
    expect(pulled).toBe(true);
  }, 60_000);
});

describe("the jolly boat sent for, with soldiers in her", () => {
  it("is not asked for again when the captain has said yes, and she only waits to put them aboard", () => {
    const s = there({ anchored: true, t: at(18, 29) });
    say(s, "send both boats for the soldiers");
    expect(say(s, "wait 16")).toMatch(/lie at the bar.*Shall I send her\?/s);
    expect(say(s, "yes")).toMatch(/as soon as she has put her soldiers aboard/);
    const said = say(s, "wait 4");
    expect(said).toMatch(/Six of them up the side/);
    expect(said).not.toMatch(/Shall I send her\?/);
  }, 60_000);

  it("the men aboard are none, and not no", () => {
    expect(say(there({ anchored: true }), "how many are aboard?")).toMatch(/with none aboard/);
  }, 60_000);
});

describe("a boat kept off, with the ship fast to an anchor laid out to heave on", () => {
  it("is told of, and nobody would run down to her", () => {
    const w = there({ off: 60 }).clock.world, me = ours(w);
    me.anchors = [{ ...tackleOf(me)[0]!, id: "stream", where: "down", lead: "bow", at: { x: me.ship.x - 180, y: me.ship.y }, out: 180 }];
    expect(ridingToAnchor(me)).toBe(true);
  });
});
