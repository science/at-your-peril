/**
 * The help as a player on the public site reads it (docs/design/learning-the-ropes.md, "The edition for players"): the same topics, without what belongs to the
 * terminal, to files, to options at the start, to the keys for paid services and to the levels that are not offered. The help itself is written once, in help.ts;
 * here a sentence or a row that speaks of those things is left out, and the rest is set again. test/cli/players.test.ts reads every topic for what is left.
 */
import { HELP_TOPICS, findTopic, topicsIn, type HelpTopic } from "./help.ts";

/** Whole topics with nothing in them for such a player: prototypes, and the tools of whoever makes the game. */
const NOT_THEIRS: ReadonlySet<string> = new Set(["cliff", "boarders", "hand-to-hand", "picket", "the-news", "level-three", "soldiers-aboard", "pickup-watched", "patrol", "record", "viz", "dev", "nerve", "working-up", "wounded", "collision"]);

/** Words of the terminal, of files, of options and of services: none of them means anything on the page. */
export const NOT_FOR_PLAYERS = /\bnpm\b|\bnpx\b|\bterminal\b|(?:^|[\s(,])--[a-z]|saves?\/|\.json|docs\/|\bgod view\b|\bJev\b|\bClaude\b|\bAnthropic\b|\bjournal\b|localhost|\bkey for\b|\ba prototype\b|\bdev mode\b|\bdev on\b|career\.ts|\bstarted by name\b|\bCtrl-D\b|\bcredentials\b|\btiers? are\b|\?(?:view|quality)=|\blevel pilots-channel\b|\bworking-up board\b/i;

export const PLAYERS_TOPICS: readonly HelpTopic[] = HELP_TOPICS.filter((t) => !NOT_THEIRS.has(t.id));

const WIDTH = 96;
const fill = (text: string): string[] => {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) { if (line && line.length + 1 + w.length > WIDTH) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; }
  return line ? [...out, line] : out;
};

/** The sentences of a paragraph that are for them. */
const kept = (text: string): string => text.split(/(?<=[.?!:)])\s+(?=[A-Z("*])/).filter((s) => !NOT_FOR_PLAYERS.test(s)).join(" ");

/** One paragraph of the help, without what is not for them; its rows and its prose each by themselves. */
function paragraph(p: string): string {
  if (!NOT_FOR_PLAYERS.test(p.replace(/\s+/g, " "))) return p;
  const units: { indent: number; lines: string[] }[] = [];
  for (const line of p.split("\n")) {
    const indent = line.length - line.trimStart().length, was = units.at(-1);
    // A row goes on in the lines set in further than it; prose, in the lines that stand where it does.
    if (was && (was.indent === 0 ? indent === 0 : indent > was.indent)) was.lines.push(line);
    else units.push({ indent, lines: [line] });
  }
  return units.flatMap((u) => {
    const text = u.lines.map((l) => l.trim()).join(" ");
    if (!NOT_FOR_PLAYERS.test(text)) return u.lines;
    if (u.indent && !/^- /.test(text)) return [];
    const left = kept(text);
    if (!left || /^-?\s*$/.test(left)) return [];
    return fill(left).map((l, i) => `${" ".repeat(u.indent + (i && u.indent ? 2 : 0))}${l}`);
  }).join("\n");
}

const START = `YOU COMMAND, AND THEY DO IT

You are the captain of a ship of war under sail. You do not steer her, or haul on anything. You
write to your officers in plain English, on the line at the foot of the page, and they see it done.

  what do I do now?           your officers tell you the next step, whenever you ask
  where is the wind?          ask them anything about the ship, or what is in sight
  make for the buoy           go there; the master sees to the way of it
  make more sail              go faster
  yes  or  no                 when they ask you something

Time stands still until you give your first order. After that:
  next                        run on until something is done, or somebody needs you
  x20                         twenty seconds to the second (x1 to x100)
  pause                       stop, for as long as you like

The book at the edge of the page, in the lessons and the trials, tells you what is best done now, and
the words for it. The lessons are short, and may be taken in any order, or passed over.

Topics: help lessons, orders, sails, time, officers, status, deck, chart, gunnery, terms.`;

const SPEECH = `HOW YOUR WORDS ARE UNDERSTOOD

Write as you would speak: "bring her two points to starboard", "stay on this tack for half a mile",
"put her about", "what do you make of her?". You need no sea words. "Turn left", "speed up" and
"stop" are understood too, and an officer will give you the sea's word for it, once.

Two orders may go in one line: "wear, then steer south"; "load the guns and run them out".

If an officer does not follow you he says so, and nothing is done. Say it more plainly, or ask him
"what do I do now?". If he asks "Beg pardon, sir: heave to?", yes or no will do.

Topics: help orders, help sails, help aboard.`;

/** What is told a player of these topics in other words than the terminal's. */
const OWN: Readonly<Record<string, string>> = { start: START, speech: SPEECH };
const bodyOf = (t: HelpTopic): string => (OWN[t.id] ?? t.body.split(/\n\n/).map(paragraph).filter((p) => p.trim()).join("\n\n"));

const list = (): string => topicsIn(PLAYERS_TOPICS);

function index(): string {
  return `HELP

Most used (plain speech works too: "set a course east-south-east", "turn her round"):
  what do I do now?           your officers tell you
  steer <course>              full and by   tack   wear   heave to   belay
  make sail                   shorten sail
  next                        wait <minutes>   pause | resume   x1 to x100
  yes | no                    to an officer's question
  status                      how she lies

Type help <topic> for any of these:
${list()}`;
}

/** What `help <word>` shows a player of the public edition, and the topic it is, if it is one. */
export function playersHelp(query: string): { body: string; topic: HelpTopic | null; topics: readonly HelpTopic[] } {
  const found = findTopic(query), topic = found && !NOT_THEIRS.has(found.id) ? found : null;
  const body = !query.trim() ? index() : topic ? bodyOf(topic) : `No help on "${query.trim()}". Topics:\n${list()}`;
  return { body, topic, topics: PLAYERS_TOPICS };
}
