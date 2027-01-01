"""Puts a coat cut by coat/coat.py on a figure in the studio. COATS is the folder of its .fbx and of the cloths' pictures (coat/weave.py).
wear(name) brings them in, afresh when they are newer than what was brought in before, and gives back the meshes; on(actor, meshes) dresses him."""
import os, unreal

FOLDER = "/Game/Wardrobe"
make = unreal.MaterialEditingLibrary
tools = unreal.AssetToolsHelpers.get_asset_tools()
# colour, roughness, how much nap catches the light and its colour, metal, centimetres to one tile of the pattern
CLOTHS = {"blue": ("kersey", (0.0040, 0.0060, 0.0150), 0.90, 0.40, (0.012, 0.016, 0.030), 0, 7.0),
          "white": ("kersey", (0.50, 0.45, 0.35), 0.92, 0.30, (0.40, 0.37, 0.30), 0, 7.0),
          "breeches": ("kersey", (0.075, 0.060, 0.042), 0.92, 0.30, (0.09, 0.075, 0.055), 0, 7.0),         # a landsman's
          "linen": ("linen", (0.70, 0.68, 0.62), 0.80, 0.25, (0.6, 0.6, 0.58), 0, 5.0),
          "hand": ("linen", (0.40, 0.205, 0.135), 0.55, 0, (0, 0, 0), 0, 3.0),
          "gilt": ("gilt", (0.86, 0.56, 0.20), 0.30, 0, (0, 0, 0), 1, 3.0),
          "horn": ("linen", (0.030, 0.021, 0.014), 0.38, 0, (0, 0, 0), 0, 3.0),
          "felt": ("kersey", (0.0070, 0.0062, 0.0058), 0.90, 0.35, (0.020, 0.018, 0.017), 0, 5.0),           # a hat
          "velvet": ("kersey", (0.012, 0.007, 0.004), 0.95, 0.90, (0.045, 0.028, 0.018), 0, 4.0),
          "stock": ("linen", (0.006, 0.006, 0.007), 0.55, 0.20, (0.02, 0.02, 0.024), 0, 4.0),
          "kerchief": ("linen", (0.150, 0.016, 0.012), 0.80, 0.25, (0.12, 0.03, 0.025), 0, 5.0),
          "cloak": ("kersey", (0.0040, 0.0060, 0.0150), 0.95, 0.45, (0.012, 0.016, 0.030), 0, 8.0),
          "steel": ("gilt", (0.42, 0.42, 0.43), 0.28, 0, (0, 0, 0), 1, 3.0),
          "gold": ("gilt", (0.86, 0.58, 0.22), 0.22, 0, (0, 0, 0), 1, 3.0)}
# What is of another colour on some of them: the coat's own cloth is `blue` whatever its colour, and the waistcoat's and breeches' `white`.
OWN = {"Count": dict(blue=(0.030, 0.0165, 0.0085), white=(0.33, 0.27, 0.18)),                              # a brown coat that was good, the collar of it a darker velvet
       "Armand": dict(blue=(0.0060, 0.0130, 0.0075), white=(0.36, 0.31, 0.22), breeches=(0.11, 0.088, 0.055)),
       "Abbe": dict(blue=(0.0110, 0.0098, 0.0082), white=(0.0150, 0.0135, 0.0115), breeches=(0.0120, 0.0108, 0.0092)),                       # black gone rusty
       "Corlay": dict(blue=(0.0055, 0.0080, 0.0170), white=(0.030, 0.024, 0.022), cloak=(0.030, 0.0185, 0.0105)),
       "Renouf": dict(blue=(0.0065, 0.0110, 0.0230), white=(0.30, 0.27, 0.21)),
       "Penhallow": dict(white=(0.30, 0.245, 0.155)),
       "Rennie": dict(blue=(0.0070, 0.0115, 0.0240), white=(0.31, 0.28, 0.21)),                             # plain blue, no uniform: surgeons had none before 1805
       "Kergoat": dict(blue=(0.0420, 0.0240, 0.0125), white=(0.34, 0.32, 0.27), breeches=(0.13, 0.105, 0.070)),                              # a farmer's brown coat over the old white waistcoat of the King's regiment
       "SisterElder": dict(blue=(0.0300, 0.0310, 0.0340), white=(0.36, 0.34, 0.30)),                       # grey wool
       "SisterYoung": dict(blue=(0.0420, 0.0275, 0.0180), white=(0.0420, 0.0275, 0.0180)),
       "Hext": dict(white=(0.46, 0.42, 0.33)),
       "Spencer": dict(blue=(0.0230, 0.0120, 0.0105), white=(0.40, 0.35, 0.25), breeches=(0.020, 0.018, 0.016))}                         # brown stuff, and under it nothing of another colour
