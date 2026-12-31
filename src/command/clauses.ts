/**
 * Step 2 of the layered parse: split a normalised line into clauses, one order each.
 * "tack then make for no 1" → ["tack", "make for no 1"]. Only "then" and "and then" split, for
 * now: "and" alone also joins the parts of one order ("three hundred and thirty", "meet her and
 * steady"), so a line joined by "and" alone is left whole for the classifier or the model.
 */
export function splitClauses(text: string): string[] {
  return text.split(/\s*\b(?:and then|then)\b\s*/).map((c) => c.trim()).filter(Boolean);
}

/** The clauses in the captain's own words, where the line as he typed it parts in as many: to be said over to him. Else as they were read. */
export function clausesAsSaid(line: string, clauses: readonly string[]): string[] {
  const said = line.split(/\b(?:and then|then)\b/i).map((c) => c.replace(/^[\s,;.:]+|[\s,;.:!]+$/g, "").replace(/(?:[\s,;]+(?:and|please|sir))+$/i, "").replace(/\s+/g, " ")).filter(Boolean);
  return said.length === clauses.length ? said.map((c) => (/^[A-Z][a-z]/.test(c) ? c[0]!.toLowerCase() + c.slice(1) : c)) : [...clauses];
}
