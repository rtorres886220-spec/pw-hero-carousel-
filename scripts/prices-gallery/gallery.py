"""Prices page gallery scene: concrete monolith back-lit in a black room,
glass screens, glossy floor, low plinth with light leaking under it, stone."""
import argparse, math, sys
import bpy, bmesh
from mathutils import Vector, noise

ap = argparse.ArgumentParser()
ap.add_argument('--variant', default='desktop')
ap.add_argument('--w', type=int, default=640)
ap.add_argument('--h', type=int, default=400)
ap.add_argument('--samples', type=int, default=24)
ap.add_argument('--out', required=True)
ap.add_argument('--volume', type=float, default=0.0008)
ap.add_argument('--tilt', type=float, default=90.8)
ap.add_argument('--pool', type=float, default=900)
ap.add_argument('--glow', type=float, default=1.0)
ap.add_argument('--lens', type=float, default=16)
ap.add_argument('--camx', type=float, default=-1.6)
ap.add_argument('--camy', type=float, default=-2.6)
ap.add_argument('--camz', type=float, default=1.5)
ap.add_argument('--yaw', type=float, default=0)
args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = args.samples
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
try:
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
sc.cycles.max_bounces = 8
sc.cycles.transmission_bounces = 8
sc.cycles.volume_bounces = 0
sc.cycles.caustics_reflective = False
sc.cycles.caustics_refractive = False
sc.cycles.sample_clamp_indirect = 6.0
sc.render.resolution_x = args.w
sc.render.resolution_y = args.h
sc.render.resolution_percentage = 100
sc.render.threads_mode = 'AUTO'
for vt in ('AgX',):
    try:
        sc.view_settings.view_transform = vt
    except Exception:
        pass
for look in ('AgX - Medium High Contrast', 'AgX - Punchy', 'Medium High Contrast'):
    try:
        sc.view_settings.look = look
        break
    except Exception:
        continue
sc.view_settings.exposure = 0.0
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_depth = '8'
sc.render.image_settings.color_mode = 'RGB'

world = bpy.data.worlds.new('W')
sc.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0

WARM = (1.0, 0.80, 0.58, 1)       # daylight, pushed warm so it reads cream after tone mapping
CREAM = (1.0, 0.88, 0.72, 1)


def mat_principled(name, base, rough, spec=0.5, noise_scale=None, bump=0.0, rough_var=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = base
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = spec
    if noise_scale:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = noise_scale
        nz.inputs['Detail'].default_value = 12.0
        nz.inputs['Roughness'].default_value = 0.62
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        # Tonal variation in the base colour
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs['Factor'].default_value = 0.0
        nt.links.new(nz.outputs['Fac'], mix.inputs['Factor'])
        mix.inputs['A'].default_value = tuple(c * 0.7 for c in base[:3]) + (1,)
        mix.inputs['B'].default_value = tuple(min(1, c * 1.35) for c in base[:3]) + (1,)
        nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
        if rough_var:
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['To Min'].default_value = rough - rough_var
            mr.inputs['To Max'].default_value = rough + rough_var
            nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
            nt.links.new(mr.outputs['Result'], p.inputs['Roughness'])
        if bump:
            b = nt.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = bump
            b.inputs['Distance'].default_value = 0.02
            nt.links.new(nz.outputs['Fac'], b.inputs['Height'])
            nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def mat_emit(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = color
    e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs['Emission'], nt.nodes['Material Output'].inputs['Surface'])
    return m


def mat_glass(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.92, 0.95, 0.95, 1)
    p.inputs['Transmission Weight'].default_value = 1.0
    p.inputs['Roughness'].default_value = 0.04
    p.inputs['IOR'].default_value = 1.47
    return m


def box(name, size, loc, rot_z=0.0, mat=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.rotation_euler = (0, 0, math.radians(rot_z))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        bv = o.modifiers.new('bevel', 'BEVEL')
        bv.width = bevel
        bv.segments = 3
    if mat:
        o.data.materials.append(mat)
    return o


def area(name, loc, target, size, size_y, energy, color=WARM):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size = size
    ld.size_y = size_y
    ld.energy = energy
    ld.color = color[:3]
    try:
        ld.cycles.cast_shadow = True
    except Exception:
        pass
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    o.visible_glossy = False
    o.visible_transmission = False
    sc.collection.objects.link(o)
    return o


MX = 1.55
MY = 4.9
WY = 7.8
MH = 5.6
PX = -4.3
SX = -7.6
GLASS = [(4.3, 3.4), (5.2, 4.6), (6.0, 5.8)]

def spot(name, loc, target, energy, size_deg, blend, radius, color=WARM):
    ld = bpy.data.lights.new(name, 'SPOT')
    ld.energy = energy
    ld.spot_size = math.radians(size_deg)
    ld.spot_blend = blend
    ld.shadow_soft_size = radius
    ld.color = color[:3]
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    o.visible_glossy = False
    o.visible_transmission = False
    sc.collection.objects.link(o)
    return o


concrete = mat_principled('concrete', (0.085, 0.08, 0.072, 1), 0.78, 0.35, noise_scale=3.2, bump=0.18)
wall = mat_principled('wall', (0.022, 0.02, 0.019, 1), 0.9, 0.2, noise_scale=1.4, bump=0.06)
floor = mat_principled('floor', (0.02, 0.019, 0.018, 1), 0.16, 0.8, noise_scale=0.6, rough_var=0.07)
stone = mat_principled('stone', (0.02, 0.019, 0.018, 1), 0.8, 0.3, noise_scale=9.0, bump=0.12)
glass = mat_glass('glass')
matteblack = mat_principled('matteblack', (0.006, 0.006, 0.006, 1), 0.7, 0.3)
blackstone = mat_principled('blackstone', (0.008, 0.008, 0.008, 1), 0.22, 0.6, noise_scale=2.0, rough_var=0.06)
strip = mat_emit('strip', CREAM, 22.0)

# Room
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 4, 0))
f = bpy.context.active_object; f.scale = (60, 40, 1); f.data.materials.append(floor)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, WY, 8), rotation=(math.radians(90), 0, 0))
w = bpy.context.active_object; w.scale = (60, 16, 1); w.data.materials.append(wall)

