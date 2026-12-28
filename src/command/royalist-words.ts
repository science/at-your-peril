/**
 * How many royalists go with a raiding party, as the captain says it (docs/design/the-royalists.md, R4): in the order itself ("storm the battery
 * with sixty royalists", "send the royalists in") or across the table at the council ("sixty of them", "leave the royalists aboard"). Words with
 * "the" dropped and numbers in figures, as normalise.ts gives them.
 */
export type RoyalistsSaid = number | "all" | "half";

const MEN = "(?:(?:royalists?|bretons?|chouans?|emigres?)(?: (?:soldiers|men|troops))?|(?:m |mr |monsieur )?(?:de )?kergoat's (?:men|people|soldiers))";
const HOW_MANY = "(?:(?<n>\\d+|all|half|none|no|any|some)(?: (?<m>\\d+))? (?:of )?(?:our )?)?";
const SENT = "(?:land|send|put|take|get|use|bring|load)";

const countOf = (g: Record<string, string | undefined>): RoyalistsSaid =>
  g.m ? Number(g.m) : g.n === "none" || g.n === "no" ? 0 : g.n === "half" ? "half" : g.n && /^\d+$/.test(g.n) ? Number(g.n) : "all";

const WITHOUT = new RegExp(` (?:without|but not|not) (?:any (?:of )?)?${MEN}\\b`);
const LEFT = new RegExp(` and leave ${MEN} (?:aboard|behind|on board)\\b`);
const WITH = new RegExp(` (?:(?:and|together) )?(?:with|and) ${HOW_MANY}${MEN}\\b`);
const THEY_GO = new RegExp(`^(?<verb>${SENT}(?: in)?) ${HOW_MANY}${MEN}\\b`);

/** The royalists named in an order to storm a battery, and the order without them; null where none are named. */
export function royalistsIn(said: string): { of: RoyalistsSaid; rest: string } | null {
  if (!new RegExp(`\\b${MEN}`).test(said)) return null;
  for (const re of [WITHOUT, LEFT]) if (re.test(said)) return { of: 0, rest: said.replace(re, "") };
  const they = THEY_GO.exec(said);
  if (they) return { of: countOf(they.groups!), rest: `${they.groups!.verb!.replace(/^(?:get|use|bring|load)/, "send")} party${said.slice(they[0].length)}` };
  const joined = WITH.exec(said);
  return joined && { of: countOf(joined.groups!), rest: said.replace(joined[0], "") };
}

const THEM = `(?:${MEN}|them)`;
const LEAD = "(?:(?:i'll|we'll|i will|we will|let us|let's) )?";
const NONE_GO = new RegExp(`^${LEAD}(?:without (?:any (?:of )?)?${THEM}|leave (?:all (?:of )?)?${THEM} (?:aboard|behind|on board|in ship|here)|no ${MEN}|none(?: of ${THEM})?|(?:send|take) (?:none|no)(?: (?:of )?${THEM})?)$`);
const SOME_GO = new RegExp(`^${LEAD}(?:(?:${SENT}|with|give me|have|make it)(?: in)? )?${HOW_MANY}${THEM}(?: all)?(?: (?:go|ashore|in|too|as well))*$`);

/** How many of them, said at the council; null where the words are not of them. */
export function royalistsAtCouncil(said: string): RoyalistsSaid | null {
  if (NONE_GO.test(said)) return 0;
  const m = SOME_GO.exec(said);
  // "Send them" sends the party.
  return m && !(new RegExp(`^${LEAD}(?:${SENT}|have)(?: in)? them(?: (?:in|ashore|go))*$`).test(said)) ? countOf(m.groups!) : null;
}
