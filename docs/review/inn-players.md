# Players at the inn: Mr Ashby's evening, played (T210, F7)

Played on 2026-12-28 by one test agent, as ten captains, from a real ended day: the letter written, the inn, Sir Edmund, and most of them on to the morning Mr Ashby
goes. Each evening was read first as a player and only then held against the plan. Jev read the typed words (26 askings, a few cents). **Fault** is plainly wrong,
**question** is taste and is the user's.

**Mended the same day, all 14** (T210, F7; each has its note below, in the line that begins "Mended"). The six questions stand as they were asked, and nothing has been done about them.

## The evenings

- **Let him go warmly** (Penrose: named and praised). He goes, a friend. Clear and touching; the key of the bread-room is the best of it.
- **Pressed to stay** (Tremayne: "every man his duty"). He goes, a strong ally. "I have been in five ships. It was only the one that asked me" pays for the whole evening.
- **Cold** (Vane: took the credit himself, refused him twice). He says nothing, and Sir Edmund tells the captain next morning that he has lost him. The best turn in it: the
  player finds out what he did from somebody else.
- **Blamed him** (Harrow: "I must lay the length of the action, and the most of our loss, at his door"), played twice: refused, and made up to.
- **Blamed another** (Moyle: Mr Lisle "was slow with the boat"). Played as far as the inn's first question.
- **His own words** (Coates), played twice: let go, and asked for one year more.
- **Tried to break it** (Rook: herrings, silence, "...", Trafalgar, abuse, a speech of 1,700 letters, Jersey before anybody knew of it). It held. "I beg your pardon, sir. There was a cart."
- **Helped to think, and left free** (Hele). He stays. "Her fore shrouds have stretched, sir."
- **Spoke of the dead** (Pym: fifteen killed). See faults 2 and 3. Left after the third answer.
- **Skipped the day** (Darrow). Opens properly; not played further.

All the endings the user decided were reached (goes; stays; asked, and goes an ally; refused, and slips away), and the cooler going besides, each by what the captain had done, save for fault 1.

## Faults

1. **A kind request to stay is taken for a refusal, and ends the evening as one.** Typed: "I should mind it like the devil. Will you not give me one year more in the
   Pelican, and then go with my blessing?" Answered: "'Aye aye, sir,' says Mr Ashby. He has sat up straight, as he would at a court martial." He slips away, with a grudge. The same request in one
   sentence ("Give me one year more in the Pelican, I beg you, and then go with my blessing") is heard rightly.
   *From:* `hear()` in `src/exercise/talk.ts`. The line is split at the question mark by `halves()`. The first half alone read as `orders` (0.67); the second read as `asks-to-stay` (0.63) and was
   thrown away, because the second half is used only when it reads as `asks`. When the asked half is an act of its own, it or the whole line should count.
   **Mended.** When the question is an act of its own, and another than what was said before it, neither half is trusted and the whole line is read. Jev reads this one whole as `asks-to-stay` (0.90), and he answers to the captain's face that he must go.
2. **He calls it lucky that fifteen were killed.** Asked "How do you bear it, the men we lost?" after fifteen killed: "We were lucky in that, sir. I have not been in many ships that were."
   *From:* `innOpened` in `src/exercise/inn.ts` starts the talk without `killed`, so it is 0, and `ANSWERS.dead` (`talk-words.ts`) takes the line for a day without loss. The other line, about the list he has by heart, is never heard.
   **Mended.** The talk is opened with the killed of that day, from the career's log (`killedThatDay`, `letter-log.ts`). A talk already begun in a save keeps its 0.
3. **Grief is taken for nonsense.** "Fifteen men killed, Mr Ashby. I keep thinking of them." gets "'Yes, sir. I will see to it,' says Mr Ashby. He waits a moment, to be sure that it has gone by."
   *From:* `readingOf` in `talk.ts`. The act read `off-subject` (0.45) while the subject read `dead` (0.89). The wine and his mother each have a rule there for this; the dead have none.
   **Mended.** The dead have the rule that the wine and his mother have, at 0.6. Spoken of a second time, he has a second answer.
4. **The Gazette page forgets the inn.** Weeks after he said to the captain's face "So I knew the passage when he came to it", the page says: "Somebody has let Mr Ashby know what the
   letter said of him. He has said nothing about it, but has been very careful since to call you sir."
   *From:* `aboard()` in `src/exercise/letter-words.ts`, two places (about lines 412 and 423), written before there was an inn. It is wrong for every career that has been to the inn.
   **Mended.** The line is gone. Where the Gazette prints the letter, the page says only that the passage is there and how the gunroom deals with it. A letter that thanks nobody and blames somebody no longer gets "there is only the *Pelican*'s" name. The old line, kept in an older save, is not shown.
