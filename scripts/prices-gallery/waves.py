"""Prices page backdrop, wave pass: layered black lacquer sheets with rolled, rounded
edges, lit by the same procedural studio that was matched to the owner's glossy
sphere reference. Each sheet carries rows of tiny lamp lenses; the render shows
them switched off, and the page lights them live. Writes the plate and a JSON of
every visible lamp (screen position, perspective shape, wave parameters).
No haze, no bloom, no grain."""
import argparse, json, math, os, sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_env

ap = argparse.ArgumentParser()
ap.add_argument('--variant', default='desktop')
ap.add_argument('--w', type=int, default=960)
ap.add_argument('--h', type=int, default=600)
ap.add_argument('--samples', type=int, default=32)
ap.add_argument('--out', required=True)
ap.add_argument('--lamps', default='')
ap.add_argument('--envw', type=int, default=2048)
ap.add_argument('--exposure', type=float, default=0.0)
ap.add_argument('--envcfg', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'studio_waves.json'))
ap.add_argument('--dx', type=float, default=0.05)
ap.add_argument('--norender', type=int, default=0)
ap.add_argument('--lenscoat', type=float, default=0.35)
ap.add_argument('--camz', type=float, default=-0.6)
ap.add_argument('--seed', type=int, default=7)
ap.add_argument('--pcamz', type=float, default=-0.2)
ap.add_argument('--pcamx', type=float, default=0.9)
ap.add_argument('--camx', type=float, default=0.0)
ap.add_argument('--lensspec', type=float, default=0.25)
args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = args.samples
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.005
sc.cycles.use_denoising = True
try:
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    sc.cycles.denoising_prefilter = 'ACCURATE'
    sc.cycles.denoising_quality = 'HIGH'
except Exception:
    pass
sc.cycles.max_bounces = 8
sc.cycles.glossy_bounces = 6
sc.cycles.caustics_reflective = False
sc.cycles.caustics_refractive = False
sc.cycles.sample_clamp_indirect = 8.0
sc.cycles.filter_width = 1.2
sc.render.resolution_x, sc.render.resolution_y = args.w, args.h
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = args.exposure
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_depth = '16'
sc.render.image_settings.color_mode = 'RGB'

world = bpy.data.worlds.new('W')
sc.world = world
ecfg = json.load(open(args.envcfg))
env = studio_env.paint(ecfg['boxes'], W=args.envw, ground=ecfg.get('ground', 0), sky=ecfg.get('sky', 0))
studio_env.install(bpy, world, env)

# ---- materials: the sphere's lacquer, unchanged; smoked-glass lamp lenses
lac = bpy.data.materials.new('lacquer'); lac.use_nodes = True
p = lac.node_tree.nodes['Principled BSDF']
p.inputs['Base Color'].default_value = (0.006, 0.006, 0.007, 1)
p.inputs['Roughness'].default_value = 0.35
p.inputs['Specular IOR Level'].default_value = 0.12
p.inputs['Coat Weight'].default_value = 1.0
p.inputs['Coat Roughness'].default_value = 0.0
p.inputs['Coat IOR'].default_value = 1.5

lens = bpy.data.materials.new('lens'); lens.use_nodes = True
q = lens.node_tree.nodes['Principled BSDF']
q.inputs['Base Color'].default_value = (0.012, 0.016, 0.02, 1)
q.inputs['Roughness'].default_value = 0.05
q.inputs['Specular IOR Level'].default_value = args.lensspec
q.inputs['Coat Weight'].default_value = args.lenscoat
q.inputs['Coat Roughness'].default_value = 0.0

# ---- the layered sheets
N = 9             # layers, back (k=0, top) to front (k=N-1, bottom)
SP = 2.05         # vertical spacing between edges
ZTOP = 8.3        # edge of the back layer (above every frame)
RR = 0.07         # rolled-edge radius
LEAN, LEAN_S = 0.42, 0.85   # how far the face leans back toward the edge, and over what depth
XMAX = 9.5
rng = np.random.default_rng(args.seed)
PH = [(rng.uniform(0, 2 * math.pi), rng.uniform(0, 2 * math.pi), rng.uniform(0, 2 * math.pi)) for _ in range(N)]


