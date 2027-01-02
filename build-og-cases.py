#!/usr/bin/env python3
"""Draw one 1200x630 social card per case study and service page.

Each card carries the page's own headline and a small version of its chart.
Outputs assets/img/og/case-<slug>.png and service-<slug>.png.
Needs a Chrome or Chromium binary: set CHROME, or have Google Chrome installed.
Usage: python3 build-og-cases.py [slug ...]
"""
import os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
OUT = ROOT / "assets/img/og"

def line(points, w=480, h=250):
    d = "L".join("%g %g" % (x * w, y * h) for x, y, *_ in points)
    dots = "".join('<circle cx="%g" cy="%g" r="7"/>' % (x * w, y * h) for x, y, *_ in points)
    labels = "".join('<p style="left:%g%%;top:%gpx;translate:-%d%%"><b>%s</b>%s</p>' % (x * 100, y * h + (18 if low else -62), shift, a, b)
                     for x, y, a, b, low, shift in points)
    return ('<div class="ln"><svg viewBox="0 0 %d %d"><path class="f" d="M%sL%g %gL%g %gZ"/><path d="M%s"/>%s</svg>%s</div>'
            % (w, h, d, points[-1][0] * w, h, points[0][0] * w, h, d, dots, labels))

def bars(items):
    return '<div class="br">' + "".join('<div><b>%s</b><i class="%s" style="height:%dpx"></i><span>%s</span></div>' % (a, "on" if on else "", h, b) for a, b, h, on in items) + "</div>"

def picture(name, pos="50% 50%"):
    return '<img class="full" style="object-position:%s" src="%s">' % (pos, (ROOT / "assets/img/work" / name).as_uri())

