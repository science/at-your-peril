[Player guide](README.md) › How your orders are understood

# How your orders are understood

In the game: `help speech`.

You can type orders the way a captain would say them, not only in the short forms the help
shows. "Master, set a course nor'nor'west", "bring her two points to starboard", "come about,
then make for the weather mark" are all orders the game understands.

## Two tiers, and a third with `--model`

Each line is read by up to two tiers, one after another. A tier hands the line on only if it
cannot place it.

1. **The lexicon**: the game's own list of words, phrasings and order patterns. It is free,
   instant and works offline. It knows compass points spelled every period way, distances in
   cables and miles, the sail plans, the marks by name and role, and many phrasings of each
   order. Most lines never go further.
2. **Jev**: a classifier, a service that answers fixed questions about a line (which order is
   this, is it a question, is it a negative) with a probability for each answer. It handles
   phrasings the lexicon does not know, cheaply and in a second or so. It needs a TypeSafe key.
   When it is unsure, the officer asks rather than guesses: between the two orders it thinks
   likeliest, or whether the one it thinks you mean is meant.

With `--model`, a third tier reads what Jev cannot place: **Claude**, a language model. It needs
an Anthropic key. It is off by default, and knows only the orders the game had when it was set
aside: orders added since are read by the lexicon and Jev alone.

Keys are read from the environment, or from the file `credentials/env.production`, which is
never committed. Without keys, or with `--offline`, only the lexicon is used. The lines printed
when the game starts say which tiers are on.

While a line is with Jev or Claude, game time stands still.

## What you may hear back

- **"Aye aye, sir: ..."**: understood. The readback repeats what will be done, so you can tell
  whether he understood you correctly. If he did not, say `belay` and give the order again.
- **"Steer what course, sir?"**, **"Which mark, sir?"**: part of the order is missing or could
  mean more than one thing. Give the order again, whole.
- **"Beg pardon, sir: bear away, or keep station on her?"**: your words might be either. Give the
  one you mean.
- **"Beg pardon, sir: cease firing?"**: the order he thinks you mean, when your words had a "not"
  in them, or seemed to hold several orders, or he was not sure. `yes` (or `aye`) carries it out;
  `no` lets it go; any other order forgets it.
- **"Beg pardon, sir: I don't follow the 20 minutes."**: a distance, a speed or a time in your words
  that the order cannot hold ("steer 330 for twenty minutes"). Give the order again without it, or with that part as an
  order of its own. A speed on a course is understood: "steer 330 at 4 knots", "full and by at 1 knot".
- **"There's no question waiting on you, sir."**: you said `yes` or `no` when nobody had asked you anything. Nothing was done.
- **"No such sail plan, sir. Try: ..."**: a sail order he could not match to a plan.
- **"I don't understand, sir."**: no tier could place the line. If it was plainly about one thing, he names the
  page of help that has the words for it ("help boats has the words for it"). Try those, or other words. Offline, this is the answer to anything the lexicon does not know.
- An order the ship cannot carry out (a mark that is not in sight, say) is refused with the
  reason.

A negative ("don't tack") is never carried out unasked, and a question ("are we at quarters?",
"has she struck?") is answered by the officer whose matter it is. A line with a doubtful meaning is
asked about rather than guessed: a wrong order at sea is worse than a question.

## Whole sentences

You need not cut your words down to an order. Said over a course, talk is let go by: "Right, south then, and hold her there" is `steer south`. A line of
several sentences is read one after the other, and a remark among them ("I don't like the look of that sand") does no harm. If a part of the line is neither read
nor plainly a remark, you are told so, and nothing in it is done.

- **A yes with more after it** does both: "Yes, and send the jolly boat too." If the second is not understood, the officer of the watch says so.
- **"Do that then", "do as he says", "do what the pilot advises"** give the order an officer has just advised, the one in brackets after his words, for five minutes
  after he said it.
- **"Stand off", with a bank close to leeward,** is to fill and stand off it. Elsewhere outside the pilot's sands it is still to stand out to sea.

The order may be turned about: "get the royals furled", "I want the larboard guns loaded", "have the sailmaker mend the sails", "see if you can get the anchor up",
"tell me how fast we're going". Say it with a "not", an "or" or an "if" in it, and it is not guessed at.

In a fight the plainest words will do: "get closer", "turn so that our guns can hit her", "hold your
fire until we are close", "keep attacking", "break off the action", "get us out of here", "give up the
chase", "how badly is she hurt?", "are we in range?", "what now?". Where an order needs a ship and you
have named none, you are asked which.

## Slips of the pen

A mistyped word is put right when all of these hold:

- The line makes no sense as you typed it. A line the game understands is never altered.
- The word has five letters or more, is no word the game knows, and is one slip away from exactly
  one word it does know: a letter dropped, added or changed, or two neighbours swapped. So
  "alonside" becomes "alongside" and "topsials" becomes "topsails". "Steet" is left alone, because
  it could be "steer" or "sheet".
- The line makes sense once the word is mended.

Figures, compass points and short words are never mended. Nothing announces the correction: the
readback names the order as it was taken ("Lay the hoy aboard, aye aye, sir"), so read it, and
`belay` if it is not what you meant. The journal keeps the line as you typed it and the words
mended, and its report lists them under "Slips put right".

## Answers to the officers

When an officer has asked a question, your next line is read first as an answer to it (yes, no,
I know it, say no more of it, and so on), and only then as an order. With a Jev key, answers in
your own words are read by Jev, given the officer's question. See
[Officers and their questions](officers.md).

## The journal

Every line you type is written to a journal file under `journal/`, with which tier read it and
what the game made of it. It is how lines that were misread or not understood get found, and
how the lexicon learns new phrasings: a person reviews each one before it is added. See
[Recording, replay and the journal](recording.md).

Next: [Recording, replay and the journal](recording.md).
