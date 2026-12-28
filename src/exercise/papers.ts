/**
 * The career page as his own papers (the-career-frame.md, "The papers"; the-full-game.md, decided 5):
 * his commission, his name in the service, the letters kept, his accounts, the people he knows with a line
 * each on how they stand, and the ship. Never a number of standing: each hidden value is told in words by
 * bands. An account is in pounds, as accounts are.
 */
import { BACKGROUNDS, type Career, type LedgerEntry, type Yard } from "./career.ts";
import { wrap } from "./intro.ts";
import { YARDS, grudgesAt, yardFavour } from "./yards.ts";
import { spiritsOf, told } from "./treatment.ts";
import { moodWords } from "../orders/company.ts";

const ROLE = (r: string) => r.replace("-", " ");

/** How a person ashore stands with him, in words. */
export function regardLine(regard: number): string {
  if (regard >= 3) return "would do a great deal for you";
  if (regard === 2) return "speaks warmly of you";
  if (regard === 1) return "thinks well of you";
  if (regard === 0) return "knows your name, and little more";
  if (regard === -1) return "is cool towards you";
  return "has no good word for you";
}

/** How one of his own officers stands with him, in words. */
export function officerLine(regard: number): string {
  if (regard >= 4) return "would follow you anywhere";
  if (regard >= 2) return "serves you gladly, and lets it be seen";
  if (regard === 1) return "serves you willingly";
  if (regard === 0) return "serves you, and keeps his own counsel";
  if (regard === -1) return "serves you, but not gladly";
  return "serves you because he must";
}

/** His ship's company's spirits, in words. */
export function spiritsLine(n: number): string {
  if (n >= 2) return "Your people are in high heart, and would go anywhere with you.";
  if (n === 1) return "Your people are in good heart.";
  if (n === 0) return "Your people are as content as seamen ever are.";
  if (n === -1) return "Your people are sullen.";
  return "Your people are discontented, and your officers fear trouble.";
}

/** How a dockyard deals with him, in words. */
export function yardLine(favour: number): string {
  if (favour >= 2) return "does all it can for you";
  if (favour === 1) return "is ready to oblige you";
  if (favour === 0) return "deals with you as with any other";
  if (favour === -1) return "is slow with all you ask of it";
  return "makes difficulties over everything you ask";
}

export function seamanshipLine(n: number): string {
  if (n >= 2) return "The service speaks of you as a fine seaman.";
  if (n === 1) return "The service speaks of you as a sound seaman.";
  if (n === 0) return "The service has not yet made up its mind about you as a seaman.";
  if (n === -1) return "There are those in the service who doubt you as a seaman.";
  return "The service thinks you a poor seaman.";
}

export function socialLine(n: number): string {
  if (n >= 2) return "Your birth opens doors: you are well born and well connected.";
  if (n === 1) return "You are of good family, and it is known.";
  if (n === 0) return "Your family is respectable, and no more is asked.";
  if (n === -1) return "Your family is in trade, which some hold against you.";
  return "Your family is in trade, and you are not let forget it.";
}

/** A ledger entry in the papers; `who` names the person ("Mademoiselle Corlay"), else "He". */
function ledgerLine(e: LedgerEntry, who = "He"): string {
  if (e.kind === "grudge") return `${who} has not forgotten that ${e.cause}.`;
  if (e.kind === "he-owes") return who === "He" ? `You are in his debt: ${e.cause}.` : `You are in ${who}'s debt: ${e.cause}.`;
  return `${who} is obliged to you: ${e.cause}.`;
}

function yardLedgerLine(e: LedgerEntry): string {
  if (e.kind === "grudge") return `It has not forgotten that ${e.cause}.`;
  if (e.kind === "he-owes") return `You are in its debt: ${e.cause}.`;
  return `It remembers that ${e.cause}.`;
}

const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/** The boat that the yard gave him, by what she had already. */
const GIVEN: Readonly<Record<string, string>> = { "a second cutter": "a third cutter", "a launch": "a larger launch" };

