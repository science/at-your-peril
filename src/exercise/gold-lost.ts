/**
 * The gold lost (tickets.md, T175; the user, 2026-12-21): "Capsize ends the mission and the delivery of gold was vital to
 * the espionage, so there's not much point to rally allies and do the political on shore work if they show up without
 * the specie." The cutter capsized in the surf on the night of the 28th and the gold went to the bottom; the passengers
 * are aboard again, and the service has failed. Told as the career's scenes are (jersey.ts, service-close.ts): the
 * passengers the morning after, each by his character and how the voyage has gone with them; the first lieutenant,
 * quietly; Captain d'Auvergne at Mont Orgueil, displeased in private; and his letter to Sir Edmund, with Sir Edmund's
 * word to the captain in confidence. Nothing goes in the Gazette.
 *
 * D'Auvergne is historical; the passengers and every word are invented, and the figures are ESTIMATES.
 */
import { frenchSpeaker } from "./following.ts";
import { comesBack } from "./hooks.ts";
import { acquaintance, personIn, type Career, type Letter } from "./career.ts";
import { paragraphs } from "./intro.ts";
import type { SceneScript } from "./scenes.ts";

const regardOf = (c: Career, id: string) => acquaintance(c, id)?.regard ?? 0;

/**
 * What the failure costs, beyond the mission (T175; T170's figures for the gold, and Sir Edmund's for being told):
 * Captain d'Auvergne's regard, Sir Edmund's, and her seamanship standing. ESTIMATES.
 */
export const GOLD_LOST_COST = { dauvergne: -2, carrow: -1, seamanship: -1 } as const;

/** The passengers aboard again, the morning after: each as his character and the voyage have made him. */
function passengersAboard(c: Career): string[] {
  const sv = c.service ?? {}, out: string[] = [];
  const count = regardOf(c, "kerhallec"), nephew = regardOf(c, "armand"), corlay = regardOf(c, "corlay");
  if (acquaintance(c, "kerhallec")) out.push(count >= 1
    ? `The count is the first to speak to you. He has lost his hat and most of his voice, and he is very calm. "It was the sea, sir, and the sea does not ask anybody's leave. You got us out of it. I shall say so."`
    : count < 0
      ? `The count sits wrapped in a boat cloak by the companion and does not look up when you come on deck. When he speaks, it is to the abbé, in French, and not about the sea.`
      : `The count thanks you, gravely, for his life. He does not speak of anything else, and you understand that he is not going to.`);
  if (acquaintance(c, "armand")) out.push(sv.nephew === "promised" || nephew >= 1
    ? `The chevalier is furious, and not with you: with the surf, with the boat, with the eight years. He wants to go in again tonight, money or no money, and has to be told twice by his uncle that he will not.`
    : `The chevalier is furious, and lets you see that it is with you. "A boat of the King's navy," he says, to nobody in particular, "and it could not land four people on a beach."`);
  if (acquaintance(c, "le-moal")) out.push(`The Abbé Le Moal has said his office, wet through, in the lee of the boat on the booms, and asks the steward for nothing but a dry stock. He has seen worse things go to the bottom.`);
  if (acquaintance(c, "corlay")) out.push(corlay >= 1
    ? `Mademoiselle Corlay finds you at the taffrail. "You must not think it was nothing, Captain. There were men in Lamballe to be paid on Thursday, and they will not be. They have been paid in promises before, and the last time two of them went to the Republic with what they knew." She says it as a plain fact, and goes below.`
    : `Mademoiselle Corlay says what the rest of them will not. The money was for men in Lamballe and Saint-Brieuc who were to be paid this week, and for the help the count came to buy. Without it, the count and his nephew are two more émigrés with letters, and the people who would have come down to the cove for gold will not come down for letters. "Land us now," she says, "and you land us to be taken."`);
  return out;
}

/** Captain d'Auvergne's private letter to Sir Edmund on the service lost (T175): the facts, his displeasure, no Gazette. */
export function goldLostLetter(c: Career): Letter {
  const ship = c.ship.name, captain = c.name;
  const plain = regardOf(c, "dauvergne") >= 1;
  const temper = plain
    ? `I do not think it was his fault, and I do not think it was not. The sea was high that night, and he sent his boat in.`
    : `I am told the sea was high that night. It was high when I asked him to go; that is why I asked for a King's ship, and not a smuggler.`;
  return {
    date: "December 1796", from: "Captain d'Auvergne", to: "Admiral Sir Edmund Carrow",
    lines: [`Sir, I must tell you privately that the service on which you lent me Captain ${captain} of the ${ship} has failed. His boat capsized in the surf at the cove on the night of the 28th November, and the money my friends were to carry went to the bottom with her. Without it there was no purpose in putting them ashore, and he has brought them back to me. ${temper} The loss is not one I can make good this winter, and the persons it was meant for will not wait for the next. You will understand that nothing of this goes in the Gazette, and that I write it to you alone. I am, sir, your most obedient servant, d'Auvergne.`],
  };
}

