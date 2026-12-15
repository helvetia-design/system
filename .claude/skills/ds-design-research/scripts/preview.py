"""Build local preview pages of a Slides deck and check every slide.

  python3 preview.py <deck-root> <assets.json> <out-dir>

<deck-root>    folder holding project/deck.json, project/deck.css, project/slides/*.html
<assets.json>  {"<blob id>": "<image file>", ...} for every /_blob/<id> the slides use; file
               paths are relative to the folder assets.json is in
<out-dir>      new folder; gets page-0.html, page-1.html, ... (four slides each) and the assets

Then `node shoot.mjs <out-dir>` screenshots every page and prints the check result per slide
(each page's <title> holds it): "OVER<px><element>" = content outside the slide, "EMPTY<px>" =
nothing below that height, "<class>:<size>" = text under 24px, "clip:<text>" = clipped text,
"n<count>" = element count (limit 200).
"""
import json
import re
import shutil
import sys
from pathlib import Path

FONTS = Path(__file__).resolve().parents[4] / 'packages/assets/src/fonts'
FACES = {
    'Baloise Create Headline': 'BaloiseCreateHeadline-bold.woff2',
    'Baloise Create Text': 'BaloiseCreateText-regular.woff2',
    'Baloise Create Text Bold': 'BaloiseCreateText-bold.woff2',
}
# the Slides type's own preview CSS (viewer.md), plus a magenta frame per slide
BASE = '''* { margin: 0 } body { font: 32px/1.2 sans-serif; width: 3900px }
body > section { width: 1920px !important; height: 1080px !important; overflow: hidden !important;
  box-sizing: border-box !important; position: relative; isolation: isolate; float: left;
  margin: 10px; outline: 4px solid #f0f }
aside { display: none !important }
h1 { font-size: 96px; font-weight: 600 } h2 { font-size: 64px; font-weight: 600 }
h3 { font-size: 44px; font-weight: 600 }
p, li, h1, h2, h3 { overflow-wrap: break-word }
html { zoom: 0.5 }'''
CHECK = '''window.addEventListener('load', () => {
  document.title = JSON.stringify([...document.querySelectorAll('body>section')].map(s => {
    const r = s.getBoundingClientRect(), z = 0.5; let over = 0, who = '', bad = [], n = 0
    for (const e of s.querySelectorAll('*')) {
      if (e.tagName === 'ASIDE' || (e.closest('svg') && e.tagName !== 'svg')) continue
      n++
      const b = e.getBoundingClientRect(); if (!b.width) continue
      const o = Math.max(b.bottom - r.bottom, b.right - r.right, r.left - b.left, r.top - b.top) / z
      if (o > over) { over = o; who = e.tagName + '.' + e.className }
      if (/^(P|H1|H2|H3|LI)$/.test(e.tagName)) {
        const f = parseFloat(getComputedStyle(e).fontSize)
        if (f < 24) bad.push(e.className + ':' + f)
        if (e.scrollWidth > e.clientWidth + 2) bad.push('clip:' + e.textContent.slice(0, 20))
      }
    }
    let low = 0
    for (const e of s.children) {
      if (e.tagName === 'ASIDE' || e.tagName === 'IMG') continue
      low = Math.max(low, (e.getBoundingClientRect().bottom - r.top) / z)
    }
    if (low < 560) bad.push('EMPTY' + Math.round(low))
    return s.id + ' n' + n + (over > 0 ? ' OVER' + Math.round(over) + who : '') + (bad.length ? ' ' + bad.join(',') : '')
  }), null, 1)
})'''


def main(root, assets_file, out):
    root, out = Path(root) / 'project', Path(out)
    out.mkdir(parents=True, exist_ok=True)
    assets_file = Path(assets_file)
    assets = json.loads(assets_file.read_text())
    for src in assets.values():
        shutil.copy(assets_file.parent / src, out / Path(src).name)
    faces = ''
    for family, file in FACES.items():
        shutil.copy(FONTS / file, out / file)
        faces += '@font-face { font-family: "%s"; src: url(%s) }\n' % (family, file)
    order = json.loads((root / 'deck.json').read_text())['order']
    head = '<meta charset=utf-8><style>%s\n%s</style><style>%s</style>' % (
        BASE, faces, (root / 'deck.css').read_text())

    def local(match):
        assert match.group(1) in assets, 'no local file for /_blob/' + match.group(1)
        return Path(assets[match.group(1)]).name

    for page, start in enumerate(range(0, len(order), 4)):
        html = head
        for slide in order[start:start + 4]:
            html += re.sub(r'/_blob/([0-9a-f]+)', local, (root / 'slides' / (slide + '.html')).read_text())
        (out / ('page-%d.html' % page)).write_text(html + '<script>%s</script>' % CHECK)
        print('page-%d.html' % page, order[start:start + 4])


if __name__ == '__main__':
    main(*sys.argv[1:4])
