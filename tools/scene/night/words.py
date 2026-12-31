"""The words with which a photograph is given to the paint (paint.ts), made of what is known: how it is to be painted, the light, who is there, what the card says is seen. They are those that worked for the
supper and the castle (../jersey-oil.py), cut into parts. The night's list may say `light`, `words` and `beside` for a picture; what the eye said when a painting was sent back is told to the next try."""
import ast, json, os
from plan import men_of

SCENE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAINT = """HOW IT IS PAINTED
No outlines anywhere. No dark line goes round a face, a finger, a lapel, a plank or a dish: a form ends because a lighter tone meets a darker one, and on the shadow side it melts into the dark behind it, with no edge to be found. Only a few edges are crisp, and those are where the light is strongest.
Thick and thin: the shadows are thin, transparent brown glazes in which the canvas is half seen; the lights are laid over them in body colour, loaded, with the ridges of the brush left in them, thickest on lit skin, linen and metal. The brush follows the form, broad in cloth, wall and wood, small only in the faces. There is no hatching, no little parallel stroke, no even texture over the whole. Colour is broken and quiet. No brown varnish and no grey veil lies over it."""
SITTING = "Paint the scene of the first picture as {a} on canvas of about 1800, of the kind that hangs in a museum. The first picture is the painter's sitting, arranged for him: keep its composition exactly, its camera and its framing to the edges, where everybody and everything is and how large, how each person holds himself, turns his head and looks. What is not to be kept is its look, which is a photograph's. It must not look like a drawing that has been coloured in, an illustration or a computer picture."
# By the place on the card: what the light is when the list does not say, and an approved painting of the same place to hang beside.
PLACES = {
    "deck": ("Daylight on the open deck, warm and low, with some gold in it. It is full on what faces it and falls off softly.", "deck-morning.c", "The place is the quarterdeck of a small brig-sloop of 1796, her bulwarks a dull red inside. The hammock cloths along the bulwark are white canvas, tight and level, and do not hang in festoons."),
    "nightdeck": ("It is night, and the one light is a horn lantern low on the deck: soft, small and golden, it lights everything from below, is full on what is near and falls off slowly to black. It must not become an even glow, and the lantern does not grow.", "gangway-lantern.c.whole", "The place is the deck of a small brig-sloop at anchor, 1796. The hammock cloths along the bulwark are white canvas, tight and level, and do not hang in festoons."),
    "cabin": ("Candlelight: small, soft and golden. It is round: full on what is near, falling off slowly and without a step, and dying into the dark at the edges. The shadows of the heads on the wall are large, vague and soft.", "supper-table.e", "The room is the tiny cabin of a small brig-sloop of 1796."),
    "breakfast": ("Morning, warm and mild, from a skylight overhead, with a little gold in it. It falls off slowly, without a hard edge.", "breakfast-table", "The room is the tiny cabin of a small brig-sloop of 1796, at eight on a December morning."),
    "castle": ("Mild, warm daylight from the one window: full in its embrasure, falling off softly into the room.", "castle-room.d.face-in", "The room is high in an old castle in Jersey, with whitewashed walls that are warm ochre where sun and firelight reach them."),
    "beach": ("It is a night without a moon. The one light is a lantern of horn that somebody carries or has set down: small and golden, full on what is near it, gone within a few yards, with a line of it on the wet sand and the water. Everything else is a dark that has blue and brown in it, in which one makes out more the longer one looks.", "gangway-lantern.c.whole", "The place is a strip of wet sand under a black wood, on the coast of Brittany in December 1796. Nothing in it tells which beach it is: no rock, tower, light or house."),
    "nightgangway": ("It is night, and the one light is a horn lantern on the deck: soft, small and golden, it lights everything from below, is full on what is near and falls off slowly to black. It must not become an even glow, and the lantern does not grow.", "gangway-lantern.c.whole", "The place is the opening in the side of a small brig-sloop at anchor, 1796, and her deck by it; her bulwarks are a dull red inside. The hammock cloths along the bulwark are white canvas, tight and level, and do not hang in festoons."),
    "surgeon": ("One lantern hangs over the table, and there is one candle nearer us: soft, small and golden, full on the two heads, the forearms and the linen, falling off slowly and without a step into a warm black in which others lie.", "supper-table.e", "The place is below in a small brig-sloop of 1796, where her people sleep: low beams, planks laid on four sea chests with a sail over them for a table. No saw and no knife is seen, and no blood but a stain on linen."),
    "gorey": ("The sun has been up some minutes, low behind us: gold on the castle and on all that faces it, long blue shadows on the shingle, a pale clear sky.", "castle-room.d.face-in", "The place is the beach at Gorey in Jersey on a December morning of 1796, a jetty of rough stones half fallen into the sea, and the old castle on its rock above. There is no harbour pier, no lighthouse and no house that is later than 1796."),
}
# Those who came after ../jersey-paintings.py: his name, what he is, and what the photograph has wrong (nothing, if it says so).
WHO = {
    "rennie": ("Mr Rennie", "the surgeon of the sloop, a Scotsman of 28, two years in the Navy and good at his work: a young man and plainly one, narrow and bony, with a long straight nose, a wide level mouth, a clear pale skin a little freckled over the nose, sandy lashes and brows, close shaven, no spectacles; no line in his face but one between the brows. A plain dark blue coat with no lapels, no lace and no epaulette, a black waistcoat with one button in the wrong hole, a white neckcloth", "his waistcoat, which is black, and his hair, which is thick, sandy and a little red with no grey in it at all, of one length to the collar and put back from his face with his fingers: long over the ears at the sides, never cropped or shaved there, for that is a cut of our own time"),
    "kergoat": ("Monsieur de Kergoat", "a Breton gentleman of 46, once an officer of the King of France, who has lived half a year in the woods: tall and big-boned and grown thin, a wide square face, a nose once broken and set a little to one side, deep eyes with hollows under them, three weeks of grizzled beard. He is tired out and out of heart, and does nothing to show it or to hide it: his lids heavy, his shoulders fallen, the coat hanging on him; no tears, and no soldier's bearing. A brown country coat, worn, over an old white waistcoat, a broad white linen sash about his waist, wet to the ribs", "his beard, which is no trimmed beard but three weeks' growth, dark and grey together; and his hair, cut short with a knife"),
    "kergoat-shaved": ("Monsieur de Kergoat", "a Breton gentleman of 46, once an officer of the King of France, who has lived half a year in the woods: tall and big-boned and grown thin, a wide square face, a nose once broken and set a little to one side, deep eyes with hollows under them. He has shaved this morning, and is paler on the jaw where the beard was; he has slept a little, and the weariness has not left him: his lids heavy, his shoulders fallen, the coat hanging on him. A brown country coat, worn, over an old white waistcoat, a white neckcloth, with no cross and no cockade", "nothing of his hair: it stays as it is, dark, grey at the temples and cut short"),
    "doctor": ("The doctor", "a surgeon of the Breton royalists, 46, who has lived half a year in the woods with a beaten band: a big fair man with the neck and shoulders of a baker, a broad freckled face gone thin in the cheeks, weathered, with deep lines at the eyes and mouth, a short broad nose, small blue eyes with sandy lashes, and a fortnight's red beard. A coarse linen shirt with the sleeves rolled above the elbow and a linen apron made of an old sheet", "his hair and beard, which are dark red and curling; and the cloth on his breast, which is the apron, with its strings about his neck"),
    "sister-elder": ("The eldest sister", "a nursing sister of 61 dressed as a farmer's widow: small and square, a broad flat brown face with deep lines from nose to mouth, black eyes, hardly any brows. A plain linen cap close about her face with no hair to be seen, a grey wool gown, a dark blue apron, a brown knitted shawl crossed on her breast and tied behind. No veil and no cross", "her cap, which has slipped far back in it and bares a bald scalp: the linen comes down to the middle of her forehead and lies close over her ears, with a narrow plain edge, and nothing of a bare head is seen; and her apron and her shawl, which it has left out"),
}
NO = "Add nothing: no more people, no ropes standing up in the air, no writing, no border, no signature, no frame. No crown and no anchor on any button, no star, no medal, no ribbon of an order, no tricolour; any British flag is that of before 1801, with no red diagonals."
HANDS = "Every hand that is seen has five fingers of a true length, with the thumb on its right side, and no hand is there that belongs to nobody."
ORDER = ("second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth")


