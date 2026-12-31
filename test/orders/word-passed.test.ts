/** Two plain orders that ask for what is done already (mission-2-newcomer-3.md; the user's coordinator, 2026-12-31): the surgeon told to be ready, and the boat's officer to wait for Mademoiselle Corlay's hand. Nothing in the game is changed by either. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { FOUND } from "../../src/orders/hurt-first.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, four, inPool, lightAnswered, say } from "../support/pool.ts";

const read = (w: World, line: string): unknown => { const r = interpretOffline(line, contextFor(w)); return r.unresolved || r.reply.kind !== "directive" ? null : r.reply.directive.intent; };
const SURGEON = { kind: "word", to: "surgeon" }, HAND = { kind: "word", to: "her-hand" };
/** Nothing done by it: the world the same but for what was said in it. */
const same = (w: World, act: () => string): string => { const of = () => JSON.stringify([ours(w).quarters, ours(w).boats, ours(w).order, ours(w).crew.helm, w.shoreParties, w.lanterns, w.t]), was = of(), said = act(); expect(of()).toBe(was); return said; };
const sham = () => { const s = createSession(SCENARIOS["sham-fight"]!.create(1), { autoPause: "off" }); return { s, w: s.clock.world }; };
function known(w: World, aboard: number): void {
  const p = soldiersOf(w)!, f = p.ferried!;
  p.count = FOUND.count; f.hurt = FOUND.hurt; delete f.unknown; f.aboard = aboard; f.hurtAboard = Math.min(aboard, FOUND.hurt); f.leader = "ashore";
}

describe("the surgeon told to be ready", () => {
  it.each(["tell the surgeon to get ready", "warn the surgeon", "have the surgeon stand by", "Tell Mr Rennie to be ready for the wounded", "send word to the surgeon", "get the surgeon ready", "let the surgeon know", "pass the word for the surgeon to make ready", "the surgeon is to stand by"])("%s: is read, at sea and in the channel", (line) => {
    expect(read(sham().w, line)).toEqual(SURGEON); expect(read(inPool().w, line)).toEqual(SURGEON);
  });
  it.each(["tell the surgeon to come on deck", "what does the surgeon say?", "how many men have we lost?", "send the wounded below to the surgeon", "stand by to tack"])("%s: is not", (line) => expect(read(sham().w, line)).not.toEqual(SURGEON));
  it("beats to quarters for nobody, and says so", () => {
    const { s, w } = sham(), said = same(w, () => say(s, "tell the surgeon to get ready"));
    expect(said).toMatch(/^First lieutenant: .*surgeon.*told, sir.*nobody else to quarters/i); expect(ours(w).quarters).toBeFalsy();
  });
  it("at quarters his place is below, and he is on his way to it, or there", () => {
    const { s, w } = sham(); say(s, "beat to quarters");
    expect(same(w, () => say(s, "warn the surgeon"))).toMatch(/going down to the cockpit/);
    w.t = ours(w).quarters!.readyAt; expect(say(s, "warn the surgeon")).toMatch(/in the cockpit.*ready/);
    ours(w).rulings = { ...ours(w).rulings!, wounded: 3 }; w.damage = "real"; expect(say(s, "warn the surgeon")).toMatch(/wounded.*already/);
  });
  it("may be joined to an order", () => { const { s, w } = sham(), said = say(s, "beat to quarters, and warn the surgeon"); expect(ours(w).quarters).toBeTruthy(); expect(said).toMatch(/cockpit/); });
  it("in the pilot's channel, by name, and nothing told of the hurt before their officer has told it", () => {
    const { s, w } = inPool(), said = same(w, () => say(s, "tell the surgeon to get ready"));
    expect(said).toMatch(/Mr Rennie/); expect(said).not.toMatch(/hurt|a hundred/);
  });
  it("with the hurt to come he makes ready for them, and with some aboard he is at work", () => {
    const { s, w } = inPool(); Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    known(w, 0); expect(same(w, () => say(s, "tell the surgeon to get ready"))).toMatch(/Mr Rennie.*a hundred and twenty.*make ready/);
    known(w, 40); expect(say(s, "tell the surgeon to get ready")).toMatch(/Mr Rennie.*forty.*eighty more/);
    known(w, 120); expect(say(s, "tell the surgeon to get ready")).toMatch(/Mr Rennie.*a hundred and twenty/); expect(say(s, "warn the surgeon")).not.toMatch(/more/);
  });
});

describe("the boat's officer told to wait for her hand", () => {
  it.each(["tell him to wait for Mademoiselle Corlay's hand", "tell Mr Lisle to wait for her hand", "he is to wait for Mademoiselle Corlay's signal", "wait for Mademoiselle Corlay's hand", "keep the others in the boat till she shows her hand", "have him wait until she holds up her hand", "tell him to wait for the young woman's hand"])("%s: is read", (line) => expect(read(inPool().w, line)).toEqual(HAND));
  it.each(["tell the cutter to wait for our signal", "wait for the light", "tell him to wait", "keep the soldiers in the boat"])("%s: is not", (line) => expect(read(inPool().w, line)).not.toEqual(HAND));
  it("and where there is no landing it is nothing to anybody", () => expect(read(sham().w, "tell him to wait for her hand")).toBeNull());
  it("before the light: it is what he does, if their friends are there, and the light is to be waited for", () => {
    const { s, w } = inPool(at(17)), said = same(w, () => say(s, "tell him to wait for Mademoiselle Corlay's hand"));
    expect(said).toMatch(/Ashby, first lieutenant: .*Mr Lisle.*by herself.*keeps the others in the boat.*her hand/s); expect(said).toMatch(/\(wait for the light\)$/);
    expect(said).not.toMatch(/entry|pool/);
  });
  it("with the light seen and not answered, the answer is the order to give", () => {
    const { s, w } = inPool(at(17, 45)); lightAnswered(w); delete w.lanterns![0]!.answered;
    expect(say(s, "tell him to wait for Mademoiselle Corlay's hand")).toMatch(/\(answer with one light\)$/);
  });
  it("with it answered there is nothing more to order", () => {
    const { s, w } = inPool(at(17, 45)); lightAnswered(w);
    const said = say(s, "tell him to wait for Mademoiselle Corlay's hand"); expect(said).toMatch(/keeps the others in the boat/); expect(said).not.toMatch(/\([a-z ]+\)$/);
  });
  it("away with them, he has it already, and can only be called back", () => {
    const { s, w } = inPool(at(17, 45)); lightAnswered(w); Object.assign(four(w), { where: "boat", boat: "first-cutter" });
    expect(say(s, "tell him to wait for Mademoiselle Corlay's hand")).toMatch(/Mr Lisle.*no word of ours.*\(recall the cutter\)$/s);
  });
  it("ashore, what was done", () => {
    const { s, w } = inPool(at(17, 45)); lightAnswered(w); Object.assign(four(w), { where: "ashore", place: "cove", met: true });
    expect(say(s, "tell him to wait for Mademoiselle Corlay's hand")).toMatch(/He did, sir/);
    four(w).met = false; expect(say(s, "tell him to wait for Mademoiselle Corlay's hand")).toMatch(/nobody.*to meet them/);
  });
});
