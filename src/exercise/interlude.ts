/**
 * The interlude after the first command (the-career-frame.md, CF5; a-particular-service.md, "The interlude
 * before it" and "Where it follows from"): the admiral's summons to the flagship the day after she is
 * home, with his orders to refit and be at Jersey (calendar.ts); the letters at Plymouth, and the dockyard's refit,
 * each in its variants by the first command's outcome and by his background. Invented people (career.ts); d'Auvergne and Pellew are
 * historical. The sums are ESTIMATE.
 */
import { ashbyGoes } from "./following.ts";
import { goldLost } from "./gold-lost.ts";
import { comesBack } from "./hooks.ts";
import { acquaintance, personIn, type Acquaintance, type Career } from "./career.ts";
import type { Outcome, SceneId } from "./missions.ts";
import { paragraphs } from "./intro.ts";
import { council, jersey, passengers } from "./jersey.ts";
import type { Beat, Choice, Effect, Scene, SceneScript } from "./scenes.ts";
import { AT_JERSEY, FLAGSHIP, SEEN } from "./calendar.ts";
import { carrowAnswer, serviceClose } from "./service-close.ts";

/** How the first command came out, for the variants: skipped is told as par (the-full-game.md, decided 7). */
function firstOutcome(c: Career): Outcome {
  const o = c.missions["first-command"]?.outcome ?? "gazetted";
  return o === "skipped" ? "gazetted" : o;
}

const warm = (o: Outcome) => o === "distinguished" || o === "gazetted";

const PRATT: Acquaintance = { id: "pratt", name: "Mr Daniel Pratt", short: "Mr Pratt", who: "a prize agent of Plymouth", regard: 0 };
const BROCKWELL: Acquaintance = { id: "brockwell", name: "Mr Elias Brockwell", short: "Mr Brockwell", who: "a contractor to the Victualling Board", regard: 0, friendsAt: ["plymouth"] };

/** The fitting the admiral's loan writes in the career: the raid's level reads it (raidOptionsFor, raid-level.ts). */
export const LENT_MARINES = "a sergeant's party of marines and a boat's crew, lent from the flagship";

/** The advance a prize agent will make against money not yet condemned (ESTIMATE). */
export const ADVANCE = 100;
/** What advancing his people their share costs him (ESTIMATE). */
export const PEOPLE_SHARE = 60;

/** What the ship made of the letter was written when it was sent. A career that sent it before 2026-12-28 may have this in it, and by now he has said to the captain's face that he knew. */
const STALE = /^Somebody has let .* know what the letter said of him\./;

