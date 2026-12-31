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
}
NO = "Add nothing: no more people, no ropes standing up in the air, no writing, no border, no signature, no frame. No crown and no anchor on any button, no star, no medal, no ribbon of an order, no tricolour; any British flag is that of before 1801, with no red diagonals."
HANDS = "Every hand that is seen has five fingers of a true length, with the thumb on its right side, and no hand is there that belongs to nobody."
ORDER = ("second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth")


def who_they_are():
    """WHO and TIED of ../jersey-paintings.py: what the paint must know of each person."""
    got = {}
    for n in ast.parse(open(SCENE + "/jersey-paintings.py").read()).body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("WHO", "TIED"): got[n.targets[0].id] = ast.literal_eval(n.value)
    return got["WHO"], got["TIED"]


def write(name, photo, night, book, w, main, said=""):
    """The job for paint.ts, without the picture's own name: {size, prompt, from}. `main` is the main checkout's tools/scene; `said` is why the last try was sent back."""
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
        c = cast[m["man"]]; k = c["who"]; portrait = c.get("portrait") or (None if face else next((f"face-{k}" + x for x in more.get("faces", []) + [""] if w.has(here(f"face-{k}" + x))), None))
        nm, is_, hair = WHO.get(k, (k.title(), book.cards["people"].get(k, ""), "")); line = f"{nm[0].upper()}{nm[1:]} is {is_.rstrip('.')}."
        if hair and not hair.startswith("nothing"): line += f" What the photograph has wrong here is {hair}."
        if portrait: pics.append(here(portrait)); line += f" The {ORDER[len(pics) - 2]} picture is the same person as already painted: the same features, hair, colouring and age, no older, no redder and no handsomer; the light, the look and the turn of the head are those of the first picture."
        if k in TIED: plain.append(f"{nm}'s {TIED[k]}")
        lines.append(line)
    if lines: t.append("WHO\n" + "\n".join(lines) + "\nThe expression of each is that of the first picture exactly: add none of your own, and make it no stronger. The dark does not make them older." + (" The neckcloths, smooth tubes in the photograph, are long strips of thin white linen wound twice about the neck, soft, in uneven folds, tied in a small flat knot: " + ", ".join(plain) + "." if plain else ""))
    if face: t.append("The ground behind is plain and dark, and stays so.")
    else: t.append("WHAT IS SEEN\n" + place[2] + " " + (more.get("seen") or card.get("seen", "")) + "\n" + HANDS)
    if more.get("words"): t.append(more["words"])
    if said: t.append("This was painted once already and was not right. What was wrong, and is to be right now: " + said)
    if beside: t.append("The second picture is by the same painter, and the two will hang near each other: take from it how its edges are lost, the depth of its darks, the warmth of its colour, and the thickness and the quiet of its paint. Take none of its people and nothing of its place.")
    t.append(NO); return {"size": size, "prompt": "\n\n".join(t), "from": pics}
