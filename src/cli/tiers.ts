/**
 * The paid tiers of the order parser (jev-only-orders.md, T148): with a key, the lines the lexicon cannot place go to
 * Jev. The model tier is frozen and used only with --model and a key for Claude; --offline uses neither.
 */
export function orderTiers(keys: { typesafe: boolean; anthropic: boolean }, opts: { offline: boolean; model: boolean }): { jev: boolean; model: boolean; line: string } {
  if (opts.offline) return { jev: false, model: false, line: "Orders: understood offline (--offline)." };
  const jev = keys.typesafe, model = opts.model && keys.anthropic;
  if (!jev && !model) return { jev, model, line: `Orders: understood offline (no key for ${opts.model ? "Jev or Claude" : "Jev"}).` };
  const named = [jev && "Jev", model && "Claude"].filter(Boolean).join(" and ");
  return { jev, model, line: `Orders: in your own words; what the lexicon can't place goes to ${named}${model ? " (--model)" : ""}.` };
}
