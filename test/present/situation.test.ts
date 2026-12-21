/**
 * The first lieutenant's situation in words, as Jev reads it (docs/design/first-lieutenant.md,
 * "Where Jev fits"): compact, qualitative, only what he knows, and no figures, since Jev is not a
 * calculator (docs/references/jev.md).
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { aboutWords, describeSituation } from "../../src/present/situation.ts";
import { sail } from "../orders/support.ts";

describe("the officer's situation, in words", () => {
  it("a trial under way, the captain's order, what he has noticed, and how the captain has taken advice", () => {
    const w = createTrial("windward-leeward");
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    issueOrder(w, { kind: "full-and-by", tack: "starboard" });
    sail(w, 900, (types) => types.includes("Inquiry"));
    const f = w.officers.findings.find((x) => x.kind === "overstood")!;
    const s = describeSituation(w, f, { declined: 1 });
    expect(s.role).toMatch(/^Master of a frigate; a competent officer who trusts and respects his captain\.$/); // overstanding is the master's to speak of
    expect(s.situation).toMatch(/^A sea trial, windward and leeward; the clock started (a few|about \w+) minutes ago; next: the gate\. Well inside the time allowed so far\.$/);
    expect(s.orders).toMatch(/^The captain ordered full and by, starboard tack (about a quarter of an hour|about \w+ minutes) ago; it is carried out\.$/);
    expect(s.ship).toMatch(/^Close-hauled on the starboard tack, making about \w+ knots, under all plain sail\.$/);
    expect(s.noticed).toMatch(/^(I believe we have stood on a little too far|We have stood on too far|We have stood on a great deal too far), sir\. She would (fetch the gate on the other tack now|have fetched the gate on the other tack long since)\.$/);
    expect(s.captain).toBe("The captain has declined his officers' advice once lately.");
  });

  it("uses no figures anywhere", () => {
    const w = createTrial("narrows");
    issueOrder(w, { kind: "steer", heading: 132 });
    sail(w, 400, (types) => types.includes("Inquiry"));
    const s = describeSituation(w, w.officers.findings[0] ?? null, { declined: 0 });
    for (const [k, v] of Object.entries(s)) expect(v, k).not.toMatch(/\d/);
    expect(s.noticed).toMatch(/No\. one is right ahead, sir/);
  });

  it("with nothing noticed, and the master conning her", () => {
    const w = createTrial("out-and-back");
    issueOrder(w, { kind: "sail-course" });
    sail(w, 60);
    const s = describeSituation(w, null, { declined: 0 });
    expect(s.orders).toMatch(/^The master is sailing the course at the captain's order\.$/);
    expect(s.noticed).toBe("Nothing out of the way.");
    expect(s.captain).toBe("The captain has not had to answer any advice lately.");
  });

  it("going about, says so, and what part of the tack she is in (T15: in stays at a knot is a tack, not a ship stopped)", () => {
    const w = createTrial("windward-leeward", 1);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "sail-course" });
    // (T50: since the rudder's drag and the helm's dampener she is some 20 s longer at helm's a-lee: at mainsail haul and
    // about a knot from 2420 to 2431 s, where it was 2400. T64: the master beats to the gate by its lay lines, tacking
    // once, and his first tack is at mainsail haul and about a knot from 778 to 794 s. T160: plain sail is his to keep, and
    // he reefs for the beat, so the tack is later: at mainsail haul and about a knot from 894 to 905 s.)
    sail(w, 900, () => w.t >= 900);
    expect(describeSituation(w, null, { declined: 0 }).ship).toBe("Going about, at mainsail haul, in the wind's eye, making about one knot, under reefed topsails and topgallants.");
  });
});

describe("rough times, in words", () => {
  it("as an officer would put them", () => {
    expect(aboutWords(20)).toBe("a moment");
    expect(aboutWords(100)).toBe("a minute or two");
    expect(aboutWords(200)).toBe("a few minutes");
    expect(aboutWords(330)).toBe("about five minutes");
    expect(aboutWords(600)).toBe("about ten minutes");
    expect(aboutWords(900)).toBe("about a quarter of an hour");
    expect(aboutWords(1800)).toBe("about half an hour");
    expect(aboutWords(2700)).toBe("about three quarters of an hour");
    expect(aboutWords(3600)).toBe("about an hour");
    expect(aboutWords(5000)).toBe("over an hour");
  });
});
