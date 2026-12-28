# Proposal: orders kept for later

Status: **a proposal, 2026-12-28. Nothing of it is built, and nothing is to be until the user has answered the questions at the end.**

"Send the boat when it is dark." "Land them when you see the light." "Once the boat is back, take us home." They are among the lines that a player who knows little of the sea would type in mission 2's levels (`docs/review/misread-orders.md`; the lines were written for that review, and no player's game was counted). The game answers "I don't understand, sir."

## What there is already

- **A wait, and then an order:** "wait until dark, then send the boat". The ship lies to, time runs on, and the order is given when the dark comes. It is all the captain is doing meanwhile: a new order ends the wait, and the order after it is
  dropped. What may be waited for is in `src/orders/waits.ts`: the light, the dark, daylight, an hour, the bar, the tide, the moon, the boats, the surf, the ship afloat.
- **Single cases, each written by hand:** the course that waits for the anchor to be up, the sail that waits for the pilot's line, the boat that goes when she is manned.

An order kept for later differs from a wait in one thing: **the captain goes on commanding the ship.** He says it at four in the afternoon, works her in to the cove, and at dark the boat goes.

## What it would do

- **"[Order] when [thing]", "when [thing], [order]", "once", "as soon as", "at half past five".** The thing is one that can be waited for, and one more: she is at a place ("heave to when we are off the cove"). The order is any that the game has.
- **It is said over when it is taken:** "Aye aye, sir. When it's dark, the cutter's to land the passengers at the cove." The captain hears then what was made of his words, and not at dark.
- **When the thing comes, the officer whose business it is says so and does it:** "It's dark, sir. I'm sending the cutter in."
- **`orders` lists it,** with what it waits for and when that is looked for. "Belay the boat" or "belay that" drops it.

## How it would sit with orders kept as aims

An aim (`docs/design/orders-as-aims.md`, `World.kept`) is an outcome wanted now, with an officer who sees it done. An order for later is an aim that has not begun. It would be kept in the same list, with the same owner, and one mark more: what it waits for.
When that comes, the order is given as if the captain had just spoken, and from there it is an ordinary aim, tried again and spoken of like the rest. The rule that a newer order about the same thing takes the older one's place would hold for it too: "send the
boat now" leaves nothing to be done at dark. It would be kept in the world and not in the session, so that a saved or replayed game has it.

It would not be a language of conditions. One thing waited for, one order or a line of orders after it. No "unless", no "if not".

## What an officer would ask back

- **The thing is here already:** no question. It is done at once: "It's dark now, sir. The cutter's away."
- **It is not to be had:** he says so and keeps nothing: "There's no moon tonight, sir." This is `waitLook`, as for the waits.
- **It has come, and the order would do harm or cannot be done:** too much surf, the ship five miles off, the anchor down. He does not do it. He says what stands in the way and asks: "It's dark, sir, but we're four miles off the cove. Shall I send her from here?" The questions that an
  order raises today would be raised then.
- **Things have changed much since it was given:** a strange sail in sight, the coast roused. He asks before he acts: "You'd have had the boat sent at dark, sir. There's a sail to the northward. Is she to go?"
- **Two orders for one moment that pull apart:** he asks when the second is given, and not when they fall due.
- **He is short of the moment:** some minutes before, for what takes time, he says that it is coming: "It'll be dark in a quarter of an hour, sir. Shall I have the boat hoisted out?"

## Questions for the user

1. **Is it wanted before mission 2's UAT,** or are the waits enough for now?
2. **Does he act, or ask first?** Proposed: he acts, says so, and asks only when it would do harm or things have changed. The other way is that he always comes to the captain: "It's dark, sir. Shall I send the boat?" That is safer and leaves less to the officers.
3. **Which orders?** Proposed: all of them but the guns. "Fire when she bears" exists; "fire when it is dark" would fire on whatever is there. Should the guns be in?
4. **How long does it hold?** Proposed: until the night or the day it was given for is over, and he says that it has lapsed.
5. **May an order for later hang on a thing that he only judges,** such as "when it is safe" or "when you think it best"? That hands the officer a decision. It is what "land them when you think it safe" means to a player, and it is how a captain spoke. Proposed: not in the first build.
