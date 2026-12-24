/**
 * The interlude after the first command (the-career-frame.md, CF5; a-particular-service.md, "The interlude
 * before it" and "Where it follows from"): the letters at Plymouth, the dockyard's refit, and the admiral's
 * summons to the flagship, each in its variants by the first command's outcome and by his background, ending
 * with the Admiralty's orders to proceed to Jersey. Invented people (career.ts); d'Auvergne and Pellew are
 * historical. The sums are ESTIMATE.
 */
import { goldLost } from "./gold-lost.ts";
import { acquaintance, personIn, type Acquaintance, type Career } from "./career.ts";
import type { Outcome, SceneId } from "./missions.ts";
import { paragraphs } from "./intro.ts";
import { council, jersey, passengers } from "./jersey.ts";
import type { Beat, Choice, Effect, Scene, SceneScript } from "./scenes.ts";
import { grudgesAt, yardFavour } from "./yards.ts";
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

function letters(c: Career): SceneScript {
  const o = firstOutcome(c), ship = c.ship.name;
  const gazette: Record<string, string> = {
    distinguished: `The London Gazette of the 10th of May prints your letter to Sir Edmund entire, with his own covering words: "an action which reflects the highest credit on Captain ${c.name.split(" ").at(-1)} and the officers and company of the ${ship}." Your people read it aloud on the forecastle, twice.`,
    gazetted: `The London Gazette of the 10th of May prints your letter to Sir Edmund. It is short, as such letters are; but it is printed, and your name is in it, and the wardroom has a copy pinned up by the evening.`,
    // Below par (T149): printed, and no more.
    "gazetted-below": `The London Gazette of the 17th of May prints your letter to Sir Edmund at the foot of a column, beneath a frigate's. It is short, and nobody reads it aloud; but your name is in it.`,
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
    id: "letters", place: "Plymouth, May 1796",
    // His own letter written, answered and printed, or not, in the evening before (evening.ts): only the agent's is left to read.
    beats: [
      ...(c.firstLetter ? [] : [{ title: "The letters", lines: paragraphs(gazette[o] ?? gazette.gazetted!) }]),
      { title: "The prize agent", lines: agent, question: "What do you write back?", choices },
    ],
  };
}

