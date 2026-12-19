/**
 * "Belay", as the captain types it (docs/design/alongside-by-hand.md, A6; the user's decision 4): with
 * one thing in hand it is stopped and named; with several the game pauses and the officer asks which;
 * a thing named outright is stopped without a question.
 */
import { describe, expect, it } from "vitest";
import { readBelay } from "../../src/cli/belay.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const session = () => createSession(SCENARIOS.hoy!.create(1));

describe("reading a belay", () => {
  it("bare, it is whatever is in hand", () => {
    for (const line of ["belay", "belay that", "Belay that order", "cancel that", "as you were", "avast", "avast there"]) expect(readBelay(line), line).toEqual({ what: "any" });
  });
  it("the last order, or everything", () => {
    for (const line of ["belay the last order", "belay my last", "cancel the last order", "belay the last"]) expect(readBelay(line), line).toEqual({ what: "last" });
    for (const line of ["belay everything", "belay all", "belay it all", "avast all", "belay both"]) expect(readBelay(line), line).toEqual({ what: "all" });
  });
  it("a thing named", () => {
    for (const line of ["belay the course", "belay that course", "belay the tack", "belay the helm order", "belay wearing ship", "belay laying her aboard"]) expect(readBelay(line), line).toEqual({ what: "course" });
    for (const line of ["belay the sail", "belay the sails", "belay that sail order", "belay making sail", "belay shortening sail", "belay matching her speed", "belay the reefing"]) expect(readBelay(line), line).toEqual({ what: "sail" });
    for (const line of ["belay grappling", "belay the grapnels", "avast heaving", "avast grappling", "stop grappling", "belay the grapple"]) expect(readBelay(line), line).toEqual({ what: "grapnels" });
    for (const line of ["belay the rest", "belay what follows", "belay what was to follow"]) expect(readBelay(line), line).toEqual({ what: "sequence" });
    for (const line of ["belay the firing", "belay the guns"]) expect(readBelay(line), line).toEqual({ what: "firing" });
  });
  it("anything else is no belay, and goes to be read as an order", () => {
    for (const line of ["steer 285", "belay the mainbrace", "stop the ship", "avast ye lubbers", "cancel my subscription", "as you were saying"]) expect(readBelay(line), line).toBeNull();
  });
});

describe("belay, with one thing in hand", () => {
  it("stops it and says which; the clock runs on", () => {
    const s = session();
    execute(s, "steer 240");
    execute(s, "pause");
    expect(execute(s, "belay")).toEqual(["Master: Belay the course, aye aye, sir. Steady as she goes."]);
    expect(ours(s.clock.world).order).toBeNull();
    expect(s.clock.paused).toBe(false);
  });

  it("with nothing in hand, says so", () => {
    const s = session();
    expect(execute(s, "belay")).toEqual(["Master: There's nothing in hand to belay, sir."]);
  });
});

describe("belay, with several things in hand", () => {
  const busy = () => {
    const s = session();
    execute(s, "steer 240");
    execute(s, "next 0.2"); // twelve seconds on
    execute(s, "set plain sail");
    // The last order given is not a thing in hand, so a bare belay asks which (T113: were it the sail, it would be the sail).
    execute(s, "beat to quarters");
    return s;
  };

  it("pauses the game and asks which, the last given first", () => {
    const s = busy();
    expect(execute(s, "belay")).toEqual(["Master: Belay which, sir: the sail, or the course? (name one; \"the last\"; or \"all\")"]);
    expect(s.clock.paused).toBe(true);
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
    expect(ours(s.clock.world).sailOrder?.spec.kind).toBe("make-sail");
  });

  it("a new order given as the answer ('course 270') is read as that order, not as 'belay the course' (UAT)", () => {
    const s = busy();
    execute(s, "belay");
    execute(s, "course 270");
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "steer", heading: 270 });
  });

  it("the answer names one: that one is stopped, and the other stands", () => {
    const s = busy();
    execute(s, "belay");
    expect(execute(s, "the sail")).toEqual(["Master: Belay the sail, aye aye, sir. The sails stay as they are."]);
    expect(ours(s.clock.world).sailOrder).toBeNull();
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
    expect(s.clock.paused).toBe(false);
  });

  it("\"the last\" is the last given; \"all\" is every one", () => {
    const a = busy();
    execute(a, "belay");
    expect(execute(a, "the last")).toEqual(["Master: Belay the sail, aye aye, sir. The sails stay as they are."]);
    const b = busy();
    execute(b, "belay that");
    expect(execute(b, "all")).toEqual(["Master: Belay the sail and the course, aye aye, sir. Steady as she goes."]);
    expect(ours(b.clock.world).sailOrder).toBeNull();
    expect(ours(b.clock.world).order).toBeNull();
  });

  it("any other order closes the question and belays nothing", () => {
    const s = busy();
    execute(s, "belay");
    execute(s, "steer 200");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 200 });
    expect(ours(s.clock.world).sailOrder?.spec.kind).toBe("make-sail");
    // The answer comes too late: it is no order on its own.
    expect(execute(s, "the sail")[0]).not.toMatch(/^Belay/);
    expect(ours(s.clock.world).sailOrder?.spec.kind).toBe("make-sail");
  });

  it("a thing named outright is stopped without a question", () => {
    const s = busy();
    expect(execute(s, "belay the sail")).toEqual(["Master: Belay the sail, aye aye, sir. The sails stay as they are."]);
    expect(execute(s, "belay the last order")).toEqual(["Master: Belay the course, aye aye, sir. Steady as she goes."]);
    const b = busy();
    expect(execute(b, "belay everything")).toEqual(["Master: Belay the sail and the course, aye aye, sir. Steady as she goes."]);
  });

  it("a thing named that is not in hand: he says so, and belays nothing", () => {
    const s = busy();
    expect(execute(s, "belay grappling")).toEqual(["First lieutenant: There are no grapnels going across, sir."]);
    expect(execute(s, "belay the firing")).toEqual(["First lieutenant: The guns are not firing, sir."]);
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
    const t = session();
    execute(t, "steer 240");
    expect(execute(t, "belay the sail")).toEqual(["Master: There's no sail order in hand, sir."]);
  });

  it("replays from its command log: the question and its answer are lines like any other", () => {
    const s = busy();
    execute(s, "belay");
    execute(s, "the course");
    const again = session();
    for (const e of s.history) execute(again, e.line);
    expect(ours(again.clock.world).order).toBeNull();
    expect(ours(again.clock.world).sailOrder?.spec.kind).toBe("make-sail");
  });
});
