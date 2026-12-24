"""The game's people as MetaHumans, each made from Epic's own ready-made faces, mixed so that he is none of them. Clean shaven and their hair tied, as
officers' was in 1796. MAN=<name> says which; build() makes him afresh and saves him (which takes his rig away: rig.py), and needs no sign-in."""
import os, unreal

PRESETS = "/MetaHumanCharacter/Optional/Presets/"
GROOMS = "/MetaHumanCharacter/Optional/Grooms/Bindings/"
# mix: the shares of each ready-made face, on the body of `body`; skin: whose, and where it lies between fair and dark (tone); hair, brows: Epic's names;
# colour: of his hair; red: how far each part of the face goes from plain (0) to as red as it can be (1), at full weather; and how much weather he has had.
PEOPLE = {
    # Mr Robert Ashby, first lieutenant, about seven and twenty. The user's choice of three, 2026-12-23, with "a bit more red-mottled skin (just a bit) to
    # reflect life at sea": the cheeks and forehead take most, for with the nose and ears as red he had a cold.
    "Ashby": dict(mix={"Orlando": 0.50, "Lorenzo": 0.22, "Bruce": 0.28}, body="Orlando", skin="Bruce", tone=(0.30, 0.42), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full",
                  colour={"Melanin": 0.60, "Redness": 0.22, "Roughness": 0.42}, weather=0.5,
                  red={"nose": 0.27, "cheeks": 0.58, "ears": 0.30, "chin": 0.30, "forehead": 0.36, "under_eye": 0.16, "lips": 0.06}),
    # Admiral Sir Edmund Carrow, past sixty: dry, sparing of words, and misses nothing. His looks are a proposal; the game says nothing of them.
    "Carrow": dict(mix={"Walter": 0.62, "Jorge": 0.16, "Bruce": 0.22}, body="Walter", skin="Walter", tone=(0.26, 0.40), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full",
                   colour={"Melanin": 0.12, "Redness": 0.05, "Whiteness": 0.75, "Roughness": 0.50}, weather=0.7,
                   red={"nose": 0.42, "cheeks": 0.50, "ears": 0.30, "chin": 0.18, "forehead": 0.20, "under_eye": 0.18, "lips": 0.0}),
}
WHO = os.environ.get("MAN", "Ashby")
HIM = PEOPLE[WHO]
FOLDER, HAIR, RED = f"/Game/{WHO}/", HIM["colour"], HIM["red"]
# Traced, hair is lighter and redder than the quick renderer has it.
FILM_HAIR = {**HAIR, **{"Ashby": {"Melanin": 0.74, "Redness": 0.0}, "Carrow": {"Redness": 0.0}}.get(WHO, {})}
FILM_BROWS = {**FILM_HAIR, **{"Carrow": {"Melanin": 0.45, "Whiteness": 0.30}}.get(WHO, {})}      # an old man's brows keep their colour longer than his head
MEN = {WHO: HIM}
if os.environ.get("TRY"):      # TRY=0,0.5,1 makes him once for each strength of weather
    MEN = {"%s_w%s" % (WHO, w.replace(".", "")): dict(HIM, weather=float(w)) for w in os.environ["TRY"].split(",")}

people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
assets = unreal.EditorAssetLibrary


def coefficients(name):
    face = unreal.load_asset(PRESETS + name)
    if not people.try_add_object_to_edit(face): raise RuntimeError("cannot read " + name)
    try: return list(people.get_face_model_coefficients(face))
    finally: people.remove_object_to_edit(face)


def key_of(man, slot, item):
    return man.internal_collection.try_add_item_from_wardrobe_item(slot, unreal.load_asset(GROOMS + item))


def redden(skin, w):
    """The sea's red in his face, at strength w: each part of it, and the mottling: broken colour, faint, and brown as much as red. At 8k, and lit so that the pores
    show, the first of it (0.30 strong, saturation 0.75, tone 0.30) was a rash; what had passed for a bloom was the blur of a coarse skin."""
    accents = skin.accents
    for part, far in RED.items():
        region = accents.get_editor_property(part)
        region.redness, region.saturation, region.lightness = 0.5 + 0.5 * far * w, 0.5 + 0.15 * far * w, 0.5 - 0.10 * far * w
        accents.set_editor_property(part, region)
    skin.accents = accents
    spots = skin.freckles
    spots.mask = unreal.MetaHumanCharacterFrecklesMask.TYPE3 if w else unreal.MetaHumanCharacterFrecklesMask.NONE
    spots.density, spots.strength, spots.saturation, spots.tone_shift = 0.45, 0.12 * w, 0.45, 0.55
    skin.freckles = spots


def weather(man, w):
    """Another strength of it, on a man already made and open to be edited."""
    skin = man.get_editor_property("skin_settings"); redden(skin, w); people.commit_skin_settings(man, skin)


def build_one(name, how, parts):
    path = FOLDER + name
    if assets.does_asset_exist(path): assets.delete_asset(path)
    man = assets.duplicate_asset(PRESETS + how["body"], path)
    if not people.try_add_object_to_edit(man): raise RuntimeError("cannot edit " + path)
    try:
        people.remove_face_rig(man)
        mix = how["mix"]
        people.set_face_model_coefficients(man, [sum(s * parts[n][i] for n, s in mix.items()) for i in range(len(next(iter(parts.values()))))])
        people.commit_face_state(man)
        skin, his = man.get_editor_property("skin_settings"), unreal.load_asset(PRESETS + how["skin"]).get_editor_property("skin_settings").skin
        own = skin.skin
        own.face_texture_index, own.roughness = his.face_texture_index, 1.06
        own.u, own.v = how["tone"]
        skin.skin = own
        redden(skin, how["weather"])
        people.commit_skin_settings(man, skin)
        worn = man.internal_collection.default_instance
        none = unreal.MetaHumanPaletteItemKey()
        for slot, key in (("Hair", key_of(man, "Hair", "Hair/WI_" + how["hair"])), ("Eyebrows", key_of(man, "Eyebrows", "Eyebrows/WI_" + how["brows"])),
                          ("Beard", none), ("Mustache", none)):
            worn.set_single_slot_selection(slot_name=slot, item_key=key)
    finally:
        people.remove_object_to_edit(man)
    unreal.log("AYP built %s, saved %s" % (path, assets.save_asset(path, only_if_is_dirty=False)))


def build():
    parts = {n: coefficients(n) for n in {n for how in MEN.values() for n in how["mix"]}}
    for name, how in MEN.items(): build_one(name, how, parts)


def dress(man):
    """The colour of his hair and brows. It can be set only once he is put together in a level."""
    worn = people.get_preview_collection(man).default_instance      # the one on show, not the one saved
    for slot in worn.get_slot_selection_data():
        if str(slot.selection.slot_name) not in ("Hair", "Eyebrows"): continue
        found = worn.get_instance_parameters(item_path=unreal.MetaHumanPaletteItemPath(item_key=slot.selection.selected_item))
        for p in found:
            if str(p.name) in HAIR: p.set_float(value=HAIR[str(p.name)])
        unreal.log("AYP %s can take: %s" % (slot.selection.slot_name, ", ".join(sorted(str(p.name) for p in found))[:150]))
    people.on_edit_preview_collection(man)