function letters(c: Career): SceneScript {
  const o = firstOutcome(c), ship = c.ship.name;
  const gazette: Record<string, string> = {
    distinguished: `The London Gazette of the 1st of November prints your letter to Sir Edmund entire, with his own covering words: "an action which reflects the highest credit on Captain ${c.name.split(" ").at(-1)} and the officers and company of the ${ship}." Your people read it aloud on the forecastle, twice.`,
    gazetted: `The London Gazette of the 1st of November prints your letter to Sir Edmund. It is short, as such letters are; but it is printed, and your name is in it, and the wardroom has a copy pinned up by the evening.`,
    // Below par (T149): printed, and no more.
    "gazetted-below": `The London Gazette of the 5th of November prints your letter to Sir Edmund at the foot of a column, beneath a frigate's. It is short, and nobody reads it aloud; but your name is in it.`,
    "driven-off": `The Gazette prints nothing of the ${ship}. Sir Edmund's secretary writes that your letter has been received and laid before the Admiral. That is all.`,
    "prize-hunter": `The Gazette prints nothing of the ${ship}. In the Fountain on the Barbican, men who were not there say that the ${ship}'s new commander has a sharp eye for a prize, and a blind one for an escort.`,
    lost: `You come ashore from the cartel at Plymouth with your officers. The court martial sits in the Hamoaze and acquits you honourably. Better news follows it: the ${ship} was retaken off Ushant a fortnight after she was carried into Brest, by a frigate of Sir Edward Pellew's squadron, and has been bought back into the service. Their Lordships give her to you again, with her people exchanged with you.`,
  };
  const known = !!acquaintance(c, "pratt");
  const agent = paragraphs(
    known ? `A letter from Mr Daniel Pratt, the prize agent, who did business with your father's house and writes as an old friend of the family.`
      : `A letter from Mr Daniel Pratt, a prize agent of Plymouth, who begs to offer his services and has taken the liberty of acting already.`,
    o === "lost" ? `"Nothing of yours was condemned, sir, the sloop being taken; but a commander who has been a prisoner has expenses, and I am at your service."`
      : `"The condemnation is before the court, sir, with the head money for the vessels that struck. I cannot say when it will be paid, nor how much: the court takes its time, and the Admiral's eighth comes off the top."`,
  );
  // With the sloop lost nothing was condemned: he offers credit, not money (T83, C1).
  const choices: Choice[] = o === "lost" ? [
    { label: "Thank him, and say you will manage on your pay.", reply: paragraphs(`Mr Pratt replies that he quite understands, and that his door is open. You live on your half-pay arrears until the Pelican is given back.`),
      effects: [{ meet: PRATT }] },
    { label: `Accept a loan of £${ADVANCE} on your note.`, reply: paragraphs(`The money comes by return, at five per cent. You are in Mr Pratt's debt, and he does not let you forget it.`),
      effects: [{ meet: PRATT }, { money: { private: ADVANCE, debt: ADVANCE } }, { ledger: { who: "pratt", kind: "he-owes", cause: `he lent you £${ADVANCE} on your note when the sloop was lost` } }] },
  ] : [
    { label: "Leave the money in his hands until the court pays.", reply: paragraphs(`Mr Pratt is obliged to you. An agent who holds a captain's money earns by it, and knows it.`),
      effects: [{ meet: PRATT }, { regard: "pratt", by: 1 }] },
    { label: `Ask him for an advance of £${ADVANCE} against it.`, reply: paragraphs(`The bill comes by return, at five per cent. You are in Mr Pratt's debt until the court pays, and he does not let you forget it.`),
      effects: [{ meet: PRATT }, { money: { private: ADVANCE, debt: ADVANCE } }, { ledger: { who: "pratt", kind: "he-owes", cause: `he advanced you £${ADVANCE} against prize money not yet condemned` } }] },
  ];
  if (o !== "lost") {
    const short = c.money.private < PEOPLE_SHARE;
    choices.push({ label: "Advance your people their share from your own purse.", reply: paragraphs(
      `You pay the people their share on the capstan head, from your own purse${short ? ", borrowed in part from Mr Pratt" : ""}. It is talked of on the lower deck for a week. Captains who paid before the court were rare.`),
      effects: [{ meet: PRATT }, { regard: "people", by: 1 }, { treatment: { kind: "kindness", cause: "he paid them their prize money from his own purse", by: 1 } }, ...(short ? [{ money: { debt: PEOPLE_SHARE - c.money.private, private: -c.money.private } }] : [{ money: { private: -PEOPLE_SHARE } }])] });
  }
  return {
    id: "letters", place: "Plymouth, November 1796",
    // His own letter was written, and answered, before the visit to Sir Edmund (evening.ts): what is left is whether the Gazette printed it, and what the ship made of that.
    beats: [
      ...(c.firstLetter ? (c.firstLetter.aboard ? [{ title: "The Gazette", lines: paragraphs(...c.firstLetter.aboard.filter((l) => !STALE.test(l))) }] : []) : [{ title: "The letters", lines: paragraphs(gazette[o] ?? gazette.gazetted!) }]),
      { title: "The prize agent", lines: agent, question: "What do you write back?", choices },
      ...comesBack(c, "letters"),
      ...ashbyGoes(c),
    ],
  };
}

