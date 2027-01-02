/**
 * M. de Kergoat asks the captain's leave (docs/design/the-wounded-first.md, "The captain's leave"; the user, 2026-12-31: "no one steps onto a Navy ship without the captain's order"). Nobody comes up out of any boat till he has
 * said yes. He may take the men as they are sent, or have the sound men first or none; that is disputed, and said a second time it is the end of it, unless he thinks better of it while a boat can reach the beach.
 */
import { readTakeHisMen } from "../../src/command/hurt-words.ts";
import type { ParseContext } from "../../src/command/context.ts";
import { describe, expect, it } from "vitest";
import { alertsOf, execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { channelNight } from "../../src/cli/channel-night.ts";
import { ferryLeft, onBeach, soldiersGone, soldiersOf } from "../../src/orders/ferry.ts";
import { inHer } from "../../src/orders/in-the-boat.ts";
import { AS_YOU_SEND, leaveWanted, SOUND_OR_NONE } from "../../src/orders/kergoat-leave.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { pause } from "../../src/time/controller.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, copy, cutter, four, inPool, jolly, say, until as goOn } from "../support/pool.ts";

const ferried = (w: World) => soldiersOf(w)!.ferried!;
/** The captain answers for himself in here. */
const until = (s: Session, done: () => boolean, minutes: number): string => goOn(s, done, minutes, null);
/** In the pool with the four ashore and met, and the men down on the beach; `order` given, and run on till he asks. */
function comes(order = "bring off the soldiers"): { s: Session; w: World; said: string } {
  const { s, w } = inPool(at(16, 15));
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
  execute(s, "autopause normal");
  const first = say(s, order), said = first + until(s, () => leaveWanted(w), 40);
  return { s, w, said };
}
/** The same, played once for each order and gone on with from there: a game for each. */
const PLAYED = new Map<string, World>();
function asked(order = "bring off the soldiers"): { s: Session; w: World } {
  if (!PLAYED.has(order)) PLAYED.set(order, comes(order).w);
  const g = copy(PLAYED.get(order)!); execute(g.s, "autopause normal"); pause(g.s.clock); return g;
}
const question = (s: Session) => alertsOf(s).find((a) => a.kind === "question");