def who_they_are():
    """WHO and TIED of ../jersey-paintings.py: what the paint must know of each person."""
    got = {}
    for n in ast.parse(open(SCENE + "/jersey-paintings.py").read()).body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("WHO", "TIED"): got[n.targets[0].id] = ast.literal_eval(n.value)
    return {**got["WHO"], **WHO}, {**got["TIED"], "rennie": "neatly", "kergoat": "loosely, and grey with wear", "kergoat-shaved": "with care"}


# What the plain figures of Blender have wrong in every picture that is made of them alone (seen in the first two paintings of 2026-12-30).
DUMMIES = ("The people in the first picture are the painter's jointed dummies, dressed in haste, and he knows better than they do. Hair: no man of 1796 is cropped at the sides or back; it is long to the collar, or tied behind, or hidden by a hat or a knitted cap, and a seaman's cap is of wool, close to the head, with no brim or peak. "
           "Clothes: every coat and jacket is whole, thick and creased, and closes about the neck, with no hole in it and no bare skin at the shoulder; a shirt's collar is soft and small, with no torn edge. A blanket is heavy wool and falls in folds over what is under it. Faces: no two alike, in age, in nose or in beard. Hands that carry have hold of what they carry, and one sees the weight in the arm.")


def write(name, photo, night, book, w, main, said="", portraits={}):
    """The job for paint.ts, without the picture's own name: {size, prompt, from}. `main` is the main checkout's tools/scene; `said` is why the last try was sent back; `portraits` those painted this same night (plan.portraits)."""
    more = night["pictures"][name]; cast = {**book.cast, **night["people"]}; card = book.cards["pictures"].get(name, {}); WHO, TIED = who_they_are(); face = more.get("how") == "head"
    shot = {"man": more["man"]} if face else book.shots.get(name, {}); men = [] if more.get("how") == "scene" else men_of(shot); pics = [photo]; t = []
    here = lambda f: f"{main}/raw/jersey/painted/{f}.png"
    size = "1536x1536" if face else card.get("size", "2048x1152"); place = PLACES.get(more.get("place", card.get("place")), PLACES["cabin"])
    beside = here(more.get("beside", "face-count" if face else place[1])); beside = beside if w.has(beside) else None
    t.append(SITTING.format(a="an oil painting" if size != "3840x2160" else "a large oil painting"))
    t.append(PAINT); t.append("THE LIGHT\n" + (more.get("light") or ("The light of the first picture, warm." if face else place[0]))
             + ("" if face else " Keep the darks as deep and the bright places as bright as the first picture has them. The right-hand third of the picture stays dark and quiet, for words will lie over it."))
    if beside: pics.append(beside)
    lines = []; plain = []
    for m in men:
        c = cast[m["man"]]; k = c["who"]; portrait = c.get("portrait") or (None if face else portraits.get(k))
        nm, is_, hair = WHO.get(k, (k.title(), book.cards["people"].get(k, ""), "")); line = f"{nm[0].upper()}{nm[1:]} is {is_.rstrip('.')}."
        if hair and not hair.startswith("nothing"): line += f" What the photograph has wrong here is {hair}."
        if portrait: pics.append(here(portrait)); line += f" The {ORDER[len(pics) - 2]} picture is the same person as already painted: the same features, hair, colouring and age, no older, no redder and no handsomer; the light, the look and the turn of the head are those of the first picture."
        if k in TIED: plain.append(f"{nm}'s {TIED[k]}")
        lines.append(line)
    if lines: t.append("WHO\n" + "\n".join(lines) + "\nThe expression of each is that of the first picture exactly: add none of your own, and make it no stronger. The dark does not make them older." + (" The neckcloths, smooth tubes in the photograph, are long strips of thin white linen wound twice about the neck, soft, in uneven folds, tied in a small flat knot: " + ", ".join(plain) + "." if plain else ""))
    if face: t.append("The ground behind is plain and dark, and stays so.")
    else: t.append("WHAT IS SEEN\n" + place[2] + " " + (more.get("seen") or card.get("seen", "")) + "\n" + HANDS)
    if more.get("how") == "scene": t.append(DUMMIES)
    if more.get("words"): t.append(more["words"])
    if said: t.append("This was painted once already and was not right. What was wrong, and is to be right now: " + said)
    if beside: t.append("The second picture is by the same painter, and the two will hang near each other: take from it how its edges are lost, the depth of its darks, the warmth of its colour, and the thickness and the quiet of its paint. Take none of its people and nothing of its place.")
    t.append(NO); return {"size": size, "prompt": "\n\n".join(t), "from": pics}
