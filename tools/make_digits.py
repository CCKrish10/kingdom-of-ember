"""Builds assets/fonts/ember-digits.woff2: the game's own pixel digits, 0-9.

Each digit is drawn on a 6 x 9 pixel grid with two-pixel-wide upright strokes, so 3, 5, 6, 7,
8 and 9 have clearly different shapes even at small sizes. Run: python3 tools/make_digits.py
(needs: pip install fonttools brotli).
"""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

DIGITS = {
    '0': ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
    '1': ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '..##..', '######'],
    '2': ['.####.', '##..##', '....##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
    '3': ['.####.', '##..##', '....##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
    '4': ['...##.', '..###.', '.####.', '##.##.', '##.##.', '######', '...##.', '...##.', '...##.'],
    '5': ['######', '##....', '##....', '#####.', '....##', '....##', '....##', '##..##', '.####.'],
    '6': ['..###.', '.##...', '##....', '#####.', '##..##', '##..##', '##..##', '##..##', '.####.'],
    '7': ['######', '....##', '....##', '...##.', '...##.', '..##..', '..##..', '..##..', '..##..'],
    '8': ['.####.', '##..##', '##..##', '..##..', '.####.', '##..##', '##..##', '##..##', '.####.'],
    '9': ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '....##', '...##.', '.###..'],
}
PX = 80          # font units per pixel: 9 rows = 720 units, close to Pixelify Sans' cap height
UPM = 1000
ADVANCE = 7 * PX  # 6 pixels plus a 1-pixel gap; every digit is the same width, so numbers line up


def glyph(rows):
    pen = TTGlyphPen(None)
    h = len(rows)
    for r, row in enumerate(rows):
        y0 = (h - 1 - r) * PX
        x = 0
        while x < len(row):
            if row[x] != '#':
                x += 1
                continue
            start = x
            while x < len(row) and row[x] == '#':
                x += 1
            # One rectangle per horizontal run, drawn clockwise (TrueType outer contour).
            x0, x1 = start * PX, x * PX
            pen.moveTo((x0, y0)); pen.lineTo((x0, y0 + PX)); pen.lineTo((x1, y0 + PX)); pen.lineTo((x1, y0)); pen.closePath()
    return pen.glyph()


def build(path):
    names = ['.notdef'] + [f'd{d}' for d in DIGITS]
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({ord(d): f'd{d}' for d in DIGITS})
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    glyphs.update({f'd{d}': glyph(rows) for d, rows in DIGITS.items()})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (ADVANCE, 0) for n in names})
    fb.setupHorizontalHeader(ascent=900, descent=-200)
    fb.setupNameTable({'familyName': 'Ember Digits', 'styleName': 'Regular', 'copyright': 'Copyright 2026 cckrish. All rights reserved.'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=900, usWinDescent=200, sCapHeight=720, sxHeight=720)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    fb.save(path)


if __name__ == '__main__':
    build('assets/fonts/ember-digits.woff2')
    print('wrote assets/fonts/ember-digits.woff2')