/** Sir Edmund's word to the captain, in confidence, with the copy (T175). */
export function goldLostAnswer(c: Career): Letter {
  const surname = c.name.split(" ").at(-1), regard = regardOf(c, "carrow");
  const tail = regard >= 3 ? ` I have not changed my mind about you, ${surname}; but I have had to defend it, and I had rather not have had to.`
    : regard <= -1 ? ` You will understand that I cannot ask Captain d'Auvergne to take you again.` : "";
  return {
    date: "December 1796", from: "Admiral Sir Edmund Carrow", to: c.name,
    lines: [`Sir, I enclose a copy of a letter I have had from Jersey, which you are not to show to anybody and which I had rather not have received. Boats are lost on that coast; I know it, and so does he. But it was your boat, and it was the one night. Nothing of it will be printed, and nothing of it will be said aloud at Plymouth; it will be known, all the same, in the way such things are known.${tail} I am, sir, your obedient humble servant, E. Carrow.`],
  };
}

/** The service lost with the gold (T175): the morning after, the first lieutenant, Mont Orgueil, and the letters. */
export function goldLost(c: Career): SceneScript {
  const ship = c.ship.name, first = personIn(c, "first-lieutenant"), ashby = first?.short ?? "your first lieutenant", surname = c.name.split(" ").at(-1);
  const plain = regardOf(c, "dauvergne") >= 1, copy = goldLostLetter(c), answer = goldLostAnswer(c);
  return {
    id: "gold-lost", place: "Off the Breton coast, and Gorey, the end of November 1796",
    beats: [
      { title: "The morning after", lines: paragraphs(
          `The ${ship} lies hove to out of sight of the land in the grey of the morning, the cutter in again on the booms with half her gear lost and her people asleep where they dropped. The passengers are aboard again. The gold is at the bottom of the cove, in four fathoms and a heavy surf, and nobody will go down for it.`,
          ...passengersAboard(c),
          `By the forenoon it is settled among them, as it was always going to be: there is no landing without the money. The friends ashore need it to pay their people and to buy the help the count came to rally; without it the passengers have nothing to work with, and putting them on the beach would risk their lives for nothing.`),
        question: "What do you say to them?",
        choices: [
          { label: "That the boat was yours and the night was yours, and so is the fault.",
            reply: paragraphs(`The count bows. "That is handsomely said, sir, and it will be repeated." Mademoiselle Corlay looks at you a moment longer than she needs to.`),
            effects: [{ regard: "kerhallec", by: 1 }, { regard: "corlay", by: 1 }] },
          { label: "That the surf was beyond any boat, and nobody could have landed them.",
            reply: paragraphs(`Nobody contradicts you. The chevalier says, in French, that the smugglers land on that beach every week of the winter, and his uncle tells him to be quiet.`),
            effects: [{ regard: "armand", by: -1 }] },
          { label: "Nothing: you see them below, and give the course for Jersey.",
            reply: paragraphs(`They go below. The abbé thanks you for the dry stock.`),
            effects: [] },
        ] },
      { title: `${first ? capital(ashby) : "Your first lieutenant"}`, lines: paragraphs(
          `In the afternoon watch ${ashby} comes aft and stands by you a while before he speaks. He says that ${first?.french === "fluent" ? "he" : frenchSpeaker(c)?.short ?? "her officer"} took the cutter in stern first as he was told, that she broached on the second sea, and that he got every soul out of her and every soul back aboard, the passengers first. He says it quietly, and only once.`,
          `"I'd not want it thought the boat was badly handled, sir. It was the night." He does not say whose choice of night it was, and he does not need to.`) },
      { title: "Mont Orgueil", lines: paragraphs(
          `Captain d'Auvergne receives you in the same room high in the castle, with the same chart on the table. He has already had the passengers' account; he lets you give yours to the end without a word.`,
          plain ? `"I asked you to go on the 28th, ${surname}, and you went. I am not going to pretend I did not." He looks at the chart. "But it was the only thing I asked you to bring them, and it is at the bottom of the cove."`
            : `"I gave you three nights, ${surname}." He does not raise his voice. "My friends will be a winter finding that money again, if they find it at all, and some of them will not wait. I shall write to Sir Edmund myself."`),
        question: "What do you say to him?",
        choices: [
          { label: "That the fault is yours, and you will carry it.",
            reply: paragraphs(`"Yes," he says. "It is, and you will." Then, after a moment: "Thank you for bringing them back alive. I shall not forget that either."`),
            effects: [{ regard: "dauvergne", by: 1 }] },
          { label: "Ask him for another chance, when the money is found.",
            reply: paragraphs(`"When the money is found, I shall find a ship to carry it." He does not say which.`),
            effects: [{ regard: "dauvergne", by: -1 }] },
          { label: "Nothing more: you take your leave.",
            reply: paragraphs(`He sees you to the door himself, which is courtesy, and no more than courtesy.`),
            effects: [] },
        ] },
      { title: "The letters", lines: paragraphs(
          `A packet comes from Plymouth under Admiral Sir Edmund Carrow's seal. Inside, a copy of Captain d'Auvergne's letter to him, in a clerk's hand:`,
          ...copy.lines,
          `And with it, in Sir Edmund's own:`,
          ...answer.lines,
          `There is nothing in the Gazette, and there will be nothing. The service will know, in the way the service knows things.`),
        question: "What do you do with them?",
        choices: [
          { label: "Keep them both in your desk.",
            reply: paragraphs(`They go in the desk with your commission, and you do not take them out again.`),
            effects: [{ letter: copy }, { letter: answer }] },
          { label: "Burn the copy, as he plainly meant you to, and keep his note.",
            reply: paragraphs(`The copy goes into the cabin stove. Sir Edmund's note you keep.`),
            effects: [{ letter: answer }, { regard: "carrow", by: 1 }] },
        ] },
      ...comesBack(c, "gold-lost"),
    ],
  };
}

const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
