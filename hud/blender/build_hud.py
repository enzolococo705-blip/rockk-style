# ROCKK STYLE - HUD mesh builder (Blender 4.5 LTS / 5.x)
# Builds the HUD as 14 mesh objects: HUD_ROOT + 13 buttons named BTN_*.
# The UV map of every face is a planar projection on the atlas texture.
# Usage:
#   blender -b --factory-startup -P build_hud.py
#   blender -b --factory-startup -P build_hud.py -- --no-render
# Outputs (this folder): rockk_hud.blend, rockk_hud.dae (Blender 4.x only),
#                        rockk_hud.glb, preview.png
import os
import sys
import json

import bpy
import bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
HUD_DIR = os.path.dirname(HERE)
LAYOUT_PATH = os.path.join(HUD_DIR, "layout.json")
ATLAS_PATH = os.path.normpath(os.path.join(HUD_DIR, "textures", "rockk_hud_atlas.png"))
BLEND_PATH = os.path.join(HERE, "rockk_hud.blend")
DAE_PATH = os.path.join(HERE, "rockk_hud.dae")
GLB_PATH = os.path.join(HERE, "rockk_hud.glb")
PREVIEW_PATH = os.path.join(HERE, "preview.png")

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DO_RENDER = "--no-render" not in ARGS


def call_op(op, **kwargs):
    """Call an operator with only the keyword arguments this Blender version supports."""
    props = set(op.get_rna_type().properties.keys())
    return op(**{k: v for k, v in kwargs.items() if k in props})


def make_material(image):
    mat = bpy.data.materials.new("rockk_hud_atlas")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emi = nt.nodes.new("ShaderNodeEmission")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Linear"
    nt.links.new(tex.outputs["Color"], emi.inputs["Color"])
    nt.links.new(emi.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_slab(name, cx, cy, w, h, z0, z1, bevel, mat, pw, ph):
    """Box slab with bevel, planar UV projection on the HUD atlas."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = v.co.x * w + cx
        v.co.y = v.co.y * h + cy
        v.co.z = (v.co.z + 0.5) * (z1 - z0) + z0
    if bevel > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel,
            offset_type="OFFSET",
            segments=2,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = ((co.x + pw / 2.0) / pw, (co.y + ph / 2.0) / ph)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def select_only(objects, active):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = active


def main():
    if not os.path.isfile(ATLAS_PATH):
        raise SystemExit("Atlante mancante: " + ATLAS_PATH + " (esegui prima textures/make-hud-texture.ps1)")
    with open(LAYOUT_PATH, "r", encoding="utf-8") as f:
        layout = json.load(f)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    pw = float(layout["plate"]["w"])
    ph = float(layout["plate"]["h"])
    pt = float(layout["plate"]["thickness"])
    btn_t = float(layout["buttonThickness"])
    atlas_w = int(layout["atlas"]["w"])
    atlas_h = int(layout["atlas"]["h"])

    image = bpy.data.images.load(ATLAS_PATH)
    mat = make_material(image)

    meshes = []
    root = make_slab("HUD_ROOT", 0.0, 0.0, pw, ph, -pt, 0.0, 0.003, mat, pw, ph)
    meshes.append(root)
    buttons = []
    for b in layout["buttons"]:
        ob = make_slab(str(b["name"]), float(b["x"]), float(b["y"]), float(b["w"]), float(b["h"]),
                       0.0, btn_t, 0.0022, mat, pw, ph)
        meshes.append(ob)
        buttons.append(ob)

    # Camera: orthographic, top view, framed on the HUD plate.
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = pw * 1.04
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (0.0, 0.0, 0.5)
    cam.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam

    # Render settings: flat emission colors, exact texture colors.
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.film_transparent = False
    scene.render.resolution_x = atlas_w
    scene.render.resolution_y = atlas_h
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    try:
        scene.view_settings.view_transform = "Standard"
        scene.view_settings.look = "None"
    except Exception:
        pass
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs[0].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs[1].default_value = 0.0
    scene.world = world

    # Save .blend
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

    # COLLADA export (Second Life static preset settings) - Blender 4.x only.
    # Blender 5.0 removed COLLADA: there we export .glb only.
    made_dae = False
    try:
        select_only(meshes, root)
        call_op(
            bpy.ops.wm.collada_export,
            filepath=DAE_PATH,
            apply_modifiers=True,
            export_mesh_type=0,
            export_mesh_type_selection="view",
            selected=True,
            include_children=False,
            include_armatures=False,
            include_shapekeys=False,
            deform_bones_only=False,
            active_uv_only=True,
            use_texture_copies=True,
            triangulate=True,
            use_object_instantiation=False,
            sort_by_name=True,
            open_sim=False,
        )
        made_dae = os.path.isfile(DAE_PATH)
    except (KeyError, AttributeError, RuntimeError) as ex:
        print("Collada export non disponibile in questo Blender:", ex)
        made_dae = False

    # glTF export (Second Life 2025+ viewers).
    select_only(meshes, root)
    call_op(
        bpy.ops.export_scene.gltf,
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        export_image_format="AUTO",
    )

    # Preview render
    if DO_RENDER:
        scene.render.filepath = PREVIEW_PATH
        bpy.ops.render.render(write_still=True)

    print("ROCKK HUD build done")
    print("  objects: %d (root + %d buttons)" % (len(meshes), len(buttons)))
    print("  blend  : %s" % (BLEND_PATH if os.path.isfile(BLEND_PATH) else "MISSING"))
    print("  dae    : %s" % (DAE_PATH if made_dae else "not exported (Collada not available in this Blender)"))
    print("  glb    : %s" % (GLB_PATH if os.path.isfile(GLB_PATH) else "MISSING"))
    print("  preview: %s" % (PREVIEW_PATH if os.path.isfile(PREVIEW_PATH) else "not rendered"))


main()