function dockyard(c: Career): SceneScript {
  const purser = personIn(c, "purser"), boatswain = personIn(c, "boatswain");
  const ship = c.ship.name;
  return {
    id: "dockyard", place: "Plymouth Dock, November 1796",
    beats: [
      { title: "The dockyard", lines: paragraphs(
          `The yard has the ${ship} for four weeks. Her copper is looked at and her rigging overhauled, her bread room is cleaned, and whatever the last cruise did to her is made good, as fast as you can keep the yard to it.`,
          `The master attendant, a heavy man with a cold, tells you the Navy Board will allow a sloop on detached service one boat beyond her establishment. ${boatswain ? `${boatswain.short}, your boatswain,` : "The boatswain"} wants a third cutter, quick under oars and sail; ${personIn(c, "first-lieutenant")?.short ?? "the first lieutenant"} wants a larger launch than the one she has, which will carry a carronade in the bows and thirty men.`),
        question: "Which do you ask for?",
        choices: [
          { label: "A third cutter: quick, and handy on a beach.", reply: paragraphs(`The cutter comes alongside a week later, new from the boat-house, and ${boatswain?.short ?? "the boatswain"} is pleased with her.`),
            effects: [{ fitting: "a second cutter" }, { regard: "boatswain", by: 1 }] },
          { label: "A larger launch: heavy, but she carries thirty men and a gun.", reply: paragraphs(`The launch is a great deal of boat for a brig-sloop, and she sits on the booms like a barn; but she will put thirty men on a beach at once.`),
            effects: [{ fitting: "a launch" }, { regard: "first-lieutenant", by: 1 }] },
        ] },
      { title: "The beef", lines: paragraphs(
          `${purser ? `${purser.short}, your purser,` : "The purser"} comes to the cabin with his hat in his hands. The beef sent from the victualling yard is Mr Elias Brockwell's, a contractor with friends at the Board; two casks have been opened, and the smell has reached the quarterdeck.`,
          `"It may be no worse than the last, sir," ${purser?.short ?? "he"} says. "A survey takes a day, and Mr Brockwell does not like his beef surveyed."`),
        question: "Do you have it surveyed?",
        choices: [
          { label: "Demand a survey, and have it condemned.", reply: paragraphs(
              `Three masters from other ships survey it and condemn it, and it goes over the side in the Sound. Your people know why, and the forecastle is the merrier for it. Mr Brockwell knows your name, and he dines with the officers of the yard.`),
            effects: [{ meet: BROCKWELL }, { regard: "brockwell", by: -2 }, { regard: "people", by: 1 }, { treatment: { kind: "victuals", cause: "he had the contractor's beef condemned at Plymouth", by: 1 } }, { regard: "purser", by: -1 },
              { ledger: { who: "brockwell", kind: "grudge", cause: "you had his beef surveyed and condemned at Plymouth" } }] },
          { label: "Let it pass; there is no time to lose.", reply: paragraphs(
              `The beef is struck down into the hold. ${purser?.short ?? "The purser"} is grateful, and says so, and so in their way are the officers of the yard, who have to dine with Mr Brockwell. Your people eat it, and say other things.`),
            effects: [{ regard: "people", by: -1 }, { treatment: { kind: "victuals", cause: "he let the contractor's bad beef pass at Plymouth", by: -1 } }, { regard: "purser", by: 2 }, { yard: "plymouth", by: 1 },
              { ledger: { who: "purser", kind: "owes-him", cause: "you let the contractor's beef pass, which spared him a quarrel with the Board" } },
              { ledger: { who: "plymouth", kind: "owes-him", cause: "you let Mr Brockwell's beef pass without a survey, and made the yard no trouble" } }] },
        ] },
      defaulter(c),
      ...comesBack(c, "dockyard"),
    ],
  };
}

/**
 * A man drunk on his watch, brought to the captain (the-ships-company-plan.md, K5c; the user's answer to T140: an order
 * between missions, a choice in a scene, reported in words and never shown, written to the treatment ledger). The
 * Articles of War allowed a captain twelve lashes without a court martial; stopping grog was the lesser punishment.
 * Firm and fair weighs nothing against him; let off is slackness, noticed by the good men first (section 5).
 */