/** The papers, as lines for the terminal. */
export function papers(c: Career): string[] {
  const bg = BACKGROUNDS.find((b) => b.id === c.background);
  const out: string[] = [`THE PAPERS OF ${c.name.toUpperCase()}, ${c.rank.toUpperCase()}`, ""];
  out.push(...wrap(`Commander of His Majesty's Sloop the ${c.ship.name}; commander's seniority ${c.seniority}. ${bg ? `${bg.title}: ${bg.line}.` : ""}`));
  if (c.ended) out.push("", ...wrap(`Your career has ended: you were ${c.ended}.`));
  out.push("", "YOUR NAME IN THE SERVICE");
  out.push(...wrap(socialLine(c.standing.social), "  ", "  "), ...wrap(seamanshipLine(c.standing.seamanship), "  ", "  "));
  for (const g of c.gazetted) out.push(...wrap(`Gazetted: ${g}.`, "    ", "  "));
  for (const g of c.esteem ?? []) out.push(...wrap(`Spoken of in the service: ${g}.`, "    ", "  "));
  for (const s of c.stains) out.push(...wrap(`Said of you: ${s}.`, "    ", "  "));
  out.push("", "LETTERS");
  if (!c.letters.length) out.push("  None yet kept.");
  for (const l of [...c.letters].reverse()) {
    out.push(...wrap(`${l.date}, from ${l.from} to ${l.to}:`, "    ", "  "));
    if (l.whole) { for (const p of l.lines) out.push(...wrap(p, "    ", "    ")); continue; }
    out.push(...wrap(l.lines.join(" ").replace(/\s+/g, " ").trim(), "    ", "    "));
  }
  const m = c.money;
  out.push("", "ACCOUNTS");
  out.push(`  Prize and head money owed you: ${m.owed ? pounds(m.owed) : "nothing yet condemned"}.`);
  if (m.paid) out.push(`  Prize and head money paid: ${pounds(m.paid)}.`);
  out.push(`  Your own means: ${m.private > 0 ? pounds(m.private) : "nothing beyond your pay"}.`);
  if (m.debt) out.push(`  Your debts: ${pounds(m.debt)}.`);
  out.push("", "THE PEOPLE YOU KNOW");
  for (const p of c.ashore) {
    const notes = c.ledger.filter((e) => e.who === p.id).map((e) => ledgerLine(e, p.id === "corlay" ? p.short : "He"));
    const last = p.last ? ` Last seen: ${p.last}.` : "";
    out.push(...wrap(`${p.name}, ${p.who}: ${regardLine(p.regard)}.${last} ${notes.join(" ")}`.trim(), "    ", "  "));
  }
  const yards = (Object.keys(YARDS) as Yard[]).filter((y) => yardFavour(c, y) !== 0 || c.ledger.some((e) => e.who === y));
  if (yards.length) out.push("", "THE DOCKYARDS");
  for (const y of yards) {
    const notes = [...c.ledger.filter((e) => e.who === y).map(yardLedgerLine), ...grudgesAt(c, y).map((p) => `${p.short} has friends there.`)];
    out.push(...wrap(`${YARDS[y].name}: ${yardLine(yardFavour(c, y))}. ${notes.join(" ")}`.trim(), "    ", "  "));
  }
  out.push("", "YOUR OFFICERS AND PEOPLE");
  const why = told(c);
  out.push(...wrap(`${spiritsLine(spiritsOf(c))}${why ? ` ${moodWords(why)}.` : ""}`, "  ", "  "));
  // Those of whom there is nothing yet to say are named together, and not each with the same words.
  const plain = c.people.filter((p) => officerLine(p.regard) === officerLine(0) && !c.ledger.some((e) => e.who === p.role));
  const together = plain.length > 1 ? plain : [];
  if (together.length) out.push(...wrap(`${together.map((p) => `${p.name}, ${ROLE(p.role)}`).join("; ")}: each serves you, and keeps his own counsel.`, "    ", "  "));
  for (const p of c.people.filter((x) => !together.includes(x))) {
    const notes = c.ledger.filter((e) => e.who === p.role).map((e) => ledgerLine(e));
    out.push(...wrap(`${p.name}, ${ROLE(p.role)}: ${officerLine(p.regard)}. ${notes.join(" ")}`.trim(), "    ", "  "));
  }
  out.push("", "THE SHIP");
  out.push(...wrap(`The ${c.ship.name}: ${c.ship.armament}.`, "    ", "  "));
  for (const x of c.fittings) out.push(...wrap(`Given beyond her establishment: ${GIVEN[x] ?? x}.`, "    ", "  "));
  for (const x of c.lost ?? []) out.push(...wrap(`Lost in the service, and not yet made good: the ${x}.`, "    ", "  "));
  return out;
}

