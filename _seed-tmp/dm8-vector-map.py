"""Trace existing map artwork into scalable paths; never synthesize new geography.

Run from any directory. The existing dm7 outputs remain unchanged. This produces
one separate, file:// safe runtime manifest and an audit in the task preview.
"""
import base64
import hashlib
import io
import json
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'qunxiong-main-ui.design/assets'
TASK = ROOT / 'qunxiong-main-ui.design/preview/map-xianyang-20261016'
TASK.mkdir(parents=True, exist_ok=True)
SOURCES = {}


def read_image(path):
    raw = path.read_bytes()
    SOURCES[str(path.relative_to(ROOT))] = hashlib.sha256(raw).hexdigest()
    return np.array(Image.open(io.BytesIO(raw)).convert('RGBA'))


def outline(mask, epsilon=0.18):
    # Trace at 2x with interpolated edges, then simplify by < 0.2 map pixels.
    # Padding preserves ink touching a crop edge and closes holes explicitly.
    enlarged = cv2.resize(mask.astype(np.uint8) * 255, None, fx=2, fy=2,
                         interpolation=cv2.INTER_LINEAR)
    padded = np.pad(enlarged, 2)
    contours, _ = cv2.findContours((padded >= 128).astype(np.uint8),
                                   cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    parts = []
    for c in contours:
        if len(c) < 3:
            continue
        c = cv2.approxPolyDP(c, epsilon * 2, True).reshape(-1, 2)
        if len(c) < 3:
            continue
        xy = (c.astype(float) - 2 + .5) / 2
        parts.append('M' + 'L'.join(f'{x:g},{y:g}' for x, y in xy) + 'Z')
    return ''.join(parts)


def svg_image(rgba, levels=24):
    h, w = rgba.shape[:2]
    # RGB and alpha quantization is bounded and measured, unlike upsampling.
    # Palette tracing retains the actual artwork including holes and thin ink.
    im = Image.fromarray(rgba).quantize(colors=levels, method=Image.Quantize.FASTOCTREE)
    indices = np.array(im)
    palette = np.array(im.convert('RGBA'))
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">']
    for index in np.unique(indices):
        selected = indices == index
        color = palette[selected][0]
        if color[3] == 0:
            continue
        d = outline(selected)
        if not d:
            continue
        rgb = '#%02x%02x%02x' % tuple(color[:3])
        out.append(f'<path fill="{rgb}" fill-opacity="{color[3]/255:.5f}" fill-rule="evenodd" d="{d}"/>')
    out.append('</svg>')
    return ''.join(out), float(np.abs(rgba.astype(float) - palette.astype(float)).mean())


def uri(svg):
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()


def terrain_art(rgba):
    # Paper washes are continuous tone. Rebuild that soft color field with
    # scalable blurred tiles; trace only the actual ink, not palette boundaries.
    rgb = rgba[:, :, :3].astype(float)
    lum = rgb @ np.array([.2126, .7152, .0722])
    weight = (lum > 180).astype(float)
    den = ndimage.gaussian_filter(weight, 12)
    color = np.stack([ndimage.gaussian_filter(rgb[:, :, i] * weight, 12)
                      / np.maximum(den, .001) for i in range(3)], axis=2)
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">',
           '<rect width="1536" height="1024" fill="#ede5d3"/>',
           '<defs><filter id="paper" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="12"/></filter></defs><g filter="url(#paper)">']
    for y in range(-24, 1048, 24):
        for x in range(-24, 1560, 24):
            c = color[min(1023, max(0, y+12)), min(1535, max(0, x+12))]
            fill = '#%02x%02x%02x' % tuple(np.clip(c, 0, 255).astype(int))
            out.append(f'<rect x="{x}" y="{y}" width="25" height="25" fill="{fill}"/>')
    out.append('</g>')
    for threshold in [190, 170, 150, 130, 110, 90, 70, 50]:
        selected = lum < threshold
        c = np.median(rgb[selected & (lum >= threshold-20)], axis=0) if np.any(selected & (lum >= threshold-20)) else np.array([29, 28, 26])
        fill = '#%02x%02x%02x' % tuple(np.clip(c, 0, 255).astype(int))
        out.append(f'<path fill="{fill}" fill-rule="evenodd" d="{outline(selected, .28)}"/>')
    out.append('</svg>')
    return ''.join(out)


data_file = ASSETS / 'qx-map-data.js'
raw = data_file.read_bytes()
SOURCES[str(data_file.relative_to(ROOT))] = hashlib.sha256(raw).hexdigest()
data = json.loads(re.search(r'window.QXMAP_DATA=(.*);', raw.decode(), re.S).group(1))
mask = np.array(Image.open(io.BytesIO(base64.b64decode(data['mask'].split(',')[1]))))[:, :, 0]
atlas = read_image(ASSETS / 'qx-map-glyphs.png')
terrain = read_image(ASSETS / 'qx-map-terrain.png')
terrain_svg = terrain_art(terrain)
glyphs = {}
for it in data['items']:
    x, y, w, h = (it[k] for k in ['ax', 'ay', 'aw', 'ah'])
    # Four nested alpha bands retain the source brush weight and antialiasing.
    alpha = atlas[y:y+h, x:x+w, 3]
    bands = []
    for lo, opacity in [(16, .15), (80, .3), (144, .5), (208, .95)]:
        path = outline(alpha >= lo, .2)
        if path:
            bands.append([opacity, path])
    glyphs[f'{x},{y}'] = bands

regions = {str(r): outline(mask == r) for r in range(1, 33)}
components, count = ndimage.label(mask == 0)
sizes = np.bincount(components.ravel()); sizes[0] = 0
main_sea = components == sizes.argmax()
sea_path = outline(main_sea)

decor = {}
paths = [
    'ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets/waves/unit-crest-complete.png',
    'ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets/waves/unit-wavegroup-complete.png',
    'ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets-terrain/mountain-ink-a.png',
    'ui-visual-20261005/bitmaps/ui-map-combined-20261002/assets-terrain/mountain-ink-b.png',
]
decor_errors = {}
for relative in paths:
    artwork = read_image(ASSETS / relative)
    svg, error = svg_image(artwork, 48)
    decor['../assets/' + relative] = uri(svg)
    decor_errors[relative] = error

manifest = dict(version=1, size=data['size'], terrain=uri(terrain_svg),
                glyphs=glyphs, regions=regions, sea=sea_path, images=decor,
                provenance='dm8-vector-map.py: existing artwork contours, not new detail')
output = ASSETS / 'qx-map-vector-data.js'
output.write_text('// Generated by _seed-tmp/dm8-vector-map.py. Do not edit.\nwindow.QXMAP_VECTOR_DATA='
                  + json.dumps(manifest, separators=(',', ':')) + ';\n', encoding='utf-8')
report = dict(sources=SOURCES, glyphCount=len(glyphs), regionCount=len(regions),
              decorCount=len(decor), terrainMethod='Scalable soft paper field plus eight nested source-ink contours',
              decorPaletteMeanAbsoluteErrors=decor_errors,
              mainSeaPixels=int(main_sea.sum()), outputBytes=output.stat().st_size,
              outputSha256=hashlib.sha256(output.read_bytes()).hexdigest(),
              limitation='Tracing smooths existing contours; it cannot recover detail absent from source artwork.')
(TASK / 'vector-generation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({k: v for k, v in report.items() if k != 'sources'}, ensure_ascii=True))
