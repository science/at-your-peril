#!/usr/bin/env python3
"""Draws a stand-in card for each picture of cards.json that is not yet painted (T219), where the page looks for the painting: what is to be seen there, in words.
   python3 tools/scene/cards.py            from anywhere in the repository; costs nothing
A card is 1600 by 900 and a painting is larger, so a painting is never drawn over, and `--left` lists what is still a card."""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE, SIZE = Path(__file__).parent, (1600, 900)
OUT = HERE / "public/stills"
INK, FAINT, GOLD = (226, 214, 190), (150, 140, 122), (201, 146, 72)

def font(size, italic=False):
    for f in (f"/usr/share/fonts/truetype/dejavu/DejaVuSerif{'-Italic' if italic else ''}.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"):
        if Path(f).exists(): return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)

def wrap(d, words, f, width):
    lines, line = [], ""
    for w in words.split():
        t = f"{line} {w}".strip()
        if d.textlength(t, font=f) > width and line: lines.append(line); line = w
        else: line = t
    return lines + [line]

def is_card(p): return not p.exists() or Image.open(p).size == SIZE

def draw(name, pic, people):
    im = Image.new("RGB", SIZE, (30, 27, 24)); d = ImageDraw.Draw(im)
    for i in range(0, 900): d.line([(0, i), (1600, i)], fill=(38 - i // 60, 34 - i // 64, 30 - i // 70))
    d.rectangle([150, 150, 1010, 750], outline=(92, 80, 62), width=2)
    x, y, wide = 190, 185, 780
    d.text((x, y), "INSERT CARD", font=font(17), fill=GOLD); y += 38
    for l in wrap(d, pic["title"], font(40), wide): d.text((x, y), l, font=font(40), fill=INK); y += 50
    y += 14
    for l in wrap(d, pic["seen"], font(22), wide): d.text((x, y), l, font=font(22), fill=INK); y += 32
    y += 14
    who = ", ".join(people[w].split(",")[0].split(":")[0] for w in pic["who"]) or "nobody"
    for l in wrap(d, f"In it: {who}.", font(18, True), wide): d.text((x, y), l, font=font(18, True), fill=FAINT); y += 26
    d.text((x, 715), name, font=font(15), fill=FAINT)
    im.save(OUT / f"{name}.webp", quality=80, method=6)

if __name__ == "__main__":
    book = json.loads((HERE / "cards.json").read_text())
    left = [n for n in book["pictures"] if is_card(OUT / f"{n}.webp")]
    if "--left" not in sys.argv:
        for n in left: draw(n, book["pictures"][n], book["people"])
    print(f"{len(left)} of {len(book['pictures'])} still to be painted: {', '.join(left) or 'none'}")
