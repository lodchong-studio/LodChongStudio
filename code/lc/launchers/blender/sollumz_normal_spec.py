"""Blender: a LodChong Studio model with Sollumz's normal_spec shader and its DDS textures.

    blender --background --python-exit-code 1 --python sollumz_normal_spec.py -- <request.json>

request.json: {"glb": <the model>, "blend": <the file to save>,
               "materials": [{"material": <its name in the GLB>, "diffuse": <.dds>, "normal": <.dds>,
                              "specular": <.dds>}]}

The model is imported into an empty scene and every material becomes a Sollumz normal_spec.sps shader
whose DiffuseSampler, BumpSampler and SpecSampler hold the DDS files: named in the game by their file
stem, and embedded in the drawable. The .blend is saved with its paths relative to it. One JSON line is
printed: {"result": ...} or {"error": ...}.
"""

import json
import sys
import traceback
from pathlib import Path

import addon_utils
import bpy

SHADER = "normal_spec.sps"
SAMPLERS = (("diffuse", "DiffuseSampler", "sRGB"), ("normal", "BumpSampler", "Non-Color"),
            ("specular", "SpecSampler", "Non-Color"))


def sollumz():
    """The installed Sollumz add-on's modules, enabled first when the preferences have it off."""
    module = next((m.__name__ for m in addon_utils.modules() if m.__name__.endswith("sollumz")), None)
    if module is None:
        raise RuntimeError("Sollumz is not installed in this Blender. Install the Sollumz add-on, then try again.")
    if module not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module=module)
    from importlib import import_module
    return (import_module(f"{module}.ydr.shader_materials"),
            import_module(f"{module}.ydr.operators.materials"))


def convert(request):
    shaders, operators = sollumz()
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=request["glb"])
    wanted = {entry["material"]: entry for entry in request["materials"]}
    only = next(iter(wanted.values())) if len(wanted) == 1 else None
    made, skipped, used = {}, [], []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        used.append(obj.name)
        assigned = []
        for slot in obj.material_slots:
            old = slot.material
            if old is None:
                continue
            new = made.get(old)
            if new is None:
                entry = wanted.get(old.name, only)
                if entry is None:
                    skipped.append(old.name)
                    continue
                new = made[old] = shaders.create_shader(SHADER)
                for key, node_name, colorspace in SAMPLERS:
                    path = Path(entry[key])
                    node = new.node_tree.nodes[node_name]
                    node.image = bpy.data.images.load(str(path), check_existing=True)
                    node.image.colorspace_settings.name = colorspace
                    node.texture_properties.embedded = True
            slot.material = new
            assigned.append(new)
        for new in assigned:
            operators.post_create_shader_update_object(obj, new)
    for old, new in made.items():
        name = old.name
        if old.users == 0:
            bpy.data.materials.remove(old)
        new.name = name
    blend = Path(request["blend"])
    blend.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0      # no .blend1 beside a file saved again
    bpy.ops.wm.save_as_mainfile(filepath=str(blend))
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_mainfile()
    return {"blend": str(blend), "objects": used, "shader": SHADER,
            "materials": [{"name": new.name, **{key: new.node_tree.nodes[node].image.filepath
                                                for key, node, _ in SAMPLERS}}
                          for new in made.values()],
            "skipped": sorted(set(skipped))}


def main():
    request = json.loads(Path(sys.argv[sys.argv.index("--") + 1]).read_text(encoding="utf-8"))
    try:
        print(json.dumps({"result": convert(request)}), flush=True)
    except Exception as exc:                      # told to the hub as the artist sees it
        traceback.print_exc()
        print(json.dumps({"error": str(exc) or exc.__class__.__name__}), flush=True)
        sys.exit(1)


main()