OWN["KergoatShaved"] = OWN["Kergoat"]
for n in ("Two", "Three", "Four"): OWN["Rennie" + n] = OWN["Rennie"]
for new, old in {"AbbeOne": "Abbe", "AbbeTwo": "Abbe"}.items(): OWN[new] = OWN[old]          # the faces made on 2026-12-29 wear what the man they are to be wore
HANDS = {"Carrow": (0.50, 0.285, 0.205)}                              # years ashore and in a cabin: paler than a man's who stands a watch
if os.environ.get("MAN") in HANDS: CLOTHS["hand"] = (CLOTHS["hand"][0], HANDS[os.environ["MAN"]], *CLOTHS["hand"][2:])


def bring(path, folder, fbx=False):
    t = unreal.AssetImportTask()
    t.filename, t.destination_path, t.replace_existing, t.automated, t.save = path, folder, True, True, True
    if fbx:
        o = unreal.FbxImportUI()
        o.import_mesh, o.import_materials, o.import_textures, o.import_as_skeletal, o.automated_import_should_detect_type = True, False, False, False, False
        o.mesh_type_to_import = unreal.FBXImportType.FBXIT_STATIC_MESH
        d = o.static_mesh_import_data
        d.combine_meshes, d.generate_lightmap_u_vs, d.auto_generate_collision, d.build_nanite = False, False, False, False
        d.normal_import_method = unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS
        t.options = o
    tools.import_asset_tasks([t])
    return [str(p) for p in t.imported_object_paths]


def called(name):
    """What the cloth is called: his own, where his is of another colour."""
    return f"M_{os.environ['MAN']}_{name}" if name in OWN.get(os.environ.get("MAN"), {}) else f"M_{name}"


def cloth(name, coats):
    path = f"{FOLDER}/{called(name)}"
    if unreal.EditorAssetLibrary.does_asset_exist(path): unreal.EditorAssetLibrary.delete_asset(path)
    pattern, colour, rough, nap, fuzz, metal, tile = CLOTHS[name]
    if name in OWN.get(os.environ.get("MAN"), {}): colour = OWN[os.environ["MAN"]][name]; fuzz = tuple(c * 1.5 + 0.004 for c in colour)
    m = tools.create_asset(called(name), FOLDER, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("two_sided", True)
    P = unreal.MaterialProperty
    def node(kind, **kw):
        n = make.create_material_expression(m, kind, -400, 0)
        for k, v in kw.items(): n.set_editor_property(k, v)
        return n
    at = node(unreal.MaterialExpressionTextureCoordinate, u_tiling=1 / tile, v_tiling=1 / tile)
    shade = node(unreal.MaterialExpressionTextureSample, texture=unreal.load_asset(f"{FOLDER}/T_{pattern}_S"), sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
    bump = node(unreal.MaterialExpressionTextureSample, texture=unreal.load_asset(f"{FOLDER}/T_{pattern}_N"), sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    for s in (shade, bump): make.connect_material_expressions(at, "", s, "UVs")
    tint = node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(*[c / 0.6 for c in colour]))
    both = node(unreal.MaterialExpressionMultiply)
    make.connect_material_expressions(shade, "RGB", both, "A"); make.connect_material_expressions(tint, "", both, "B")
    make.connect_material_property(both, "", P.MP_BASE_COLOR)
    make.connect_material_property(bump, "RGB", P.MP_NORMAL)
    make.connect_material_property(node(unreal.MaterialExpressionConstant, r=rough), "", P.MP_ROUGHNESS)
    if metal: make.connect_material_property(node(unreal.MaterialExpressionConstant, r=1), "", P.MP_METALLIC)
    if nap:
        m.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_CLOTH)
        make.connect_material_property(node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(*fuzz)), "", P.MP_SUBSURFACE_COLOR)
        make.connect_material_property(node(unreal.MaterialExpressionConstant, r=nap), "", P.MP_CUSTOM_DATA0)
    make.recompile_material(m)
    unreal.EditorAssetLibrary.save_loaded_asset(m)
    return m


