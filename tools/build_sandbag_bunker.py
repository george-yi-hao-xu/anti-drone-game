"""Generate the editable bunker sandbag ring, GLB export, and preview render."""

from __future__ import annotations

import math
import random
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector


ROOT = Path(__file__).resolve().parents[1]
ART_DIR = ROOT / "art" / "blender"
MODEL_DIR = ROOT / "src" / "resources" / "models"
BLEND_PATH = ART_DIR / "sandbag-bunker.blend"
PREVIEW_PATH = ART_DIR / "sandbag-bunker-preview.png"
GLB_PATH = MODEL_DIR / "sandbag-bunker.glb"

RING_RADIUS = 6.82
BAGS_PER_COURSE = 44
COURSE_HEIGHTS = (0.105, 0.272, 0.439)
LONGITUDINAL_SEGMENTS = 8
CROSS_SEGMENTS = 12


def material(name: str, color: tuple[float, float, float, float], roughness: float = 0.96):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    return mat


def superellipse_component(value: float, exponent: float) -> float:
    if abs(value) < 1e-8:
        return 0.0
    return math.copysign(abs(value) ** exponent, value)


def bag_cross_section(theta: float, half_width: float, half_height: float, taper: float):
    cosine = math.cos(theta)
    sine = math.sin(theta)
    radial = half_width * superellipse_component(cosine, 0.56) * taper
    vertical = half_height * superellipse_component(sine, 0.63) * taper

    # Sandbags settle into a flatter base and spread slightly in the lower half.
    if vertical < 0:
        vertical = max(vertical, -half_height * 0.78)
        radial *= 1.07

    return radial, vertical


def append_sandbag(
    vertices: list[tuple[float, float, float]],
    faces: list[tuple[int, ...]],
    face_materials: list[int],
    transform: Matrix,
    length: float,
    width: float,
    height: float,
    material_index: int,
    seam_material_index: int,
):
    first_vertex = len(vertices)
    half_length = length / 2
    half_width = width / 2
    half_height = height / 2

    for longitudinal_index in range(LONGITUDINAL_SEGMENTS + 1):
        progress = longitudinal_index / LONGITUDINAL_SEGMENTS
        longitudinal = progress * 2 - 1
        # Pinched ends plus a softly overfilled center make this read as fabric.
        taper = 0.64 + 0.36 * math.sin(progress * math.pi) ** 0.34
        x = longitudinal * half_length
        for cross_index in range(CROSS_SEGMENTS):
            theta = cross_index / CROSS_SEGMENTS * math.tau
            y, z = bag_cross_section(theta, half_width, half_height, taper)
            point = transform @ Vector((x, y, z, 1))
            vertices.append(tuple(point.xyz))

    for longitudinal_index in range(LONGITUDINAL_SEGMENTS):
        ring_start = first_vertex + longitudinal_index * CROSS_SEGMENTS
        next_ring_start = ring_start + CROSS_SEGMENTS
        for cross_index in range(CROSS_SEGMENTS):
            next_cross = (cross_index + 1) % CROSS_SEGMENTS
            faces.append(
                (
                    ring_start + cross_index,
                    next_ring_start + cross_index,
                    next_ring_start + next_cross,
                    ring_start + next_cross,
                )
            )
            face_materials.append(material_index)

    for end_index, reverse in ((0, True), (LONGITUDINAL_SEGMENTS, False)):
        x = (-half_length, half_length)[end_index > 0]
        center = transform @ Vector((x, 0, 0, 1))
        center_index = len(vertices)
        vertices.append(tuple(center.xyz))
        ring_start = first_vertex + end_index * CROSS_SEGMENTS
        for cross_index in range(CROSS_SEGMENTS):
            next_cross = (cross_index + 1) % CROSS_SEGMENTS
            triangle = (center_index, ring_start + cross_index, ring_start + next_cross)
            faces.append(tuple(reversed(triangle)) if reverse else triangle)
            face_materials.append(material_index)

    # A raised band around the middle suggests the sewn sack seam.
    seam_start = len(vertices)
    for seam_side in (-1, 1):
        x = seam_side * 0.018
        for cross_index in range(CROSS_SEGMENTS):
            theta = cross_index / CROSS_SEGMENTS * math.tau
            y, z = bag_cross_section(theta, half_width, half_height, 1.025)
            point = transform @ Vector((x, y, z, 1))
            vertices.append(tuple(point.xyz))

    for cross_index in range(CROSS_SEGMENTS):
        next_cross = (cross_index + 1) % CROSS_SEGMENTS
        faces.append(
            (
                seam_start + cross_index,
                seam_start + CROSS_SEGMENTS + cross_index,
                seam_start + CROSS_SEGMENTS + next_cross,
                seam_start + next_cross,
            )
        )
        face_materials.append(seam_material_index)


