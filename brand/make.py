#!/usr/bin/env python3
"""The name, the icon and the share picture, drawn from outlines so that no font has to be served.

    uv run --with fonttools python brand/make.py MEDIUM.ttf BOLD.ttf

The two fonts are Newsreader at its display size, weights 500 and 700 (Production Type, SIL Open Font License,
fonts.google.com/specimen/Newsreader). Writes web/brand/word.js, web/brand/icon.svg and brand/card.svg.
The .png and .jpg files are photographs of the two drawings, taken with any browser: icon.svg at 180 and 96 pixels, card.svg at 1200 x 630.

The museum is called Vanishing Day: Varnishing Day, with the r gone. So where the name is written out, the r has only
left a mark, and it is standing somewhere else: on the frame in the hall, in the wheat on the share picture and the icon.
"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'web', 'brand')
WHEAT, INK, SKY, STRAW = '#f0d43a', '#f7f2e4', '#1f49b0', '#c98f16'


def outlines(file, parts, size=100, track=-.012):
    """Each part as one SVG path, all on one line of writing `size` high that starts at 0, 0, and where each part begins and ends."""
    font = TTFont(file); glyphs, names, em = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm; k = size / em; x = 0; out = []
    for text in parts:
        pen = SVGPathPen(glyphs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.') or '0'); start = x
        for ch in text: g = names[ord(ch)]; glyphs[g].draw(TransformPen(pen, (k, 0, 0, -k, x * k, 0))); x += glyphs[g].width + track * em
        out.append((pen.getCommands().replace('-0 ', '0 '), round(start * k, 1), round(x * k, 1)))
    return out


def icon(bold):
    (r, x0, _), = outlines(bold, ['r'])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="c"><rect width="64" height="64" rx="13"/></clipPath><g clip-path="url(#c)">
<path fill="{SKY}" d="M0 0h64v64H0z"/><path fill="{WHEAT}" d="M0 42h64v22H0z"/>
<path fill="{INK}" transform="translate(9.5 56) rotate(4) scale(.98)" d="{r}"/>
<path fill="{WHEAT}" d="M0 64V52l4-6 3 7 5-8 4 8 5-6 4 6 5-7 4 7 5-8 4 8 5-6 4 6 5-8 3 6 4-5v18z"/><path fill="{STRAW}" d="M8 64l3-9 2 9zM28 64l3-8 2 8zM49 64l4-9 1 9z"/></g></svg>
'''


def card(word):
    """1200 x 630: the sky and the hall as photographed (field.jpg), the name in the sky, the r behind the wheat (wheat.webp is everything that stands in front)."""
    (va, _, _), (r, x0, _), (rest, _, wide) = word; k = 1068 / wide
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><image href="field.jpg" width="1200" height="630"/>
<g fill="{INK}" transform="translate(66 172) scale({k:.4f})"><path d="{va}"/><path d="{r}" opacity=".2"/><path d="{rest}"/></g>
<path fill="{INK}" transform="translate(925 412) rotate(7) scale(2.45) translate({-x0} 0)" d="{r}"/><image href="wheat.webp" width="1200" height="630"/></svg>
'''


if __name__ == '__main__':
    medium, bold = sys.argv[1:3]; word = outlines(medium, ['Va', 'r', 'nishing Day'])
    with open(os.path.join(OUT, 'word.js'), 'w') as f:
        f.write('// "Varnishing Day" as outlines, 100 units to the em, from the left end of its baseline; y points down. Written by brand/make.py.\n')
        for name, (d, a, b) in zip(('va', 'r', 'nishing'), word): f.write(f"export const {name} = {{ from: {a}, to: {b}, d: '{d}' }};\n")
    with open(os.path.join(OUT, 'icon.svg'), 'w') as f: f.write(icon(bold))
    with open(os.path.join(HERE, 'card.svg'), 'w') as f: f.write(card(word))
