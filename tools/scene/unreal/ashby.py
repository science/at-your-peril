"""Mr Robert Ashby, first lieutenant, about seven and twenty: made from Epic's own ready-made faces, mixed so that he is none of them.
Clean shaven and his hair tied, as an officer's was in 1796. build() makes him afresh and saves him; it needs no sign-in."""
import os, unreal

FOLDER = "/Game/Ashby/"
PRESETS = "/MetaHumanCharacter/Optional/Presets/"
GROOMS = "/MetaHumanCharacter/Optional/Grooms/Bindings/"
# The face the user chose, 2026-12-23 (the third of three). The shares of each ready-made face; whose skin; Epic's names for hair and brows.
HIM = dict(mix={"Orlando": 0.50, "Lorenzo": 0.22, "Bruce": 0.28}, skin="Bruce", hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full")
# "A bit more red-mottled skin (just a bit) to reflect life at sea" (the user). How far each part goes from plain (0) to as red as it can be (1),
# at full weather; the parts the wind finds take most, so that it is uneven.
RED = {"nose": 0.27, "cheeks": 0.58, "ears": 0.30, "chin": 0.30, "forehead": 0.36, "under_eye": 0.16, "lips": 0.06}
MEN = {"Ashby": dict(HIM, weather=0.5)}
if os.environ.get("TRY"):      # TRY=0,0.5,1 makes him once for each strength of weather
    MEN = {"Ashby_w%s" % w.replace(".", ""): dict(HIM, weather=float(w)) for w in os.environ["TRY"].split(",")}
HAIR = {"Melanin": 0.60, "Redness": 0.22, "Roughness": 0.42}      # brown, a little faded by weather, and not shining

people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
assets = unreal.EditorAssetLibrary


def coefficients(name):
    face = unreal.load_asset(PRESETS + name)
    if not people.try_add_object_to_edit(face): raise RuntimeError("cannot read " + name)
    try: return list(people.get_face_model_coefficients(face))
    finally: people.remove_object_to_edit(face)


def key_of(man, slot, item):
    return man.internal_collection.try_add_item_from_wardrobe_item(slot, unreal.load_asset(GROOMS + item))


def build_one(name, how, parts):
    path = FOLDER + name
    if assets.does_asset_exist(path): assets.delete_asset(path)
    man = assets.duplicate_asset(PRESETS + "Orlando", path)
    if not people.try_add_object_to_edit(man): raise RuntimeError("cannot edit " + path)
    try:
        people.remove_face_rig(man)
        mix = how["mix"]
        people.set_face_model_coefficients(man, [sum(s * parts[n][i] for n, s in mix.items()) for i in range(len(parts["Orlando"]))])
        people.commit_face_state(man)
        skin, his = man.get_editor_property("skin_settings"), unreal.load_asset(PRESETS + how["skin"]).get_editor_property("skin_settings").skin
        own = skin.skin
        own.face_texture_index, own.roughness = his.face_texture_index, 1.06
        own.u, own.v = 0.30, 0.42      # an Englishman's skin that has been out in all weathers
        skin.skin = own
        w, accents = how["weather"], skin.accents
        for part, far in RED.items():
            region = accents.get_editor_property(part)
            region.redness, region.saturation, region.lightness = 0.5 + 0.5 * far * w, 0.5 + 0.30 * far * w, 0.5 - 0.10 * far * w
            accents.set_editor_property(part, region)
        skin.accents = accents
        if w:      # the mottling: broken colour, faint, and red more than brown
            spots = skin.freckles
            spots.mask, spots.density, spots.strength, spots.saturation, spots.tone_shift = unreal.MetaHumanCharacterFrecklesMask.TYPE3, 0.55, 0.30 * w, 0.75, 0.30
            skin.freckles = spots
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
