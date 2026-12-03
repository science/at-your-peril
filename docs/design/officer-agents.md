# Officer and Crew Agents

Status: proposed (2026-12-03). Builds on `engine-plan.md`. Research behind it:
`docs/references/jev.md`.

## Why this changes the game

Typed decision models such as Jev make it cheap and fast (around 100 ms, a fraction of a cent)
to ask "given what this person knows and what they were ordered, which of these options do
they take?". At that cost, the people aboard can be agents with their own perception and
judgement instead of the captain's remote-controlled hands.

The captain then commands *people*, not a ship. Orders pass through officers who perceive,
interpret, sometimes hesitate, and report back. A good first lieutenant calls you at the right
moments. A green midshipman reports a sail late. A frightened gun crew fires high. That is the
game the novels describe, and it is a different kind of game from a ship simulator.

## Decision stack

Each decision in the game is made by one of four providers behind a single interface:

| Tier | Provider | Speed / cost | Used for |
|---|---|---|---|
| 1 | **Coded rules** | Instant, free, deterministic | Physics, mechanical execution, anything with a clear formula |
| 2 | **Jev** (typed decision model) | ~100 ms, ~$0.00006 | Officer and crew judgements; whether to call the captain; picking progress templates; parsing common orders |
| 3 | **LLM** (Claude) | Seconds, about a cent | Sitreps and narrative, new situations, adjudication, generating content, escalations from tier 2 |
| — | **Recorded** | Instant | Replays and tests: answers stored from earlier runs |

```ts
interface DecisionProvider {
  decide<Q extends QuestionSet>(spec: DecisionSpec<Q>, state: AgentState): Promise<Answers<Q>>;
}
```

- **Escalation:** if Jev's confidence is below a threshold, or a companion "none of these fit"
  Noul comes back high, the decision goes up to the LLM.
- **Promotion** goes the other way: LLM → Jev → code. A decision type the LLM handles
  consistently is rewritten as a Jev question set. A Jev decision that turns out to be
  formulaic becomes coded rules. The decision journal from `engine-plan.md` supplies the
  evidence and the test fixtures.
- **Comparison:** because every tier implements the same `DecisionSpec`, a decision type can
  be run on two providers and their agreement measured. That is the evaluation harness for
  each promotion.

## Decision specs

A decision type is declared once, as typed data plus code:

```ts
const callTheCaptain = defineDecision({
  id: "officer-of-watch.call-captain",
  role: "officer-of-the-watch",
  buildState: (world, agent) => perceive(world, agent),  // only what this officer knows
  questions: {
    action: choice("What does the officer of the watch do?", {
      call_now: "Send for the captain immediately",
      call_soon: "Keep watching; send for the captain if it develops",
      handle: "Deal with it himself under standing orders",
    }),
    alarm: score("How alarming is the situation to this officer?", [...levels]),
    none_fit: noul("None of the listed actions fits the situation"),
  },
  resolve: (answers, rng) => /* sample answers.action.probabilities with seeded rng → effects */,
});
```

Rules for every decision spec:

1. **Sample, don't take the top answer.** Draw the outcome from the returned probabilities with
   the game's seeded RNG. A crew that stands firm 80% of the time sometimes breaks, and the
   draw is reproducible.
2. **No raw numbers in state.** The simulation turns them into qualitative descriptors first
   ("closing fast", "within grape range", "two points on the larboard bow"). Jev cannot do
   arithmetic, and people don't think in decimals anyway.
3. **Keep state compact and specific to the decision.** It is built by the agent's perception
   function (see Fog of war). Unrelated content lowers Jev's accuracy.
4. **Keep questions atomic.** Split multi-factor judgements into several questions and combine
   them in `resolve`.
5. **Control option order.** Jev favours the first option. Use a seeded shuffle or a fixed
   neutral order, and test for the bias.
6. **Never call a live provider in unit tests.** Tests use stub or recorded providers. Live
   tests are gated behind `LIVE_JEV=1` and `LIVE_GM=1`.

## Agents

- **Profile:** name, role, rank, origin, traits (seamanship, nerve, temperament, loyalty,
  literacy and so on), relationships, history aboard.
- **Condition:** fatigue, fear, injury, drink, grievances. It changes over time and feeds into
  decisions.
- **Perception:** where the person is (quarterdeck, gun deck, masthead), what they can see and
  hear, and what reports they have received.

### Scale: 200 people without simulating 200 people every tick

- **Named agents (about 20–40):** commissioned and warrant officers, midshipmen, petty officers
  and notable hands. They are always individual.
- **Groups:** gun crews, watches, divisions and the marine detachment. A group is one agent with
  representative traits. Individuals are drawn out of a group when a moment needs them (a man
  overboard, a mutineer, a hero), and they remain individuals from then on.
- **Event-driven:** agents decide at decision points (an order received, coming under fire,
  something sighted), not on every tick.
- **Fan-out:** one request per shared perception (for example, one gun deck under fire), with
  one question per crew or person. Each person's traits go in their own question's
  instructions. Jev evaluates questions in parallel, so this costs little extra time.
- **LLM as author:** at the start of a commission the LLM generates the crew (personas, traits,
  relationships). In play, Jev runs the high-volume decisions.

Rough cost, at 200 agents each making one decision per game-minute in action (12,000
decisions per game-hour): Jev ≈ $0.75, Claude Haiku 5.5 ≈ $3.50, Claude Opus 5.5 ≈ $120.
Latency, and the per-organisation rate limits, matter more than price. **Measure them in the
Jev spike.**

## Fog of war (required)

The simulation holds the true state. **Everyone, the player included, sees the world only
through perception.**

- **Detection:** chance of sighting by range, visibility, weather, height of eye (deck or
  masthead), lookout skill and fatigue. Coded.
- **Identification stages:** a sail → a ship-rigged vessel → a frigate → her nationality, which
  may be false colours → her condition and damage. Each stage needs closer range and a better
  look.
- **Reports may be late, incomplete or wrong.** What the captain knows is what officers and
  lookouts report, plus what the captain can see from the quarterdeck.
- The same `perceive(world, agent)` function builds the player's view and every agent's Jev
  state, so fog of war and the decision states share one implementation.

## Text presentation and interrupts

- **Progress during time compression** uses **templates**: a library of period phrasings, with
  Jev picking the best match for the current state change and code filling in the values. It
  is fast, cheap and varied.
- **Sitreps** (at each stop, on demand, at the start of an action) are **generated by the
  LLM** from the captain's perceived state. Text has to work harder than a picture, so it
  gets the richer generator.
- **Interrupts happen in the story:** whether time compression stops is decided by the officer
  of the watch, using `call-captain` with the captain's standing orders as context ("Call me
  if any sail is sighted"). Officer quality therefore decides how well the player is served.
  A hard floor of coded interrupts (a mast going overboard, fire, a sail sighted at close
  range) guarantees safety.

## Parsing the captain's orders

Common orders are parsed by Jev into structured `Order`s through a set of Choice questions
(manoeuvre, target, side, range band, sail level), with a "none fit" Noul. Low confidence or a
high "none fit" sends the order to the LLM. The officer may also ask for clarification in
character.

## Risks

- **Single vendor in early access:** pricing, limits and behaviour may change, and the weights
  cannot be customised. *Mitigation:* the provider interface, coded fallbacks for every MVP
  decision, recorded replays.
- **Unknown rate limits:** could cap crew-scale simulation. *Mitigation:* run the spike before
  building on it; fan-out; group agents.
- **Literal-mindedness and position bias:** *mitigation:* the spec rules above, plus
  agreement tests against an LLM provider on recorded situations.