# Monolith: front face turned slightly toward camera, edges bevelled to catch rim light
mono = box('monolith', (2.8, 2.8, MH), (MX, MY, MH / 2), rot_z=40, mat=concrete, bevel=0.045)

# Light hidden behind the monolith washing the back wall: the glowing halo
spot('halo', (MX - 0.1, WY - 0.9, MH - 0.5), (MX - 1.4, WY, MH + 0.7), 8800 * args.glow, 100, 1.0, 0.15)
spot('halo_edge', (MX + 0.2, WY - 1.0, MH - 1.2), (MX - 0.6, WY, MH * 0.45), 300 * args.glow, 28, 0.6, 0.15)
# Barn door under the hidden light: the glow gets a defined lower edge
bpy.ops.mesh.primitive_plane_add(size=1, location=(MX - 1.6, WY - 0.55, MH - 0.85))
door = bpy.context.active_object
door.scale = (5.0, 1.0, 1)
door.data.materials.append(matteblack)
door.visible_camera = False
door.visible_glossy = False
door.visible_transmission = False
area('halo_lo', (MX - 0.4, WY - 0.4, 0.3), (MX - 1.6, WY, 0.0), 1.2, 0.3, 70, WARM)
# Rim from behind and above along the top edges
area('top_rim', (MX, MY - 0.3, MH + 1.3), (MX, MY - 0.2, MH), 2.4, 2.4, 1100, CREAM)
# Faint fill from the front left so the shadowed face keeps its form
area('fill', (MX - 7.0, 0.0, 4.5), (MX - 0.8, MY, MH * 0.55), 3.0, 3.0, 22, CREAM)
# Soft key from the front right: gradient on the right-hand face
area('key', (MX + 6.0, 0.5, 8.0), (MX + 0.5, MY, MH * 0.8), 3.0, 4.0, 620, CREAM)

# Light line where the wall meets the floor behind the monolith

# Glass screens stepping back on the right
metal = mat_principled('metal', (0.6, 0.55, 0.5, 1), 0.22, 0.5)
metal.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1.0
for i, (x, y) in enumerate(GLASS):
    box(f'glass{i}', (2.4, 0.035, 3.6), (x, y, 1.8), rot_z=-64, mat=glass)
    a = math.radians(-64)
    ux, uy = math.cos(a), math.sin(a)
    for side in (-1, 1):
        box(f'glass{i}_edge{side}', (0.03, 0.045, 3.6), (x + side * 1.2 * ux, y + side * 1.2 * uy, 1.8), rot_z=-64, mat=metal)
    box(f'glass{i}_top', (2.43, 0.045, 0.03), (x, y, 3.6), rot_z=-64, mat=metal)
area('glass_side', (GLASS[-1][0] + 1.0, WY - 0.4, 3.6), (GLASS[-1][0] + 1.0, WY, 2.0), 2.4, 1.6, 300, WARM)

# Soft pool on the glossy floor around the monolith's base, from behind
area('floor_pool', (MX - 1.2, WY - 0.6, 1.2), (MX - 2.6, MY - 1.6, 0.0), 2.0, 1.0, args.pool, WARM)

# Haze so the light has air to travel through
if args.volume > 0:
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 4, 6))
    vol = bpy.context.active_object
    vol.scale = (40, 18, 12)
    vm = bpy.data.materials.new('haze'); vm.use_nodes = True
    vnt = vm.node_tree
    vnt.nodes.remove(vnt.nodes['Principled BSDF'])
    pv = vnt.nodes.new('ShaderNodeVolumePrincipled')
    pv.inputs['Density'].default_value = args.volume
    pv.inputs['Anisotropy'].default_value = 0.55
    vnt.links.new(pv.outputs['Volume'], vnt.nodes['Material Output'].inputs['Volume'])
    vol.data.materials.append(vm)
    vol.visible_camera = True

# Camera
cd = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cd)
sc.collection.objects.link(cam)
sc.camera = cam
if args.variant == 'phone':
    cd.lens = args.lens
    cam.location = (MX + args.camx, args.camy, args.camz)
    cam.rotation_euler = (math.radians(args.tilt), 0, math.radians(args.yaw))
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24
else:
    cd.lens = 28
    cam.location = (0.0, -5.5, 3.4)
    cam.rotation_euler = (math.radians(args.tilt), 0, 0)
    cd.sensor_fit = 'HORIZONTAL'
    cd.sensor_width = 36

from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update()
for name in ('monolith', 'glass0', 'glass1', 'glass2'):
    o = bpy.data.objects[name]
    pts = [world_to_camera_view(sc, cam, o.matrix_world @ v.co) for v in o.data.vertices]
    print('PROJ', name, 'x %.2f-%.2f' % (min(p.x for p in pts), max(p.x for p in pts)),
          'top %.2f bottom %.2f' % (1 - max(p.y for p in pts), 1 - min(p.y for p in pts)))
jn = world_to_camera_view(sc, cam, Vector((0, WY, 0)))
print('PROJ wall-floor junction from top %.2f' % (1 - jn.y))
sc.render.filepath = args.out
bpy.ops.render.render(write_still=True)
print('WROTE', args.out)
