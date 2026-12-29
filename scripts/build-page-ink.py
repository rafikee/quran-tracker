#!/usr/bin/env python3
"""
Builds src/data/page-ink.json: how far each word's ink reaches outside its own box.

The app draws every word of a mushaf line as its own piece of text, and iOS cuts a
piece of text off at the edge of its box. In the page fonts a word's ink often
reaches past its box and over its neighbour (the alif of a word tucked over the end
of the word before it), so each word is drawn with room around it. Most words need
little, and that is the default `pad`. The few that need more are listed here by
page, as "line.word" -> [past the left edge, past the right edge], in ems.

Needs macOS (it measures with CoreText, the engine the phone uses) and:
  build-page-ink.py <fonts>   the folder holding v1/ttf and v2/ttf
                              (public/fonts/quran/hafs of github.com/quran/quran.com-frontend-next)
It stops if CoreText drops or swaps a glyph of a page font.
It also records how far ink reaches above and below the baseline.
"""
import json, math, os, subprocess, sys, tempfile

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fonts = sys.argv[1]
PAD = 0.3      # room every word gets on each side, in ems
SPARE = 0.04   # kept clear beyond the measured ink

tmp = tempfile.mkdtemp()
tool = os.path.join(tmp, "measure")
subprocess.run(["swiftc", "-O", os.path.join(root, "scripts/ink/measure.swift"), "-o", tool], check=True)


def measure(table, fontdir, mode):
    out = os.path.join(tmp, "out.json")
    # With a mode the tool also stops if any code is drawn with a glyph other than the font's own for it.
    subprocess.run([tool, table, fontdir, out] + ([mode] if mode else []), check=True, stdout=subprocess.DEVNULL)
    return json.load(open(out))


def plain_inputs():
    """The typeface that ships in the app, laid out as the same kind of table."""
    m = json.load(open(os.path.join(root, "src/data/mushaf-lines.json")))
    pages = [None]
    for p in range(1, 605):
        pages.append({"lines": [[l[0]] if l[0] != "t" else ["t", 0] + [[g[0], g[1], 0] for g in l[3:]] for l in m["pages"][p]]})
    table = os.path.join(tmp, "plain.json")
    json.dump({"pages": pages}, open(table, "w"), ensure_ascii=False)
    d = os.path.join(tmp, "plain")
    os.makedirs(d)
    for p in range(1, 605):
        os.symlink(os.path.join(root, "assets/fonts/UthmanicHafs1Ver18.ttf"), os.path.join(d, f"p{p}.ttf"))
    return table, d


def build(name, table, fontdir, mode):
    strict = bool(mode)
    rows = measure(table, fontdir, mode)
    assert len({r[0] for r in rows}) == 604, f"{name}: pages missing"
    pages, index, listed, worst, low, high = {}, {}, 0, 0.0, 0.0, 0.0
    for pg, li, ayah, wi, chars, glyphs, missing, other, width, x0, x1, y0, y1, asc, desc in rows:
        # A page font is one glyph per code. Anything else means the text engine changed the text.
        assert missing == 0 and other == 0, f"{name} page {pg} line {li}: a glyph is missing or came from another font"
        if strict:
            assert chars == glyphs, f"{name} page {pg} line {li}: {chars} codes drew {glyphs} glyphs"
        low, high = min(low, y0), max(high, y1)
        n = index[(pg, li)] = index.get((pg, li), -1) + 1
        left, right = max(0.0, -x0), max(0.0, x1 - width)
        worst = max(worst, left, right)
        if max(left, right) + SPARE > PAD:
            up = lambda v: math.ceil((v + SPARE) * 20) / 20
            pages.setdefault(str(pg), {})[f"{li}.{n}"] = [up(left), up(right)]
            listed += 1
    print(f"{name}: {len(rows)} words, {listed} need more than {PAD} em, the most {worst:.2f} em")
    up = lambda v: math.ceil((v + SPARE) * 20) / 20
    # How far ink goes below and above the baseline anywhere in this typeface, in ems.
    return {"below": up(-low), "above": up(high), "words": pages}


data = {"pad": PAD}
# The older print is drawn behind a left-to-right override (see SOURCE.md); the newer one as it comes.
for v, mode in (("v1", "override"), ("v2", "natural")):
    data[v] = build(v, os.path.join(root, f"src/data/page-glyphs-{v}.json"), os.path.join(fonts, v, "ttf"), mode)
data["plain"] = build("plain", *plain_inputs(), None)
json.dump(data, open(os.path.join(root, "src/data/page-ink.json"), "w"), separators=(",", ":"))
