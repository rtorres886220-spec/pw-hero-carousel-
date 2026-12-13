"""Procedural studio environment: rectangular softboxes painted into an equirectangular
light map, the way a photographed studio HDRI is built, but every panel is placed by number.
A box is a flat rectangle seen from the subject: centre direction (az, el in degrees,
az 0 = +X, 90 = +Y), angular half-size (hw, hh), brightness with a gradient across it,
and an edge that is crisp (a real diffuser has a hard frame)."""
import math
import numpy as np


def _dirs(W, H):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H          # row 0 = bottom (Blender pixel order)
    az = math.pi - 2 * math.pi * u
    el = (v - 0.5) * math.pi
    AZ, EL = np.meshgrid(az, el)
    return np.stack([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)], -1)


def _unit(az, el):
    a, e = math.radians(az), math.radians(el)
    return np.array([math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)])


def paint(boxes, W=4096, ground=0.0, sky=0.0, warm=(1.0, 1.0, 1.0)):
    H = W // 2
    D = _dirs(W, H)
    env = np.zeros((H, W, 3), np.float32)
    # faint ambient so nothing reflects as a dead hole (real studios are never perfectly black)
    el = np.degrees(np.arcsin(np.clip(D[..., 2], -1, 1)))[..., None]
    gnd = np.clip((2.0 - el) / 30.0, 0, 1) ** 1.5          # soft ramp, no hard horizon line
    sk = np.clip((el - 10.0) / 60.0, 0, 1)
    env += (ground * gnd + sky * sk).astype(np.float32)
    px = 2 * math.pi / W                  # one pixel, in radians, for anti-aliased edges
    for b in boxes:
        c = _unit(b['az'], b['el'])
        # local frame: t1 horizontal, t2 "up" across the panel, then roll
        upv = np.array([0, 0, 1.0]) if abs(c[2]) < 0.95 else np.array([1.0, 0, 0])
        t1 = np.cross(upv, c); t1 /= np.linalg.norm(t1)
        t2 = np.cross(c, t1)
        r = math.radians(b.get('roll', 0))
        t1, t2 = t1 * math.cos(r) + t2 * math.sin(r), -t1 * math.sin(r) + t2 * math.cos(r)
        dc = D @ c
        front = dc > 1e-3
        a = np.where(front, (D @ t1) / np.maximum(dc, 1e-3), 9)
        bb = np.where(front, (D @ t2) / np.maximum(dc, 1e-3), 9)
        ta, tb = math.tan(math.radians(b['hw'])), math.tan(math.radians(b['hh']))
        soft = b.get('edge', 1.5) * px
        ma = np.clip((ta - np.abs(a)) / soft + 0.5, 0, 1)
        mb = np.clip((tb - np.abs(bb)) / soft + 0.5, 0, 1)
        m = ma * mb
        # gradient across the panel: s goes 0..1 along the chosen axis
        g = b.get('grad', ['b', 1.0, 1.0, 1.0])
        s = (np.clip(a / ta, -1, 1) if g[0] == 'a' else np.clip(bb / tb, -1, 1)) * 0.5 + 0.5
        lvl = g[1] + (g[2] - g[1]) * s ** g[3]
        # real diffusers are slightly hotter in the middle and fall off toward the frame
        hot = b.get('hot', 0.15)
        rad = np.sqrt((np.clip(a / ta, -1, 1)) ** 2 + (np.clip(bb / tb, -1, 1)) ** 2) / math.sqrt(2)
        lvl = lvl * (1 - hot * rad ** 2)
        col = np.array(b.get('color', warm), np.float32)
        env += (m * lvl * b['s'])[..., None] * col
    return env


def install(bpy, world, env, strength=1.0, diffuse=True):
    H, W, _ = env.shape
    img = bpy.data.images.new('studio_env', W, H, float_buffer=True, alpha=True)
    rgba = np.concatenate([env, np.ones((H, W, 1), np.float32)], -1)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tex = nt.nodes.new('ShaderNodeTexEnvironment')
    tex.image = img
    tex.interpolation = 'Cubic'
    nt.links.new(tex.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    world.cycles_visibility.camera = False
    world.cycles_visibility.diffuse = diffuse
    return img
