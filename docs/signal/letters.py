"""Draws the name: writes the outlines of its three words to src/data/letters.ts.

  pip install fonttools brotli uharfbuzz
  python3 docs/signal/letters.py six-caps-latin-400-normal.woff2     (from the npm package @fontsource/six-caps)

Six Caps is by Vernon Adams, under the SIL Open Font License. The page loads no font for the name: it is a drawing, there with
the first paint, and the field takes the places of its points from the same outlines.
"""
import io, sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

WORDS = ["ISMAEL", "AISH", "GHALI"]


def outline(font, text):
    """The word with the kerning of its typeface: a list of (command, points), y upwards from the foot of the letters."""
    out, x, pen = [], 0, hb.DrawFuncs()
    put = lambda command: lambda *a: out.append((command, [(a[i] + x, a[i + 1]) for i in range(0, len(a) - 1, 2)]))
    pen.set_move_to_func(put("M")), pen.set_line_to_func(put("L")), pen.set_quadratic_to_func(put("Q")), pen.set_cubic_to_func(put("C"))
    pen.set_close_path_func(lambda _: out.append(("Z", [])))
    line = hb.Buffer()
    line.add_str(text)
    line.guess_segment_properties()
    hb.shape(font, line)
    for glyph, place in zip(line.glyph_infos, line.glyph_positions):
        font.draw_glyph(glyph.codepoint, pen, None)
        x += place.x_advance
    return out


source, data = TTFont(sys.argv[1]), io.BytesIO()
source.flavor = None
source.save(data)
font = hb.Font(hb.Face(data.getvalue()))
tall = round(max(y for _, points in outline(font, "H") for _, y in points))

rows = []
for word in WORDS:
    drawn = outline(font, word)
    xs = [x for _, points in drawn for x, _ in points]
    path = "".join(command + " ".join(f"{x - min(xs):g} {tall - y:g}" for x, y in points) for command, points in drawn)
    rows.append(f'  {{ word: "{word}", wide: {max(xs) - min(xs):g}, path: "{path}" }},')

Path(__file__).parents[2].joinpath("src/data/letters.ts").write_text(f'''/**
 * The name, drawn: the outlines of its three words in Six Caps (Vernon Adams, SIL Open Font License). Written by
 * docs/signal/letters.py. TALL is the height of a capital in the same units, and y runs down from the top of it.
 */
export const TALL = {tall};
export const LETTERS = [
{chr(10).join(rows)}
] as const;
''')
