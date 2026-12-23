/**
 * The evening after the first command (docs/design/scenes-in-pictures.md): the captain below in his cabin, the day about
 * him, his letter to the admiral written by choices, and the admiral's answer. Three parts, all pure:
 *
 * - `dayOf`: what the finished world says of the day, and no more than her captain knows of it by that night.
 * - `Evening`, moved on by `sayEvening` with exactly what a player could type: an empty line, a number, two numbers.
 * - `eveningFrame`, what the page draws, and `eveningText`, the same evening read without a picture.
 *
 * It is a prototype beside the career's flow, not in it: nothing calls it but its own page and its own tests.
 */
import { numberWords } from "../core/words.ts";
import type { GunSide } from "../ship/guns.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import type { Career, Letter, Role } from "./career.ts";
import { firstCommandVerdict, heavyLoss, type FirstCommandVerdict } from "./first-command.ts";
import { applyEffects, prose, type Effect } from "./scenes.ts";

/**
 * The cabin's after bulkhead and its forward one, metres forward of midships (negative is aft): 2.45 and 4.9 forward of
 * the sternpost, measured off the class's deck plan (RMG J4531). A ball through her is taken to have crossed the cabin at
 * its own height: the game keeps where along her a ball went, and does not keep how high.
 */
const AFTER_BULKHEAD = -10.75;
/** The bulkhead's panels, to either side of the stove's recess, metres from the middle line. */
const PANELS = { from: 0.35, to: 1.6 };

/** A ball that came in astern and crossed the cabin. */
export interface Through {
  /** Whose gun it was, and the weight of its ball. */
  by: string;
  pounder: number;
  /** Where it crossed the after bulkhead: which side of the middle line, and how far from it (m). */
  side: GunSide;
  off: number;
  /** It went the length of her: past the foremost gun's place. */
  length: boolean;
}

/** The day, as her captain has it by that evening. */
export interface Day {
  ship: string;
  /** How it ended: by the evening fog, by making for port, or with nothing left to do. */
  ended: "fog" | "port" | "done";
  killed: number;
  wounded: number;
  /** A fifth of her people or more. */
  heavy: boolean;
  /** The escorts that struck, those a boat took possession of, and those that never struck. */
  struck: string[];
  boarded: string[];
  away: string[];
  /** Merchantmen in his hands; those that had struck and made off; prizes the enemy had back. */
  merchants: string[];
  ran: string[];
  retaken: string[];
  /** Minutes from the first ball to strike either ship to the first escort's colours coming down. */
  fought?: number;
  /** Balls in at her stern; holes at the waterline. */
  raked: number;
  leaks: number;
  /** Our own guns dismounted, and how long after daybreak the first ball struck (min). */
  guns: number;
  opened?: number;
  through?: Through;
  /** Guns fired under a false flag, or none. */
  falseColours?: "none" | "French";
  verdict: FirstCommandVerdict;
}

const rigs: Record<string, string> = { "French gun-brig": "gun-brig", "armed lugger": "lugger", "chasse-marée": "chasse-marée" };
const rigged = (d: Rigged, name: string) => `${d.rigs[name] ?? "vessel"} ${name}`;
interface Rigged extends Day { rigs: Record<string, string> }