fresh = set()                                                       # the cloths made in this run: once each, or a coat that wears one would lose it


def wear(name):
    coats = os.environ["COATS"]
    for p in ("kersey", "linen", "gilt"):
        for k in "SN":
            if not unreal.EditorAssetLibrary.does_asset_exist(f"{FOLDER}/T_{p}_{k}"):
                bring(f"{coats}/T_{p}_{k}.png", FOLDER)
                t = unreal.load_asset(f"{FOLDER}/T_{p}_{k}")
                t.set_editor_property("srgb", False)
                t.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP if k == "N" else unreal.TextureCompressionSettings.TC_VECTOR_DISPLACEMENTMAP)
                unreal.EditorAssetLibrary.save_loaded_asset(t)
    meshes = {}
    for p in bring(f"{coats}/{name}-coat.fbx", f"{FOLDER}/{name}", True):
        mesh = unreal.load_asset(p)
        if not isinstance(mesh, unreal.StaticMesh): continue
        which = next((k for k in CLOTHS if k in mesh.get_name().split("-")[-1].split("_")[-1]), None) or OF[name.split("-")[1]]      # a thing all of one piece comes in by its file's name
        path = f"{FOLDER}/{called(which)}"
        m = cloth(which, coats) if (os.environ.get("CLOTHS") and which not in fresh) or not unreal.EditorAssetLibrary.does_asset_exist(path) else unreal.load_asset(path)
        fresh.add(which)
        mesh.set_material(0, m)
        b = mesh.get_bounding_box()
        unreal.log("AYP cloth %s: %s from (%.0f %.0f %.0f) to (%.0f %.0f %.0f)" % (mesh.get_name(), which, b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z))
        meshes[which] = mesh
    if not meshes: raise RuntimeError("no coat came in for " + name)
    return meshes


WORN = {"Corlay": ["cap"], "Abbe": ["specs-up"], "AbbeOne": ["specs-down"], "AbbeTwo": [], "SisterElder": ["cap"], "SisterYoung": ["cap"], "Renouf": ["ring", "specs-up"]}           # on the head itself (coat/worn.py), and turns with it


OF = {"cap": "linen", "hood": "cloak", "specs": "steel", "ring": "gold"}


def head_of(actor): return next(c for c in actor.get_components_by_class(unreal.SkeletalMeshComponent) if c.get_name() == "Face").get_socket_transform("head", unreal.RelativeTransformSpace.RTS_WORLD)


def put_on(actor, who, actors, what=None):
    """What he wears on his head, put there before he is given a look, while he stands as he was made. follow() keeps it there."""
    got, M = [], unreal.MathLibrary
    for w in WORN.get(who, []) if what is None else what:
        for mesh in wear(f"{who}-{w}").values():
            a = actors.spawn_actor_from_object(mesh, actor.get_actor_location(), actor.get_actor_rotation()); a.static_mesh_component.set_mobility(unreal.ComponentMobility.MOVABLE)
            got.append((a, M.make_relative_transform(a.get_actor_transform(), head_of(actor))))
    return got


def follow(actor, worn):
    for a, was in worn: a.set_actor_transform(unreal.MathLibrary.compose_transforms(was, head_of(actor)), False, False)


def on(actor, meshes, actors):
    """His body is put out of sight (the coat is cut closer than it), and the clothes stand where he stands."""
    for c in actor.get_components_by_class(unreal.PrimitiveComponent):
        n = c.get_name()
        if n not in ("Face",) and not isinstance(c, unreal.GroomComponent): c.set_visibility(False, False)
    got = []
    for mesh in meshes.values():
        a = actors.spawn_actor_from_object(mesh, actor.get_actor_location(), actor.get_actor_rotation())
        a.static_mesh_component.set_mobility(unreal.ComponentMobility.MOVABLE)
        got.append(a)
    return got
