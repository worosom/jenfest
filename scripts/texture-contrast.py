# Checks text contrast on each texture: python3 scripts/texture-contrast.py scripts/texture-contrast.json
# Keep the overlays and colours in texture-contrast.json in step with src/index.css.
# Worst-case contrast of each text colour against its material, sampling the texture's darkest/lightest 5%.
import sys, numpy as np
from PIL import Image
def lin(c):
    c = c/255.0
    return np.where(c<=0.04045, c/12.92, ((c+0.055)/1.055)**2.4)
def lum(rgb):
    l = lin(rgb); return 0.2126*l[...,0]+0.7152*l[...,1]+0.0722*l[...,2]
def hexrgb(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def material(tex, overlays, scale=None):
    im = np.asarray(Image.open(f'public/textures/{tex}.webp').convert('RGB'),float)
    for (r,g,b,a) in overlays:
        im = im*(1-a) + np.array([r,g,b])*a
    return lum(im)
def ratio(a,b):
    hi,lo = max(a,b),min(a,b); return (hi+0.05)/(lo+0.05)
def report(name, L, texts):
    p5,p50,p95 = np.percentile(L,[5,50,95])
    for tname, hexc in texts:
        t = lum(hexrgb(hexc)[None,None,:])[0,0]
        worst = min(ratio(t,p5), ratio(t,p95))
        flag = 'OK ' if worst>=4.5 else ('meh' if worst>=3 else 'BAD')
        print(f'{flag} {name:14} {tname:22} worst {worst:4.1f}  median {ratio(t,p50):4.1f}')
import json; cfg=json.load(open(sys.argv[1]))
for m in cfg: report(m['name'], material(m['tex'], m['overlays']), m['texts'])
