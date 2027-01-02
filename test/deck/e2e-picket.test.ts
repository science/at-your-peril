/**
 * Level 3's fight played from the deck page alone (docs/design/level-3-the-fight.md), by three captains: one who runs straight in and boards her, one who lies off with his guns, and one who lets her by.
 * How a fight ends is the fight's own: what is held is that each morning can be played to its ending on paper from what the page shows and offers.
 * The two who fight have mornings (2 and 4) picked because she can be stopped on them: on most she cannot, so nothing here says how often she is.
 * DECK_LOG=<file> keeps what each did and was told, DECK_SHOTS=<folder> pictures. Skipped unless DECK_E2E=1.
 */
import { appendFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { RUN } from "./e2e-support.ts";
import { norm180 } from "../../src/core/angles.ts";
import { hoistsFlying } from "../../src/orders/signals.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

/** What he orders once he has heard what Mr Ashby makes of her, and which of the answers offered him he likes, best first. Offered none he likes, he goes on. */
interface Mind { seed: number; opens: string[]; likes: RegExp[]; ends: RegExp; /** What he orders of himself, once, when he is told a thing. */ when?: [RegExp, ...string[]][] }
const PRIZE = [/^send the .* to take possession/, /signal .* to follow us$/, /^heave to$/, /^make for /];
const ANY = /friends|to the southward|struck to you|carried her|is taken|is yours/;
const MINDS: Record<string, Mind> = {
  "runs straight in and boards her": { seed: 3, opens: ["beat to quarters", "make all plain sail", "intercept the strange sail", "run out the guns", "fire as they bear"], when: [[/She'd carry all sail/, "make all plain sail", "board her on the quarter"], [/We're up with|opened fire on us/, "board her on the quarter"], [/Clear of each other|hauls off|leaving us/, "board her on the quarter"]], likes: [...PRIZE, /^boarders away$/, /^board her/, /^second party away$/, /^keep her fast$/, /^rally/, /^fire at/, /^run out the/, /^hold on$/, /^yes$/], ends: ANY },
  "lies off and uses his guns": { seed: 4, opens: ["beat to quarters", "make all plain sail", "intercept the strange sail", "run out the guns", "fire as they bear"], when: [[/She'd carry all sail/, "make all plain sail", "keep her on our starboard beam, a cable and a half off"], [/We're up with|opened fire on us/, "keep her on our starboard beam, a cable and a half off"]], likes: [...PRIZE, /^repel boarders$/, /^cut her clear$/, /^fire at/, /^run out the/, /^hold on$/, /^yes$/], ends: ANY },
  "lets her by": { seed: 2, opens: ["hold your course"], likes: [/^no$/, /^hold/], ends: /to the westward of Ushant/ },
};
const flat = (s: string) => s.replace(/\s+/g, " ").trim();

describe.skipIf(!RUN)("the corvette at daybreak, played from the page alone by a captain who", () => {
  let p: Played;
  afterEach(() => p?.close());
  for (const [name, m] of Object.entries(MINDS)) it(name, async () => {
    const tag = name.split(" ").slice(0, 2).join("-"), log = (s: string) => { if (process.env.DECK_LOG) appendFileSync(`${process.env.DECK_LOG}.${tag}`, s + "\n"); };
    let shots = 0;
    const shot = async (what: string) => { if (shots++ < 16) await p.shot(`${tag}-${String(shots).padStart(2, "0")}-${what}`); };
    p = await playOnPage("picket", picketLevel(m.seed), m.seed);
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    const orders = flat((await p.paper())!.text);
    log(`PAPER ${orders}`); expect(orders).toMatch(/Colpoys/);
    await shot("orders");
    await p.page.keyboard.press("Escape");
    let all = "";
    const say = async (x: string) => { const r = flat(await p.say(x)); all += ` ${r}`; log(`> ${x}\n   ${r}`); return r; };
    for (let i = 0; i < 12 && !/Now why should she do that/.test(all); i++) await say("next");
    expect(all).toMatch(/Now why should she do that/);
    await shot("sighted");
    for (const x of m.opens) await say(x);
    let ended = "", last = "", turns = 0, flags = false; const when = [...(m.when ?? [])];
    for (; turns < 140 && !ended; turns++) {
      if (p.s.dayEnded) await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 60_000 });
      const paper = await p.paper();
      if (paper && m.ends.test(paper.text) && !/Colpoys/.test(paper.text)) { ended = paper.text; break; }
      const open = await p.alerts(), offered = open.flatMap((a) => a.answers);
      log(`-- ${turns}: ${open.map((a) => `${flat(a.text)} {${a.answers.join(" | ")}}`).join(" // ") || "nothing asked"}`);
      const pick = m.likes.map((l) => offered.find((x) => l.test(x) && x !== last)).find(Boolean);
      let said: string;
      if (pick) { said = flat(await p.press(pick)); last = pick; all += ` ${said}`; log(`[${pick}]\n   ${said}`); } else { said = await say("next"); last = ""; }
      // Her flags flying and she near enough to see them by, she is looked at, by eye and through the glass: pictures only.
      const w = p.s.clock.world, me = w.ships[0]!.ship, her = w.ships[1]!;
      if (process.env.DECK_SHOTS && !flags && hoistsFlying(her, w.t).length && Math.hypot(her.ship.x - me.x, her.ship.y - me.y) < 1400) {
        // From the rail on her side, as a captain would walk there, his head turned toward her.
        flags = true; const off = norm180((Math.atan2(her.ship.x - me.x, her.ship.y - me.y) * 180) / Math.PI - me.heading);
        await p.page.keyboard.press(off < 0 ? "Alt+a" : "Alt+d"); await p.page.waitForTimeout(1500);
        const look = (pitch: number) => p.page.evaluate(([y, up]) => { const d = (window as unknown as { __deck: { look: { yaw: number; pitch: number } } }).__deck; d.look.yaw = y!; d.look.pitch = up!; }, [off, pitch]);
        // A hoist is nine seconds going up by the page's own clock, a second at most to a picture, and here pictures are few.
        const drawn = () => p.page.evaluate(() => (window as unknown as { __deck: { renders: number } }).__deck.renders), from = await drawn();
        while (await drawn() < from + 14) await p.page.waitForTimeout(200);
        await look(2); await shot("her-flags"); await p.glass(true); await look(2); await shot("her-flags-glass"); await p.glass(false);
      }
      const now = when.findIndex(([x]) => x.test(said)); if (now >= 0 && !p.s.dayEnded) for (const x of when.splice(now, 1)[0]!.slice(1) as string[]) if (!p.s.dayEnded) said += ` ${await say(x)}`;
      if (/three flags up|has a hoist up|swear to it|has risen|opened fire on us|has struck|She's ours|fast, sir|She's by us/.test(said) || turns % 15 === 14) await shot(`t${turns}`);
    }
    log(`END after ${turns} turns\n${flat(ended)}\nAIM ${await p.aim()}`);
    await shot("end");
    expect(p.errors).toEqual([]);
    expect(ended).toMatch(m.ends);
  }, 1_200_000);
});
