/**
 * The narrative intro of the first command (the-first-command.md, "The narrative intro"): the
 * commission, joining her at Plymouth, the commander-in-chief's orders, and the gale, the calm and the
 * fog, ending at daybreak with a sail in sight. Read a page at a time before the level begins. The
 * texts follow the forms quoted in docs/references/first-command-setting.md, written for the game:
 * period-style, not copies of any one document. The persons are invented (career.ts).
 */
import { personIn, type Career } from "./career.ts";

export interface IntroPage {
  title: string;
  lines: string[];
}

const WIDTH = 96;

/** Words wrapped to the width, the first line led by `lead` and each after it indented by `indent`. */
export function wrap(text: string, indent = "", lead = ""): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : `${out.length ? indent : lead}${word}`;
    if (next.length > WIDTH && line) { out.push(line); line = `${indent}${word}`; }
    else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Paragraphs, wrapped, with a blank line between them. */
export function paragraphs(...ps: string[]): string[] {
  return ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);
}

const COMMISSION_DATE = "the 14th of April, 1796";

function commission(c: Career): IntroPage {
  const ship = `His Majesty's Sloop the ${c.ship.name}`;
  return {
    title: "The commission",
    lines: paragraphs(
      "By the Commissioners for executing the Office of Lord High Admiral of Great Britain and Ireland, &c.",
      `To ${c.name}, Esquire, hereby appointed Commander of ${ship}.`,
      `By virtue of the power and authority to us given, we do hereby constitute and appoint you Commander of ${ship}, `
        + "willing and requiring you forthwith to go on board and take upon you the charge and command of Commander in her "
        + "accordingly; strictly charging and commanding all the officers and company of the said sloop, subordinate to you, "
        + "to behave themselves jointly and severally in their respective employments with all due respect and obedience "
        + "unto you their said Commander; and you likewise to observe and execute such orders and directions as you shall "
        + "from time to time receive from your superior officers for His Majesty's service. Hereof nor you nor any of you "
        + "may fail as you will answer the contrary at your peril. And for so doing this shall be your Warrant.",
      `Given under our hands and the seal of the Office of Admiralty, ${COMMISSION_DATE}.`,
      `You were first lieutenant of a seventy-four in Lord Howe's fleet on the First of June, 1794, and were made commander, `
        + `${c.seniority}, with the other first lieutenants of the fleet. Like most new commanders you have waited ashore on half `
        + `pay ever since. Now the ${c.ship.name}'s commander has been made post, and the vacancy is yours.`,
    ),
  };
}

function joining(c: Career): IntroPage {
  const officers = c.people.filter((p) => p.role !== "coxswain");
  const cox = personIn(c, "coxswain");
  const gunner = personIn(c, "gunner");
  const role = (r: string) => r.replace("-", " ");
  return {
    title: "Joining her",
    lines: [
      ...paragraphs(
        `The ${c.ship.name} lies in Cawsand Bay under Rame Head: a flush-decked brig of ninety-six feet, a year in the water. `
          + "The side is piped as you come up it. Her officers stand bareheaded on the quarterdeck, the people crowd the waist, "
          + "and you read yourself in: the commission aloud, every word of it, which makes the command lawful.",
        "Her officers, as you first see them:",
      ),
      ...officers.flatMap((p) => wrap(`${p.name}, ${role(p.role)}: ${p.character}.`, "    ", "  ")),
      "",
      ...paragraphs(
        ...(cox ? [`As you go below, a seaman touches his hat. ${cox.name}: ${cox.character}. You tell him he may.`] : []),
        ...(gunner ? [`${gunner.short} shows you her battery: ${c.ship.armament}. "A heavy battery for a brig of her size, sir. `
          + "Two-and-thirty pounders. She feels them in a seaway.\""] : []),
      ),
    ],
  };
}

function orders(c: Career): IntroPage {
  return {
    title: "Your orders",
    lines: paragraphs(
      "By Admiral Sir Edmund Carrow, K.B., Commander-in-Chief of His Majesty's ships and vessels employed in the Channel Soundings.",
      `You are hereby required and directed to proceed without loss of time in His Majesty's Sloop the ${c.ship.name} under `
        + "your command off the coast of Brittany, and to cruise between the Île de Batz and the Penmarks for the space of five "
        + "weeks, intercepting the enemy's armed vessels and coasting trade bound for Brest, which you are to take, sink, burn or "
        + "otherwise destroy. You are to gather what intelligence you can of the enemy's ships in Brest and the movements of his "
        + "convoys, and to rejoin me at the rendezvous off Ushant at the end of that time, or sooner should you learn anything "
        + "of consequence. Hereof you are not to fail, as you will answer the contrary at your peril. For which this shall "
        + "be your order.",
      `To ${c.name}, Esquire, Commander of His Majesty's Sloop the ${c.ship.name}. Given under my hand in Plymouth Sound, `
        + "the 18th of April, 1796.",
    ),
  };
}

function weather(c: Career): IntroPage {
  const lisle = personIn(c, "second-lieutenant"), master = personIn(c, "master");
  return {
    title: "The gale, the calm and the fog",
    lines: paragraphs(
      "Three days out of Plymouth the wind backs into the south-east and blows hard: three days under a close-reefed main "
        + "topsail with the pumps going, driven out into the Channel with the Breton coast somewhere away to windward.",
      `On the fourth morning it dies. She lies becalmed in a thick fog, rolling in the old sea, her sails slatting, the deck wet `
        + `with it. ${lisle?.short ?? "The second lieutenant"} stares into the white at the rail.`,
      "\"How are we to find anything to fight, sir, when we cannot see the jib-boom?\"",
      `"Patience, ${lisle?.short ?? "sir"}," says ${master?.short ?? "the master"}. "A blow like that scatters a convoy all over the sea."`,
      "In the night light airs come in from the southward, and she steers north with them, barely whispering through the water.",
      "At daybreak the fog thins and breaks into banks. The masthead hails the deck:",
      "\"Deck there! A sail, sir! Three miles to the north-east!\"",
    ),
  };
}

/** The intro's pages, in order. */
export function introPages(c: Career): IntroPage[] {
  return [commission(c), joining(c), orders(c), weather(c)];
}
