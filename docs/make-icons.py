"""Draws the TrivialKits pixel-circle icons.

Same construction as the existing icons: a 20x20 grid of 16.38px rounded squares (rx 4) on a
19.5px pitch, cut into a circle. The circle footprint is read from assets/pdf-compressor.svg so it
matches exactly. Body cells are #01BCD3, glyph cells are #0264FB.

Run from the repo root:  python3 docs/make-icons.py
Each glyph is rows of text; '#' is a glyph cell. Row 0 / column 0 of a glyph is grid row 3 / column 3.
"""
import re

BODY, GLYPH = '#01BCD3', '#0264FB'
ORIGIN, PITCH, SIZE, RX = 21.0586, 19.5, 16.38, 4
OFFSET = 3  # glyph row/col 0 sits at grid cell (3, 3)

def footprint(path):
    cells = []
    for m in re.finditer(r'<rect x="([\d.]+)" y="([\d.]+)"', open(path).read()):
        c = round((float(m.group(1)) - ORIGIN) / PITCH)
        r = round((float(m.group(2)) - ORIGIN) / PITCH)
        cells.append((r, c))
    return cells

GLYPHS = {
    # three corner squares plus a few data dots
    'qr-code': [
        '###......###',
        '#.#......#.#',
        '###..#...###',
        '.....#.#....',
        '..#.#...#.#.',
        '.#...##.....',
        '..#.#...###.',
        '......#.#.#.',
        '###..#..###.',
        '#.#.#.#.#.#.',
        '###....#.#.#',
        '..........#.',
    ],
    # clock face with two hands
    'time-zone': [
        '...######...',
        '..#......#..',
        '.#...##...#.',
        '#....##....#',
        '#...#.#....#',
        '#...##.....#',
        '#....###...#',
        '#....#.##..#',
        '#..........#',
        '.#........#.',
        '..#......#..',
        '...######...',
    ],
    # two columns of lines, one line changed
    'text-compare': [
        '............',
        '.#####.#####',
        '............',
        '.####..#####',
        '............',
        '.#####.##...',
        '............',
        '.###...#####',
        '............',
        '.#####.#.###',
        '............',
        '............',
    ],
}

def build(name, rows, foot):
    glyph = set()
    for r, line in enumerate(rows):
        for c, ch in enumerate(line):
            if ch == '#':
                glyph.add((r + OFFSET, c + OFFSET))
    outside = glyph - set(foot)
    assert not outside, f'{name}: glyph cells outside the circle: {sorted(outside)}'
    out = ['<svg width="390" height="390" viewBox="0 0 390 390" fill="none" xmlns="http://www.w3.org/2000/svg">']
    for (r, c) in sorted(foot):
        x, y = ORIGIN + PITCH * c, ORIGIN + PITCH * r
        fill = GLYPH if (r, c) in glyph else BODY
        out.append(f'<rect x="{x:.4f}" y="{y:.4f}" width="{SIZE}" height="{SIZE}" rx="{RX}" fill="{fill}"/>')
    out.append('</svg>')
    open(f'assets/{name}.svg', 'w').write('\n'.join(out) + '\n')
    return len(glyph)

if __name__ == '__main__':
    foot = footprint('assets/pdf-compressor.svg')
    for name, rows in GLYPHS.items():
        print(name, build(name, rows, foot), 'glyph cells')
