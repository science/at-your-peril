"""Writes the job that has mission 2's stills painted (paint.ts), out of what cards.json says is seen in each and how each person is to be.   T283
  python3 jersey-paintings.py <job.json> <name>=<photograph> ...      writes <job>-<size>.json for each size of picture there is; the photograph from raw/jersey, without its .png: dauvergne-plain=stills/g1/dauvergne-plain
A name may have a second part after a full stop, for another try (dauvergne-plain.b): nothing painted is ever painted over. `face-<person>` is a portrait. Each scene is given its people's
painted portraits (raw/jersey/painted/face-<person>.png, or PORTRAITS="abbe=face-abbe.b,...") after its photograph, so that a face is the same in all of them.
Then, from the main checkout alone, where the ledger is, and it costs money:   cd tools/scene; npx tsx paint.ts <job>-<size>.json <name>,<name>"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__)); CARDS = json.load(open(HERE + "/cards.json"))["pictures"]; RAW = "raw/jersey/"
AT = os.environ.get("AT", HERE)      # the tools/scene whose raw/ holds the photographs and the portraits, when this is run from a worktree, which has none
# What the paint may put right, or must know, about each. The photograph cannot have the hair of 1796: Epic makes none.
WHO = {
    "dauvergne": ("Captain d'Auvergne", "a post captain in the King's navy in 1796 and a nobleman with the look of the old French court, a man in his forties with a long, pale, fine-boned face, a thin high-bridged nose and tired, heavy eyelids; he is close shaven, with the faint grey shadow of a man's beard on his jaw. Plain dark blue coat with blue lapels, a gold epaulette on each shoulder with nothing worked on it, plain gilt buttons, white waistcoat, high white linen neckcloth",
                  "his hair, and this is the one thing in the picture to be changed and not only finished. In the photograph it is parted at the side and swept across his brow, and that is wrong. It is to be his own hair, powdered white, brushed straight back from the forehead all along the hairline, with no parting and no fringe, lying close to the head, one soft roll above each ear, and a queue tied close at the nape with a broad black ribbon. His face under it is left exactly as it is: the same nose, eyelids, mouth, lines and age"),
    "count": ("the Comte de Kerhallec", "a Breton landowner of 68, five years an exile and poor, with a big beaked nose and heavy eyelids. An old brown broadcloth coat with a rubbed velvet collar, a plain white neckcloth", "nothing of his white hair: it stays as it is"),
    "armand": ("the Chevalier de Kerhallec", "the count's nephew, 25, lean, very upright, badly shaved. A dark green riding coat, and a white neckcloth", "nothing of his cropped black hair: it stays as it is"),
    "abbe": ("Monsieur Le Moal", "a priest dressed as a small tradesman, about 28, small and thin, sallow and dark as a Spaniard, raw and unfinished like a boy, with a nose like a hawk's. He is badly shaved: the same thin uneven black stubble on lip, chin and cheek, and no moustache. A rusty black coat and waistcoat, a plain neckcloth", "his hair, which is black, dull and ill cut, as if he had cut it himself, and reaches no lower than his ear; and his face is not to be made prettier or more regular: he is a plain, hungry-looking young man with too much nose, in small round steel spectacles"),
    "corlay": ("Mademoiselle Corlay", "a shipowner's daughter of Brittany, 27, with a square, brown, wind-burnt, freckled face, no beauty, and a straight look. A plain linen cap set back on her dark hair, a plain dark gown and a brown wool cloak", "nothing of her cap or hood: they stay as they are"),
    "renouf": ("Jean Renouf", "a smuggler and pilot of Jersey, 50, broad, weathered and brown, with small eyes, a short grey stubble all over lip, chin and cheek alike, no moustache, and a small gold ring in his ear. A blue seaman's jacket and a red neckerchief", "nothing of his hair: it stays as it is, thin and grizzled"),
    "penhallow": ("Mr Penhallow", "the master of the sloop, near sixty, stout but not fat, and cheerful: a round face, full cheeks, a big nose, red from a life at sea, with small lines of laughter about the eyes; clean shaven, no moustache and no beard. A plain long dark blue coat with no lapels and no lace, a grey knitted waistcoat, a white neckcloth tied anyhow", "his hair, which is nearly white, thick and curling: it is drawn back off his forehead and face, with no fringe hanging, and curls over his collar and about his ears; and his good humour, which is to be kept: the raised cheeks, the creases at the corners of the eyes, the beginning of a smile"),
    "ashby": ("Mr Ashby", "a lieutenant of 1796, about thirty, with a long face and light eyes. A dark blue coat with white lapels, no epaulette, a white waistcoat, a high white neckcloth", "his hair, which is dark brown and not red, tied behind with a narrow black ribbon"),
    "lisle": ("Mr Lisle", "a lieutenant of 1796, 22, thin and very fair, with a narrow face, a long upper lip and a pointed chin, light eyebrows that hardly show, no beard yet, and a fair skin burnt pink across the nose: a young man, and plainly one. A dark blue coat with white lapels, no epaulette, a white waistcoat, a white neckcloth", "his hair, which is the colour of straw, badly tied behind with a narrow black ribbon, some of it come down over one ear"),
}
PLACE = {"castle": "The room is high in an old castle in Jersey, whitewashed stone, at noon on a day late in November: thin white sunlight from the window at the left, a driftwood fire at the right.",
         "deck": "The place is the quarterdeck of a small brig-sloop of 1796, her bulwarks a dull red inside.", "cabin": "The room is the captain's cabin of a small brig-sloop of 1796.", "breakfast": "The room is the captain's cabin of a small brig-sloop of 1796, at eight on a December morning, in cold grey daylight."}
NIGHT = {"gangway": "It is night, and the one light is a horn lantern standing on the deck: everything is lit from below, warm, and falls away to black. It must not become an even glow.", "supper": "It is night: the only light is the candles."}
# In the photograph a neckcloth is one smooth tube, and the first three portraits came out in knitted roll-necks.
TIED = {"dauvergne": "exactly", "armand": "high and tight", "count": "with care", "abbe": "carelessly", "penhallow": "untidily", "ashby": "neatly", "lisle": "in a hurry"}
NO = "Add nothing that is not in the first picture: no people, no furniture, no ships, no flags, no writing, no border, no signature. No hand is to be seen anywhere: where a sleeve goes into the dark or behind an edge, leave it so. No crown and no anchor on any epaulette, no star, no medal, no ribbon of an order."
QUIET = "The right-hand third of the picture stays as dark and as quiet as it is."

# Where a card says what the photograph has not (a hat held on, by a hand; windows her cabin has not got), the paint is told what is there.
SEEN = {"deck-morning": "By day, grey and bright, a castle on its rock over the rail. The nephew stands nearest to us, bareheaded, his arms behind him; his uncle some way behind him, the same. Guns along the side, a boat on her chocks.",
        "gangway-lantern": "Wide, across the deck to the gangway. A lantern stands low on the planks out of sight. Five people stand there bareheaded or hooded, their arms behind them: at the left edge Mr Ashby in profile, dark; then Monsieur Le Moal, small, with spectacles; the old count, nearest to the light; the Chevalier at his shoulder; and apart at the right Mademoiselle Corlay in her cloak and hood. Shoes, stockings and hems are bright, the faces are lit faintly from below. On the deck before them: at the left a small deal chest with straps; in front the top of the lantern; right of the Chevalier's shoes a seaman's canvas bag, which in the photograph is as smooth as a jar and is no jar: soft, slumped sailcloth, creased, its neck gathered and tied with cord and the end of the canvas folded shut above it; and beside it a keg on its side.",
        "gangway-corlay": CARDS["gangway-corlay"]["seen"] + " Down the front of her cloak the photograph has a broken white line, which is a fault: the cloak is closed there, dark brown wool like the rest, with one plain clasp at the throat.",
        "council-table": "Wide, by day. The table covered by the chart, a book lying open on it, dividers, a lead with its line. The master stands over it on the far side, a panelled bulkhead behind him.",
        "castle-window": "From inside a deep window in a thick whitewashed wall, looking down at the sea and a small brig at anchor. Nobody in the room.",
        "breakfast-chart": CARDS["breakfast-chart"]["seen"].replace(" Nobody is seen.", "") + " The coast, the soundings and the lettering of the chart are exact: keep every line and figure of them where it is and as it is. Nobody is seen."}


def words(name, whom, card, given):
    many = len(whom) > 1; portrait = card is None
    t = ["Give the first picture the finish of an oil painting, nearly real. Everything in it stays as it is" + (", but for Captain d'Auvergne's hair, of which more below" if "dauvergne" in whom else "") + ": the camera and the framing, the place and its colours, what is out of focus, where the light comes from and its colour"
         + (", " + ("each person's" if many else "the " + ("woman's" if whom == ["corlay"] else "man's")) + " face, age and look, how the head is held and which way the eyes are turned." if whom else ".")]
    if whom: t.append("The skin is right already: keep each line, pore, spot and shadow of beard where it is, with its colour, and paint it; do not smooth it, tidy it, redden it, or make anybody younger, handsomer or somebody else.")
    t.append("The second picture shows only how the paint is to lie: soft visible brushwork, deep shadows. Take nothing else from it, neither its colours nor its room. There is no golden or brown varnish over the first picture and none is to be added: its whites stay white, and skin, linen and hair are as light and as cool in the painting as they are in it.")
    for k, w in enumerate(given): t.append(f"The {('third', 'fourth', 'fifth', 'sixth', 'seventh')[k]} picture is {WHO[w][0]} as already painted: in the first picture it is the same person, and is to have the same features, hair and colouring as there, but not the neckcloth, and the light, the look and the turn of the head are the first picture's.")
    for w in whom: t.append(f"{WHO[w][0][0].upper() + WHO[w][0][1:]} is {WHO[w][1]}.")
    if {"abbe", "armand"} <= set(whom): t.append("Monsieur Le Moal and the Chevalier are two different men and must not grow alike: Monsieur Le Moal is the shortest and slightest there, with the hooked nose and the steel spectacles; the Chevalier is taller and bolder, with cropped hair and no spectacles.")
    if portrait: t.append("He is before a plain black ground, and it stays black." if whom != ["corlay"] else "She is before a plain black ground, and it stays black.")
    else:
        t.append(PLACE[card["place"]]); t += [v for k, v in NIGHT.items() if name.startswith(k)]
        t.append("What is seen, for your understanding and not to be added to: " + (SEEN.get(name.split(".")[0].removesuffix("-lisle"), card["seen"]).replace("Mr Ashby", "Mr Lisle") if "lisle" in whom else SEEN.get(name.split(".")[0], card["seen"])))
    cloths = [w for w in whom if w in TIED]
    better = ["cloth, which is too smooth: give it weight, creases, seams and a visible weave"] + [f"{WHO[w][0]}: {WHO[w][2]}" for w in whom if not WHO[w][2].startswith("nothing")]
    if cloths: better.append("the neckcloth" + ("s" if len(cloths) > 1 else "") + ", in the photograph a smooth tube like a knitted collar: it is to be a long strip of thin white linen wound twice about the neck, its folds uneven and crossing, tied in front in a small flat knot: " + ", ".join(f"{WHO[w][0]}'s {TIED[w]}" for w in cloths))
    if "renouf" in whom: better.append("Jean Renouf's neckerchief, in the photograph a smooth tube like a knitted collar: it is to be a faded red cotton neckerchief rolled loosely about the neck and knotted in front, with uneven folds")
    if "penhallow" in whom and not portrait: better.append("Mr Penhallow's coat, whose shoulders in the photograph are puffed up like pillows: they are a stout old man's own round, sloping shoulders in an old coat that has taken his shape, and the coat hangs from them; and his skin, which the photograph has too orange: it is the plain red of wind and salt over fair skin, most in the nose and cheeks")
    if "renouf" in whom and not portrait: better.append("Jean Renouf's jacket, whose shoulders in the photograph are puffed up like pillows: they are a thickset man's own sloping shoulders in a worn seaman's jacket of thick plain dark blue wool, felted and rubbed, with no stitching to be seen on it, which hangs from them")
    t.append("What may be bettered: " + "; ".join(better) + "." if whom else "What may be bettered is only what is too smooth and too even: give wood, stone, cloth, paper and water their own surface.")
    return " ".join(t + [NO] + ([] if portrait else [QUIET]))


if __name__ == "__main__":
    job, portraits = {"out": RAW + "painted", "quality": "high", "pictures": {}}, dict(p.split("=") for p in os.environ.get("PORTRAITS", "").split(",") if p)
    sizes = {}
    for a in sys.argv[2:]:
        name, photo = a.split("="); card = name.split(".")[0]; young = card.endswith("-lisle") and not card.startswith("face-"); card = card.removesuffix("-lisle") if young else card      # Mr Lisle in Mr Ashby's place
        whom = [card[5:].split("-")[0]] if card.startswith("face-") else CARDS[card]["who"]; whom = {"gangway-lantern": ["ashby", "count", "armand", "abbe", "corlay"]}.get(card, whom)
        if young: whom = ["lisle" if w == "ashby" else w for w in whom]
        given = [] if card.startswith("face-") else [w for w in whom if os.path.exists(f"{AT}/{RAW}painted/{portraits.get(w, 'face-' + w)}.png") or w in portraits][:5]
        sizes[name] = "1536x1536" if card.startswith("face-") else CARDS[card]["size"]
        style = "public/mix/inn-wide-first.webp"
        job["pictures"][name] = {"prompt": words(card, whom, None if card.startswith("face-") else CARDS[card], given), "from": [f"{RAW}{photo}.png", style] + [f"{RAW}painted/{portraits.get(w, 'face-' + w)}.png" for w in given]}
    for size in sorted(set(sizes.values())):       # paint.ts takes one size for a whole job: one file for each
        mine = {**job, "size": size, "pictures": {n: p for n, p in job["pictures"].items() if sizes[n] == size}}; f = f"{sys.argv[1][:-5]}-{size}.json"
        json.dump(mine, open(f, "w"), indent=1); print(f, ",".join(mine["pictures"]))
