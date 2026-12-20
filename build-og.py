#!/usr/bin/env python3
"""Compose the Open Graph / Twitter social preview images.

Outputs, all 1200x630:
  assets/img/og/og-image.png           the site-wide card
  assets/img/og/writing-<slug>.png     one card per essay in _writing/*.md

Uses the site's self-hosted fonts, so it runs anywhere Pillow does.
Usage: python3 build-og.py
"""
from PIL import Image, ImageDraw, ImageFont
from datetime import date
import glob
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
PORTRAIT = os.path.join(ROOT, "assets/img/portrait/saurabh-sticker-1200.jpg")
ARROW = os.path.join(ROOT, "assets/img/logo/arrow.png")
ARCHIVO = os.path.join(ROOT, "assets/fonts/archivo-latin.woff2")
GEIST = os.path.join(ROOT, "assets/fonts/geist-latin.woff2")
OUT = os.path.join(ROOT, "assets/img/og/og-image.png")

W, H = 1200, 630
BG = (14, 14, 14)        # #0E0E0E
FG = (242, 239, 233)     # #F2EFE9
MUTED = (154, 149, 141)  # #9A958D
LINE = (52, 51, 49)
ACCENT = (255, 117, 31)  # #FF751F
LEFT = 64


def font(path, size, weight, width=None):
    f = ImageFont.truetype(path, size)
    axes = [weight] if width is None else [weight, width]
    f.set_variation_by_axes(axes)
    return f


def tracked(d, xy, text, f, fill, tracking):
    """Draw text with letter-spacing, keeping the font's own kerning."""
    x, y = xy
    for i, ch in enumerate(text):
        d.text((x + f.getlength(text[:i]) + i * tracking, y), ch, font=f, fill=fill)


def build_home():
    canvas = Image.new("RGB", (W, H), BG)

    # Portrait on the right, anchored to the bottom edge. Its background is
    # already graded to the page tone, so it sits on the canvas without a frame.
    port = Image.open(PORTRAIT).convert("RGB")
    size = 640
    port = port.resize((size, size), Image.LANCZOS)
    canvas.paste(port, (W - size + 40, H - size + 40))

    d = ImageDraw.Draw(canvas)

    # Arrow mark, top right
    arrow = Image.open(ARROW).convert("RGBA")
    arrow.thumbnail((44, 44), Image.LANCZOS)
    canvas.paste(arrow, (W - 44 - 56, 52), arrow)

    # Label
    tracked(d, (LEFT, 62), "SAURABHTRIPATHI.IN", font(GEIST, 17, 600), ACCENT, 1.2)

    # Name, two lines
    name = font(ARCHIVO, 112, 800, 100)
    tr = -0.045 * 112
    tracked(d, (LEFT - 4, 104), "Saurabh", name, FG, tr)
    tracked(d, (LEFT - 4, 206), "Tripathi", name, FG, tr)

    # Tagline
    tag = font(GEIST, 30, 500)
    d.text((LEFT, 350), "Digital marketer. Builder.", font=tag, fill=FG)
    d.text((LEFT, 390), "Founder of Opus Momentum.", font=tag, fill=FG)

    # Lede
    lede = font(GEIST, 21, 400)
    d.text((LEFT, 452), "Ten years of figuring out what actually moves", font=lede, fill=MUTED)
    d.text((LEFT, 482), "numbers for businesses online.", font=lede, fill=MUTED)

    # Bottom rule + metadata
    d.line([(LEFT, H - 92), (LEFT + 520, H - 92)], fill=LINE, width=1)
    d.rectangle([LEFT, H - 66, LEFT + 8, H - 58], fill=ACCENT)
    d.text((LEFT + 20, H - 72), "Bhopal · India · Working across time zones", font=font(GEIST, 17, 400), fill=MUTED)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    canvas.save(OUT, "PNG", optimize=True)
    print(f"Wrote {OUT} ({os.path.getsize(OUT)} bytes)")


def wrap(text, f, width, tracking):
    """Greedy word wrap using the tracked advance width."""
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if f.getlength(trial) + tracking * len(trial) <= width:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def essay_card(meta, out_path):
    canvas = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(canvas)

    arrow = Image.open(ARROW).convert("RGBA")
    arrow.thumbnail((44, 44), Image.LANCZOS)
    canvas.paste(arrow, (W - 44 - 56, 52), arrow)

    tracked(d, (LEFT, 62), f"BUILDING MOMENTUM · ISSUE {meta['num']:02d}", font(GEIST, 17, 600), ACCENT, 1.2)

    # Headline: shrink until it fits in four lines.
    title = meta["title"]
    for size in (76, 68, 60, 54, 48):
        head = font(ARCHIVO, size, 800, 100)
        tr = -0.035 * size
        lines = wrap(title, head, W - LEFT - 120, tr)
        if len(lines) <= 4:
            break
    y = 120
    lh = size * 1.04
    for line in lines:
        tracked(d, (LEFT - 2, y), line, head, FG, tr)
        y += lh

    d.line([(LEFT, H - 92), (W - LEFT, H - 92)], fill=LINE, width=1)
    d.rectangle([LEFT, H - 66, LEFT + 8, H - 58], fill=ACCENT)
    published = meta["date"]
    footer = f"{published.day} {published.strftime('%B %Y')} · {meta['minutes']} min read · Saurabh Tripathi"
    d.text((LEFT + 20, H - 72), footer, font=font(GEIST, 19, 400), fill=MUTED)
    site = font(GEIST, 19, 600)
    d.text((W - LEFT - site.getlength("saurabhtripathi.in"), H - 72), "saurabhtripathi.in", font=site, fill=FG)

    canvas.save(out_path, "PNG", optimize=True)
    return os.path.getsize(out_path)


def build_essays():
    for path in sorted(glob.glob(os.path.join(ROOT, "_writing", "*.md"))):
        head, body = open(path, encoding="utf-8").read().split("\n---\n", 1)
        meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
        num, slug = os.path.basename(path)[:-3].split("-", 1)
        meta.update(num=int(num), date=date.fromisoformat(meta["date"]),
                    minutes=max(1, round(len(re.findall(r"\w+", body)) / 230)))
        out = os.path.join(ROOT, "assets/img/og", f"writing-{slug}.png")
        size = essay_card(meta, out)
        print(f"Wrote {os.path.relpath(out, ROOT)} ({size:,} bytes)")


if __name__ == "__main__":
    build_home()
    build_essays()