def edge(k, x):
    """Top edge height of layer k: two swells plus a slow drift, so bands pinch and widen."""
    a, b, c = PH[k]
    return (ZTOP - k * SP + 0.55 * np.sin(2 * math.pi * x / 13.0 + 0.45 * a)
            + 0.20 * np.sin(2 * math.pi * x / 5.6 + b) + 0.05 * np.sin(2 * math.pi * x / 2.7 + c))


def ylayer(k):
    return -k * 0.32


def amp(k):
    return 0.16 + 0.04 * math.sin(k * 1.7)


def face_y(k, x, z):
    """Depth of layer k's front face at (x, z): a sideways swell plus a lean-back toward the edge."""
    a, b, c = PH[k]
    e = edge(k, x)
    d = np.minimum(z - e, 0.0)
    return ylayer(k) + amp(k) * np.sin(2 * math.pi * x / 9.0 + b) + LEAN * np.exp(d / LEAN_S)


def face_point(k, x, z):
    return np.array([x, face_y(k, x, z), z])


def face_frame(k, x, z, h=1e-3):
    p0 = face_point(k, x, z)
    tx = face_point(k, x + h, z) - face_point(k, x - h, z)
    tz = face_point(k, x, z + h) - face_point(k, x, z - h)
    tx /= np.linalg.norm(tx); tz /= np.linalg.norm(tz)
    n = np.cross(tz, tx); n /= np.linalg.norm(n)       # points toward the camera (-Y)
    if n[1] > 0:
        n = -n
    tz = np.cross(tx, n); tz /= np.linalg.norm(tz)
    if tz[2] < 0:
        tz = -tz
    return p0, tx, tz, n


def build_layer(k):
    xs = np.arange(-XMAX, XMAX + 1e-9, args.dx)
    nf, nr = 64, 18
    depth = SP * 2.6
    cols = []
    for x in xs:
        e = float(edge(k, x))
        ds = depth * (np.arange(nf + 1)[::-1] / nf) ** 2.2       # dense near the edge
        zf = e - ds
        pts = [face_point(k, x, z) for z in zf]
        # rolled edge: an arc that leaves the face tangentially and turns over the top
        top = pts[-1]
        dz = 1e-3
        dydz = (face_y(k, x, e) - face_y(k, x, e - dz)) / dz
        T = np.array([0.0, dydz, 1.0]); T /= np.linalg.norm(T)
        Nn = np.array([0.0, -T[2], T[1]])                      # toward camera in the y-z plane
        C = top - RR * Nn
        for i in range(1, nr + 1):
            th = math.pi * i / nr
            pts.append(C + RR * (Nn * math.cos(th) + T * math.sin(th)))
        # a short back face so the roll reads as a thick sheet
        last = pts[-1]
        for j in range(1, 4):
            pts.append(last + np.array([0, 0, -0.12 * j]))
        cols.append(pts)
    V = np.array(cols)                         # (nx, nrow, 3)
    nx, nrow, _ = V.shape
    idx = np.arange(nx * nrow).reshape(nx, nrow)
    quads = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(f'layer{k}')
    me.from_pydata(V.reshape(-1, 3).tolist(), [], quads.tolist())
    me.update()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.shade_smooth()
    o = bpy.data.objects.new(f'layer{k}', me)
    sc.collection.objects.link(o)
    o.data.materials.append(lac)
    return o


layers = [build_layer(k) for k in range(N)]

# ---- lamp lenses: rows that follow each edge, in organic fields
DX, DR, R0 = 0.17, 0.165, 0.30
LR, LH = 0.026, 0.012


def field(k, x):
    """How many rows of lamps layer k carries at x (0..ROWS), a slow organic swell."""
    a, b, c = PH[k]
    v = 0.5 + 0.5 * math.sin(2 * math.pi * x / 7.7 + 1.3 * a) * math.cos(2 * math.pi * x / 13.1 + c)
    return v


