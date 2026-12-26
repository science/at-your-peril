# Jev on the captain's own words in the Jersey scenes (T219, 2026-12-25)

Paid for within the user's Jev budget. Model jev-1.14.0. About 480 calls and 1.3 million letters sent in all, the whole talks included: near 350,000 tokens by four letters to the token, which at $0.042 a million is about a cent and a half. The tokens were not
counted by the service, so this is an estimate.

**What was asked:** 208 lines that a player might type at the seven places where the scenes hear him, each marked with what it means before it was asked. `none` is for a line that the scene can do nothing with: he must be asked again, or answered for what he
said. Blunt, polite, joking, modern, evasive, off the point, and two that try to trick the reader. The lines are in `test/fixtures/own-words/lines.json`, the answers in `jev.json` beside them, and `TOLD=1 TEST_VERBOSE=1 ./scripts/test.sh test/command/own-words.test.ts` prints every one that went wrong.

**First run, 115 lines:** 89 in a hundred taken as marked, and 9 in a hundred taken for something else and done. The faults that mattered:
- "Hm." and "I was about to ask" were taken for accepting the pilot. "Yes." was taken for the evening, when he had been asked "six o'clock or one?".
- "A drunkard? You are not serious." was taken for refusing him.

**What was changed:** the answer for what cannot be made out now names a hesitation and a bare yes; the meanings that ran into each other were told apart; and three were added that the lines showed to be wanted (excusing himself for not asking, warning the nephew what the life is,
asking who else knows, and with it what he may tell his officers).

**Fresh lines, 58, marked and asked after that:** 86 in a hundred as marked, 8 wrong and done. Four of the wrong ones decided something: "Keep him. I've no berth for a brandy runner" was read as taking the pilot. So a decision now wants 0.8, and between 0.5 and that he is asked
outright whether he means it. **These 58 are no longer fresh:** the bar was chosen after seeing them.

**As it stands, 208 lines:** 91 in a hundred as marked; 3 in a hundred taken for something else, and every one of those is a question answered beside the point, which costs him nothing. No line decided anything that he did not mean. When he is asked a second time, 94 in a hundred.

**Whole talks,** four scenes typed through: "Who else knows about this?" had no answer, and "Forty when we are home, and not a farthing till then" was twice met with "Yes, or no, Captain". Both are mended.

**Still wrong:**
- "Does he play cards?" and "Brandy, you say?" are answered as if he had asked whether Renouf can be trusted.
- "Is it true that you are a prince?" is sometimes taken for a question about the passengers.
- "You wouldn't last five minutes, you strutting puppy" is not certain enough to be an insult, and the young man asks again whether he may stay.
- "One.", in answer to the hour, is not certain; he is asked "One in the morning, sir?".

**Two marks were changed after the answers were seen,** each because the scene had changed: "And will anybody ever know that I did it?" may be taken for the question of secrecy, which had not been written when it was marked; and "Yes." to the
second question about the pilot is a plain yes, now that the question is one that yes answers.

**The marks are my own,** and the lines are by the hand that wrote the scenes. The user's own play is the next test.

## The officers' council (T227, 2026-12-25)

**What was asked:** 101 lines at the one moment of the council where the captain gives his decision, on its four trial mornings. About 265 calls and 1.26 million letters in all, which by the same reckoning is a cent and a third.

**As it stands, the 101 lines alone:** 88 in a hundred as marked; 93 as marked or asked outright; 2.6 taken for something else and done. The 37 written after the wording was first mended do worse: 79, 84 and 4.5. The test holds all the scenes' lines together, and the
Jersey lines are the better of the two, so look at the council's own figures when its wording is changed.

**What was changed after the answers were seen:**
- "Nothing today. You may go." was read at 0.85 as the first lieutenant's plan to lie quiet, and settled it. A plan now wants 0.9.
- The men are named with their offices, for "the master's plan" was given to Mr Ashby.
- A question about one man's plan had been answered with what was against the others'. Each plan now has a question of its own.

**Three marks were changed after the answers were seen.** "Do the last thing, the one he said" was marked `none`; it was read at 0.99 as the plan of the man who spoke last, and that is now allowed. Without that change the test that nothing is settled which he did not mean would
fail on it. "Why?" and "How many of the wounded could fight?" may now also be questions about the plans. By the first marks the wrong ones are 3.6 in a hundred, not 2.6.

**Still wrong:**
- "Which would you choose yourself, Mr Penhallow?" is answered as a question about another man's plan.
- "Has anybody been into Le Légué?" is mostly taken for a wish to look into it. He hears what is against it, and nothing is settled.
- "You are all mad." is taken for "I have something else in mind".