/** What the world says of the day; null when he has no cabin to go down to (the sloop taken, or the day not done). */
export function dayOf(w: World): Rigged | null {
  const c = w.convoy;
  if (!c || !c.ended || c.ended === "taken") return null;
  const us = ours(w), r = us.rulings, vessels = c.vessels;
  const vessel = (id: string) => w.ships.find((v) => v.id === id);
  const name = (id: string) => vessel(id)?.ship.name ?? id;
  const names = (p: (x: (typeof vessels)[number]) => boolean) => vessels.filter(p).map((x) => name(x.id));
  const beaten = (id: string) => vessel(id)?.rulings?.beaten;
  const escorts = c.vessels.filter((x) => x.role === "escort");
  const hits = [us, ...escorts.map((x) => vessel(x.id))].flatMap((v) => (v?.rulings?.log ?? []).map((l) => l.t));
  const first = Math.min(...escorts.map((x) => beaten(x.id)?.t ?? Infinity));
  const through = throughCabin(w, us);
  return {
    ship: us.ship.name,
    ended: c.ended === "fog" ? "fog" : c.ended === "made-port" ? "port" : "done",
    killed: r?.killed ?? 0, wounded: r?.wounded ?? 0, heavy: heavyLoss(w),
    struck: names((x) => x.role === "escort" && !!beaten(x.id)),
    boarded: names((x) => x.role === "escort" && x.state === "taken"),
    away: names((x) => x.role === "escort" && !beaten(x.id) && x.state !== "taken"),
    merchants: names((x) => x.role === "merchant" && x.state === "taken"),
    ran: names((x) => x.role === "merchant" && !!x.ranAfterStriking && x.state !== "taken" && !x.retakenBy),
    retaken: names((x) => !!x.retakenBy && x.state !== "taken"),
    ...(Number.isFinite(first) && hits.length ? { fought: Math.max(1, Math.round((first - Math.min(...hits)) / 60)) } : {}),
    raked: (r?.log ?? []).filter((l) => l.kind === "through" && l.rakedFrom === "astern").length,
    leaks: r?.holes?.length ?? 0, guns: r?.dismounted?.length ?? 0,
    ...(hits.length ? { opened: Math.round(Math.min(...hits) / 60) } : {}),
    ...(through ? { through } : {}),
    ...(c.firedUnderFalseColours ? { falseColours: c.firedUnder === "none" ? "none" as const : "French" as const } : {}),
    verdict: firstCommandVerdict(w),
    rigs: Object.fromEntries(c.vessels.map((x) => [name(x.id), Object.entries(rigs).find(([k]) => vessel(x.id)?.cls.name.startsWith(k))?.[1] ?? "vessel"])),
  };
}

/** The first ball in at her stern whose line crossed the after bulkhead's panels, if there was one. */
function throughCabin(w: World, us: Vessel): Through | undefined {
  for (const l of us.rulings?.log ?? []) {
    if (l.kind !== "through" || l.rakedFrom !== "astern" || !l.sweep) continue;
    const { from, to } = l.sweep;
    if (to.x <= AFTER_BULKHEAD || from.x >= AFTER_BULKHEAD) continue;
    const y = from.y + ((to.y - from.y) * (AFTER_BULKHEAD - from.x)) / (to.x - from.x);
    if (Math.abs(y) < PANELS.from || Math.abs(y) > PANELS.to) continue;
    const by = w.ships.find((v) => v.id === l.by);
    // Her long guns' weight: the ball that rakes a ship from end to end is a long gun's.
    const pounder = Math.max(0, ...(by?.cls.armament ?? []).filter((g) => !/carronade/i.test(g.kind)).map((g) => Number(/\d+/.exec(g.kind)?.[0] ?? 0)));
    return { by: by?.ship.name ?? l.by, pounder, side: y >= 0 ? "starboard" : "larboard", off: Math.abs(y), length: to.x > us.cls.hull.lwl * 0.4 };
  }
  return undefined;
}

// ---------------------------------------------------------------- the evening

export type Beat = "below" | "about" | "how" | "whom" | "fault" | "ask" | "seal" | "answer" | "done";
type How = "plain" | "full" | "modest";

export interface Evening {
  beat: Beat;
  day: Rigged;
  career: Career;
  how?: How;
  named?: Role[];
  fault?: "told" | "left";
  asked?: boolean;
}

export const startEvening = (career: Career, day: Rigged): Evening => ({ beat: "below", day, career });

const HOWS: [How, string][] = [
  ["plain", "Plainly, as the service writes."],
  ["full", "Fully, every move of it."],
  ["modest", "Modestly, giving the credit to the people."],
];
const NAMED: Role[] = ["first-lieutenant", "second-lieutenant", "master", "surgeon"];