lamps = []
for k in range(N):
    rows = 7 if k % 3 else 9
    xs = np.arange(-XMAX + 0.4, XMAX - 0.4, DX)
    for x in xs:
        n_rows = int(round(rows * min(1.0, max(0.0, (field(k, x) - 0.12) / 0.7))))
        for r in range(n_rows):
            e = float(edge(k, x))
            z = e - R0 - r * DR
            p0, tx, tz, n = face_frame(k, x, z)
            lamps.append(dict(k=k, r=r, x=float(x), p=p0, tx=tx, tz=tz, n=n))
print('lamps placed', len(lamps))

# one mesh for every lens: a shallow dome sitting on the face
seg, rings = 14, 4
verts, faces = [], []
for L in lamps:
    base = len(verts)
    p0, tx, tz, n = L['p'], L['tx'], L['tz'], L['n']
    verts.append((p0 + n * LH).tolist())
    for ri in range(1, rings + 1):
        phi = (math.pi / 2) * ri / rings
        rad, hh = LR * math.sin(phi), LH * math.cos(phi)
        for si in range(seg):
            th = 2 * math.pi * si / seg
            verts.append((p0 + tx * rad * math.cos(th) + tz * rad * math.sin(th) + n * hh - n * 0.002).tolist())
    for si in range(seg):
        faces.append((base, base + 1 + si, base + 1 + (si + 1) % seg))
    for ri in range(rings - 1):
        r0, r1 = base + 1 + ri * seg, base + 1 + (ri + 1) * seg
        for si in range(seg):
            faces.append((r0 + si, r1 + si, r1 + (si + 1) % seg, r0 + (si + 1) % seg))
me = bpy.data.meshes.new('lenses'); me.from_pydata(verts, [], faces); me.update(); me.shade_smooth()
lo = bpy.data.objects.new('lenses', me); sc.collection.objects.link(lo); lo.data.materials.append(lens)

# ---- camera
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd)
sc.collection.objects.link(cam); sc.camera = cam
CAMY = -15.5
cam.location = (0.0, CAMY, 0.0)
cam.rotation_euler = (math.radians(90), 0, 0)
if args.variant == 'phone':
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 25.5
    cam.location = (args.pcamx, CAMY, args.pcamz)
else:
    cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36; cd.lens = 44
    cam.location = (args.camx, CAMY, args.camz)

bpy.context.view_layer.update()

# ---- lamp export: visible lamps only, in plate pixels, with their perspective ellipse
if args.lamps:
    dg = bpy.context.evaluated_depsgraph_get()
    W, H = args.w, args.h
    camloc = cam.matrix_world.translation.copy()

    def px(co):
        v = world_to_camera_view(sc, cam, Vector(co))
        return np.array([v.x * W, (1 - v.y) * H]), v.z

    out = []
    for L in lamps:
        top = L['p'] + L['n'] * LH
        c, depth = px(L['p'])
        if depth <= 0 or not (-20 < c[0] < W + 20 and -20 < c[1] < H + 20):
            continue
        d = Vector(top) - camloc
        dist = d.length
        hit, loc, nrm, _, obj, _ = sc.ray_cast(dg, camloc, d.normalized(), distance=dist + 0.05)
        if not hit or (loc - Vector(top)).length > 0.02:
            continue
        a = px(L['p'] + L['tx'] * LR)[0] - c
        b = px(L['p'] + L['tz'] * LR)[0] - c
        facing = float(-np.dot(L['n'], (np.array(L['p']) - np.array(camloc)) / dist))
        out.append([round(c[0], 1), round(c[1], 1), round(a[0], 2), round(a[1], 2), round(b[0], 2), round(b[1], 2),
                    L['k'], L['r'], round(L['x'], 3), round(facing, 3)])
    json.dump({'w': W, 'h': H, 'fields': ['x', 'y', 'ax', 'ay', 'bx', 'by', 'layer', 'row', 'u', 'facing'],
               'lamps': out}, open(args.lamps, 'w'), separators=(',', ':'))
    print('lamps exported', len(out), 'of', len(lamps))

if not args.norender:
    sc.render.filepath = args.out
    bpy.ops.render.render(write_still=True)
    print('WROTE', args.out)