function defaulter(c: Career): Beat {
  const fl = personIn(c, "first-lieutenant")?.short ?? "The first lieutenant";
  return {
    title: "The defaulter", lines: paragraphs(
      `On the last morning in the Hamoaze ${fl} brings a man aft: Josiah Pengelly, maintopman, found asleep and drunk at his lookout in the middle watch, with the dregs of a bottle a bumboat woman had sold him. "He's a good topman, sir, sober," ${fl} says. "But it was his watch, and the people know it."`,
      `The Articles of War allow you a dozen lashes without a court martial. Stopping a man's grog is the lesser punishment, and costs him more than it seems.`),
    question: "What is to be done with him?",
    choices: [
      { label: "A dozen lashes at the gangway.", reply: paragraphs(
          `All hands are turned up to witness punishment, and the Articles are read. It is over in a quarter of an hour, and the hands go back to their work. Most of the people think it fair: he knew the price of a drunken watch, and so did they.`),
        effects: [{ treatment: { kind: "punishment", cause: "a man drunk on watch given a dozen at Plymouth, within the rules", by: 0 } }, { regard: "first-lieutenant", by: 1 }] },
      { label: "Stop his grog for a fortnight.", reply: paragraphs(
          `Pengelly's grog is stopped for a fortnight, and his messmates do not give him theirs. ${fl} nods: it will be remembered in the maintop longer than a flogging.`),
        effects: [{ treatment: { kind: "punishment", cause: "a man drunk on watch had his grog stopped at Plymouth", by: 0 } }, { regard: "first-lieutenant", by: 1 }] },
      { label: "Let him off with a word.", reply: paragraphs(
          `You speak to him, and he goes forward. ${fl} says nothing at all. The men who stood their watches sober say a good deal, on the forecastle, where you will not hear it.`),
        effects: [{ treatment: { kind: "slackness", cause: "a man drunk on watch let off at Plymouth", by: -1 } }, { regard: "first-lieutenant", by: -1 }] },
    ],
  };
}

/** The visit to the flagship, at the hour Sir Edmund named: the talk with him, from its book; and his orders. */
function flagship(c: Career): SceneScript {
  const ship = c.ship.name;
  const lost = firstOutcome(c) === "lost";
  const orders = paragraphs(
    "By Admiral Sir Edmund Carrow, K.B., Commander-in-Chief of His Majesty's ships and vessels employed in the Channel Soundings.",
    `In pursuance of directions from my Lords Commissioners of the Admiralty, you are hereby required and directed to make good the hull and rigging of His Majesty's Sloop the ${ship} under your command, to complete her water and provisions for a month, and to proceed in her to Jersey, so as to be at anchor in Gorey roads by ${AT_JERSEY}; and there put yourself under the direction of Captain Philippe d'Auvergne, Prince de Bouillon, on a particular service, following such orders as you shall receive from him; and to keep the whole of it secret. Hereof you are not to fail, as you will answer the contrary at your peril. For which this shall be your order.`,
    `To ${c.name}, Esquire, Commander of His Majesty's Sloop the ${ship}. Given under my hand aboard the ${FLAGSHIP} in the Hamoaze, the ${lost ? "12th of November" : "22nd of October"}, 1796.`);
  return {
    id: "flagship", place: `The ${FLAGSHIP}, Hamoaze, ${lost ? "12 November 1796" : SEEN}`,
    beats: [
      { title: "The summons", lines: paragraphs(lost
          ? `The day after she is given back to you a boat from the ${FLAGSHIP}, the flagship, brings a note: Admiral Sir Edmund Carrow will see the commander of the ${ship} tomorrow at ten in the forenoon. You are there at five minutes before.`
          : `A few minutes before ten in the forenoon of Saturday the 22nd you go alongside the ${FLAGSHIP} in your best coat, with the ${ship}'s log under your arm in case he should ask for it. He did not send for you to pay you a compliment, which he could have done in the letter. What he makes of you this morning will decide where you are sent next, and with what.`) },
      // The talk itself is a book (books/flagship.ts, T213). The orders are kept in his papers, whatever he says in it.
      { title: "The great cabin", lines: [], book: "flagship", effects: [{ letter: { date: lost ? "12 November 1796" : SEEN, from: "Admiral Sir Edmund Carrow", to: c.name, lines: orders.filter(Boolean) } }] },
      { title: "Your orders", lines: orders },
    ],
  };
}

export const SCENES: Record<SceneId, Scene> = { letters, dockyard, flagship, jersey, passengers, council, "service-close": serviceClose, "carrow-answer": carrowAnswer, "gold-lost": goldLost };