describe("M. de Kergoat asks leave", () => {
  it("comes up alone, says how it is with his men, and asks; the clock stops, and nobody else has left the boat", () => {
    const { s, w, said } = comes();
    expect(s.clock.paused).toBe(true);
    expect(said).toMatch(/M\. de Kergoat comes up the side alone.*his men sit where they are.*de Kergoat.*a hundred and twenty of us are hurt or sick.*sixty.*Nobody will leave the boat without your order\. Have I your leave to bring them aboard, the hurt first\?"/is);
    expect(said).not.toMatch(/surgeon and three|red beard/);
    expect(ferried(w).aboard).toBe(0); expect(inHer(w, cutter(w)!)).toMatchObject({ count: 13 });
  }, 120_000);
  it("puts two answers before the captain, on the paper and among the alerts, in his own name", () => {
    const { s } = comes(), q = question(s)!;
    expect(q.who).toBe("M. de Kergoat"); expect(q.answers).toEqual([AS_YOU_SEND, SOUND_OR_NONE]); expect(q.urgent).toBe(true);
    expect(interruptPrompt(s, [], null)).toContain(AS_YOU_SEND); expect(interruptPrompt(s, [], null)).not.toMatch(/Ashby/);
    const paper = s.readings.find((r) => r.title === "M. de Kergoat")!;
    expect(paper.shows).toBe("kergoat-news"); expect(paper.buttons!.map((b) => b.line)).toEqual([AS_YOU_SEND, SOUND_OR_NONE]); expect(paper.buttons!.every((b) => b.shuts)).toBe(true);
  }, 120_000);
  it("nobody of any boat comes up while he waits, however long; he is spoken of once more, and next does not run past it", () => {
    const { s, w } = asked("send all the boats for the soldiers"); let all = "";
    expect(say(s, "next")).toMatch(/M\. de Kergoat.*leave/s); expect(say(s, "next")).toMatch(/M\. de Kergoat.*leave/s);
    for (let i = 0; i < 40; i++) all += say(s, "wait 1");
    expect(ferried(w).aboard).toBe(0); expect(leaveWanted(w)).toBe(true);
    expect(all.match(/waiting for your answer, sir/g)).toHaveLength(1);
    expect(inHer(w, cutter(w)!).count).toBe(13); expect(inHer(w, jolly(w)!).count).toBeGreaterThan(0);
    expect(question(s)?.answers).toHaveLength(2);
  }, 120_000);
  it("any other order is obeyed, and he is still waiting", () => {
    const { s, w } = asked();
    expect(say(s, "loose the fore topsail")).not.toMatch(/Kergoat/);
    say(s, "wait 1"); expect(leaveWanted(w)).toBe(true); expect(question(s)?.who).toBe("M. de Kergoat"); expect(ferried(w).aboard).toBe(0);
  }, 120_000);
});

describe("he will take them as they are sent", () => {
  for (const line of [AS_YOU_SEND, "yes", "take them as you see fit", "bring them aboard", "you have my leave", "the hurt first, then", "I'll take your men as you see fit to send them, monsieur", "tell him he may bring them aboard as he pleases"]) it(`"${line}"`, () => {
    const { s, w } = asked(), said = say(s, line);
    expect(said).toMatch(/M\. de Kergoat takes off his hat.*thank you, Captain.*big man with a red beard.*three women in plain grey gowns.*in your next boat.*midnight/s);
    expect(leaveWanted(w)).toBe(false); expect(s.clock.paused).toBe(false);
    expect(until(s, () => ferried(w).aboard === 13, 12)).toMatch(/Thirteen of the hurt up the side.*with M\. de Kergoat in her/s);
  }, 120_000);
});

describe("the sound men first, or none", () => {
  for (const line of [SOUND_OR_NONE, "no", "send the sound men first", "we will take healthy men first or no men", "Tell him that we will take healthy men first or no men", "none but the sound men", "I won't take the wounded first"]) it(`"${line}" is disputed, and asked again`, () => {
    const { s, w } = asked(), said = say(s, line);
    expect(said).toMatch(/M\. de Kergoat.*"I cannot do it, Captain.*carrying.*I could not order it if I would.*leave to bring them aboard\?"/s);
    expect(leaveWanted(w)).toBe(true); expect(s.clock.paused).toBe(true); expect(ferried(w).aboard).toBe(0);
    expect(question(s)!.answers).toEqual([AS_YOU_SEND, SOUND_OR_NONE]);
  }, 120_000);
  it("yes to that, and they come up", () => {
    const { s, w } = asked(); say(s, "no");
    expect(say(s, AS_YOU_SEND)).toMatch(/thank you, Captain/); until(s, () => ferried(w).aboard === 13, 12);
  }, 120_000);
  it("said a second time, he asks to be put on shore; the load goes back with him, and nobody else is fetched", () => {
    const { s, w } = asked("send all the boats for the soldiers"); say(s, SOUND_OR_NONE);
    const said = say(s, SOUND_OR_NONE);
    expect(said).toMatch(/M\. de Kergoat.*"Then put me on shore, Captain,.*none of us shall leave with you\."/s);
    expect(leaveWanted(w)).toBe(false); expect(question(s)).toBeUndefined(); expect(soldiersGone(w)).toBe(true); expect(ferryLeft(w)).toBe(0);
    const back = until(s, () => ferried(w).leave!.ashore === true && !boatOfficerOf(cutter(w))?.landing && !ferried(w).jolly && !ferried(w).launch, 90);
    expect(back).toMatch(/M\. de Kergoat and his men in (?:her|them)/); expect(back).toMatch(/put M\. de Kergoat and his men ashore/i);
    expect(ferried(w).aboard).toBe(0); expect(onBeach(w)).toBe(0); expect(soldiersOf(w)!.where).toBe("ashore");
    for (let i = 0; i < 20; i++) say(s, "wait 3");
    expect(ferried(w).aboard).toBe(0); expect(atRest(w)).toBe(true);
    s.dayEnded = true; expect(channelNight(s)).toMatchObject({ brought: 0, refused: true, leader: "ashore" });
  }, 240_000);
});
const atRest = (w: World) => w.ships.every((v) => !boatOfficerOf(v)?.landing) && !ferried(w).jolly && !ferried(w).launch && !ferried(w).sides && ours(w) !== undefined;

describe("the captain thinks better of it", () => {
  it("a refusal said over again is no consent", () => {
    for (const line of ["tell M. de Kergoat I won't take them as he pleases", "tell him I will not take the wounded", "I can't take his men as he sends them"]) expect(readTakeHisMen(line.toLowerCase(), { soldiers: true } as ParseContext), line).toBeNull();
    expect(readTakeHisMen("tell m. de kergoat i'll take them as he pleases", { soldiers: true } as ParseContext)).toEqual({ kind: "take-his-men" });
  });
  it("while he is still at the side, he turns round", () => {
    const { s, w } = asked(); say(s, "no"); say(s, "no"); say(s, "wait 0.5");
    expect(say(s, "tell M. de Kergoat I'll take them as he pleases")).toMatch(/M\. de Kergoat.*"As you wish, Captain/s);
    until(s, () => ferried(w).aboard === 13, 15);
  }, 120_000);
  it("later, by a boat that takes his word in; and he comes on with it coolly", () => {
    const { s, w } = asked(); say(s, "no"); say(s, "no"); until(s, () => ferried(w).leave!.ashore === true && atRest(w), 60);
    expect(say(s, "bring off the soldiers")).toMatch(/won't come|will not come/); expect(atRest(w)).toBe(true);
    expect(say(s, "tell M. de Kergoat I'll take them as he pleases")).toMatch(/shall go in with your word/);
    const said = until(s, () => ferried(w).aboard >= 13, 90);
    expect(said).toMatch(/gave M\. de Kergoat your message.*"Very well/s); expect(said).toMatch(/red beard|doctor/);
    s.dayEnded = true; expect(channelNight(s)!.refused).toBeUndefined(); expect(channelNight(s)!.brought).toBeGreaterThan(0);
  }, 240_000);
  it("not when there is no water left for a boat to come to them", () => {
    const { s, w } = asked(); say(s, "no"); say(s, "no"); until(s, () => ferried(w).leave!.ashore === true && atRest(w), 60);
    w.t = at(20, 30);
    expect(say(s, "tell M. de Kergoat I'll take them as he pleases")).toMatch(/too late.*water/s); expect(atRest(w)).toBe(true);
  }, 240_000);
});
