import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
# Użycie: python3 build.py <barlow-condensed-latin-900-italic.woff2> <katalog_wyjściowy>
font = TTFont(sys.argv[1]); out = sys.argv[2]
gs = font.getGlyphSet(); cmap = font.getBestCmap(); upem = font['head'].unitsPerEm
hmtx = font['hmtx']

# Bez par kerningu: stały odstęp liter jak we wzorcu ada913e.
names = {'tactics-made-clear':'TACTICS MADE CLEAR','tmc-studio':'TMC STUDIO','rondopedia':'RONDOPEDIA','throwinpedia':'THROWINPEDIA','defensopedia':'DEFENSOPEDIA'}
TRACK = -0.012*upem  # letter-spacing -.012em like the prototype
for slug, text in names.items():
    pen = SVGPathPen(gs); bpen = BoundsPen(gs); x = 0
    for ch in text:
        g = cmap[ord(ch)]
        for p in (pen, bpen):
            tp = TransformPen(p, (1,0,0,-1,x,0)); gs[g].draw(tp)
        x += hmtx[g][0] + TRACK
    xmin,ymin,xmax,ymax = bpen.bounds
    w, h = xmax-xmin, ymax-ymin
    d = pen.getCommands()
    for variant, fill in [('', 'currentColor'), ('-on-dark', '#F8FAF8'), ('-on-light', '#101D26')]:
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{xmin:.0f} {ymin:.0f} {w:.0f} {h:.0f}" '
               f'width="{w/h*24:.1f}" height="24" role="img"><title>{text.title() if slug!="tmc-studio" else "TMC Studio"}</title>'
               f'<path fill="{fill}" d="{d}"/></svg>\n')
        open(f'{out}/{slug}{variant}.svg','w').write(svg)
    print(slug, round(w), round(h), len(d))
