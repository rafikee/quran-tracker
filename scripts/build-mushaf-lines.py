"""Builds src/data/mushaf-lines.json: the Madinah mushaf, line by line.

For every one of the 604 pages it records what sits on each of the 15 lines:
a surah heading, a basmala, or words of verses. The reader lays the page out
from this so the line breaks match the printed mushaf.

Words and line numbers: Quran.com API v4 (verses/by_page, text_qpc_hafs and
line_number), which is the KFGQPC Hafs text made for the KFGQPC Hafs font.
The words are copied as they come. Nothing is edited.

Widths: each word is measured with the bundled font (HarfBuzz), so the app
knows how wide a line is without drawing it first.

Run:  python3 scripts/build-mushaf-lines.py <cache-dir>
Needs: pip install fonttools uharfbuzz. <cache-dir> keeps the 604 downloads.
"""
import json, os, sys, time, urllib.request
import uharfbuzz as hb

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
cache = sys.argv[1]
os.makedirs(cache, exist_ok=True)
meta = json.load(open(os.path.join(root, "src/data/quran-meta.json")))
surahs = meta["surahs"]

def fetch(p):
    f = os.path.join(cache, f"{p}.json")
    if os.path.exists(f):
        return json.load(open(f))
    verses, page = [], 1
    while True:
        url = ("https://api.quran.com/api/v4/verses/by_page/%d?words=true"
               "&word_fields=text_qpc_hafs,line_number,char_type_name,page_number"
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

font_path = os.path.join(root, "assets/fonts/UthmanicHafs1Ver18.ttf")
face = hb.Face(open(font_path, "rb").read())
font = hb.Font(face)
upem = face.upem
widths = {}
def width(word):
    if word not in widths:
        buf = hb.Buffer()
        buf.add_str(word)
        buf.guess_segment_properties()
        hb.shape(font, buf)
        widths[word] = sum(g.x_advance for g in buf.glyph_positions) / upem
    return widths[word]

BASMALA = None
pages = [None]
expected = 0  # flat index of the next verse we expect to see begin
seen_words = 0
pending = []  # (page, line) slots with no words, waiting for the surah that follows
# In the Madinah mushaf every page ends at the end of a verse, so the verses
# listed for a page are exactly what is printed on it. (The per-word page
# number in the source is wrong for a few verses, so it is not used.)
listed = set()
for p in range(1, 605):
    by_line = {}
    for v in fetch(p):
        s, a = map(int, v["verse_key"].split(":"))
        idx = surahs[s - 1]["start"] + a - 1
        if idx in listed:
            raise SystemExit(f"{v['verse_key']}: listed on two pages")
        listed.add(idx)
        for w in sorted(v["words"], key=lambda w: w["position"]):
            text = w["text_qpc_hafs"]
            # A word can hold a space (the hizb sign before its word), so words are joined by tabs.
            if not text or "\t" in text:
                raise SystemExit(f"{v['verse_key']}: bad word {text!r}")
            by_line.setdefault(w["line_number"], []).append((idx, s, a, text))
            seen_words += 1
        if s == 1 and a == 1:
            BASMALA = [w["text_qpc_hafs"] for w in v["words"] if w["char_type_name"] == "word"]
    last = 8 if p <= 2 else 15
    if max(by_line) > last:
        raise SystemExit(f"page {p}: line {max(by_line)}")
    lines = [None] * last
    for n in range(1, last + 1):
        words = by_line.get(n)
        if not words:
            pending.append((p, n))
            continue
        idx, s, a, _ = words[0]
        if pending:
            # Empty lines come only before a surah: its heading, then its basmala.
            if a != 1 or idx != surahs[s - 1]["start"]:
                raise SystemExit(f"page {p} line {n}: empty lines before {s}:{a}")
            want = 1 if s in (1, 9) else 2
            if len(pending) != want:
                raise SystemExit(f"surah {s}: {len(pending)} empty lines, expected {want}")
            (hp, hn) = pending[0]
            (pages[hp] if hp < p else lines)[hn - 1] = ["s", s]
            if want == 2:
                (bp, bn) = pending[1]
                (pages[bp] if bp < p else lines)[bn - 1] = ["b"]
            pending = []
        groups, total = [], 0.0
        for idx, s, a, text in words:
            if idx < expected - 1:
                raise SystemExit(f"page {p} line {n}: verses out of order")
            expected = max(expected, idx + 1)
            total += width(text)
            if groups and groups[-1][0] == idx:
                groups[-1][1] += "\t" + text
            else:
                groups.append([idx, text])
        lines[n - 1] = ["t", round(total, 3), sum(len(g[1].split("\t")) for g in groups)] + groups
    pages.append(lines)
if pending:
    raise SystemExit(f"empty lines left over: {pending}")
if expected != 6236:
    raise SystemExit(f"saw {expected} verses")
for p in range(1, 605):
    if any(l is None for l in pages[p]):
        raise SystemExit(f"page {p}: a line was not filled")
# Every page must open on the verse the rest of the app thinks it does.
starts = meta["pageStarts"]
for p in range(1, 605):
    first = next(l for l in pages[p] if l[0] == "t")[3][0]
    if first != starts[p - 1]:
        raise SystemExit(f"page {p}: starts at verse {first}, metadata says {starts[p - 1]}")

out = {
    "basmala": " ".join(BASMALA),
    "basmalaWidth": round(sum(width(w) for w in BASMALA), 3),
    "pages": pages,
}
json.dump(out, open(os.path.join(root, "src/data/mushaf-lines.json"), "w"), ensure_ascii=False, separators=(",", ":"))
all_lines = sorted(l[1] + (l[2] - 1) * 0.25 for pg in pages[3:] for l in pg if l[0] == "t")
print("words", seen_words, "lines", len(all_lines))
print("line width in em with 0.25em gaps: median %.2f p90 %.2f p99 %.2f max %.2f" % (
    all_lines[len(all_lines) // 2], all_lines[int(len(all_lines) * .9)], all_lines[int(len(all_lines) * .99)], all_lines[-1]))
