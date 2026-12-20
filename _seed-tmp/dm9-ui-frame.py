"""Generate a reusable SVG button frame from the existing approved artwork.

The PNG is untouched. SVG clipping retains the frame and samples a clean paper
strip; its central baked lettering is masked so real DOM labels remain correct.
"""
import base64
import hashlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'qunxiong-main-ui.design/assets/ui-visual-20261005/bitmaps/main-ui-aesthetic-20260930/materials/paper-cinnabar-full-20261001/button-004-normal.png'

def build():
 raw=SOURCE.read_bytes()
 encoded=base64.b64encode(raw).decode('ascii')
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1740" height="570" viewBox="20 160 1740 570">
<!-- Source SHA256 {hashlib.sha256(raw).hexdigest()}; no edited PNG. -->
<defs>
 <image id="art" x="0" y="0" width="1774" height="887" xlink:href="data:image/png;base64,{encoded}"/>
 <pattern id="paper" width="180" height="24" patternUnits="userSpaceOnUse"><svg width="180" height="24" viewBox="250 217 180 24"><use xlink:href="#art"/></svg></pattern>
 <mask id="rim"><rect width="1774" height="887" fill="white"/><rect x="250" y="238" width="1190" height="430" fill="black"/></mask>
</defs>
<rect x="250" y="238" width="1190" height="430" fill="url(#paper)"/>
<use xlink:href="#art" mask="url(#rim)"/>
</svg>'''
 return svg.encode('utf-8')

if __name__=='__main__':
 output=ROOT/'qunxiong-main-ui.design/assets/ui-unified-frame.svg'
 assert not output.exists(), 'Existing runtime output: use a backed-up rebuild, not an unchecked overwrite.'
 output.write_bytes(build())
 print(hashlib.sha256(output.read_bytes()).hexdigest())
