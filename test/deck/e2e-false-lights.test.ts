/**
 * The false lights played from the deck page alone (docs/design/all-on-the-page.md, P6; the-false-lights.md): seed 88, a number learned from the admiral's own
 * signal and made back when three ships have us in line with him, a cask left behind, and the night told when the moon rises. Skipped unless DECK_E2E=1.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { falseLightsLevel } from "../../src/cli/false-lights-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("the false lights, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("false-lights", falseLightsLevel(88), 88); }, 120_000);
  afterAll(() => p?.close());
  /** What an officer asks is answered yes. */
  const yes = async () => { const q = (await p.alerts()).find((a) => a.kind === "question"); if (q) await p.press(q.answers[0]!); return !!q; };

  it("his orders lie before him, and the admiral's signal is seen and written on the slate", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.slate()).toMatch(/Aim: Learn their signals/);
    await p.until(/Their admiral, sir/);
    await p.lookAt(/Rocket/);
    await p.sees(/Rocket/);
    await p.shot("his-signal");
    await p.until(/Two guns, then, is four points to larboard/);
    await p.page.waitForFunction(() => /2 guns: turn to larboard/.test(document.querySelector("#signals")!.textContent!), undefined, { timeout: 20_000 }); // drawn with the picture
  }, 120_000);

  it("when some would take a light of ours for his, his signal is made back by a button, and seen to be taken", async () => {
    await p.until(/on much the same bearing/, 20, yes);
    const open = (await p.alerts()).flatMap((a) => a.answers);
    expect(open).toContain("make their signal to turn to larboard");
    await p.shot("in-line");
    await p.press("make their signal to turn to larboard");
    await p.say("put a cask over with a lantern");
    await p.say("steer north, then make all sail");
    await p.until(/She has taken it, sir!/, 10, yes);
    await p.lookAt(/Penny/);
    await p.sees(/Penny.*altered to larboard/);
    await p.shot("she-has-taken-it");
  }, 180_000);

  it("the night told when the moon rises, on the paper, with the way out at its foot", async () => {
    await p.until(/There is the moon, sir/, 60, yes);
    await p.shot("moon");
    const page = (await p.paper())!;
    expect(page.title).toMatch(/night is over/i);
    expect(page.text).toMatch(/Four of the ten are in company with their admiral, and six are not/);
    expect(page.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 240_000);
});