5. **He promises to put the letter right, and is never given the chance.** The saying offered is "I shall see him tomorrow, and I will put it right with him to his face", and he answers "I will remember you said so."
   Aboard the flagship nothing offered does it. Asked "Is there anything that ought to be in this, and is not?", he can only own to the *Furet*, or say "Nothing that would alter it, sir."
   Sir Edmund, who wrote "As to Mr Ashby, I have your opinion of him", then hears "He is the best I have sailed with, sir" and answers "I do not ask what it will cost you, for I can see that."
   *From:* `src/exercise/books/flagship.ts`: the `ashby` moment looks at `of("blamed")` only when there was no inn. `promises.ts` does not keep this promise either.
   **Mended.** The promise is kept in the log (`amends`, `promises.ts`), whether he chose the saying or gave his word in his own words, and is due at the visit. There the captain who gave it, and no other, may say it first; Sir Edmund answers by how he is disposed to him, and still asks whether Mr Ashby is to have the place. Said, it is a promise kept: Mr Ashby hears of it, and thinks a little better of the captain (one of regard, ESTIMATE). Not said, it is broken, and nobody tells him. Sir Edmund also remembers a letter that blamed the man, when he asks about him.
6. **A letter that names nobody is thanked for naming people.** After "I will not name one above the rest", he says: "They deserved to be mentioned, every one that was."
   *From:* `ashbyStood` in `inn.ts` gives `others` for credit to nobody, to everybody, and to the people alike, and `MOMENTS.letter` in `inn-words.ts` has one line for all of them.
   **Mended.** He has a line for each: one man thanked, several, the people, everybody alike, and nobody.
7. **The master and the boatswain are put at the guns.** The letter thanked Mr Penhallow, "who laid us alongside them", and the boatswain. Mr Ashby: "I was on the quarterdeck. It was they who
   were at the guns." The captain had just said "You had the guns", which is what the clerk's list says too.
   *From:* `REPLIES.owns` in `inn-words.ts`; true only when the letter thanked the people.
   **Mended.** So has his answer to "there was one name that ought to have been in it". Nobody is put at the guns; of the people he says "I had only to tell them when. It was they who did it."
8. **A letter that only finds fault is answered as a boast.** Both letters of blame, neither with a word of the captain in it, had "You tell me what you did yourself. I like to hear a sea
   captain speak with confidence." After the one that blamed Mr Lisle, Mr Ashby takes it so too: "The people had hoped there might be a word about them."
   *From:* `creditIn` in `src/exercise/letter.ts`. Jev was unsure (`self` 0.41 and 0.54, under the cut of 0.6; `nobody` next, at 0.28 and 0.32; boasting 0.33 and 0.55 of 2), and the likeliest is then taken. A letter
   that scolds, with no boast in it, should fall to `nobody`.
   **Mended.** A letter that finds fault, with no praise of the day in it (boasting under 1 of 2), falls to `nobody` when Jev is not sure and `self` is only the likeliest. With praise in it, or when Jev is sure, it is a boast still.
9. **Asked of one admiral, he answers of the other.** "But what sort of admiral is he? Do you know the man?", of the rear-admiral he would serve: "Sir Edmund has spoken to me once, sir. He asked me to move."
   *From:* `ANSWERS.admiral`, the January talk's, used in October, when there are two admirals. An October line that is true of either would do, with no change to Jev's question.
   **Mended.** An October line: "I do not know much of admirals, sir. One of them spoke to me once. He asked me to move. I was in his light."
10. **Pendarves's letter does things twice in a breath.** "He turns Pendarves's letter over, and there is nothing on the back of it but his own sum", and three lines on, "I did it on the back of Pendarves's letter, coming
    ashore. He turns the letter over, and turns it back." And at "Should you mind it, sir?" he has put it away in his coat, and then "folds the letter up small", and puts it away in his coat again.
    *From:* `inn-words.ts`: `REPLIES.frees` before `MOMENTS.money`; `MOMENTS.time` before `REPLIES.orders` and `ENDS.slips`.
    **Mended.** The talk knows whether the letter is out of his coat (`paper`, in `TalkState`). It is turned over once, put away once, and folded only while it is in his hand; a test goes through every path of the written sayings for it. The same fault was found in his answer to "stay where there are prizes", and in the letter left on the table when he stays, and is mended there too.
