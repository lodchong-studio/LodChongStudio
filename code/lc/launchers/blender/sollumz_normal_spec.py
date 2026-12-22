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
from collections import Counter
from pathlib import Path

import addon_utils
import bmesh
import bpy

SHADER = "normal_spec.sps"
SAMPLERS = (("diffuse", "DiffuseSampler", "sRGB"), ("normal", "BumpSampler", "Non-Color"),
            ("specular", "SpecSampler", "Non-Color"))


def _mesh_qa(obj):
    """Fast pre-export mesh QA (adapted from EL4CTEO/blender-skills, MIT)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    tris = sum(max(len(f.verts) - 2, 0) for f in bm.faces)
    open_edges = sum(1 for e in bm.edges if e.is_boundary)
    non_manifold = sum(1 for e in bm.edges if not e.is_manifold and not e.is_boundary)
    centers = Counter(tuple(round(c, 4) for c in f.calc_center_median()) for f in bm.faces)
    zfight = sum(cnt - 1 for cnt in centers.values() if cnt > 1)
    seen, islands = set(), 0
    for f in bm.faces:
        if f.index in seen:
            continue
        islands += 1
        stack = [f]
        seen.add(f.index)
        while stack:
            cur = stack.pop()
            for e in cur.edges:
                for nf in e.link_faces:
                    if nf.index not in seen:
                        seen.add(nf.index)
                        stack.append(nf)
    inverted = open_edges == 0 and len(bm.faces) > 0 and bm.calc_volume(signed=True) < -1e-6
    verts = len(bm.verts)
    bm.free()
    warns = []
    if zfight > 0:
        warns.append(f"{obj.name}: {zfight} overlapping/Z-fighting faces")
    if inverted:
        warns.append(f"{obj.name}: inverted normals (signed volume < 0)")
    if non_manifold > 0:
        warns.append(f"{obj.name}: {non_manifold} non-manifold edges")
    if open_edges > 0:
        warns.append(f"{obj.name}: {open_edges} open boundary edges")
    if islands > 1:
        warns.append(f"{obj.name}: {islands} separate mesh islands (check floating parts)")
    return {
        "verts": verts, "tris": tris, "open_edges": open_edges,
        "non_manifold": non_manifold, "zfight": zfight, "islands": islands,
        "inverted": inverted, "warnings": warns,
    }


def _build_lods(src, ratios=(0.5, 0.25, 0.125)):
    """Create <name>_LOD1..N copies sharing Sollumz materials, hidden by default."""
    lods = []
    for idx, ratio in enumerate(ratios, start=1):
        lod = src.copy()
        lod.data = src.data.copy()
        lod.name = lod.data.name = f"{src.name}_LOD{idx}"
        for col in src.users_collection:
            col.objects.link(lod)
        dec = lod.modifiers.new(f"LOD{idx}", "DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = ratio
        dec.use_collapse_triangulate = True
        with bpy.context.temp_override(object=lod, active_object=lod,
                                       selected_objects=[lod], selected_editable_objects=[lod]):
            bpy.ops.object.modifier_apply(modifier=dec.name)
        lod.hide_viewport = True
        lod.hide_render = True
        tris = sum(max(len(p.vertices) - 2, 0) for p in lod.data.polygons)
        lods.append({"level": idx, "name": lod.name, "verts": len(lod.data.vertices), "tris": tris})
    return lods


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

    qa_report = {}
    qa_warnings = []
    lods_made = []
    make_lods = bool(request.get("make_lods"))
    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for obj in mesh_objs:
        q = _mesh_qa(obj)
        qa_report[obj.name] = q
        qa_warnings.extend(q["warnings"])
        if make_lods:
            lods_made.extend(_build_lods(obj))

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
            "skipped": sorted(set(skipped)),
            "lods": lods_made,
            "qa": qa_report,
            "qa_warnings": qa_warnings}


def main():
    request = json.loads(Path(sys.argv[sys.argv.index("--") + 1]).read_text(encoding="utf-8"))
    try:
        print(json.dumps({"result": convert(request)}), flush=True)
    except Exception as exc:                      # told to the hub as the artist sees it
        traceback.print_exc()
        print(json.dumps({"error": str(exc) or exc.__class__.__name__}), flush=True)
        sys.exit(1)


main()
