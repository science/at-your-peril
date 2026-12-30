# The rounds at the cove: the pickup a little harder

2026-12-29, ticket T278. The user: "the pickup a little harder after a raid at Erquy or an alarmed coast, so that the officers' warning is true". Much harder was put to him and refused. It stays the simple pickup by the cutter: nothing new to steer, no patrol lugger, no
lanterns on the cliff path.

## The rule

A round of the coast militia walks the beach by night (`src/orders/cove-rounds.ts`), and it does three things:

- **The four are kept waiting.** While the men are on the beach, and for five minutes after, no light is shown. It is shown next at one of its own times, whole, so that the watch counts it right.
- **The boat is kept waiting.** At 600 metres her officer looks for men on the beach, and makes them out four times in five. He lies off where he is till they have gone, or till the tide would leave him no water on the bar, and then he comes away.
- **The boat is seen.** Not made out, they see her at 400 metres and fire, and she comes off without the four. Come upon while she lies on the sand, she is seen about a third of the time in the dark, and rather more than half with the moon up. If the four are half in,
  the rest are pulled in over the side. If not, she goes without them. After shots there are men about the beach for an hour, and then the four show their light again, as at first: they are answered, and she is sent a second time. Or the captain may come back tomorrow.

**Nobody is hit, nobody is taken, and no boat is lost by it.** A boat that the ebb has left dry is hauled down as she always is, and the four get in on the way.

A round is on the beach for 15 to 25 minutes. Then the beach is empty for an hour and a half to two and a half, or for 50 to 90 minutes with soldiers quartered there. Every figure is an ESTIMATE, chosen for "a little harder". The dice are its own, and a pickup with no rounds draws none: the
quiet coast's night is what it was, to the last bit.

## Which weeks have them, and how he knows

`roundsAtCove(week)` (`src/exercise/cove-kept.ts`): after any raid made at Erquy, whatever came of it; on a coast that saw the ship on the sand (`Week.alarmed`); and with Erquy's alarm at 0.3 or more as the week ends. At 0.5 or more there are soldiers quartered there, and the rounds are oftener.
They are kept in the log's header with the day (`pickup.rounds`), and they are the same on each of the four nights: shots on one do not make the next worse.

**Whatever is there he has been told of** (the user, 2026-12-28: "we never punish the captain badly with false information"). The last morning's report has a line of the round whenever there is one, and never otherwise (`roundsWords`; a test holds it). The first lieutenant says it once as the night
begins (`RoundsExpected`), with what it means for the light and what he would do: lie near in, the cutter in the water, and lose no time. That advice is good, for they show their light when a round has just gone by. While the light is late he puts it down to the men on the beach, for three
quarters of an hour, and does not doubt the place. When a raid at Erquy is proposed he says that they might keep us waiting, or make us go in twice (`ROUSES_THE_COVE`, `week-flow.ts`).

From the command line: `npm start pickup -- --alarmed`; `--attention 0.6` for soldiers quartered there. `pickup-bay` takes the same.

## Measured

FIGURES
