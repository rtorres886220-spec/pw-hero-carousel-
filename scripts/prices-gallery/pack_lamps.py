"""Blender lamp export -> compact fixed-point JSON for the page (stride 10)."""
import json, sys
src = json.load(open(sys.argv[1]))
mul = [10, 10, 100, 100, 100, 100, 1, 1, 1000, 100]
d = []
for L in src['lamps']:
    d.extend(int(round(v * m)) for v, m in zip(L, mul))
json.dump({'w': src['w'], 'h': src['h'], 'stride': 10, 'd': d}, open(sys.argv[2], 'w'), separators=(',', ':'))
print(sys.argv[2], len(src['lamps']), 'lamps')
