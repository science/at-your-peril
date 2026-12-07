/**
 * The letters at the close of a day of working up (docs/design/working-up.md, model 4), generated
 * from the day's results and the saved progress, as exercise/orders.ts generates the orders.
 *
 * The Port Admiral writes after any day on which an exercise was attempted: how each went against
 * the time allowed, what happened on passage, and what still wants doing before he can report her
 * ready. When a part of working up is done he sends her on to the next; when every part is done,
 * the Secretary of the Admiralty writes too, directing her to join the Channel Fleet. The prose is coded and works
 * offline; the game master can rewrite it later from the same facts.
 */
import type { World } from "../orders/world.ts";
import { sectionName } from "../ship/ship.ts";
import type { Board, BoardStation } from "./board.ts";
import { allPartsDone, BOARD_STATIONS, PARTS } from "./parts.ts";
import { allowedWords, timeWords } from "./orders.ts";
import { progressAfter, type Letter, type Progress } from "./progress.ts";
import type { TaskResult } from "./result.ts";
import { ours } from "../orders/world.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "a, b and c". */
function andList(xs: readonly string[]): string {
  return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

function boardOf(world: World): Board {
  if (!world.board) throw new Error("not on the working-up board");
  return world.board;
}

/** The progress as it will stand at the close of today, before any letter. */
function progressToday(b: Board): Progress {
  return progressAfter(b.progress, b.day, b.wind, b.results);
}

const called = (b: Board, trial: string) => b.stations.find((s) => s.id === trial)?.called ?? trial;

/** ", with a buoy touched", ", with two buoys touched". */
function touchWords(n: number): string {
  if (!n) return "";
  return n === 1 ? "a buoy touched" : `${["", "", "two", "three", "four", "five"][n] ?? n} buoys touched`;
}

/** What the Port Admiral says of one attempt. */
function ofResult(world: World, b: Board, r: TaskResult): string {
  const name = called(b, r.trial);
  const allowed = r.limit !== null ? `the ${allowedWords(r.limit)} allowed` : null;
  const touched = r.lead ? "" : touchWords(r.touches);
  if (r.accomplished) {
    const opinion = r.grade === "satisfactory" ? "which is satisfactory" : `which I consider ${r.grade}`;
    return `${cap(name)} was performed in ${timeWords(r.total!)}${touched ? `, with ${touched}` : ""}${r.lead ? leadCounted(r) : ""}${allowed ? `, inside ${allowed}` : ""}, ${opinion}.${r.lead ? leadFaults(r) : ""}`;
  }
  switch (r.reason) {
    case "boat stove":
      return `In ${name}, your boat was stove in hoisting her out, and the exercise could not be performed. You will report to the Master Shipwright for another.`;
    case "outside the time":
      return `${cap(name)} took ${timeWords(r.total!)}${touched ? `, the time for ${touched} included` : ""}, which is outside ${allowed ?? "the time allowed"}.`;
    case "mark missed": {
      const mark = world.objects.find((o) => o.id === r.missed)?.name ?? "a mark";
      return `In ${name}, ${mark} was not passed as directed, and the exercise cannot be allowed.`;
    }
    case "abandoned":
      return `${cap(name)} was begun and given up.`;
    default:
      return `${cap(name)} was not completed before the close of the day.`;
  }
}

/** Following the boat: what her time includes. */
function leadCounted(r: TaskResult): string {
  const off = Math.round(r.lead!.offStation);
  return off >= 60 ? `, ${timeWords(off)} of it for the time she was out of her station astern of the boat` : "";
}

/** Following the boat: the faults the Port Admiral names, the gravest first. */
function leadFaults(r: TaskResult): string {
  const m = r.lead!, out: string[] = [];
  if (m.blows) out.push(` I observe with the gravest displeasure that the ship ran foul of her own boat${m.blows > 1 ? " more than once" : ""}, for which nothing can excuse the officer who conned her.`);
  else if (r.touches) out.push(" The mark boat was touched.");
  if (m.signals > m.answered) out.push(` ${m.signals - m.answered === 1 ? "One of the boat's signals was" : "Several of the boat's signals were"} not answered: her signal midshipman is to be kept where he can read them.`);
  if (m.turns > m.followed) out.push(" In following a leader in succession a ship is to turn where her leader turned, and not when.");
  return out.join("");
}

/** What happened between the exercises: buoys touched on passage, spars carried away, and sails split. */
function incidents(world: World, b: Board): string[] {
  const out: string[] = [];
  const touched = [...new Set(b.passage.map((p) => p.object))].map((id) => {
    const o = world.objects.find((x) => x.id === id);
    const st = b.stations.find((s) => id.startsWith(`${s.id}/`));
    return o && st ? `${o.name} at the ${st.short} station` : id;
  });
  if (touched.length) out.push(`I observe that ${andList(touched)} ${touched.length === 1 ? "was" : "were"} touched on passage between the exercises.`);
  const lost = Object.entries(ours(world).ship.sectionsLost).filter(([, l]) => l).map(([id]) => `the ${sectionName(id)}`);
  if (lost.length) out.push(`I note with concern ${andList(lost)} carried away in the course of the day, which you will make good without delay.`);
  const split = ours(world).cls.sails.filter((s) => ours(world).ship.sails[s.id]!.split).map((s) => `the ${s.name}`);
  if (split.length) out.push(`I note with concern ${andList(split)} split in the course of the day, and trust your people will be more careful of the King's canvas.`);
  return out;
}

/** The exercises not yet performed to his satisfaction, counting today, in the order of his orders. */
function wanting(b: Board, p: Progress): BoardStation[] {
  return b.stations.filter((s) => !p.tasks[s.id]?.accomplished);
}

/** The next part of working up after the day's with an exercise still wanting, if any. */
function nextPart(b: Board, p: Progress): number | null {
  const later = BOARD_STATIONS.filter((s) => s.part > b.part && !p.tasks[s.trial]?.accomplished).map((s) => s.part);
  return later.length ? Math.min(...later) : null;
}

/** The Port Admiral's letter on the day: each exercise attempted, the incidents, what still wants doing. */
export function portAdmiralLetter(world: World): Letter {
  const b = boardOf(world);
  const ship = `His Majesty's Ship ${ours(world).ship.name}`;
  const today = progressToday(b);
  const left = wanting(b, today);
  const next = nextPart(b, today);
  const paragraphs = [
    `Port Admiral's Office, Plymouth. The ${dayWords(b.day)} day of working up.`,
    "Sir,",
    `I have received your report of the exercises performed by ${ship} this day, and acquaint you with my opinion of them.`,
    b.results.map((r) => ofResult(world, b, r)).join(" "),
    ...incidents(world, b),
    left.length
      ? `You will exercise your ship's company further at ${andList(left.map((s) => s.called))} before I can report her ready for sea.`
      : next
        ? `${cap(PARTS[b.part]!.name)} having been performed to my satisfaction, you will put to sea again tomorrow and exercise your people at ${andList(BOARD_STATIONS.filter((s) => s.part === next).map((s) => s.called))}, according to the orders you will receive.`
        : `I am now able to report to their Lordships that ${ship} is in all respects ready for sea.`,
    "I am, Sir, your very humble servant,\nthe Port Admiral.",
  ];
  return { day: b.day, from: "the Port Admiral", paragraphs };
}

/** The Secretary of the Admiralty's letter: she is to join the Channel Fleet off Ushant. */
export function admiraltyLetter(world: World): Letter {
  const b = boardOf(world);
  const ship = `His Majesty's Ship ${ours(world).ship.name}`;
  return {
    day: b.day, from: "the Admiralty",
    paragraphs: [
      "Admiralty Office.",
      "Sir,",
      `My Lords Commissioners of the Admiralty, having received the Port Admiral's report that ${ship} under your command is in all respects ready for sea, I am commanded by their Lordships to signify their direction to you to proceed without loss of time off Ushant, and there put yourself under the orders of the Commander-in-Chief of the Channel Fleet for your further proceedings.`,
      "I am, Sir, your very humble servant,\nthe Secretary of the Admiralty.",
    ],
  };
}

/**
 * The letters at the close of the day: none if no exercise was attempted (the day does not count);
 * the Port Admiral's; and the Admiralty's too when every part is done and working up was not
 * already complete.
 */
export function dayLetters(world: World): Letter[] {
  const b = boardOf(world);
  if (!b.results.length) return [];
  const out = [portAdmiralLetter(world)];
  if (!b.progress.complete && allPartsDone(progressToday(b))) out.push(admiraltyLetter(world));
  return out;
}

const DAY_WORDS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
function dayWords(n: number): string {
  if (DAY_WORDS[n]) return DAY_WORDS[n]!;
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
