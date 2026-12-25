/**
 * Mr Ashby gone to the Mediterranean, and who follows him (T216): the captain moves Mr Lisle up, or keeps him where he is and takes a stranger over him. The stranger is one man
 * whichever post he has, below Mr Ashby in skill and with no opinion of the captain yet. The career's log and ledger name his ship's people by their posts, so what is written of a man goes
 * with him when he changes his. Pure.
 */
import { personIn, type Career, type Person, type Role } from "./career.ts";
import { paragraphs } from "./intro.ts";
import type { Beat } from "./scenes.ts";

const FIRST = "first-lieutenant", SECOND = "second-lieutenant", ASHBY = "ashby";
/** Mr Lisle moved up, or a stranger over him. */
export type Follows = "up" | "over";

const stranger = (role: Role, since: number): Person => ({ role, name: "Mr William Sayle", short: "Mr Sayle", regard: 0, skill: -1, since, character: "thirty, from a guardship; civil and careful, and a long time without a ship at sea" });

/** The career with Mr Ashby out of her. The career given is left as it was. */
export function followedBy(c: Career, how: Follows): Career {
  const out = structuredClone(c), him = personIn(out, FIRST), next = personIn(out, SECOND);
  if (!him) return out;
  // What all her people knew together he takes away as his own: he is one of them no longer.
  const own = out.log.accounts.filter((a) => a.to === "people" && Number(a.of.slice(1)) > (him.since ?? 0)).map((a) => ({ ...a, to: FIRST }));
  out.log.accounts.push(...own);
  const now = (who: string): string => (who === FIRST ? ASHBY : who === SECOND && how === "up" ? FIRST : who);
  out.log.accounts = out.log.accounts.map((a) => ({ ...a, to: now(a.to) }));
  out.log.consequences = out.log.consequences.map((x) => ({ ...x, who: now(x.who) }));
  for (const e of out.log.events) if (e.who) e.who = e.who.map(now);
  out.ledger = out.ledger.map((e) => ({ ...e, who: now(e.who) as typeof e.who }));
  const since = out.log.events.length;
  out.people = out.people.flatMap((p): Person[] => (p === him ? (how === "up" && next ? [{ ...next, role: FIRST }] : [stranger(FIRST, since)]) : p === next && how === "up" ? [stranger(SECOND, since)] : [p]));
  out.ashore.push({ id: ASHBY, name: him.name, short: him.short, who: "your first lieutenant until November 1796, and gone out to the Mediterranean as a flag lieutenant", regard: him.regard });
  return out;
}

/** The man who speaks French like a Frenchman, whichever post he has; or the second lieutenant. */
export const frenchSpeaker = (c: Career): Person | undefined => c.people.find((p) => p.french === "fluent" && !p.fate) ?? personIn(c, SECOND);

/** The morning he goes, in the first week of November, on his captain's word or on another's; and only while he is still aboard. */
export function ashbyGoes(c: Career): Beat[] {
  const him = personIn(c, FIRST), lisle = personIn(c, SECOND)?.short ?? "the second lieutenant", ship = c.ship.name;
  if (!c.ashby || c.ashby === "stay" || him?.name !== "Mr Robert Ashby" || !personIn(c, SECOND)) return [];
  return [{
    title: "Mr Ashby goes", lines: paragraphs(
      `Mr Ashby's orders come in the first week of November, and give him until the evening tide. By noon his sea-chest is at the gangway with his name on it in new paint, and he has been twice round the ship with ${lisle}, telling him things that are in the list already.`,
      ...(c.ashby === "flag" ? [
        `The people have found reasons to be on deck. He shakes your hand, and gives you a small key. "It is the bread-room, sir. There are supposed to be two of them, and there have never been two." Then he goes down the side; and when the boat has gone some way he can be seen to turn round, and look at her foremast.`,
        `The squadron sailed that night, and by the morning there was nothing to be seen of it.`]
      : c.ashby === "parts" ? [
        `The people have found reasons to be on deck. He shakes your hand, and gives you a small key. "It is the bread-room, sir. There are supposed to be two of them, and there have never been two." He has got as far as the gangway when he comes back. "I have been in five ships," he says. "It was only the one that asked me."`,
        `The squadron sailed that night, and by the morning there was nothing to be seen of it.`]
      : c.ashby === "slips" ? [`He brought you the order himself, and waited while you read it. "I ought to have told you that I had asked elsewhere, sir," he said. "I did not know how to begin." Now he takes off his hat to you at the gangway, and seems to be about to say something, and tells you that the second pump wants a new leather.`,
        `The squadron sailed that night, and by the morning there was nothing to be seen of it.`]
      : [`He takes off his hat to you at the gangway, and hopes that you will have a good winter. The boat is a long time crossing the Hamoaze, and he sits in it with his back to the ship, as a man must who is steering.`,
        `The squadron sailed that night, and by the morning there was nothing to be seen of it.`]),
      `There is now the matter of his place. The Port Admiral has a lieutenant to spare from the guardship, a Mr Sayle, and will send him to you in whichever post you like.`),
    question: "Who is to be first lieutenant?",
    choices: [
      { label: `Move ${lisle} up, and take the new man as second.`, reply: paragraphs(`${lisle} is told in the cabin, and says that he will do his best, sir, and hits his head on a beam in going out. He can be heard, five minutes afterwards, being first lieutenant. Mr Sayle comes aboard at four o'clock, with two chests and an umbrella, and is civil to everybody.`), effects: [{ follows: "up" }] },
      { label: `Keep ${lisle} where he is, and take the new man as first.`, reply: paragraphs(`${lisle} says that he quite understands, sir. He is twenty-two, and had not expected it, and had told only the surgeon. Mr Sayle comes aboard at four o'clock, with two chests and an umbrella, and asks to be shown how things are done in the ${ship}.`), effects: [{ follows: "over" }] },
    ],
  }];
}
