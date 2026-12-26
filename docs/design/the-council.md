# The Council in the Cabin, and the Chart of the Whole Bay

Ticket T227. Status: plan, 2026-12-25; the user's answers are at the end. Being built: C1.

**The user, 2026-12-25, on the first morning of mission 2's week:** "I'm presented with 12 options for tasks to accomplish and I want to go below to understand the relative locations of each. I think this is an opportunity for a
new part of the game: officers' council in captain's cramped quarters. On this ship their knees might bump as they sit around a small table on stools, but all pretend they might as well be on a great cabin in a 1st rate. But the
game needs a "we need to decide what to do next" mode and going below and studying not the tactical chart but a strategic chart and get officers' input and consideration as to what options are best or what each member knows that
might help inform a decision. This is a classic rpg tool: exposition via NPC dialog. (...) Possibly we have some slide show tooling as with other experiences where when one officer speaks, we see his face (concerned, motivated,
confident) and collect the input from as many officers/master as possible and make a decision from there."

## What is wrong today

The morning is a numbered list. It names up to nineteen things (seed 1's first morning) at places the player has never seen on a chart. It does not say how far off each is, what is known of it, or why anyone would choose it. The
game works out some of this already (the master's hours to each place are what decides which are offered) and never says it.

## The two parts

### 1. The chart of the whole bay

One sheet on the cabin table, Bréhat to Saint-Cast, drawn from the coast the game sails on, in the manner of the chart below decks. It is for choosing where to go; the chart below decks stays for conning her.

- **On it always:** the ship where she lies, the cove and the night of the pickup, the lookout posts, the batteries and harbours the chart gives, and the six stretches of coast.
- **Pencilled, as it is learned:** where she has been and on what day; what was seen in each harbour and when; what a fisherman said; a battery blown up, struck through.
- **Today's reach:** the master's hours to each place in this morning's wind. A place she cannot reach by evening is on the chart, greyed, with the reason ("eleven hours, dead to windward").
- **A place is pressed, and what may be done there is offered:** two to four things, not nineteen. In the terminal, the place is typed by name or number, then the thing.
- **Never on it:** the French attention. What stands there is what the captain has been told.

### 2. The council

A scene for the lightbox. The chart lies in the middle; whoever speaks is shown, in the mood he speaks in.

**Each man knows his own matter, and it is read from the game's state:**

- **Mr Penhallow, the master:** the hours to each place, the wind and whether it blows on the land, the shoal water, what she could not get out of.
- **Mr Ashby, the first lieutenant:** the men, the wounded, what a landing party costs, what the orders forbid, the days that are left.
- **Mr Lisle, the second lieutenant:** the French. His mother was a Jersey woman and he speaks it like a Frenchman, so it is he who talked to the fisherman. He is twenty-two and wants a fight.
- **Mr Rennie, the surgeon:** the wounded, and how soon they are fit. He comes only when there are some.
- **Jean Renouf, the pilot, if he was shipped:** the harbours from inside, what lies in them, who watches and who sleeps. This is a large part of what asking for a pilot was worth.

**It goes in this order:** each man says what he knows; the captain may ask any of them about any place; two or three plans are put forward, each by the man who believes in it, with his reason; somebody objects; the captain decides.
He may do something nobody proposed.

**The rule for every line:** a fact spoken comes from the game's state, with its source: what the ship has seen, what the chart gives, what somebody told us. What we were told may be false, and the state says that it is; what we saw is
as we saw it. What a man makes of the facts is his own.

**Example, from seed 1's first morning (wind west, a moderate breeze):**

> Mr Ashby has brought his own stool. "We've six days, sir, and they're to be spent making a noise somewhere else," he says. "Anywhere else. The cove wants to be left alone."
>
> "Bréhat is as far from it as we can go," says Mr Penhallow, and lays the dividers on the chart; Mr Lisle takes his elbow off it.

## A formal council of war

Period practice is on the side of doing this quietly. A captain who called a formal council of war was sharing the blame, and the Navy knew it. Asking his officers to breakfast was another thing. So the scene is a breakfast. The
name "council of war" is kept for the graver matter where every officer signs his opinion; it may come later. (To be checked against sources in C2 before any line leans on it.)

## Made to be used again

`councilOf(state)` builds the scene as an ordinary book for the lightbox, so the page, the terminal and the book test play it with little change. Another mission supplies three things: its chart, what each man knows, and the plans that
may be put forward. The likely next uses are the morning before the convoy fight in mission 1, the planning of a raid, and the cutting out (`ships-company.md`, "The council of war in the cabin").

## Steps

- **C1. The chart and the choice by place.** The terminal first: the bay laid out by place with hours and what is known; then the page, the sheet drawn from the coast's own grid. Useful by itself, and needs no paintings.
- **C2. What each man knows.** `src/exercise/council-facts.ts`: from the week and the career to each man's facts, tested one by one against the state.
- **C3. The scene.** The book built from those facts, with insert cards for the pictures; the plans, the objection, the decision; the captain's own words read by Jev.
- **C4. The pictures.** Mr Ashby, Mr Penhallow, Mr Lisle and Mr Renouf at the cabin table, about four moods each; Mr Rennie one or two. About eighteen, roughly $2 of the $20. Mr Lisle and Mr Rennie have still to be made.
- **C5. What it changes.** How each man takes being heard, overruled, and proved right or wrong.
- **C6. Mission 1's morning,** as the second use.

## Decided (the user's interview, 2026-12-25)

1. **Even a fact may be wrong, and every fact has its source.** The user: "Even facts can be wrong, but the facts can be sourced so the captain can assess the merit and risk. We won't always hit the captain with a clue stick about good
   / bad info: but we should have a design rule: we never punish the captain badly with false information. This is bad game design theory and is at least one place we should deviate from pure simulation/historicity."
   - Each fact is said with where it came from and when: "I saw it myself on Thursday", "so the fisherman says, and he wanted his boat back".
   - The game does not point out which are doubtful. The source is there to be weighed.
   - **The rule, for the whole game: false information never costs the captain badly.** It may cost him a day, a disappointment, or a harder approach. It may not by itself cost the ship, the mission, a named person's life or his
     standing. When a thing told him false has led him to a place, he can see it is false in time to turn back.
2. **It is offered whenever there is a strategic choice to be made.** The list of choices has one more: "Call the officers to council, to consider your options." The captain may always choose without it.
3. **Overruling is judged by the result.** To hear a man and decide otherwise costs nothing. A man ignored and proved right remembers it; a man trusted and proved right grows.
4. **It settles a plan for the week, changed any morning.** Each morning the officers say whether it still stands, by the wind and the news, and the captain confirms it or changes it.
