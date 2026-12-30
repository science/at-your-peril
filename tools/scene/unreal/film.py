"""The figure Epic's film pipeline built (cine.py), and Unreal's path tracer, which follows the light through skin, for studio pictures of him (portrait.py, sitting.py).
Five things are off or wrong unless put right here, and each spoiled a set of pictures before it was found:
- a scene capture does not trace rays unless told to, and its path traced picture is then black (`ready`);
- fine skin is fetched only for what a window shows, and a capture is no window: his face was a blur with a blush on it, and no pores (FullyLoadUsedTextures);
- on a card of 8 GB his hair must be traced in one piece to a hair, not four, or it does not go in and Unreal asks for ever (RayTracingProceduralSplits);
- the smaller he is in the picture the fewer of his hairs are drawn, and at two yards Sir Edmund was all but bald (AutoLOD.Bias).
And hair that is free to swing never quite stops: the path traced picture then begins afresh at every frame, and is all grain (Simulation)."""
import os, unreal

import people

V = unreal.Vector
SET = {"r.PathTracing.MaxPathIntensity": 40, "r.PathTracing.Denoiser": 0, "r.PathTracing.ProgressDisplay": 0, "r.PathTracing.EnableEmissive": 0, "r.HairStrands.RayTracingProceduralSplits": 1, "r.HairStrands.AutoLOD.Bias": 1,
       "r.Streaming.PoolSize": int(os.environ.get("POOL", "2000")), "r.Streaming.FullyLoadUsedTextures": 1}


NECK = {}
RISE = {"Ashby": 2.0}                  # centimetres more, or his chin goes into his neckcloth when he turns his head
LONG = {"Ashby": 4.9, "Carrow": 0.8}      # by how much the quick figure, on whom the close pictures were framed, stood too high


EXACT = {"Whiteness": "WhiteAmount"}      # called otherwise in the film figure's hair. The first two men were photographed without it, and are left so


def stand(man, who):
    """Holding a look he has the spine of Epic's own skeleton and not his, and stands 4.7 cm out of his coat: the first stills had a neck as long as a swan's. Called once before
    he is given a look, and again some frames after it, this puts his neck back where the coat was cut for it."""
    now = next(c for c in man.get_components_by_class(unreal.SkeletalMeshComponent) if c.get_name() == "Face").get_socket_location("neck_01")
    was = NECK.setdefault(man.get_name(), now + V(0, 0, RISE.get(who, 0))); man.add_actor_world_offset(was - now, False, False)
    return (was - now).length()


def console(world, name, value): unreal.SystemLibrary.execute_console_command(world.get_editor_world(), f"{name} {value}")


def ready(world, shot):
    for k, v in SET.items(): console(world, k, v)
    shot.set_editor_property("use_ray_tracing_if_enabled", True)


def trace(world, shot, samples, bounces=24):
    """Path traced from now on, or (0) by the quick renderer. The picture gathers one sample for each frame, and begins afresh when anything in it moves."""
    shot.set_editor_property("show_flag_settings", [unreal.EngineShowFlagsSetting(show_flag_name="PathTracing", enabled=bool(samples))])
    if samples: console(world, "r.PathTracing.SamplesPerPixel", samples); console(world, "r.PathTracing.MaxBounces", bounces)


def still(groom):
    """His hair is not to swing: some of Epic's hair does, falls straight down when nothing is played, and never comes to rest."""
    hair = groom.get_editor_property("groom_asset")
    if not hair: return
    ways = hair.get_editor_property("hair_groups_physics")
    if not any(w.get_editor_property("solver_settings").get_editor_property("enable_simulation") for w in ways): return
    for i in range(len(ways)): w = ways[i]; o = w.get_editor_property("solver_settings"); o.set_editor_property("enable_simulation", False); w.set_editor_property("solver_settings", o); ways[i] = w      # each is a copy, and is to be put back
    hair.set_editor_property("hair_groups_physics", ways)      # in this sitting only: it is not saved


def spawn(actors, who, hair, brows):
    """Every part of him at its finest, each hair a hair and not a painted strip, and of the colour ours has (hair)."""
    man = actors.spawn_actor_from_object(unreal.load_asset(f"/Game/Cine/{who}/BP_{who}"), V(0, 0, 0), unreal.Rotator(0, 0, 0))
    for c in man.get_components_by_class(unreal.LODSyncComponent): c.set_editor_property("forced_lod", 0)
    grooms = lambda: list(man.get_components_by_class(unreal.GroomComponent))
    for i in range(len(grooms())): grooms()[i].set_editor_property("use_cards", False)      # each asked for anew: see faces.wear
    for i in range(len(grooms())): still(grooms()[i])
    if people.PEOPLE.get(who, {}).get("shaved") == "lip": [g.set_visibility(False, False) for g in grooms() if g.get_name() == "Mustache"]      # Epic's stubble of the lip is a moustache in the film figure
    for g in grooms():
        if g.get_name() not in ("Hair", "Eyebrows", "Beard", "Mustache"): continue
        for i in range(g.get_num_materials()):
            m = g.get_material(i)
            if not m: continue
            d = g.create_dynamic_material_instance(i, m)
            if os.environ.get("HAIRS_TELL"): unreal.log("AYP %s: %s" % (g.get_name(), ", ".join("%s %.2f" % (n, unreal.MaterialEditingLibrary.get_material_instance_scalar_parameter_value(m, n) if isinstance(m, unreal.MaterialInstanceConstant) else d.get_scalar_parameter_value(n)) for n in map(str, unreal.MaterialEditingLibrary.get_scalar_parameter_names(m)))))
            for n in map(str, unreal.MaterialEditingLibrary.get_scalar_parameter_names(m)):
                for k, v in (brows if g.get_name() == "Eyebrows" else hair).items():
                    if n.lower() == "hair" + k.lower() or n == (EXACT.get(k, k) if who not in RISE and who not in LONG or k not in EXACT else None) and k not in ("Melanin", "Redness", "Roughness"): d.set_scalar_parameter_value(n, v)
    return man