/** The evening after one line typed. A line it does not take leaves it as it was. */
export function sayEvening(e: Evening, line: string): Evening {
  const s = line.trim(), n = Number(s);
  switch (e.beat) {
    case "below": return s ? e : { ...e, beat: "about" };
    case "about": return s ? e : { ...e, beat: "how" };
    case "how": return HOWS[n - 1] ? { ...e, how: HOWS[n - 1]![0], beat: "whom" } : e;
    case "whom": {
      const ns = [...new Set(s.split(/[\s,]+|and/).filter(Boolean).map(Number))], none = NAMED.length + 1;
      const next: Beat = faultOf(e.day) ? "fault" : "ask";
      if (ns.length === 1 && ns[0] === none) return { ...e, named: [], beat: next };
      if (!ns.length || ns.length > 2 || ns.some((k) => !NAMED[k - 1])) return e;
      return { ...e, named: ns.sort().map((k) => NAMED[k - 1]!), beat: next };
    }
    case "fault": return n === 1 || n === 2 ? { ...e, fault: n === 1 ? "told" : "left", beat: "ask" } : e;
    case "ask": return n === 1 || n === 2 ? { ...e, asked: n === 2, beat: "seal" } : e;
    case "seal": return s ? e : { ...e, beat: "answer" };
    case "answer": return s ? e : { ...e, beat: "done", career: written(e) };
    case "done": return e;
  }
}

// ---------------------------------------------------------------- the words

const listed = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n: number) => (n ? numberWords(n) : "none");
/** Minutes, as a man says them in a letter. */
const spell = (m: number) => (m < 60 ? `${numberWords(Math.round(m / 5) * 5 || m)} minutes` : m < 75 ? "an hour and more" : m < 100 ? "an hour and a half" : `${numberWords(Math.round(m / 60))} hours`);
const person = (c: Career, r: Role) => c.people.find((p) => p.role === r)!;

/** The one thing in the day a captain would rather not write, the worst first. */
export function faultOf(d: Rigged): { what: string; told: string; asks: string } | null {
  if (d.falseColours) {
    const under = d.falseColours === "none" ? "no colours" : "French colours";
    return { what: `The sloop's guns were fired under ${under}`, told: `I must also acquaint you that the sloop's guns were fired while ${d.falseColours === "none" ? "no" : "French"} colours were flying. The order was mine.`, asks: "" };
  }
  if (d.retaken.length) return { what: `The ${listed(d.retaken)} was yours, and the enemy has her back`, told: `The ${listed(d.retaken)}, which I had taken, was retaken with her prize crew. I left her too weakly manned and too far from me, and the fault of it is mine.`, asks: `I hear of a prize crew of yours in French hands. I did not hear of it from you.` };
  if (d.away.length) {
    const n = listed(d.away);
    return { what: `The ${n} got away`, told: `That the ${n} is not in my hands also is my own fault. I make no excuse for it.`, asks: `Your orders spoke of two escorts, and your letter of one. What became of the ${n} I have had to ask of others.` };
  }
  if (d.struck.length && !d.boarded.length) {
    const it = d.struck.length > 1 ? "them" : "her";
    return { what: `${cap(num(d.struck.length))} struck to you, and you took possession of ${d.struck.length > 1 ? "neither" : "nothing"}`, told: `I had not a boat away in time to take possession of ${it}, and that is my own fault.`, asks: `They struck, you say. You do not say where they are now, and I should have liked to be told.` };
  }
  if (d.ran.length) {
    const n = listed(d.ran), one = d.ran.length === 1;
    return { what: `The ${n} struck, and made off while you were engaged`, told: `The ${n}, having struck, made off while I was engaged. I left no boat by ${one ? "her" : "them"}, and ought to have.`, asks: `I am told ${one ? "a merchantman" : `${num(d.ran.length)} merchantmen`} struck to you and sailed away again. It is not in your letter.` };
  }
  return null;
}

/** One paragraph on the sheet: what it is, for its place and its hand. */
export interface Paragraph { kind: "head" | "salute" | "body" | "close" | "sign"; words: string }

