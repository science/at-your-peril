# The second trial of the talk's questions (2026-12-23)

The first trial (`../jev-letter-trial/`) found that the conversation's questions were not good enough to build on: the right act for 17 of 20 fresh lines, the right push for 16. This is the second round, with
the questions rewritten. Model jev-1.14.0; 52 fresh lines, one run each; 70,568 tokens, about a third of a cent; about 70 ms an answer.

**What changed:** Mr Ashby's last words are sent with the captain's. "Which way does it push him" is one choice, with "no way in particular" in it, and not three yes-or-no questions. Owning a fault is an act of its own.
Each line is marked with every reading that would do, where more than one would.

**What it found,** with the rules below applied: the act right for 46 of 52, the push for 48, and (as Jev gave it) what the answer is about for 49. The lines and marks are my own, and were made before the run; the rules were chosen after it, on
the same lines, so expect a little less in play. Repeats were not tried again.

**The misses that matter:**
- A veiled threat is taken at its word. "Go, and I shall tell Lydford exactly what kind of officer he is getting" reads as a promise. Said aloud it might be.
- A rough kindness scores as an insult: "He was a fool and so are you if you believe him. You can command a ship" (0.77). Hence the narrow rule for threats.
- A bare refusal ("No, I would not") pushes nowhere by itself: the code must know what was asked.

## What is sent, and the rules in code

What is sent with it: `{ the_matter, mr_ashby_said, captain_answers }`, as in that script: Mr Ashby's last words go with the captain's.

Rules in code after the answers:
- `act` is the likeliest. Under 0.4, or `words` under 0.2 and act not off-subject: not sure.
- `words` under 0.2 with act off-subject: off-subject, no push.
- Threat: `harsh` 0.9 or more, or 0.6 or more with act criticises, orders or threatens. ("He was a fool and so are you if you believe him. You can command a ship" scores 0.77 and is kindly meant.)
- `push` counts only at 0.6 or more, and never when act is asks, jokes, off-subject or threatens. An order to stay, or a refusal, pushes to stay whatever `push` says.
- An act read as puts-off with a push of 0.6 or more to anything but none is advice ("Ask me when you have had a year with Lydford").
- `about` is used only for a question. Under 0.35: `other`.

The questions are in `questions.txt`, the lines and their marks in `talk.txt`.
