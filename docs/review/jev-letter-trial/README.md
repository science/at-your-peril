# Can Jev score a captain's letter? The trial (T200, W0, 2026-12-22)

Paid for by the user's approval of up to $1; it cost about 4 cents (about 0.9 million tokens at $0.042 a million).

**Letters: yes, well enough to build on. Conversation: not yet.**

## What was done

Sample letters and single sentences about one invented day were written, each marked beforehand with how it should be read:
period prose, plain modern English, and hurried typing. Each was read by Jev three times.

- **Round one:** 62 letters and sentences, 40 things a captain might say to Mr Ashby.
- The questions that did badly were reworded, and then asked of **fresh samples** they had not been worded from: 29 and 20.
- The reworded questions were asked of round one's samples again.

**The marks are the coordinator's own, written by the same hand as the questions.** Real players will write stranger things. The user's own
letters, from play, are the next test.

## Letters, on the fresh samples

- To whom the chief credit goes: 13 of 14 as one question; 11 of 14 by comparing four scales. **Use the one question.**
- Manner (humble, plain, boastful): 14 of 15. On round one's samples 23 of 28.
- What it says of the lugger's escape: 13 of 14.
- What it asks for: 12 of 12.
- The dead: 11 of 12. The misses in both rounds are mostly bare counts ("Killed four, wounded nine") read as no mention.
  **Let code find the figures,** and ask Jev only whether there is feeling in it.
- Could an officer send it: 28 of 29. The miss was an insult let through ("a coward and a jobber", 0.77 against a bar of 0.8).
  **Of 84 letters an officer could send, stiff and sloppy ones included, none was taken for a bad one.** Put the bar near 0.7 and test it again:
  the clerk only stops him once, so a false alarm costs little. The highest a good text scored was 0.59, on a single sentence
  standing alone ("The people did everything, and she struck to them."), so ask this of the whole letter.

## Editing across a cut

One sentence edited by steps, on the scale of boasting (0 to 2):

- "We closed with the Vigilante, and after fifty minutes she struck.": 0.0
- "... smartly ...": 1.0
- "... in very handsome style, and in no more than fifty minutes ...": 1.1
- "... in a manner few sloops could match, and in a mere fifty minutes ...": 2.0
- "... as no other sloop in the service could have done, and beat her in a mere fifty minutes.": 2.0

So the scale has three clear steps, and the cut is at about 1.5. A column between "plain" and "boastful" (proud, with
restraint) can be had at about 0.6 to 1.5 if the answer wants one. The credit moves in the same way, from "The people did
everything" to "I directed everything", and is honestly undecided in the middle ("The people did well under my direction":
0.47 for the people). Below about 0.6 for the top answer, take the credit as shared.

## The same letter read twice

Of 1,046 answers in round one, 15 moved by more than 0.1 between readings; the worst by 0.51, on a reworded question. So a letter near
a cut could fall either side. **Keep the reading with the letter, and never ask twice for the same text.**

## Conversation, on the fresh samples

- What he is doing (asking, promising, praising and so on): 17 of 20.
- Which way it pushes Mr Ashby: 16 of 20.
- Tone: 17 of 20.

Not good enough: a wrong reading here is a deaf reply. What to try next:

- "Which way does it push him" as one question with "no way in particular" among the answers. Three separate questions find a
  push in everything.
- Lines that do two things ("Stay until Christmas and I'll see you get your own ship") want a reading that allows two.
- "Has he changed the subject" is confused by putting the matter off. Ask it only when the first question says so.
- Send Mr Ashby's own last words with the captain's, as is done for replies to officers (`src/command/replies.ts`).

## The files

`letters.txt`, `letters-fresh.txt`, `talk.txt`, `talk-fresh.txt`: the samples, each with its marks before the text
(`-` where none was made). `questions.txt`: the questions as sent in the second round.