/** His letter as far as he has written it. */
export function letterOf(e: Evening): Paragraph[] {
  const d = e.day, c = e.career, out: Paragraph[] = [
    { kind: "head", words: `His Majesty's Sloop ${d.ship}, ${d.ended === "port" ? "at sea" : "off Ushant"}, April 1796.` },
    { kind: "salute", words: "Sir," },
  ];
  if (e.beat === "below" || e.beat === "about") return [];
  const opening = "I have the honour to acquaint you that at daybreak this morning, the fog breaking, His Majesty's sloop under my command fell in with a French convoy scattered by the late gale.";
  out.push({ kind: "body", words: opening });
  if (!e.how) return out;
  out.push({ kind: "body", words: told(d, e.how) });
  const loss = d.killed + d.wounded ? `Our loss is ${num(d.killed)} killed and ${num(d.wounded)} wounded.` : "I am happy to say the sloop has not lost a man.";
  out.push({ kind: "body", words: `${loss}${d.killed + d.wounded ? " The surgeon's list goes with this." : ""}` });
  if (!e.named) return out;
  out.push({ kind: "body", words: e.named.length ? e.named.map((r, i) => praise(d, c, r, i === 0)).join(" ") : "Every officer and man did his duty, and I will not name one above the rest." });
  const fault = faultOf(d);
  if (e.fault === "told" && fault) out.push({ kind: "body", words: fault.told });
  if (e.asked === undefined) return out;
  if (e.asked) out.push({ kind: "body", words: `I beg that ${person(c, "first-lieutenant").short} may have the step his conduct has earned.` });
  out.push({ kind: "close", words: "I have the honour to be, Sir, your most obedient humble servant," }, { kind: "sign", words: c.name });
  return out;
}

/** The action, told in one of three ways. The facts are the same in all of them. */
function told(d: Rigged, how: How): string {
  const time = d.fought ? spell(d.fought) : "a short action", gone = d.away.length ? listed(d.away.map((n) => rigged(d, n))) : "";
  const struck = listed(d.struck.map((n) => rigged(d, n))), one = d.struck.length === 1, first = d.struck[0];
  const prizes = d.boarded.length ? (d.boarded.length === d.struck.length ? `, and ${d.boarded.length === 1 ? "is" : "both are"} in my possession` : `, and I have possession of the ${listed(d.boarded)}`) : "";
  const merchants = d.merchants.length ? ` The ${listed(d.merchants.map((n) => rigged(d, n)))} ${d.merchants.length === 1 ? "is" : "are"} taken also.` : "";
  const fog = d.ended === "fog" ? "the evening fog" : "the haze";
  const off = gone ? ` The ${gone} hauled off, and was lost to sight in ${fog}.` : "";
  if (!d.struck.length) {
    const tried = d.fought || d.killed + d.wounded ? "I brought the escort to action, but could not make any of them strike" : "I could not bring the escort to action";
    return `${tried}.${merchants}${off}`;
  }
  switch (how) {
    case "plain":
      return `I closed with the escort, and after ${time} the ${struck} struck${prizes}.${merchants}${off}`;
    case "full": {
      const when = d.opened === undefined ? "" : ` ${cap(spell(d.opened))} after daybreak`;
      const raked = d.raked ? ` She raked us as we closed, ${d.raked === 1 ? "one ball" : `${num(d.raked)} balls`} coming in at the stern${d.through?.length ? " and one going the length of the sloop" : ""};` : "";
      const second = one ? "" : ` The ${rigged(d, d.struck[1]!)} struck in her turn.`;
      const harm = [d.guns ? `${num(d.guns)} of our guns dismounted` : "", d.leaks ? `${num(d.leaks)} shot at the water's edge, which the carpenter has in hand` : ""].filter(Boolean);
      return `${when ? `${when.trim()} we` : "We"} were engaged with the ${rigged(d, first!)}.${raked}${raked ? " but" : ""} ${raked ? "we" : "We"} kept our fire upon her until, ${time} from the first shot, her colours came down.${second}${d.boarded.length ? ` A boat took possession of ${d.boarded.length === 1 ? "her" : "both"}.` : ""}${harm.length ? ` We have ${listed(harm)}.` : ""}${merchants}${off}`;
    }
    case "modest":
      return `For ${time} the people stood to their guns as if they had been years together, and it is to them, and not to me, that the ${struck} struck${prizes}.${merchants}${off}`;
  }
}

function praise(d: Rigged, c: Career, r: Role, first: boolean): string {
  const who = person(c, r).short;
  switch (r) {
    case "first-lieutenant": return `${who}, my first lieutenant, kept the guns served and the sloop in order from first to last${first ? ", and I beg leave to name him to you" : ""}.`;
    case "second-lieutenant": return d.boarded.length ? `${who}, second lieutenant, had a boat alongside the ${d.boarded[0]} almost before she had done firing.` : `${who}, second lieutenant, fought the after guns with great spirit.`;
    case "master": return `${who}, the master, laid the sloop where I wished her every time I asked it.`;
    default: return d.wounded ? `${who}, surgeon, has had ${num(d.wounded)} wounded through his hands since the forenoon, and has not sat down.` : `${who}, surgeon, was ready for work he did not have.`;
  }
}

