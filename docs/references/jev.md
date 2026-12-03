# Jev (TypeSafe AI): Research Notes

Researched 2026-12-03 from TypeSafe's official docs (docs.typesafe.ai) and homepage
(typesafe.ai). Claims are labelled **[DOC]** (official docs), **[SITE]** (marketing homepage)
or **[INF]** (our inference). Re-check before relying on numbers: the docs say "values can
change between Jev releases".

## What it is

[DOC] Jev is a "System One" **decision model**. It does not generate text. You send a `state`
(the context) and a set of typed `questions`, and it returns a typed answer to each, with
probabilities. Your code decides what to do with the answers.

Question types:

| Type | Asks | Returns |
|---|---|---|
| **Choice** | Pick one option from a closed set (up to 255 options; each option can carry a description) | `choice` (top option), `probabilities` per option, `confidence` |
| **Score** | Place the state on an ordered scale (up to 10 described levels) | `score` (probability-weighted mean level index, can be fractional), `probabilities`, `confidence`, `legend` |
| **Noul** | Probability that a yes/no condition holds | `noul` (0–1); no confidence field |
| **Box** | Locate something in an image (Jev 1.14+) | `top/bottom/left/right` fractions, `confidence` |

[DOC] Confidence measures how concentrated the distribution is, *not* the probability that the
answer is correct. For Choice: `(p_max − 1/n) / (1 − 1/n)`.

## API and SDK

- [DOC] HTTP: `POST https://api.typesafe.ai/v1/systemone`, bearer auth. Body: `model`,
  `state` (string, object or array), `questions` (map of id → question), optional `assets`
  (images). Response: `model`, `answers` keyed by question id, `usage`.
- [DOC] One request = **one state** with **any number of questions**. Questions are
  "evaluated in parallel and in isolation against the same state", and adding questions
  "usually has little effect on response time". There is **no multi-state batch endpoint**.
- [DOC] TypeScript SDK `@typesafe-ai/sdk` (Node 22+). It reads `TYPESAFE_API_KEY`:

```ts
import { choice, noul, score, TypeSafeClient } from "@typesafe-ai/sdk";
const client = new TypeSafeClient({ defaultModel: "jev-latest" });
const response = await client.systemOne({
  state: ticket,
  questions: {
    department: choice("Which team should handle this", {
      billing: "Payment or subscription issues",
      technical: "Bugs or integration problems",
      sales: "Pricing or account questions",
    }),
    frustration: score("How frustrated the customer appears",
      ["Calm, just stating facts", "Frustrated but civil", "Very angry, strong language"]),
    is_urgent: noul("The message conveys urgency or time-sensitivity"),
  },
});
response.answers.department.choice; // typed as the union of option keys
```

- [DOC] Python SDK `typesafe-sdk`. The quickstart and the primitive pages disagree on the
  response accessor (`response.choices[...]` vs `response.answers[...]`). We use TypeScript;
  verify the accessor against the installed SDK.

## Limits, pricing, models

- [DOC] Context: 64k tokens per request (state plus all questions); 32k per question (state
  plus one question). A long-context header raises both to 262k, with slower and possibly
  less accurate answers. Body ≤ 32 MiB. No separate cap on the number of questions.
- [DOC] Rate limits are per organisation, in tokens/s and requests/s, and are visible in the
  console. No numbers are published. 429 means rate limited, 529 means overloaded; the SDKs
  retry and honour `retry-after`.
- [DOC] Price: **$0.042 per million input tokens; output tokens free.** Models `jev-1.14.0`
  (released 2026-10-14) and `jev-1.13.0`. `jev-latest` and `jev-preview` both currently point to
  1.14.0. Pin a versioned ID once thresholds are tuned.
- [DOC] No fine-tuning: "the same weights serve every account". Shaping is done through state,
  instructions and criteria, including worked examples inside option descriptions.
- [SITE] "Early access". Vendor benchmark: 0.114 s and $0.000081 per task, against 8.566 s and
  $0.013880 for "LLMs". These are vendor figures, not verified.
- [DOC] Parallel-questions cookbook: 13 questions in one call vs 13 separate calls was
  "12.2x cheaper and 11.8x faster". It reported small run-to-run variation: "7 of the 13
  answers came back identical across all 5 repeats... the rest moved by at most 0.015".

## Known weaknesses ([DOC], model-jaggedness page)

- "Jev is not a calculator." "Jev does not count reliably." Score levels are "weak in numerical
  calibration". It reads dates as text.
- It is literal: "Jev answers the question you wrote, not the one you meant."
- Double negatives and multi-hop reasoning are answered less reliably. Recommended practice is
  to break a question into atomic questions and combine the answers in code.
- "Accuracy falls as the state grows with content unrelated to the decision."
- **Choice position bias:** "Jev leans toward the option that comes first."
- Adversarial content in the state can move the answer.
- It does not generate text.

## Implications for At Your Peril ([INF])

- It is a good fit for officer and crew decisions: a context plus an order, then pick one of N
  options. It returns a probability distribution that we can **sample with our own seeded
  RNG**, which no Claude API call provides.
- The simulation must turn numbers into qualitative descriptors before they reach Jev ("within
  grape range", "closing fast"), because Jev cannot reason about raw numbers.
- State must be compact and relevant to the decision. A per-agent *perception* builder does
  this, and it is also how fog of war works (see `docs/design/officer-agents.md`).
- Option order needs to be controlled: either a seeded shuffle or a fixed neutral order,
  measured for bias.
- Each agent's context is a separate request, so throughput depends on the unpublished
  per-organisation rate limits. **This must be measured early.**
- Vendor risk: early access, a single vendor, pricing that may change, no custom weights.
  Keep Jev behind a provider interface with coded and LLM alternatives.

## Cost comparison (per decision, ~1,500 input tokens)

| Provider | Input price | Approx. cost per decision |
|---|---|---|
| Jev 1.14 | $0.042 / Mtok, output free | ~$0.00006 |
| Claude Haiku 5.5 | $0.10 / Mtok in, $0.50 / Mtok out | ~$0.0003 (with ~200 output tokens) |
| Claude Opus 5.5 | $4 / Mtok in, $20 / Mtok out | ~$0.01 (with ~200 output tokens) |

Claude prices are from the Anthropic model table as of 2026-11. On price alone, Jev's advantage
over the cheapest Claude model is about 5×, not 200×. The larger advantages are **latency** and
the **probability distribution over options**. Measure both before committing.

## Sources

- https://docs.typesafe.ai/introduction/quickstart
- https://docs.typesafe.ai/api
- https://docs.typesafe.ai/primitives/choice.md, `score.md`, `noul.md`
- https://docs.typesafe.ai/api/errors.md
- https://docs.typesafe.ai/models.md
- https://docs.typesafe.ai/confidence.md
- https://docs.typesafe.ai/model-jaggedness.md
- https://docs.typesafe.ai/patterns/fan-out.md
- https://docs.typesafe.ai/concepts/state.md
- https://docs.typesafe.ai/cookbooks/parallel_questions.md
- https://typesafe.ai
