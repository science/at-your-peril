/**
 * The landing's last page (question 37 of docs/review/overnight-2026-12-27.md; approved by the user, 2026-12-28): two or three sentences by the narrator's style
 * guide, for each way that the night can end, before the line outside the story.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { awayBoat, officerOf } from "../../src/orders/boat-officer.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** The night over at ten, dark, the ship darkened, as `ended` has it. */
function over(ended: NonNullable<NonNullable<World["service"]>["ended"]>, set: (w: World) => void = () => {}, night: 28 | 29 | 30 = 29) {
  const w = landingLevel(1, night), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" });
  w.officers.enabled = false;
  execute(s, "wait 1");
  w.t = 14 * 3600;
  w.sky = { ...w.sky!, dark: true };
  ours(w).lights = "darkened";
  w.service!.ended = ended;
  set(w);
  return { w, s };
}
const four = (w: World) => w.shoreParties![0]!;
/** The page he is given, without the line outside the story: its sentences. */
function page(s: Session, order = "stand out to sea"): string {
  execute(s, order);
  const r = s.readings.find((x) => x.title === "The night is over");
  expect(r, "a page").toBeDefined();
  expect(r!.lines.at(-1)).toMatch(/^\(The night is over/);
  return r!.lines.slice(0, -1).join(" ").trim();
}
const sentences = (t: string): number => t.split(/(?<=\.)\s+(?=[A-Z])/).filter((x) => !/^(?:Mr|M)\.$/.test(x)).length;

describe("the landing's last page", () => {
  it("landed and met: the land lost astern, and what d'Auvergne will ask", () => {
    const { s } = over("landed", (w) => Object.assign(four(w), { where: "ashore", place: "cove", met: true }));
    const said = page(s);
    expect(said).toMatch(/without a light showing, and by half past eleven you can no longer make out the land astern\..*Captain d'Auvergne will want to know who was on the beach/);
    expect(sentences(said)).toBeLessThanOrEqual(3);
  });

  it("landed with nobody to meet them", () => {
    const { s } = over("landed", (w) => Object.assign(four(w), { where: "ashore", place: "cove", met: false }));
    const said = page(s);
    expect(said).toMatch(/nobody on the beach.*went up the sand by themselves/);
    expect(said).not.toMatch(/who was on the beach/);
  });

  it("landed, and the chevalier killed on the beach", () => {
    const { s } = over("landed", (w) => { Object.assign(four(w), { where: "ashore", place: "cove", met: true }); w.service!.beach = "fight"; });
    expect(page(s)).toMatch(/chevalier lies on the beach/);
  });

  it("her lights burning, he does not say that she shows none; and by day, she has been seen", () => {
    const lit = over("landed", (w) => { Object.assign(four(w), { where: "ashore", met: true }); ours(w).lights = undefined as never; });
    expect(page(lit.s)).not.toMatch(/without a light/);
    const day = over("not-landed", (w) => { w.sky = { ...w.sky!, dark: false }; });
    expect(page(day.s)).toMatch(/It is day before.*anybody who was upon the cliffs/);
  });

  it("not landed: to be tried again, but on the last of the three nights back to Jersey", () => {
    expect(page(over("not-landed").s)).toMatch(/tell the count.*tried again tomorrow night/);
    const last = page(over("not-landed", undefined, 30).s);
    expect(last).toMatch(/last of the three nights.*Jersey/);
    expect(last).not.toMatch(/tried again/);
  });

  it("left for tomorrow by his word: the count told; and the friends left with no word, what may come of it", () => {
    const told = over("landed", (w) => { delete w.service!.ended; });
    execute(told.s, "come back tomorrow");
    if (!told.s.dayEnded) execute(told.s, "no");
    const r = told.s.readings.find((x) => x.title === "The night is over")!;
    expect(r.lines.join(" ")).toMatch(/tell the count.*\(The night is over: the landing is left for tomorrow/);
    expect(!!told.w.service!.unsignalled).toBe(/anybody who comes along that shore may find them/.test(r.lines.join(" ")));
  });

  it("the boat capsized and the gold lost", () => {
    expect(page(over("capsized", (w) => { w.service!.goldLost = true; }).s)).toMatch(/blankets.*gold/);
  });

  it("the boat not back: he looks for her, and does not say that they were landed", () => {
    const { w, s } = over("boat-out");
    expect(hoistOut(w).ok).toBe(true);
    execute(s, "wait 15");
    expect(awayBoat(w).ok).toBe(true);
    Object.assign(officerOf(w)!, { due: w.t - 7200, landing: { how: "land" } });
    w.service!.ended = "boat-out";
    execute(s, "stand out to sea");
    const said = page(s);
    expect(said).toMatch(/nothing of the boat/);
    expect(said).not.toMatch(/landed|met/);
  });

  it("fast ashore: he stays on deck, and is not out of sight of the land", () => {
    const { s } = over("not-landed", (w) => { ours(w).ship.aground = { bottom: "sand", at: "forefoot", lacking: 1 } as never; });
    const said = page(s, "come back tomorrow");
    expect(said).toMatch(/what the tide will do with her/);
    expect(said).not.toMatch(/astern/);
  });

  it("the pickup has a page of its own (pickup-out-words.ts), and not the landing's: the four aboard, or on the last night left behind", () => {
    const night = (ended: "taken-off" | "left-ashore", where: "ship" | "ashore") => {
      const w = pickupLevel(1, 9), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
      w.t = 14 * 3600;
      w.sky = { ...w.sky!, dark: true };
      Object.assign(four(w), { where });
      w.service!.ended = ended;
      return page(s);
    };
    const off = night("taken-off", "ship"), left = night("left-ashore", "ashore");
    expect(off).toMatch(/by half past eleven you can no longer make out the land astern\. The four passengers are in your cabin.*his course for Jersey/);
    expect(off).not.toMatch(/last of the|who was on the beach|without them/);
    expect(left).toMatch(/last of the four nights.*you came back without them/);
    expect(left).not.toMatch(/in your cabin|tomorrow/);
  });
});
