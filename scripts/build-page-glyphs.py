"""Builds the tables the reader needs to draw a mushaf page with the King Fahd
Complex's page fonts (one font per page, one glyph per word).

For each version it writes two files into src/data:

  page-glyphs-<v>.json   what to draw: for every page, its 15 lines, and on each
                         line the glyph of every word with the verse it belongs to
  page-fonts-<v>.json    what to download: size and sha256 of every font file,
                         so the app can check a file before it uses it

v1 is the 1405 AH print. Its lines are the ones in mushaf-lines.json, word for
word, and the script stops if they are not.
v2 is the newer print. It breaks lines differently on most pages and puts 56
verses on a neighbouring page, so it carries its own lines.

Words, glyph codes and line numbers: Quran.com API v4, verses/by_page with
word_fields code_v1, code_v2, v1_page, v2_page, line_number. Asked for this way
the line numbers are the newer print's. Nothing is edited.

Run:  python3 scripts/build-page-glyphs.py <fonts> <cache>
  <fonts>  holds v1/ and v2/, each with woff2/p1.woff2 .. and ttf/p1.ttf ..
           (public/fonts/quran/hafs of github.com/quran/quran.com-frontend-next)
  <cache>  keeps the 604 downloads
Needs: pip install fonttools brotli
"""
import hashlib, json, os, sys, time, urllib.request
from fontTools.ttLib import TTFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
fonts, cache = sys.argv[1], sys.argv[2]
os.makedirs(cache, exist_ok=True)
meta = json.load(open(os.path.join(root, "src/data/quran-meta.json")))
surahs = meta["surahs"]
printed = json.load(open(os.path.join(root, "src/data/mushaf-lines.json")))["pages"]
AYAH_END = set("٠١٢٣٤٥٦٧٨٩")


def fetch(p):
    f = os.path.join(cache, f"{p}.json")
    if os.path.exists(f):
        return json.load(open(f))
    verses, page = [], 1
    while True:
        url = ("https://api.quran.com/api/v4/verses/by_page/%d?words=true"
               "&word_fields=text_qpc_hafs,code_v1,code_v2,line_number,v1_page,v2_page,char_type_name,page_number"
               "&per_page=50&page=%d&fields=verse_key" % (p, page))
        req = urllib.request.Request(url, headers={"User-Agent": "curl/8", "Accept": "application/json"})
        d = json.load(urllib.request.urlopen(req, timeout=30))
        verses += d["verses"]
        if not d["pagination"]["next_page"]:
            break
        page = d["pagination"]["next_page"]
    json.dump(verses, open(f, "w"), ensure_ascii=False)
    time.sleep(0.15)
    return verses


# Every word of the Quran in order: (verse index, surah, ayah, text, is the verse marker, the word as the API gave it)
words = []
for p in range(1, 605):
    for v in fetch(p):
        s, a = map(int, v["verse_key"].split(":"))
        idx = surahs[s - 1]["start"] + a - 1
        ws = sorted(v["words"], key=lambda w: w["position"])
        for w in ws:
            words.append((idx, s, a, w["text_qpc_hafs"], w["char_type_name"] == "end", w))
        if not ws[-1]["char_type_name"] == "end" or any(w["char_type_name"] == "end" for w in ws[:-1]):
            raise SystemExit(f"{v['verse_key']}: verse marker is not the last word")
if [w[0] for w in words] != sorted(w[0] for w in words) or len({w[0] for w in words}) != 6236:
    raise SystemExit("verses are not all there, in order")

# The text must be the text the app already shows, word for word.
flat = [(g[0], t) for pg in printed[1:] for l in pg if l[0] == "t" for g in l[3:] for t in g[1].split("\t")]
if flat != [(w[0], w[3]) for w in words]:
    raise SystemExit("the words differ from mushaf-lines.json")


class Font:
    """Advance widths of one page font, in ems."""
    cache = {}

    def __init__(self, version, page):
        f = TTFont(os.path.join(fonts, version, "woff2", f"p{page}.woff2"))
        self.cmap, self.hmtx, self.upem = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm

    @classmethod
    def width(cls, version, page, code):
        key = (version, page)
        if key not in cls.cache:
            cls.cache = {key: Font(version, page)}  # pages come in order, one is enough
        f = cls.cache[key]
        for c in code:
            if ord(c) not in f.cmap:
                raise SystemExit(f"{version} page {page}: no glyph for U+{ord(c):04X}")
        return sum(f.hmtx[f.cmap[ord(c)]][0] for c in code) / f.upem


def text_line(version, page, items):
    """items: the words of one line. Groups them by verse, as mushaf-lines.json does."""
    groups, total = [], 0.0
    for idx, _s, _a, _text, end, w in items:
        # A few codes carry a space beside the glyph. It is not a glyph of the page font, so it is left out.
        code = w["code_" + version].replace(" ", "")
        if not code or "\t" in code:
            raise SystemExit(f"{version} page {page}: bad code")
        total += Font.width(version, page, code)
        if groups and groups[-1][0] == idx and not groups[-1][2]:
            groups[-1][1] += "\t" + code
        else:
            groups.append([idx, code, 0])
        if end:
            groups[-1][2] = 1
    return ["t", round(total, 3)] + groups


