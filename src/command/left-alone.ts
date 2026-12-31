/**
 * "Give me ten minutes of peace, and wake me if anything happens" (the rehearsal of mission 2, 2026-12-29: not understood). A captain who asks to be left alone, or to be called if there
 * is anything, is asking for time to run on till there is: for so many minutes, if he names them ("wait"), and otherwise as at "next". What stops the clock is as it is for those.
 */
import { waitMinutes } from "./service-words.ts";

const TIME = "(half an hour|(?:a |3 |three )?quarters? of an hour|an hour and a half|an hour|a minute|(?:another )?[\\w-]+ (?:minutes?|mins?|hours?))";
/** Anything at all, and nothing named: "when the light shows" is a wait of its own (service-words.ts). */
const ANYTHING = "(?:(?:there is|there's|there are|you see|you hear|you sight|we see|we sight) )?(?:(?:anything|something|aught|any news|news|need|a change|any change|any trouble|trouble|need be|needed|wanted|i'm needed|i'm wanted|i am needed|i am wanted)(?: at all)?(?: (?:happens|should happen|changes|comes up|turns up|needs me|is seen|goes wrong|wants me|comes|new|worth seeing|worth telling|out of the ordinary|to report|to see|to be done|to do|of it|of me))?)";
const CALL = `(?:(?:you may |you can |just |only |please )*(?:call|wake|rouse|tell|warn|fetch|send for|let) me(?: know)?(?: only)? (?:if|when|as soon as|the moment|once|should|unless nothing) ${ANYTHING})`;
const PEACE = "(?:of |'s |' )?(?:peace and quiet|peace|quiet|rest|sleep|to myself|alone)";
const LEAVE = [
  `(?:give me|let me have|i want|i need|i'd like|i should like|i would like|i'll have|i'll take) (?:${TIME} ?)${PEACE}`, `(?:give me|let me have|i want|i need|i'd like|i'll have) (?:some |a little |a bit of |my )?(?:peace and quiet|peace|quiet)(?: for ${TIME})?`,
  `leave me(?: alone| in peace| be| to myself| to it)*(?: for ${TIME})?`, `(?:don't|do not) (?:disturb|call|wake|trouble|bother) me(?: for ${TIME})?`, `(?:no|without) (?:interruptions?|disturbance)(?: for ${TIME})?`,
];
const ONLY_IN = `(?:call|wake|rouse|fetch) me (?:in|after) ${TIME}`, ON_TILL = `(?:carry on|keep going|keep on|run on|go on|hold on|continue|stand on|wait)(?: as (?:we are|you are|she goes))? (?:until|till|unless) ${ANYTHING}`;
/** At an hour he names: what "call me at eight" does by itself (session.ts, `callWords`), in another word for it, or on his way below. */
const AT_HOUR = new RegExp(`^(?:(?:call|wake|rouse|fetch|send for) me|have me (?:called|woken|roused)) at ((?:(?:half past|a? ?quarter (?:past|to)) )?(?:\\d{1,2}(?::\\d{2})?|\\d{4}|noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: o'?clock)?)(?:,? (?:and|or|but) (?:sooner )?(?:if|when|before that if|before it if) ${ANYTHING})?$`);
const PATTERNS = [...LEAVE.flatMap((l) => [`${l}`, `${l},? (?:and |but |then )?${CALL}`, `${l},? unless ${ANYTHING}`]), CALL, ONLY_IN, `${ONLY_IN},? (?:or |and )(?:if|when|sooner if|before that if|before it if) ${ANYTHING}`, ON_TILL].map((p) => new RegExp(`^${p}$`));
const BELOW = /^(?:i'll be|i will be|i shall be|i'm going|i am going|i'll go|i'm off)(?: down)? (?:below|in my cabin|in the cabin|to my cabin)(?:[.,;:]| and| but|,? so)* /;

/** The game's own command for it, and whether he is going below first; null for any other line. */
export function leftAlone(line: string): { say: string; below: boolean } | null {
  const plain = line.toLowerCase().replace(/[’`]/g, "'").replace(/[.!?;]+$/g, "").replace(/[;.] /g, ", ").replace(/\s+/g, " ").trim().replace(/^(?:very well|right|good|well|now|thank you|mr \w+)(?:,| then,)? /, "").replace(/,? (?:please|sir|mr \w+)$/, "");
  const below = BELOW.test(plain), said = plain.replace(BELOW, "").replace(/^(?:and|but) /, "");
  const hour = below || !said.startsWith("call me at ") ? AT_HOUR.exec(said)?.[1] : undefined;
  if (hour) return { say: `call me at ${hour}`, below };
  for (const p of PATTERNS) {
    const m = p.exec(said);
    if (!m) continue;
    const time = m.slice(1).find((x) => x !== undefined), minutes = time === undefined ? undefined : waitMinutes(time);
    return minutes === null ? null : { say: minutes === undefined ? "next" : `wait ${minutes}`, below };
  }
  return null;
}