def create_sandbag_ring():
    rng = random.Random(2077)
    vertices: list[tuple[float, float, float]] = []
    faces: list[tuple[int, ...]] = []
    face_materials: list[int] = []

    bag_materials = [
        material("Canvas Khaki", (0.34, 0.30, 0.20, 1)),
        material("Canvas Olive", (0.27, 0.28, 0.18, 1)),
        material("Canvas Dust", (0.42, 0.37, 0.24, 1)),
        material("Canvas Dark", (0.24, 0.23, 0.15, 1)),
    ]
    seam_mat = material("Canvas Seams", (0.19, 0.17, 0.11, 1), 1.0)

    for course_index, center_z in enumerate(COURSE_HEIGHTS):
        angular_offset = 0.5 if course_index % 2 else 0.0
        for bag_index in range(BAGS_PER_COURSE):
            angle = (bag_index + angular_offset) / BAGS_PER_COURSE * math.tau
            angle += math.radians(rng.uniform(-0.8, 0.8))
            radius = RING_RADIUS + rng.uniform(-0.025, 0.025)
            location = Vector(
                (
                    math.sin(angle) * radius,
                    -math.cos(angle) * radius,
                    center_z + rng.uniform(-0.007, 0.007),
                )
            )
            rotation = Euler(
                (
                    math.radians(rng.uniform(-1.4, 1.4)),
                    math.radians(rng.uniform(-1.2, 1.2)),
                    angle + math.radians(rng.uniform(-1.0, 1.0)),
                ),
                "XYZ",
            )
            transform = Matrix.LocRotScale(location, rotation.to_quaternion(), Vector((1, 1, 1)))
            append_sandbag(
                vertices,
                faces,
                face_materials,
                transform,
                length=rng.uniform(0.92, 1.00),
                width=rng.uniform(0.45, 0.50),
                height=rng.uniform(0.205, 0.222),
                material_index=(bag_index + course_index * 2 + rng.randrange(3)) % len(bag_materials),
                seam_material_index=len(bag_materials),
            )

    mesh = bpy.data.meshes.new("SandbagBunkerMesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.clear()
    for mat in (*bag_materials, seam_mat):
        mesh.materials.append(mat)
    for polygon, material_index in zip(mesh.polygons, face_materials, strict=True):
        polygon.material_index = material_index
        polygon.use_smooth = True
    mesh.update()

    bunker = bpy.data.objects.new("SandbagBunker", mesh)
    bpy.context.collection.objects.link(bunker)
    bunker["inner_clearance_radius_m"] = 6.55
    bunker["design_eye_height_m"] = 0.8
    bunker["generator"] = "tools/build_sandbag_bunker.py"
    return bunker


def look_at(camera, target: Vector):
    direction = target - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def add_preview_scene():
    ground_mat = material("Preview Ground", (0.06, 0.09, 0.055, 1), 0.98)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=11, depth=0.12, location=(0, 0, -0.08))
    ground = bpy.context.object
    ground.name = "PreviewGround"
    ground.data.materials.append(ground_mat)

    bpy.ops.object.light_add(type="AREA", location=(-4, -6, 9))
    key = bpy.context.object
    key.name = "PreviewKey"
    key.data.energy = 1350
    key.data.shape = "DISK"
    key.data.size = 7

    bpy.ops.object.light_add(type="AREA", location=(7, 3, 4))
    fill = bpy.context.object
    fill.name = "PreviewFill"
    fill.data.energy = 650
    fill.data.size = 5
    look_at(fill, Vector((0, 0, 0.3)))

    bpy.ops.object.camera_add(location=(10.5, -12.5, 6.8))
    camera = bpy.context.object
    camera.name = "PreviewCamera"
    camera.data.lens = 54
    look_at(camera, Vector((0, 0, 0.28)))
    bpy.context.scene.camera = camera

    world = bpy.context.scene.world or bpy.data.worlds.new("Preview World")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.055, 0.075, 0.09, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.38


def main():
    ART_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)

    bunker = create_sandbag_ring()
    add_preview_scene()

    bpy.context.scene.render.engine = "BLENDER_EEVEE"
    bpy.context.scene.render.resolution_x = 1000
    bpy.context.scene.render.resolution_y = 700
    bpy.context.scene.render.resolution_percentage = 100
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.filepath = str(PREVIEW_PATH)
    bpy.context.scene.render.film_transparent = False
    bpy.context.scene.view_settings.look = "AgX - Medium High Contrast"
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    bpy.ops.render.render(write_still=True)

    bpy.ops.object.select_all(action="DESELECT")
    bunker.select_set(True)
    bpy.context.view_layer.objects.active = bunker
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
    )

    dimensions = bunker.dimensions
    print(
        f"Built {BLEND_PATH}\nExported {GLB_PATH}\nRendered {PREVIEW_PATH}\n"
        f"Dimensions: {dimensions.x:.3f} x {dimensions.y:.3f} x {dimensions.z:.3f} m\n"
        f"Vertices: {len(bunker.data.vertices)}, polygons: {len(bunker.data.polygons)}"
    )


if __name__ == "__main__":
    main()