11. **The hour is wrong.** She is at her moorings "on the forenoon of Friday"; at the inn, at night, she is "not six hours at her moorings", which is before six o'clock at the latest.
    *From:* `arriving` in `inn-words.ts`. "Not twelve hours" would be true.
    **Mended.** "Not twelve hours."
12. **A long speech loses its end, and nobody says so.** Cut at 1,200 letters in the middle of a sentence; the captain's real answer was in the last line, and was not read.
    *From:* `hear()` in `talk.ts`, `LONGEST`.
    **Mended.** What he says stands in the talk whole. Of a very long speech the end is read, by whole sentences, and the captain is told: "Mr Ashby hears you out, which takes some time, and answers what you came to at the end."
13. **The career tool, not the game: an evening ended in typed words comes back.** After the end and the summons, the next `say` stands at Mr Ashby's last question again ("Your own words cannot be read without a key"), and
    the save is put back with it. So no agent can play past such an ending. *From:* `src/cli/play-career.ts`, `say`: when the talk ends, the line is pushed on `flow.lines` over the
    career as it was before, and `rebuild` cannot read it again. It should open from the store then, as it does while the talk lasts. Ended by a number, it is right.
    **Mended.** The line that ends a talk, or an evening, is not kept to be typed again: the career is opened from its save.
14. **Sir Edmund's scene, seen in passing** (`books/flagship.ts`). At "a quarter past ten in the forenoon" the captain may plead "the light going as it was". "The people were disappointed of the last [prizes]" is offered
    when a prize was taken and the papers say the people "still talk of the prizes". "A crew that had been more than a week together" is against the letter's "I had not commanded them two months". The first may be meant for a poor
    excuse, but nobody remarks on it.
    **Mended.** The day is over soon after noon, so the light is out of the excuse, and Sir Edmund's answers to the wind that is left in it ("The French had the same weather, I believe") already remark on it. The prizes are now hoped for "for the people's sake", which is true whatever was taken. The crew had been "more than a fortnight together": she was commissioned on the 4th of October and fought on the 18th. The letter's "I had not commanded them two months" is true, and is left, since a wording of the clerk's changed is a new asking of Jev.

## Questions for the user (taste)

1. When the letter blames Mr Lisle, should Mr Ashby say anything of it? Mr Lisle is his junior, and is to have his place. He is silent now.
2. "If you want it, he shall have your name from me. But it is for you to say" gives the very same ending, word for word, as the plain promise, unless he has been helped twice before it. A player may think the choice does nothing. Should that ending have a line of its own?
3. "He is going out to the Mediterranean, to Sir John Jervis, with a rear-admiral's flag; and the admiral has no flag lieutenant." I took Captain Pendarves for the new admiral at first. Is that plain enough?
4. The loan of forty pounds is taken, with a receipt, and is not spoken of when he goes. Should it be?
5. Off the subject, "Yes, sir. I will see to it" is a joke that suits an order and not a question ("What do you make of the price of herring at Yarmouth?"). Leave it?
6. "So you said, sir. I am trying to get used to it" came the first time I told him outright to go; he had taken "I'd be a poor friend to tell you to stay for my sake" for the first. Leave it?

## Played again when they were mended (2026-12-28)

