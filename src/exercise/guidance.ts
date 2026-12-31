/**
 * What a player is told of how the game is commanded (the user, 2026-12-31: "You are a Royal Naval officer in charge of a ship..."), as the training begins; and of how a talk is
 * carried on, at the first. By the narrator's style guide, and with no word of the machinery: what reads his words, and with whose key, belongs to the setting up (tickets.md, T303).
 */

/** Orders and a question, given as examples: `test/exercise/guidance.test.ts` has the game read each of them. */
export const EXAMPLES = ["steer north-west", "make more sail", "what would you advise?"] as const;

/** Read at the head of the first lesson. */
export const HOW_YOU_COMMAND = [
  "You are an officer of the Royal Navy, in command of a ship. As her captain you give the orders, and your officers and crew carry them out as well as the wind, the sea and the French will let them.",
  `Write your orders in the line at the foot of the page, in whatever plain English comes to you, and the game will read them to your officers. You may say "${EXAMPLES[0]}" or "${EXAMPLES[1]}", or ask "${EXAMPLES[2]}" `
    + "They will do their best with whatever you say, and an officer who cannot make out an order will tell you so, and ask what you meant.",
];

/** Read before the talk at the inn. `live`: there is somebody to read what he says in his own words. */
export const howToSpeak = (live: boolean): string => live
  ? "You are going up to sit with your first lieutenant. Choose one of the answers set out for you, or write what you would say to him in your own words, on the line beneath them."
  : "You are going up to sit with your first lieutenant, and will choose what you say to him from the answers set out for you.";
