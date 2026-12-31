/**
 * Stranded at the night's end (mission-2-joined.md, J7 1; J6's UAT: the landing ended "landed unseen" with the sloop
 * fast on rock on a falling tide, and the career said she lay in the offing at first light).
 */
import { describe, expect, it } from "vitest";
import { acquaintance, newCareer, type Career } from "../../src/exercise/career.ts";
import { landingEnded, pickupEnded, raidEnded, type Stranded } from "../../src/exercise/service.ts";
import { createWeek } from "../../src/exercise/week.ts";

const DAUVERGNE = { id: "dauvergne", name: "Captain Philippe d'Auvergne, Prince de Bouillon", short: "Captain d'Auvergne", who: "at Jersey", regard: 0 };
function atLanding(): Career {
  const c = newCareer("Thomas Hale");
  return { ...c, path: ["a-particular-service"], ashore: [...c.ashore, { ...DAUVERGNE }] };
}
const sand: Stranded = { rock: false, floats: true, seen: true };
const rock: Stranded = { rock: true, floats: true, seen: true };

describe("stranded at the landing's end", () => {
  it("afloat, nothing is changed", () => {
    const c = landingEnded(atLanding(), "landed", 3, null);
    expect(acquaintance(c, "dauvergne")!.regard).toBe(0);
    expect(c.service!.week!.day).toBe(1);
  });

  it("on sand, she comes off on the flood: seen at first light, d'Auvergne thinks the less of it, and the morning says so", () => {
    const plain = landingEnded(atLanding(), "landed", 3, null), c = landingEnded(atLanding(), "landed", 3, sand);
    expect(acquaintance(c, "dauvergne")!.regard).toBe(-1);
    expect(c.standing.seamanship).toBe(plain.standing.seamanship - 1);
    expect(c.service!.week!.attention.erquy).toBeGreaterThan(plain.service!.week!.attention.erquy);
    expect(c.service!.evening).toMatch(/came off on the morning flood/);
    expect(c.service!.stranded).toEqual({ landing: "ground" });
  });

  it("on rock, she is holed as well: the first day goes to the carpenter", () => {
    const c = landingEnded(atLanding(), "landed", 3, rock);
    expect(acquaintance(c, "dauvergne")!.regard).toBe(-2);
    const week = c.service!.week!;
    expect(week.day).toBe(2);
    expect(week.log[0]).toMatchObject({ day: 1, outcome: "repaired" });
    expect(week.hours!.at).toBe(32);
    expect(c.service!.evening).toMatch(/holed/);
  });

  it("not floated by the flood, the night is played again", () => {
    const c = landingEnded(atLanding(), "landed", 3, { rock: true, floats: false, seen: true });
    expect(c.service?.part ?? "landing").toBe("landing");
    expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1, honest: true });
    expect(c.service!.evening).toMatch(/played again/);
  });
});

describe("her bottom stove in on a rock (the user, 2026-12-30)", () => {
  const bilged = { rock: true, floats: false, seen: true, bilged: true };
  it("she is lost, and his career with her, at the pickup, at the landing, and in a raid that he took in hand", () => {
    const week = createWeek(3), at = (service: Career["service"]): Career => ({ ...atLanding(), service: service! });
    const pickup = at({ part: "pickup", landed: "landed", week }), raid = at({ part: "week", landed: "landed", week, pending: { choice: { kind: "raid", district: "erquy", battery: "erquy" }, night: true } });
    for (const [before, c] of [[pickup, pickupEnded(pickup, "taken-off", bilged)], [raid, raidEnded(raid, null, bilged)], [atLanding(), landingEnded(atLanding(), "landed", 3, bilged)]] as const) {
      expect(c.ended).toMatch(/dismissed the service for the loss of the/); expect(c.service!.evening).toMatch(/bottom.*court martial.*sword/s); expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1 });
      expect(c.checkpoint!.service).toEqual(before.service); expect(c.checkpoint!.ended).toBeUndefined();
    }
    expect(raidEnded(raid, null, bilged).service!.evening).toMatch(/so near the rocks/); expect(pickupEnded(pickup, "taken-off", bilged).service!.evening).toMatch(/not able to say/);
    expect(raidEnded(raid, null, null).ended).toBeUndefined(); expect(pickupEnded(pickup, "taken-off", { ...bilged, bilged: false }).ended).toBeUndefined();
  });
});

describe("stranded at the pickup's end", () => {
  it("costs his regard and is named in d'Auvergne's letter", async () => {
    const { SCENES } = await import("../../src/exercise/interlude.ts");
    const week = createWeek(3);
    week.targets.erquy = "destroyed";
    const before: Career = { ...atLanding(), service: { part: "pickup", landed: "landed", week } };
    const plain = pickupEnded(structuredClone(before), "taken-off"), c = pickupEnded(structuredClone(before), "taken-off", rock);
    expect(acquaintance(c, "dauvergne")!.regard).toBe(acquaintance(plain, "dauvergne")!.regard - 2);
    expect(SCENES["carrow-answer"](c).beats.flatMap((b) => b.lines).join(" ")).toMatch(/aground/);
  });
});