/** The admiral's answer, which follows the day and the letter both. */
export function answerOf(e: Evening): Paragraph[] {
  const d = e.day, c = e.career, fault = faultOf(d), p: string[] = [];
  if (d.falseColours) {
    return [
      { kind: "salute", words: "Sir," },
      { kind: "body", words: `You are superseded in the command of the ${d.ship}, and are to strike your pennant and come ashore.` },
      { kind: "body", words: `To fire ${d.falseColours === "none" ? "without first showing his colours" : "under false colours"} is a thing the service will not forgive in any officer, whatever else was done that day.${e.fault === "told" ? " I have marked that you told me of it yourself. It alters nothing, but I have marked it." : " I had it from the prisoners, sir, and not from you."}` },
      { kind: "sign", words: "E. Carrow" },
    ];
  }
  switch (d.verdict) {
    case "par": p.push("I have read your letter with great satisfaction, and it goes to the Admiralty tonight for the Gazette. A creditable first command."); break;
    case "below": p.push("I have read your letter, and send it to the Admiralty for the Gazette. One of the escort struck is something. I had hoped to hear of both."); break;
    case "nothing": p.push("I have read your letter, and am disappointed. A French convoy lay scattered before you in daylight."); break;
    default: p.push(`I note your letter. Something has been done; but a convoy scattered${d.struck.length ? " and its escort crippled offered more" : " before you offered more"}.`);
  }
  if (e.how === "plain") p.push("It is the right length. I wish more officers would find it.");
  else if (e.how === "full") p.push(d.verdict === "par" || d.verdict === "below" ? "It is longer than I like, and the printer will like it the better for that." : "It is a long letter for what is in it.");
  else if (d.struck.length) p.push("You give your people the whole of it. I read it twice to learn what you had done yourself.");
  if (fault && e.fault === "told") p.push(d.away.length ? `You tell me of the ${listed(d.away)} before I could ask. I had rather have that from an officer than the lugger.` : "You tell me the worst of it yourself, before I could ask. I have noted the fault, and I have noted that.");
  else if (fault && e.fault === "left") p.push(fault.asks);
  if (d.heavy) p.push(`I am sorry for your people. ${cap(num(d.killed))} killed is a great many out of a sloop. Write to their families in your own hand; they will know a clerk's.`);
  const ashby = person(c, "first-lieutenant").short;
  if (e.asked) p.push(d.verdict === "par" || d.verdict === "below" ? `${ashby}'s name goes up to their Lordships with mine under it. Do not ask me again this year.` : `As to ${ashby}, bring me something to ask it on.`);
  else p.push("You ask for nothing, which I have remarked.");
  const paras = p.length > 3 ? [p.slice(0, 2).join(" "), ...p.slice(2)] : p;
  return [{ kind: "salute", words: "Sir," }, ...paras.map((words) => ({ kind: "body" as const, words })), { kind: "close", words: "I am, sir, your obedient humble servant," }, { kind: "sign", words: "E. Carrow" }];
}

