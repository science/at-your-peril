[Player guide](README.md) › The people's nerve

# The people's nerve in action

*Played with `--nerve`, which is off by default while this is being built:*

    npm start first-command -- --nerve

To try a raw crew, or one that hates its captain, add `--company quality,belief` (0 is
ordinary, about -3 to +3): `--company -2,-3` is a raw crew that does not believe in you.

Your people are not guns that fire until they are struck. At quarters each gun crew (the men
of a pair of guns), the sail trimmers and the marines has its own nerve. It wears down as men
fall about them and elsewhere in the ship, with each shock, and over a long fight.

## What it does

- **Holding.** The crew serves its guns as drilled.
- **Flagging.** The guns are served slower and laid worse. Flagging sail trimmers work the
  braces slower. The men still stand to their work.
- **Breaking.** At a shock, a flagging crew may give way. Its men leave for the hatchways over
  about a minute.
- **Broken.** A few men stay by the guns, but the guns are silent. If the sail trimmers break,
  the braces are short-handed and the sails are worked slowly.
- **Rallied.** Men coming back up to their guns, once the worst has passed.

The shocks are:
- a raking shot (it shakes the guns at the end of the ship it comes in at);
- a gun dismounted, with its men struck about it (it shakes that gun's crew);
- the captain struck down, or a third of the officers;
- the enemy laying her aboard with her boarders at the rail;
- boarders ordered away.

A fresh crew does not break at a single shock; a worn one may. Losses alone never break a crew.
The accounts of the period agree that men kept firing until a shock came, rather than fading
away at the guns.

## Victory and rest

When an enemy strikes or is beaten, your people are lifted, and men who had gone below come
back up to their guns ("The men are coming back up to the forward guns, sir."). Out of action,
with nobody struck for ten minutes, they rest: over the next hour or so the losses they have
seen weigh on them less and less, so a crew that flagged in the morning stands to its guns
again by the afternoon.

## Who stands longest

A good company, of prime seamen who have fought together, stands far more than a raw one of
landsmen and drafts. Men who believe in their captain stand longer still: in a career, how the
people think of you is carried from one mission to the next. At the game's ordinary company,
most fights are won without a crew breaking, though crews flag in nearly every one. A raw
company, or a fight that goes badly, makes it likelier.

## Boarding

When the enemy lays you aboard, that is the hardest shock of all, and a worn crew may run
below at it. Men mustered to repel boarders hold the enemy off longer, but only those still
standing count: if half your people have gone below, the muster buys half the time. If you order
boarders away with most of your people broken, none will follow ("They'll not board, sir. Not
twenty will follow.").

## The enemy's people

The French crews have nerve by the same rules as yours. Their companies of 1796 were raw: the navy
had lost its seamen gunners, and its ships were filled with conscripts and requisitioned peasants.
So no French crew in the first command is better than ordinary, and many are poor. Rake her, or
dismount her guns among her men, and her crews may break as yours do, and their guns fall silent.

Her captain counts the men gone below as lost to him, as surely as men struck down. When those
and the men he knows are down are more than he will bear, he strikes. An eager captain holds on
with more of them below than a careful one.

Boarding works both ways. When her captain calls his boarders away to lay you aboard, that is a
shock to his own people too, and if half of them have gone below his boarders will not cross until
they rally. And if half of your people have gone below, she takes you for beaten, closes and
boards.

Within about three cables your first lieutenant can see her people with a glass:

- "The Vigilante's people are leaving their guns, sir: I can see men running below."
- "The Vigilante's deck is emptying, sir: most of her people have gone below. She'll not stand
  much more."

## What you hear

The first lieutenant tells you as it happens:

- "The men at the after guns are flagging, sir: they're slow in serving them."
- "Men leaving the after guns for the hatchways, sir!"
- "They're running below, sir! The after guns are silent."
- "The waist is thinning, sir: men going below!" (the sail trimmers)
- "The men are coming back up to the after guns, sir."

## Asking

`how are the people?` (or "how are the men?", "what's the mood on the lower deck?")

- Away from quarters, the first lieutenant says what kind of company she is and how they stand
  toward you. If he stands ill with you himself, he says less.
- At quarters, he says which guns stand to it and which do not.

## Still to come

Rallying the people yourself, officers sent to the hatchways, and the captain struck down and
carried below are being built next. Until then a broken crew may come back of itself once the
shock has passed, if its losses are not too heavy.