- **The typed request in two sentences** (fault 1's career, Jev reading): he says nothing for some time, that nobody ever asked him to stay in a ship, and that he must go; he shakes hands upon it. The next call goes on to the summons, and Sir Edmund offers "I asked him to stay, sir, and he would not".
- **The letter that blames him** (faults 5 and 8's career): Sir Edmund does not know to whom the day is owing, and has the captain's opinion of Mr Ashby. The promise at the inn; and next morning "Captain Pendarves ... thinks a great deal of the man. You do not seem to, in this. Is he to have the place?" The captain says that what he wrote was not just, and is handed the pen to write so at the foot of the page. Then he recommends him.
  The log has both promises, and both kept.
- **Also** the letter that names nobody (fault 6), and the dead spoken of twice (faults 2 and 3). Jev was asked about 25 times in all, a few cents.

## To reach a moment again

The talk's own command (`src/cli/talk.ts`) opens only the January talk, so these begin a career at the letter. The two helpers are printed at the end: keep them in one folder outside the repository, `S` below.
Run them from the top of your own worktree. They write only `games/career-inn-*` there; use a new name each time. With `INN_LIVE=1` Jev reads typed words (needs the `credentials` link; at most 12 askings a run).

    S=<the folder>
    # evening.sh <name> <clean|costly> <captain> <parson|peer|merchant> <the letter's choices>: stands at the inn's first question
    $S/evening.sh inn-a costly "A Captain" parson 1 3 2 1 1 1 "" ""       # fault 6, at once
    npx tsx $S/drive.mts say inn-a 1                                       # and the next answer

- **Faults 1 and 13:** `$S/evening.sh inn-b clean "B" parson 1 1 1 1 1 "" ""`, then `say inn-b 1 3 1`, which stands at "Should you mind it, sir?"; then with `INN_LIVE=1` the line of fault 1; then `say inn-b ""` for 13.
- **Faults 2 and 3:** `$S/evening.sh inn-c costly "C" parson 1 1 2 2 1 1 "" ""`, then with `INN_LIVE=1` the two lines, one at a time.
- **Faults 4, 5 and 8:** with `INN_LIVE=1`, `$S/evening.sh inn-d costly "D" parson 1 "The guns were ill served. Mr Ashby had the charge of them, and I must lay the length of the action, and the most of our loss, at his door." 3 1 1 1 "" ""`;
  then `say inn-d 3 3 3 1 1` (the praise, the promise, his name promised, and he is heard out and told to go), and on with `""` and `1` through the flagship to the Gazette.
- **Fault 7:** the same with `clean` and `1 "I am most obliged to Mr Penhallow, the master, who laid us alongside them, and to the boatswain." 1 1 1 "" ""`, then `1`.
- **Fault 9:** from fault 7's career after its `1`, with `INN_LIVE=1`: "I'd be a poor friend to tell you to stay for my sake. But what sort of admiral is he? Do you know the man?" Fault 10's first half is in the same answer.
- **In a test,** with no Jev: `saying(t, { act, push, about }, words)` on `innOpened(career)` gives every one of these but 1, 3, 8, 12 and 13; and 1, 3 and 8 can be fed the numbers above through a stand-in, as `test/exercise/inn-reading.test.ts` does.

`evening.sh`:

    #!/bin/bash
    # evening.sh <name> <day> <captain> <birth> <letter lines...>: a new career, its letter typed, read as far as the inn
    S=$(dirname "$0"); n=$1
    npx tsx $S/drive.mts make "$n" "$2" "$3" "$4" || exit 1
    shift 4
    npx tsx $S/drive.mts say "$n" >/dev/null
    npx tsx $S/drive.mts say "$n" "" "" "$@" > $S/$n.letter.txt
    sed -n '/The fair copy:/,$p' $S/$n.letter.txt

`drive.mts`:

    import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
    const R = process.cwd(); // run it from the top of your own worktree
    const { careerMain } = await import(`${R}/src/cli/play-career.ts`);
    const { careerStore, writeCareerDay } = await import(`${R}/src/cli/saves.ts`);
    const { newCareer } = await import(`${R}/src/exercise/career.ts`);
    const { reader } = await import(`${R}/src/cli/evening.ts`);
    const [what, name, ...rest] = process.argv.slice(2);
    if (!/^inn-[\w-]+$/.test(name ?? "")) throw new Error("names begin inn-");
    const dir = `${R}/games/career-${name}`;
    if (what === "make") {           // make <name> <clean|costly|...> <captain> <birth>
      if (existsSync(dir)) throw new Error("there already");
      mkdirSync(dir, { recursive: true });
      const [day, captain, birth] = rest;
      const store = careerStore(name, dir), c = newCareer(captain, birth);
      const { checkpoint: _n, ...as } = c;
      store.save({ ...c, checkpoint: as });
      writeCareerDay(store, JSON.parse(readFileSync(`${R}/tools/scene/days/${day}.json`, "utf8")).world);
      writeFileSync(`${dir}/flow.json`, "{}\n");
      console.log("made", dir);
    } else {
      const live = process.env.INN_LIVE === "1" ? reader(["--asks", "12"]) : null;
      if (process.env.INN_LIVE === "1") console.log(live ? "(a reader)" : "(NO reader: no key)");
      let n = 0;
      const ask = live && (async (a: never, q: never) => { n++; const r = await live(a, q); appendFileSync(`${dir}/asked.jsonl`, JSON.stringify({ a, q: Object.keys(q), r }) + "\n"); return r; });
      const out = await careerMain([what, name, ...rest], R, undefined, ask ? { ask } : {});
      console.log(out.join("\n"));
      if (ask) console.log(`(asked ${n})`);
    }
