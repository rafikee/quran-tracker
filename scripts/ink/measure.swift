// Measures every word of every page the way iOS will draw it: the width of its
// box (its advance) and where its ink really falls. Run by build-page-ink.py.
import Foundation
import CoreText
import CoreGraphics
// usage: measure <glyphs.json> <font dir holding p<N>.ttf> <out.json> [override|natural]
let a = CommandLine.arguments
let data = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: a[1]))) as! [String: Any]
let pages = data["pages"] as! [Any]
var out: [[Any]] = []
let override = a.count > 4 && a[4] == "override"
let check = a.count > 4
var swapped = 0
let ctx = CGContext(data: nil, width: 8, height: 8, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
for pg in 1...604 {
  guard let page = pages[pg] as? [String: Any], let lines = page["lines"] as? [[Any]] else { continue }
  let url = URL(fileURLWithPath: String(format: "%@/p%d.ttf", a[2], pg))
  guard let descs = CTFontManagerCreateFontDescriptorsFromURL(url as CFURL) as? [CTFontDescriptor], let d = descs.first else { print("no font", pg); continue }
  let font = CTFontCreateWithFontDescriptor(d, 100, nil)
  for (li, line) in lines.enumerated() {
    guard let kind = line[0] as? String, kind == "t" else { continue }
    for g in line[2...] {
      let grp = g as! [Any]
      let ayah = grp[0] as! Int
      let words = (grp[1] as! String).components(separatedBy: "\t")
      for (wi, w) in words.enumerated() {
        // A page font's codes are drawn left to right in reverse, behind a left-to-right override,
        // exactly as MushafPage does. See the note on mirroring in SOURCE.md.
        let text = override ? "\u{202D}" + String(String.UnicodeScalarView(w.unicodeScalars.reversed())) : w
        let s = NSAttributedString(string: text, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font])
        let l = CTLineCreateWithAttributedString(s)
        var asc: CGFloat = 0, desc: CGFloat = 0, lead: CGFloat = 0
        let width = CTLineGetTypographicBounds(l, &asc, &desc, &lead)
        var r = CGRect.null
        var glyphs = 0, missing = 0, otherFont = 0
        var drawn = [(CGFloat, CGGlyph)]()
        for run in CTLineGetGlyphRuns(l) as! [CTRun] {
          let n = CTRunGetGlyphCount(run)
          var gs = [CGGlyph](repeating: 0, count: n), ps = [CGPoint](repeating: .zero, count: n), ix = [CFIndex](repeating: 0, count: n)
          CTRunGetGlyphs(run, CFRange(location: 0, length: n), &gs); CTRunGetPositions(run, CFRange(location: 0, length: n), &ps); CTRunGetStringIndices(run, CFRange(location: 0, length: n), &ix)
          let rf = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
          var bb = [CGRect](repeating: .zero, count: n); CTFontGetBoundingRectsForGlyphs(rf, .horizontal, gs, &bb, n)
          for i in 0..<n {
            if override && ix[i] == 0 { continue } // the override mark itself, which draws nothing
            glyphs += 1
            if gs[i] == 0 { missing += 1 }
            if CTFontCopyPostScriptName(rf) != CTFontCopyPostScriptName(font) { otherFont += 1 }
            if !bb[i].isEmpty { r = r.union(bb[i].offsetBy(dx: ps[i].x, dy: ps[i].y)) }
            drawn.append((ps[i].x, gs[i]))
          }
        }
        if r.isNull { r = .zero }
        if check {
          // What is drawn must be the font's own glyph for each code: right to left in reading
          // order under the override, and the same glyphs in any order without it.
          let u = Array(w.utf16); var cm = [CGGlyph](repeating: 0, count: u.count)
          CTFontGetGlyphsForCharacters(font, u, &cm, u.count)
          let got = drawn.sorted(by: { $0.0 > $1.0 }).map({ $0.1 })
          if override ? got != cm : got.sorted() != cm.sorted() { swapped += 1 }
        }
        out.append([pg, li, ayah, wi, w.unicodeScalars.count, glyphs, missing, otherFont, width/100, Double(r.minX)/100, Double(r.maxX)/100, Double(r.minY)/100, Double(r.maxY)/100, Double(asc)/100, Double(desc)/100])
      }
    }
  }
}
try! JSONSerialization.data(withJSONObject: out).write(to: URL(fileURLWithPath: a[3]))
print("words", out.count, "swapped", swapped)
if swapped > 0 { exit(2) }
