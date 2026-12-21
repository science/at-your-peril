/**
 * Her character judged through the glass (T133, docs/design/the-glass-far-off.md): the truth, the bands, and the draw
 * against the research's "how sure" figures, leaning larger in haze, dusk and end-on, and one size up.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import {
  bandOf, buildOf, buildWords, firstWords, characterOf, classWordOf, judge, lookWords, SURE, type JudgeFacts, type Judgement,
} from "../../src/orders/character.ts";

const facts = (over: Partial<JudgeFacts> = {}): JudgeFacts => ({
  rig: "brig", character: "man-of-war", cls: "gun-brig", build: "french", colours: null, band: 1, dim: false, endOn: false, ...over,
});

/** The share of `n` judgements that pass `ok`, from one seeded stream. */
function share(f: JudgeFacts, ok: (j: Judgement) => boolean, n = 4000): number {
  const dice = new Rng(7);
  let k = 0;
  for (let i = 0; i < n; i++) if (ok(judge(dice, f, 0))) k++;
  return k / n;
}

describe("her character (T133)", () => {
  it("is a merchantman for a convoy's merchant, a man-of-war for its escort or any armed vessel", () => {
    expect(characterOf(CHASSE_MAREE, "merchant")).toBe("merchantman");
    expect(characterOf(LUGGER, "escort")).toBe("man-of-war");
    expect(characterOf(GUN_BRIG)).toBe("man-of-war");
    expect(characterOf(LUGGER, undefined, true)).toBe("privateer");
  });

  it("has a class word in her rig's ladder, or her trade's", () => {
    expect(classWordOf(GUN_BRIG, "brig", "man-of-war")).toBe("gun-brig");
    expect(classWordOf(ALBATROSS, "brig", "man-of-war")).toBe("brig-sloop");
    expect(classWordOf(APOLLO, "ship", "man-of-war")).toBe("frigate");
    expect(classWordOf(CHASSE_MAREE, "lugger", "merchantman")).toBe("coaster");
  });

  it("keeps her build whatever she flies: the French classes French, ours English", () => {
    expect(buildOf(GUN_BRIG)).toBe("french");
    expect(buildOf(CHASSE_MAREE)).toBe("french");
    expect(buildOf(ALBATROSS)).toBe("british");
  });

  it("is judged in bands: beyond 6 miles, 4 to 6, 2 to 4, 1 to 2, within a mile", () => {
    expect([9, 5, 3, 1.5, 0.5].map(bandOf)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("the judgement drawn (T133)", () => {
  it("is right about as often as the research says, by band", () => {
    for (const band of [0, 1] as const) {
      const p = share(facts({ band }), (j) => j.character === "man-of-war");
      // A man-of-war beyond 4 miles shows no pendant: the band's own figure.
      expect(p).toBeGreaterThan(SURE.character[band] - 0.04);
      expect(p).toBeLessThan(SURE.character[band] + 0.04);
    }
    expect(share(facts({ band: 4 }), (j) => j.character === "man-of-war" && j.cls === "gun-brig")).toBe(1);
  });

  it("is wrong more often in haze or dusk, and end-on", () => {
    const clear = share(facts(), (j) => j.character === "man-of-war");
    expect(share(facts({ dim: true }), (j) => j.character === "man-of-war")).toBeLessThan(clear - 0.05);
    expect(share(facts({ endOn: true }), (j) => j.character === "man-of-war")).toBeLessThan(clear - 0.05);
  });

  it("errs one size up in her class, always so in haze or end-on", () => {
    const wrong = (j: Judgement) => j.character === "man-of-war" && j.cls !== "gun-brig";
    expect(share(facts({ dim: true }), (j) => wrong(j) && j.cls !== "brig-sloop")).toBe(0);
    expect(share(facts({ dim: true }), wrong)).toBeGreaterThan(0.2);
  });

  it("end-on, her class is no better than a guess", () => {
    const p = share(facts({ band: 3, endOn: true }), (j) => j.character === "man-of-war" && j.cls === "gun-brig");
    expect(p).toBeLessThan(0.6);
  });

  it("within 4 miles a man-of-war's pendant weighs heavily that she is one, but does not settle it (question 10)", () => {
    const withPendant = share(facts({ band: 2 }), (j) => j.character === "man-of-war");
    expect(withPendant).toBeGreaterThan(0.95);
    expect(withPendant).toBeLessThan(1);
    // End-on she is still wrong now and then; a privateer wearing one falsely is taken for a man-of-war by it.
    expect(share(facts({ band: 2, endOn: true }), (j) => j.character === "man-of-war")).toBeLessThan(withPendant);
    expect(judge(new Rng(1), facts({ band: 2 }), 0).reason).toMatch(/pendant/);
  });

  it("judges her build only within 4 miles, worse where her colours are another nation's", () => {
    expect(judge(new Rng(1), facts({ band: 1 }), 0).build).toBeUndefined();
    const own = share(facts({ band: 2, colours: "french" }), (j) => j.build === "french");
    const other = share(facts({ band: 2, colours: "british" }), (j) => j.build === "french");
    expect(own).toBeGreaterThan(0.75);
    expect(other).toBeLessThan(0.6);
  });

  it("is drawn from the dice it is given, the same for the same seed", () => {
    expect(judge(new Rng(3), facts({ band: 0 }), 5)).toEqual(judge(new Rng(3), facts({ band: 0 }), 5));
  });
});

describe("his words (T133)", () => {
  it("say what she looks like, and his reason in one short clause", () => {
    const far = judge(new Rng(1), facts({ band: 0, rig: "ship", cls: "frigate" }), 0);
    if (far.character === "man-of-war") expect(far.reason).toBe("by her royals and the square spread of her yards");
    expect(firstWords({ t: 0, band: 0, character: "man-of-war", cls: "brig-sloop", reason: "by her royals" }, null))
      .toBe("looks like a man-of-war, sir, by her royals: a brig-sloop, I should think. It's guess-work yet.");
    expect(lookWords({ t: 0, band: 1, character: "merchantman", cls: "coaster", reason: "" })).toBe("a coaster");
    expect(lookWords({ t: 0, band: 1, character: "man-of-war", cls: "lugger", reason: "" })).toBe("an armed lugger");
    expect(buildWords("french")).toBe("a Frenchman by the cut of her sails");
  });

  it("never give paint as a reason", () => {
    for (let band = 0; band <= 4; band++) for (const character of ["man-of-war", "merchantman"] as const) {
      const j = judge(new Rng(band), facts({ band: band as 0, character }), 0);
      expect(j.reason).not.toMatch(/paint|yellow|band along/);
    }
  });
});