/** The evening written into the career, once the answer has been read. */
function written(e: Evening): Career {
  const d = e.day, letter = (ps: Paragraph[], from: string, to: string, date: string): Letter => ({ date, from, to, lines: ps.map((x) => x.words) });
  const effects: Effect[] = [
    ...(e.named ?? []).map((r) => ({ regard: r, by: 1 })),
    ...(e.asked ? [{ regard: "first-lieutenant", by: 1 }] : [{ regard: "carrow", by: 1 }]),
    ...(e.fault === "left" ? [{ ledger: { who: "first-lieutenant", kind: "he-owes" as const, cause: `he kept the log of that day, and has said nothing of what your letter left out: ${lower(faultOf(d)!.what)}` } }] : []),
    { letter: letter(letterOf(e), e.career.name, "Admiral Sir Edmund Carrow", "April 1796") },
    { letter: letter(answerOf(e), "Admiral Sir Edmund Carrow", e.career.name, "May 1796") },
  ];
  return applyEffects(e.career, effects, "first-command-evening");
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- what is drawn, and what is read

/** What stands in the room. Everything here is something he can see. */
export interface RoomShows {
  hole: boolean;
  ensign: boolean;
  /** One, whether one escort was boarded or both: the words tell of the other. */
  sword: boolean;
  stove: boolean;
  /** The pumps going, heard and not seen. */
  pumps: boolean;
  /** The morning the answer comes, in harbour. */
  day: boolean;
}
export interface Thing { id: string; name: string; words: string }

export interface EveningFrame {
  beat: Beat;
  place: string;
  lines: string[];
  room: RoomShows;
  things: Thing[];
  /** The surgeon's list, as he wrote it. */
  list: string[];
  sheet: Paragraph[];
  question?: string;
  choices?: string[];
  /** How many of the choices may be taken together. */
  pick?: number;
  answer?: Paragraph[];
  /** The sealing, a step at a time: what he does, and what is seen when he has done it. */
  steps?: { act: string; words: string }[];
  /** How the letter is directed, on its outside. */
  cover?: string[];
  /** A note in his own hand, only of what he would plainly know. */
  note?: string;
}

export function eveningFrame(e: Evening): EveningFrame {
  const d = e.day, late = e.beat === "answer" || e.beat === "done", fault = faultOf(d);
  const ashby = person(e.career, "first-lieutenant").short;
  const f: EveningFrame = {
    beat: e.beat, place: late ? `The ${d.ship}, Hamoaze, May 1796` : `The ${d.ship}, ${d.ended === "port" ? "standing in for Plymouth" : "off Ushant"}, an evening in April 1796`,
    lines: [], room: { hole: !!d.through, ensign: d.boarded.length > 0, sword: d.boarded.length > 0, stove: !d.heavy, pumps: d.leaks > 0 && !late, day: late },
    things: late ? [] : thingsOf(e), list: listOf(d), sheet: letterOf(e),
  };
  switch (e.beat) {
    case "below":
      f.lines = [d.heavy ? "They have carried the last of them below. You go down to your own cabin, because there is nothing left on deck that needs you, and a letter that does."
        : `The ${d.ended === "fog" ? "fog has come down" : "light is going"} and the watch is set. You go below, and for the first time today nobody follows you.`];
      break;
    case "about": f.lines = ["The clerk has laid out paper and gone. Sir Edmund will want it by the first boat."]; break;
    case "how": f.question = "How will you tell it?"; f.choices = HOWS.map(([, s]) => s); break;
    case "whom":
      f.question = "Whom will you name? Two at the most: a letter that praises everyone praises nobody.";
      f.choices = [...NAMED.map((r) => `${person(e.career, r).short}, ${r.replace("-", " ").replace("master", "the master").replace("surgeon", "the surgeon").replace(/^(first|second)/, "$1")}.`), "Nobody. They all did their duty."];
      f.pick = 2;
      break;
    case "fault": f.lines = [`${fault!.what}. It is in the log, and ${ashby} keeps the log.`]; f.question = "Will the letter say so?"; f.choices = ["Tell it, and take it on yourself.", "Leave it out."]; break;
    case "ask": f.question = "Will you ask for anything?"; f.choices = ["Ask for nothing.", `Ask a step for ${ashby}.`]; break;
    case "seal": 
      f.lines = ["It is written. Read it over once, and let it go."];
      f.steps = [
        { act: "Fold it", words: "In three, with the writing inward." },
        { act: "Melt the wax", words: "The stick held to the candle, and let run." },
        { act: "Put your seal to it", words: "The seal was new in April, with the commission. This is the first use you have made of it for anything that mattered." },
        { act: "Turn it over, and direct it", words: "" },
      ];
      f.cover = ["To", "Admiral Sir Edmund Carrow, K.B.", "Plymouth"];
      break;
    case "answer": f.lines = [d.through ? "Three weeks at Plymouth. The carpenter has put new deal where the shot came in, and nobody has painted it. The boat brings an answer." : "Three weeks at Plymouth, and the boat brings an answer."]; f.answer = answerOf(e); break;
    case "done": f.answer = answerOf(e); f.lines = ["You put it away with your papers."]; f.note = e.fault === "left" ? `${ashby} asked if I had heard from the Admiral. I said that I had.` : e.named?.includes("first-lieutenant") || e.asked ? `${ashby} has read the letter. He said nothing, and has had the gig painted.` : undefined; break;
  }
  if (!f.note) delete f.note;
  return f;
}

const listOf = (d: Rigged) => ["A List of Killed and Wounded", `on board His Majesty's Sloop ${d.ship}`, `Killed, ${d.killed}`, `Wounded, ${d.wounded}`, `Total, ${d.killed + d.wounded}`, "Alexr Rennie, Surgeon"];

function thingsOf(e: Evening): Thing[] {
  const d = e.day, out: Thing[] = [], rennie = person(e.career, "surgeon").short, brand = person(e.career, "coxswain").short;
  const down = d.killed + d.wounded;
  out.push({ id: "list", name: "the surgeon's list", words: down ? `${rennie}'s list. ${cap(num(d.killed))} killed, ${num(d.wounded)} wounded. He writes a small upright hand, and has added it up twice.` : `${rennie}'s list, with nobody on it. He has signed it all the same.` });
  if (d.through) out.push({ id: "ball", name: "a round shot", words: `A French ${numberWords(d.through.pounder)}-pounder's ball.${d.through.length ? ` It came in at the stern and went the length of her. ${brand} found it right forward, and thought you would like to have it.` : ` ${brand} found it, and thought you would like to have it.`}` });
  if (d.through) out.push({ id: "hole", name: "the shot hole", words: `The ${d.through.by} did that. The ball came through the bread-room and out over your table. You were on deck. It is the only window you have ever had down here.` });
  if (d.boarded.length) out.push({ id: "ensign", name: "an ensign", words: `The ${d.boarded[0]}'s colours${d.boarded[1] ? `, with the ${d.boarded[1]}'s under them` : ""}. It is good bunting, and smells of smoke.` });
  if (d.boarded.length) out.push({ id: "sword", name: "a sword", words: `${d.boarded[1] ? `The ${d.boarded[0]}'s captain's` : "Her captain's"}. It was offered properly, hilt first, and you did not know what to say, and took it.${d.boarded[1] ? ` The ${d.boarded[1]}'s captain had put his over the side before the boat came, and begged your pardon for it.` : ""}` });
  out.push({ id: "stove", name: "the stove", words: d.heavy ? "It was put out when she cleared for action. Nobody has thought of lighting it." : "It was put out when she cleared for action. The steward has it going again." });
  out.push({ id: "wine", name: "a glass of madeira", words: "The steward poured it, set it down where you would see it, and went away." });
  out.push({ id: "watch", name: "your watch", words: "A quarter past seven. You had taken it for midnight." });
  out.push({ id: "log", name: "the log", words: `The deck log, for the letter. It is in ${person(e.career, "first-lieutenant").short}'s writing from ${d.heavy ? "the first shot onward" : "daybreak to dusk"}, and there is not a blot in it.` });
  return out;
}

/** The evening read without a picture: everything the page draws that has words. */
export function eveningText(e: Evening): string[] {
  const f = eveningFrame(e), out = [f.place, "", ...prose(...f.lines)];
  if (f.beat === "about") for (const t of f.things) out.push("", ...prose(`${cap(t.name)}. ${t.words}`));
  const paper = (ps: Paragraph[]) => ps.flatMap((p) => ["", ...prose(p.words).map((l) => `  ${l}`)]);
  if (f.sheet.length && f.beat !== "answer" && f.beat !== "done") out.push("", "Your letter:", ...paper(f.sheet));
  if (f.answer) out.push("", "The Admiral's answer:", ...paper(f.answer));
  if (f.note) out.push("", ...prose(f.note));
  if (f.cover) out.push("", ...prose("Folded in three, sealed with your own seal, and directed on the outside:"), "", ...f.cover.map((l) => `  ${l}`));
  if (f.question) out.push("", f.question);
  for (const [i, c] of (f.choices ?? []).entries()) out.push(`${i + 1}. ${c}`);
  if (f.pick) out.push("(One number, or two.)");
  else if (!f.choices && f.beat !== "done") out.push("", "(Enter to go on.)");
  return out;
}