function dockyard(c: Career): SceneScript {
  const purser = personIn(c, "purser"), boatswain = personIn(c, "boatswain");
  const ship = c.ship.name;
  return {
    id: "dockyard", place: "Plymouth Dock, the summer of 1796",
    beats: [
      { title: "The dockyard", lines: paragraphs(
          `The summer goes in cruising off the Black Rocks with the inshore squadron, and in August the ${ship} comes into the Hamoaze to refit: her copper looked at, her rigging overhauled, her bread room cleaned.`,
          `The master attendant, a heavy man with a cold, tells you the Navy Board will allow a sloop on detached service one boat beyond her establishment. ${boatswain?.short ?? "The boatswain"} wants a second cutter, quick under oars and sail; ${personIn(c, "first-lieutenant")?.short ?? "the first lieutenant"} wants a launch, which will carry a carronade in the bows and thirty men.`),
        question: "Which do you ask for?",
        choices: [
          { label: "A second cutter: quick, and handy on a beach.", reply: paragraphs(`The cutter comes alongside a week later, new from the boat-house, and ${boatswain?.short ?? "the boatswain"} is pleased with her.`),
            effects: [{ fitting: "a second cutter" }, { regard: "boatswain", by: 1 }] },
          { label: "A launch: heavy, but she carries thirty men and a gun.", reply: paragraphs(`The launch is a great deal of boat for a brig-sloop, and she sits on the booms like a barn; but she will put thirty men on a beach at once.`),
            effects: [{ fitting: "a launch" }, { regard: "first-lieutenant", by: 1 }] },
        ] },
      { title: "The beef", lines: paragraphs(
          `${purser?.short ?? "The purser"} comes to the cabin with his hat in his hands. The beef sent from the victualling yard is Mr Elias Brockwell's, a contractor with friends at the Board; two casks have been opened, and the smell has reached the quarterdeck.`,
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

function flagship(c: Career): SceneScript {
  const o = firstOutcome(c), ship = c.ship.name, surname = c.name.split(" ").at(-1);
  const lisle = personIn(c, "second-lieutenant"), master = personIn(c, "master");
  const regard = acquaintance(c, "carrow")?.regard ?? 0;
  const favour = yardFavour(c, "plymouth"), enemies = grudgesAt(c, "plymouth").map((p) => p.short);
  const yard = favour < 0
    ? [`The yard is slow with the ${ship}.${enemies.length ? ` ${enemies.join(" and ")} has friends in it.` : ""} Her stores and her new topmast come a fortnight after they were promised, and the squadron sails for the Black Rocks without her.`]
    : favour > 0 ? [`The yard is quick with the ${ship}: her stores come down the day they are asked for, and she is out of the Hamoaze a week before she was looked for.`] : [];
  const greeting: Record<string, string> = {
    distinguished: `"Sit down, ${surname}, sit down. A glass of wine. I have not forgot your letter; nor have their Lordships."`,
    gazetted: `"Sit down, ${surname}. A glass of wine. Your letter did you credit."`,
    "gazetted-below": `"Sit down, ${surname}. Your letter was printed, and so it should have been. I had hoped to read of both of them."`,
    "driven-off": `"Sit down, ${surname}. Your letter showed me what you can do, and what you left undone. Here is a chance to show me the rest."`,
    "prize-hunter": `He does not ask you to sit. "You took prizes, ${surname}, and left the escort to go about its business. I am asked for a sloop I can spare, and I have named yours. Understand me plainly: on this service there is to be no prize-taking whatever."`,
    lost: `"Sit down, ${surname}. The court has said what it has to say, and I do not mean to say it again. You have your sloop back. Now you shall have something to do with her."`,
  };
  const background = c.background === "peer" ? [`Then, drily: "Lord Hatherleigh has written to me about you. I do not hold it against you."`]
    : c.background === "merchant" ? [`Then: "They tell me your father's house knows the trade of that coast. So much the better, if you can keep your own counsel."`] : [];
  const orders = paragraphs(
    "By the Commissioners for executing the Office of Lord High Admiral of Great Britain and Ireland, &c.",
    `You are hereby required and directed to proceed without loss of time in His Majesty's Sloop the ${ship} under your command to Jersey, and there put yourself under the direction of Captain Philippe d'Auvergne, Prince de Bouillon, on a particular service, following such orders as you shall receive from him; and to keep the whole of it secret. Hereof you are not to fail, as you will answer the contrary at your peril. For which this shall be your order.`,
    `To ${c.name}, Esquire, Commander of His Majesty's Sloop the ${ship}. Given under our hands, the 21st of November, 1796.`);
  // The orders kept in his papers, whatever he answers.
  const kept: Effect = { letter: { date: "November 1796", from: "the Admiralty", to: c.name, lines: orders.filter(Boolean) } };
  const ask: Choice = warm(o) || regard > 0
    ? { label: "Ask him to lend you marines and a boat's crew.", reply: paragraphs(`"You shall have a sergeant's party from the flagship, and a boat's crew of my own people. Bring them back to me, ${surname}." He writes the order himself.`),
        effects: [{ fitting: LENT_MARINES }, { ledger: { who: "carrow", kind: "he-owes", cause: "he lent you marines and a boat's crew for the particular service" } }, kept] }
    : { label: "Ask him to lend you marines and a boat's crew.", reply: paragraphs(`"No." He lets the word stand a moment. "You will have what the ${ship} has. Make it serve."`),
        effects: [{ regard: "carrow", by: -1 }, kept] };
  return {
    id: "flagship", place: "The Cambridge, Hamoaze, November 1796",
    beats: [
      { title: "The summons", lines: paragraphs(
          ...yard,
          `In November a boat from the Cambridge, the flagship, brings a note: Admiral Sir Edmund Carrow desires to see the commander of the ${ship} at his earliest convenience, which means at once.`,
          `The great cabin is warm and smells of lamp oil. Sir Edmund is writing, and finishes his letter before he looks up.`,
          greeting[o] ?? greeting.gazetted!, ...background) },
      { title: "A particular service", lines: paragraphs(
          `"I have been asked by the Admiralty for a discreet officer with a small vessel, an officer who speaks French, and a master who knows his charts and the coasting trade. You have ${lisle?.short ?? "a lieutenant"}, whose mother was a Jersey woman, and ${master?.short ?? "your master"}. I have named you."`,
          `"What the service is, I am not told, and you will not ask. You will proceed to Jersey and put yourself under the direction of Captain d'Auvergne. Nothing of it goes in the Gazette, ${surname}; whatever comes of it."`),
        question: "What do you say?",
        choices: [
          { label: "Thank him, and ask for nothing.", reply: paragraphs(`"Good," he says, and he has said nothing so warm to you since you came in. "A man who asks for nothing is remembered."`),
            effects: [{ regard: "carrow", by: 1 }, kept] },
          ask,
        ] },
      { title: "Your orders", lines: orders },
    ],
  };
}

export const SCENES: Record<SceneId, Scene> = { letters, dockyard, flagship, jersey, passengers, council, "service-close": serviceClose, "carrow-answer": carrowAnswer, "gold-lost": goldLost };
