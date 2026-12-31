/**
 * An open-sea fight in which either ship may be laid aboard, played from the deck page alone (docs/design/boarding-while-fighting.md, B6), by six captains of different minds. How each fight
 * ends is the fight's own: what is held is that each can be played so to an end from what the page shows and offers, and that there is something to be done along the way.
 * DECK_LOG=<file> keeps what each did and was told, DECK_SHOTS=<folder> pictures. Skipped unless DECK_E2E=1.
 */
import { appendFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

/** What he orders as it begins, and which of the answers offered him he likes, best first. Offered none he likes, he goes on. */
interface Mind { seed: number; opens: string[]; likes: RegExp[]; asks?: true }
const MINDS: Record<string, Mind> = {
  "boards her at once": { seed: 1, opens: ["board her on the quarter", "stand by to board"], likes: [/^boarders away$/, /^hold on$/, /^board her/, /^second party away$/, /^keep her fast$/, /^rally/, /^yes$/] },
  "beats her with the guns, and boards when he is told that he could": { seed: 4, opens: ["fire as they bear", "keep her on our starboard beam, a cable off"], likes: [/^board her/, /^boarders away$/, /^second party/, /^keep her fast$/, /^stand by to board$/, /^clear her/, /^load with grape$/, /^run out the/, /^fire at/, /^hold on$/, /^yes$/] },
  "will not have her people aboard, and fights with the guns": { seed: 5, opens: ["fire as they bear", "keep her on our starboard beam, a cable off"], likes: [/^repel boarders$/, /^help|^second party to|^marines to/, /^cut her clear$/, /^run out the/, /^fire at/, /^load with grape$/, /^yes$/] },
  "lays her aboard on the bow, with grape at the last": { seed: 3, opens: ["load with grape", "yes", "stand by to board", "board her on the bow"], likes: [/^clear her/, /^boarders away$/, /^second party/, /^keep her fast$/, /^hold on$/, /^yes$/] },
  "is a fool: heaves to, holds his fire and says no to everything": { seed: 6, opens: ["heave to", "cease fire"], likes: [/^no$/, /^hold on$/] },
  "does not know what to do, and asks": { seed: 2, opens: ["what do I do now?"], likes: [/^(?!resume$|next$|belay$|no$|hold on$)/], asks: true },
};
const flat = (s: string) => s.replace(/\s+/g, " ").trim();

describe.skipIf(!RUN)("an open-sea fight, played from the page alone, by a captain who", () => {
  let p: Played;
  afterEach(() => p?.close());
  for (const [name, m] of Object.entries(MINDS)) it(name, async () => {
    const tag = name.split(/[ :,]/).slice(0, 3).join("-"), log = (s: string) => { if (process.env.DECK_LOG) appendFileSync(`${process.env.DECK_LOG}.${tag}`, s + "\n"); };
    let shots = 0;
    const shot = async (what: string) => { if (shots++ < 18) await p.shot(`${tag}-${String(shots).padStart(2, "0")}-${what}`); };
    p = await playOnPage("hand-to-hand", handToHandLevel(m.seed), m.seed);
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    log(`PAPER ${flat((await p.paper())!.text)}`);
    await shot("orders");
    await p.page.keyboard.press("Escape");
    /** He asks what he should do, and gives the orders that he is told of. */
    const ask = async (): Promise<string> => {
      const told = flat(await p.say("what do I do now?")), orders = (/\(([^()]*)\)[^()]*$/.exec(told)?.[1] ?? "").split("; or ").filter((x) => x && !/^orders/.test(x));
      log(`> what do I do now?\n   ${told}`);
      let all = told;
      for (const x of orders.slice(0, 2)) { const r = await p.say(x); all += r; log(`> ${x}\n   ${flat(r)}`); }
      return all;
    };
    for (const x of m.opens) if (m.asks) await ask(); else log(`> ${x}\n   ${flat(await p.say(x))}`);
    await shot("begins");
    let ended = "", last = "", idle = 0, chose = 0, turns = 0;
    for (; turns < 120 && !ended; turns++) {
      const paper = await p.paper();
      if (paper && /killed/.test(paper.text)) { ended = paper.text; break; }
      const open = await p.alerts(), offered = open.flatMap((a) => a.answers);
      log(`-- ${turns}: ${open.map((a) => `${flat(a.text)} {${a.answers.join(" | ")}}`).join(" // ") || "nothing asked"}`);
      const pick = m.likes.map((l) => offered.find((x) => l.test(x) && x !== last)).find(Boolean);
      let said: string;
      if (pick) { said = await p.press(pick); last = pick; idle = 0; chose++; log(`[${pick}]\n   ${flat(said)}`); }
      else if (m.asks && ++idle % 6 === 0) said = await ask();
      else { said = await p.say("next"); last = ""; log(`> next\n   ${flat(said)}`); }
      if (turns % 12 === 11 || /fast, sir!|over her rail|means to board|struck down|water between/.test(said)) await shot(`t${turns}`);
    }
    log(`END after ${turns} turns, ${chose} of them answers\n${flat(ended)}\nAIM ${await p.aim()}`);
    await shot("end");
    expect(p.errors).toEqual([]);
    expect(ended).toMatch(/killed/);
  }, 1_200_000);
});