def build_v1():
    """The 1405 print: the lines of mushaf-lines.json, with a glyph for every word."""
    it = iter(words)
    pages = [None]
    for p in range(1, 605):
        lines = []
        for l in printed[p]:
            if l[0] != "t":
                lines.append(l)
                continue
            items = [next(it) for _ in range(l[2])]
            if any(w[5]["v1_page"] != p for w in items):
                raise SystemExit(f"v1 page {p}: a word belongs to another page's font")
            line = text_line("v1", p, items)
            # Line for line: the same verses, the same number of words of each, the markers in the same places.
            if [(g[0], len(g[1].split("\t"))) for g in line[2:]] != [(g[0], len(g[1].split("\t"))) for g in l[3:]]:
                raise SystemExit(f"v1 page {p}: line differs from mushaf-lines.json")
            for g, mine in zip(l[3:], line[2:]):
                if (g[1].split("\t")[-1][0] in AYAH_END) != bool(mine[2]):
                    raise SystemExit(f"v1 page {p}: verse marker out of place")
            lines.append(line)
        pages.append(lines)
    if next(it, None) is not None:
        raise SystemExit("v1: words left over")
    return pages, []


def build_v2():
    """The newer print: its own pages and lines, from the page and line number of each word."""
    by_page = {}
    for w in words:
        by_page.setdefault(w[5]["v2_page"], {}).setdefault(w[5]["line_number"], []).append(w)
    pages, pending, moved = [None], [], []
    for p in range(1, 605):
        by_line = by_page[p]
        last = 8 if p <= 2 else 15
        if max(by_line) > last:
            raise SystemExit(f"v2 page {p}: line {max(by_line)}")
        lines = [None] * last
        for n in range(1, last + 1):
            items = by_line.get(n)
            if not items:
                pending.append((p, n))
                continue
            idx, s, a = items[0][:3]
            if pending:
                # Empty lines come only before a surah: its heading, then its basmala.
                want = 1 if s in (1, 9) else 2
                if a != 1 or idx != surahs[s - 1]["start"] or len(pending) != want:
                    raise SystemExit(f"v2 page {p} line {n}: {len(pending)} empty lines before {s}:{a}")
                (hp, hn) = pending[0]
                (pages[hp] if hp < p else lines)[hn - 1] = ["s", s]
                if want == 2:
                    (bp, bn) = pending[1]
                    (pages[bp] if bp < p else lines)[bn - 1] = ["b"]
                pending = []
            lines[n - 1] = text_line("v2", p, items)
        pages.append(lines)
    if pending or any(l is None for pg in pages[1:] for l in pg):
        raise SystemExit("v2: a line was not filled")
    # Every word, once, in order.
    seen = [(g[0], len(g[1].split("\t"))) for pg in pages[1:] for l in pg if l[0] == "t" for g in l[2:]]
    counts = {}
    for idx, n in seen:
        counts[idx] = counts.get(idx, 0) + n
    want = {}
    for w in words:
        want[w[0]] = want.get(w[0], 0) + 1
    if counts != want or [i for i, _ in seen] != sorted(i for i, _ in seen):
        raise SystemExit("v2: the words are not all there, in order")
    # Verses the newer print puts on another page than the one the app counts them on.
    starts = meta["pageStarts"]
    for p in range(1, 605):
        for l in pages[p]:
            if l[0] == "t":
                for g in l[2:]:
                    home = max(q for q in range(1, 605) if starts[q - 1] <= g[0])
                    if home != p and (g[0], home, p) not in moved:
                        moved.append((g[0], home, p))
    return pages, moved


def manifest(version):
    out = [None]
    for p in range(1, 605):
        row = []
        for fmt in ("woff2", "ttf"):
            data = open(os.path.join(fonts, version, fmt, f"p{p}.{fmt}"), "rb").read()
            row += [len(data), hashlib.sha256(data).hexdigest()]
        out.append(row)
    return out


for version, build in (("v1", build_v1), ("v2", build_v2)):
    pages, moved = build()
    table = [None]
    for p in range(1, 605):
        full = [l[1] for l in pages[p] if l[0] == "t"]
        # The width of a full line. A page can hold one or two wider lines, which are set a little smaller.
        wide = sorted(w for w in full if w >= 0.85 * max(full))
        table.append({"em": round(wide[len(wide) // 2], 3), "lines": pages[p]})
    data = {"version": version, "pages": table, "moved": moved}
    json.dump(data, open(os.path.join(root, f"src/data/page-glyphs-{version}.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    files = manifest(version)
    json.dump({"version": version, "path": f"qcf/{version}", "files": files},
              open(os.path.join(root, f"src/data/page-fonts-{version}.json"), "w"), separators=(",", ":"))
    ems = sorted(t["em"] for t in table[3:])
    print(version, "pages 604, verses on another page:", len(moved),
          "| full line, ems: min %.2f median %.2f max %.2f" % (ems[0], ems[len(ems) // 2], ems[-1]),
          "| woff2 %.1f MB, ttf %.1f MB" % (sum(f[0] for f in files[1:]) / 1e6, sum(f[2] for f in files[1:]) / 1e6))
