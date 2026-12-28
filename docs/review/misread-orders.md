# Orders misread in mission 2's levels (2026-12-28)

What a player who knows little of the sea would type in mission 2's levels, put through the offline parser: 3,187 lines, by the moment they would be
said at (standing in by night, the boat away, the four on the beach, at anchor, off the pilot's bay, in his pool, aground, off a battery, a party ashore,
and in thick weather). Every reading was read by hand.

- **Read as something else than they said: 140.** All mended but the three at the end of this page.
- **Not understood: 2,173 before, 750 after.** Most of what is left has no order in the game to be read as.

A misreading is the worse fault. A line not understood is said to be so; a line misread is answered "aye aye, sir", and something else is done.

## The worst of them

1. **"Pump out the water", aground:** her fresh water was started over the side, which cannot be undone. Now the pumps are manned. "Pump out the fresh water" and
   "dump the water overboard" still start it.
2. **"Port", "steer to port", "go to port":** she was stood out to sea, port being taken for home. Now the officer asks how far.
3. **"Bring them off", "take the men off", "fall back", with a raiding party ashore:** "there's nobody ashore to take off", and, for "fall back", she was laid
   back on her cable. Now the party is recalled.
4. **"Light the lantern", standing in darkened:** every light in the ship was lit. Now one light is shown toward the shore.
5. **"Storm the battery on the point":** the first lieutenant laid a plan to take the battery on the cape. Now it is the gun on the point.

## The rest, by the moment

What was typed, what it was taken for, and what it is now.

**With passengers to land**

- "send the cutter in", "send the jolly boat in" (and "in for them", "in for the passengers"): a signal to a prize to go into port. The boat to the beach.
- "send the cutter home", "tell the cutter to go home": the same signal. Recall the cutter.
- "take the cutter in", the cutter aboard: hoist her in. Send her in. (With her in the water it is still to hoist her in.)
- "send the agents ashore", "send in the people": "we've nobody aboard to land". The passengers, by whatever name.
- "land them at the cove now": a place called "cove now". The cove.
- "answer the signal", "repeat the signal": a signal of our boat's. Our light to the friends, when no boat is away.
- "stand off", "stand off till dark": "I see no vessel hereabouts". Out to sea, and keep off until dark.
- "run in": run in the guns. Stand in.

**With the boat away**

- "call them off", "call the boat off": a light shown toward the shore. The boat is recalled. (On the nights when lights speak to the boat, the cliff path and the patrol lugger, it is still the light.)
- "bring her home": the ship stood out to sea. "Bring her alongside": "I see no vessel". The boat is recalled.
- "recall the landing party": "we've no party ashore". The boat is recalled.
- "what are they doing": "no work in hand". What the officers know of the party.
- "leave them", "leave her there", "leave the boat": "I see no them hereabouts. Which mark?" Now plainly not understood: there is no such order.
- "leave without them", "return to the ship", "stand in to meet the boat": the same. Stand out; recall the boat; stand in.

**With people to fetch**

- "send them in", "load them into the boat", "bring the men in": land them ("nobody aboard to land"). The boat goes for them.

**In the pilot's channel and aground**

- "where is the pilot": "the jolly boat's aboard". What the pilot says, unless he is away in her.
- "leave the pool", "head for the sea", "make for open sea": "I see no sea hereabouts. Which mark?" Out by the channel.
- "steer for the light", the jolly boat on the bar to light her out: the cove. Out.
- "can we get out tonight", "can we get off", "will we get off": whether a boat can be sent through the surf. The water on the bar, or when she will float.

**Off a battery**

- "send the men in", "land the marines", "send everyone ashore", "land them at the cove", and a score like them: "we've nobody aboard to land". The first lieutenant's
  plan, which nothing is sent on until the captain says carry on.
- "send the marines to take the battery": our own guns manned with marines. The plan.
- "attack", "attack them", with no vessel in sight: "at which vessel?" The plan.
- "is the battery manned?", "is the battery firing at us?": answered of our own guns. Now not understood: no question of the enemy's guns is read.
- "is the battery taken?", the party ashore: "which vessel?" How the party does.
- "send the boat for them", the party ashore: "no vessel has struck". Recall the party.

**In thick weather**

- "what is that ship?", "who is she?", with nothing in sight: "Sylphe is not in sight, sir", which named a ship the captain had not seen. "Nothing in sight, sir."

**Taken by the game's own commands**

- "begin the landing", "begin the raid": "there's no working-up board in these orders". The order.

And two made and caught while mending: "land them and come back" was first read as two orders, so that the boat was recalled before she had landed them; and
"tell the cutter to go in again" as a recall. Both are held by a test.

## Not mended

- **"Take down the sails", "lower the sails", "drop the sails"** only shorten sail (`words-aboard.md`'s table has them so). A newcomer may mean every sail. For the user.
- **"Send up a rocket"**, except with the false lights: "no fleet about us to be deceived". There is no rocket to send up elsewhere.
- **"Let go"** alone: "which sails, sir?" In a ship standing in to anchor it may be the anchor. He is asked, and nothing is done.

## What newcomers ask for that the game has no order for

These are the greater part of the lines still not understood. They are listed as things wanted, and not as faults of the parser.

- Lie off, keep off the shore, stand off and on, for as long as it takes, with no distance named.
- ~~Wait for a thing other than the dark, an hour, the light or the boat: the tide, the moon to set, the sea to go down, the boats to be back.~~ Built the same day (`src/orders/waits.ts`; `help waiting`), with water on the bar.
  Left: "stand off until there's water on the bar", "anchor until the tide turns": a wait of another kind than lying to.
- An order kept for later: "send the boat when it is dark", "land them when you see the light". A proposal waits on the user: `docs/design/orders-for-later.md`.
- An order to the boat's officer: wait there, lie off the beach, hold off, look at the beach and come back.
- Land some of them: "land the woman first", "send the first two".
- Questions of a battery: how many guns, how far they reach, is it awake, has it seen us.
- Tow her with the boats; send a boat to sound; shift the guns or the men aft to float her.
- Another word to a party ashore than the recall: attack now, hold it, hurry.

## Where it lives

`src/command/plain-service.ts`: `plainFirst` looks at a clause before the lexicon, for the misread ones, and `plainAfter` after it, for those it cannot read; each
row turns a newcomer's words into a line the lexicon reads already. What belongs to the coast asks for its context (`service`, `raid`, `outward`, `boatLights` in
`ParseContext`), so that the chasing and convoy levels read as they did. `boatsEach` gives an order to "both boats" to each. Held by `test/command/misread-orders.test.ts`.