SAAS = line([(0, .953, "511", "Jan 2025", 1, 0), (.571, .037, "10,400", "Sep", 0, 50), (.857, .343, "7,100", "Jan 2026", 1, 50), (1, .132, "9,370", "Mar", 0, 80)])
DUBAI = bars([("AED 23.5", "Weeks 1 to 2", 290, 0), ("AED 12.3", "Weeks 3 to 6", 152, 0), ("AED 9.65", "Week 6", 119, 1)])
DIAL = '<div class="dial"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="bg"/><circle cx="100" cy="100" r="88" pathLength="100" stroke-dasharray="100" class="gr"/></svg><b>100</b></div><p class="cap">Up from 67, on a phone</p>'
CARDS = {
    "seo-saas-18x-organic-growth": ("SEO", "Google clicks a month", SAAS),
    "dubai-business-setup-meta-ads": ("Meta ads", "Cost per lead", DUBAI),
    "state-government-welfare-awareness-meta": ("Meta ads", "Video views, nine campaigns", '<div class="br nine">' + "".join('<div><i class="%s" style="height:%dpx"></i></div>' % ("on" if n == 2 else "", h * 3.3) for n, h in enumerate([39, 18, 91, 16, 2, 20, 25, 12, 100])) + "</div>"),
    "seo-job-aggregator-page-3-to-page-1": ("SEO", "Average Google position", line([(0, .96, "26.1", "Aug 2025", 1, 0), (.8, .38, "14.6", "Dec", 0, 80), (1, .08, "8.8", "Jan 2026", 0, 80)])),
    "common-indian-instagram-lab": ("Organic social", "Views in 128 days", '<p class="big">3.89M</p><div class="tk">' + '<i></i>' * 260 + '</div><p class="cap">260 reels, nothing spent on promotion</p>'),
    "wordpress-pagespeed-100-design-mart": ("Website speed", "", picture("design-mart-home-desktop.webp", "0 0") + '<div class="hs"><b>100</b><b>100</b><b>100</b><b>100</b></div>'),
    "hotel-new-years-eve-whatsapp-ads": ("Meta ads", "Passes sold for one night", '<p class="big">250+</p><div class="dt">' + '<i></i>' * 250 + '</div><p class="cap">On about ₹52,000 of ad spend</p>'),
    "hindi-news-network-social-and-website": ("Social and website", "Views", bars([("525K", "October and November", 140, 0), ("1.2M+", "December", 320, 1)])),
    "divi-website-speed-67-to-100": ("Website speed", "PageSpeed performance", DIAL),
    "rural-healthcare-mis": ("Custom build", "Patients recorded", '<p class="big">20,000+</p><div class="dt">' + '<i></i>' * 300 + '</div><p class="cap">Across 300+ villages</p>'),
    "career-weaver-brand-and-website": ("Identity and website", "", picture("cw-shield.jpg")),
    "archeluxe-brand-identity": ("Identity", "", picture("ax-signage.jpg")),
    "truly-organik-brand-and-packaging": ("Identity and packaging", "", picture("to-pills-moss.jpg")),
    "seo-and-ai-search": ("Services", "Google clicks a month, vertical SaaS", SAAS),
    "paid-advertising": ("Services", "Cost per lead, Dubai consultancy", DUBAI),
}
CSS = """@font-face{font-family:I;src:url(%s);font-weight:100 900}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;font-family:I;color:#17120e;letter-spacing:-.02em;background:radial-gradient(700px 520px at 0 0,#ffe9da,#fff0),radial-gradient(600px 500px at 45%% 110%%,#eaf0ff,#fff0),#fff;display:grid;grid-template-columns:1fr 600px;gap:44px;padding:48px 48px 48px 60px;overflow:hidden}
.l{display:flex;flex-direction:column;justify-content:space-between;padding:8px 0}.l img{width:150px;height:auto}h1{font-size:var(--s);line-height:1.08;letter-spacing:-.05em;font-weight:660;text-wrap:balance}.l p{font-size:21px;color:#75695f}
.r{border-radius:26px;background:#f8f5f1;position:relative;overflow:hidden;padding:34px 44px;display:flex;flex-direction:column}.h{font-size:21px;color:#75695f}.full{position:absolute;inset:0;width:100%%;height:100%%;object-fit:cover}
.ln{position:relative;width:480px;height:250px;margin:auto auto 78px}.ln svg{overflow:visible;width:480px}.ln path{fill:none;stroke:#ff751f;stroke-width:4;stroke-linejoin:round}.ln .f{fill:#ff751f1c;stroke:none}.ln circle{fill:#fff;stroke:#ff751f;stroke-width:4}.ln p{position:absolute;font-size:17px;color:#75695f;line-height:1.25;white-space:nowrap}.ln b,.br b{display:block;font-size:24px;color:#17120e;font-weight:640}
.br{margin-top:auto;display:flex;gap:26px;align-items:flex-end}.br div{flex:1;text-align:center}.br i{display:block;border-radius:12px 12px 0 0;background:#e6ddd4;margin:10px 0 14px}.br .on{background:#ff751f}.br span{font-size:18px;color:#75695f}.nine{gap:12px;margin-bottom:-34px}.nine i{margin:0;border-radius:9px 9px 0 0}
.big{font-size:104px;font-weight:660;letter-spacing:-.06em;margin:auto 0 26px}.tk{display:grid;grid-template-columns:repeat(65,1fr);gap:7px 3px}.tk i{height:36px;border-radius:2px;background:#ff751f}.tk i:nth-child(3n+1){background:#ffb489}.dt{display:grid;grid-template-columns:repeat(30,1fr);gap:7px}.dt i{aspect-ratio:1;border-radius:50%%;background:#ff751f}.dt i:nth-child(4n+1){background:#ffb489}.cap{font-size:20px;color:#75695f;margin:24px 0 auto}
.dial{position:relative;width:270px;margin:auto auto 0;display:grid;place-items:center}.dial svg{transform:rotate(-90deg);width:270px}.dial circle{fill:none;stroke-width:14;stroke-linecap:round}.bg{stroke:#e6efe9}.gr{stroke:#12a06a}.dial b{position:absolute;font-size:88px;letter-spacing:-.06em;color:#0b6b45;font-weight:640}.dial+.cap{text-align:center}
.hs{position:absolute;right:24px;top:80px;display:flex;gap:12px;background:#fff;border-radius:22px;padding:14px}.hs b{width:70px;height:70px;border-radius:50%%;border:6px solid #12a06a;display:grid;place-items:center;font-size:21px;color:#0b6b45}""" % (ROOT / "assets/fonts/inter-latin-var.woff2").as_uri()

def draw(slug):
    kind, head, chart = CARDS[slug]
    folder, prefix = ("services", "service") if kind == "Services" else ("work", "case")
    title = re.search(r"<h1[^>]*>(.*?)</h1>", (ROOT / folder / (slug + ".html")).read_text("utf-8"), re.S)[1]
    size = 54 if len(title) < 48 else 48 if len(title) < 62 else 43
    label = "Opus Momentum Digital LLP" if kind == "Services" else "Case study, " + kind
    page = ('<!DOCTYPE html><meta charset="utf-8"><style>%s</style><div class="l"><img src="%s"><h1 style="--s:%dpx">%s</h1><p>%s</p></div><div class="r">%s%s</div>'
            % (CSS, (ROOT / "assets/img/logo/wordmark.png").as_uri(), size, title, label, '<p class="h">%s</p>' % head if head else "", chart))
    out = OUT / ("%s-%s.png" % (prefix, slug))
    with tempfile.TemporaryDirectory() as t:
        src = Path(t) / "card.html"; src.write_text(page, "utf-8")
        subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files", "--user-data-dir=" + t + "/p", "--window-size=1200,630",
                        "--virtual-time-budget=1500", "--screenshot=" + str(out), src.as_uri()], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    try:
        from PIL import Image
        im = Image.open(out).convert("RGB"); assert im.size == (1200, 630)
        im.quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(out, optimize=True)
    except ImportError:
        pass
    return out.name, out.stat().st_size // 1024

if __name__ == "__main__":
    with ThreadPoolExecutor(3) as ex:
        for name, kb in ex.map(draw, sys.argv[1:] or CARDS):
            print(name, kb, "KB")
