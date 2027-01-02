#!/usr/bin/env python3
"""Regenerate llms.txt, llms-full.txt, feed.xml and sitemap.xml from the pages.

The pages are the source of truth. Case studies follow ORDER, essays follow
ESSAYS (newest first). An essay that is not in ESSAYS stays live but unlisted,
and its page carries a noindex tag.
Usage: python3 build-llms.py
"""
import html, json, re
from datetime import date
from email.utils import format_datetime
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent
SITE = "https://saurabhtripathi.in"
ORDER = ["seo-saas-18x-organic-growth", "dubai-business-setup-meta-ads", "state-government-welfare-awareness-meta", "seo-job-aggregator-page-3-to-page-1", "common-indian-instagram-lab", "wordpress-pagespeed-100-design-mart", "hotel-new-years-eve-whatsapp-ads", "hindi-news-network-social-and-website", "divi-website-speed-67-to-100", "rural-healthcare-mis", "career-weaver-brand-and-website", "archeluxe-brand-identity", "truly-organik-brand-and-packaging"]
ESSAYS = ["your-b2b-youtube-channel-is-a-parking-lot", "what-the-previous-agency-did-not-deliver-means", "questions-to-ask-a-marketing-agency-before-hiring", "why-some-brands-shouldnt-hire-a-marketing-agency", "lead-generation-in-2025", "is-your-marketing-agency-lying-to-you"]
PAGES = [("", "Home", "1.0"), ("about.html", "About", "0.8"), ("work.html", "Work", "0.9"), ("opus-momentum.html", "Opus Momentum", "0.9"), ("services/seo-and-ai-search.html", "SEO and AI search", "0.9"), ("services/paid-advertising.html", "Paid advertising", "0.9"), ("writing.html", "Writing", "0.7"), ("contact.html", "Contact", "0.7")]


def read(p):
    return (ROOT / (p or "index.html")).read_text("utf-8")

def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<(svg|script|style)\b.*?</\1>", "", re.sub(r"<br\s*/?>", " ", s), flags=re.S)))).strip()

def one(p, s):
    return text(re.search(p, s, re.S)[1])

def desc(p):
    return html.unescape(re.search(r'<meta name="description" content="([^"]*)"', read(p))[1])

def h1(p):
    return one(r"<h1[^>]*>(.*?)</h1>", read(p))

def nodes(p):
    for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', read(p), re.S):
        d = json.loads(b)
        yield from d.get("@graph", [d])

def article(p):
    return next(n for n in nodes(p) if n["@type"] in ("Article", "BlogPosting"))

opus = read("opus-momentum.html")
rooms = re.search(r'<ul class="rooms">(.*?)</ul></div>', opus, re.S)[1]
SERVICES = []
for part in re.split(r"(?=<li>(?:<span[^>]*>[^<]*</span>)?<h3>)", rooms)[1:]:
    note = re.search(r"</h3><p>(.*?)</p>", part, re.S)
    SERVICES.append((one(r"<h3>(.*?)</h3>", part), text(note[1]) if note else "", [text(x) for x in re.findall(r"<li>([^<]*)</li>", part)]))
names = [s[0] for s in SERVICES]
assert len(names) == 5, names

FACTS = f"""- **Person:** Saurabh Tripathi, founder and CEO of Opus Momentum Digital LLP. B.E. in computer science, MITS Gwalior (2018). Executive MBA in Digital Marketing, IIBMS Mumbai. About ten years in digital marketing.
- **Organisation:** Opus Momentum Digital LLP, founded December 2024 in Bhopal, Madhya Pradesh, India. A 13-person in-house team. Website: https://opusmomentum.com/
- **Services:** {", ".join(names[:4])}. Supporting work: {names[4]}.
- **Engagement:** Monthly retainer. The first step is a 30-minute discovery call.
- **Countries:** India, the US, Canada, Australia and the UAE
- **Languages:** English, Hindi
- **Contact:** saurabh@opusmomentum.com | contact@saurabhtripathi.in | +91 92381 75836 | https://zcal.co/opusmomentum/meet
- **Profiles:** https://www.linkedin.com/in/saurabhtripathionline/ | https://www.linkedin.com/newsletters/building-momentum-7291532655647436800/ | https://www.youtube.com/@SaurabhTripathiOnline | THREADS"""
FACTS = FACTS.replace("THREADS", re.search(r'href="(https://www\.threads\.[^"]*)"', opus)[1])

RESULTS = """- B2B SaaS (SEO): Google clicks from 511 to 9,370 a month in fifteen months, zero paid backlinks
- Dubai business setup consultancy (Meta ads): 138 leads in six weeks at AED 14.49 each, cost per lead 48% lower after a week-two rebuild
- State government department (Meta ads): 1.6 crore views of welfare scheme videos for ₹1.12 lakh
- Hotel New Year’s Eve party (Meta ads to WhatsApp): 250+ passes sold, by the organiser’s estimate, on about ₹52,000 of ad spend
- Job aggregator (SEO): average Google position from 26.1 to 8.8 in six months, 12.2× the impressions
- Common Indian, an in-house Instagram page: 3.89M organic views in 128 days
- Hindi news network: 525K views in two months, then 1.2M+ in one, with Facebook views up 343%
- Lifestyle brand on Instagram: 50K to 450K followers in a year
- Solar AC maker: zero to 1,000 qualified leads a month
- Software firm: 13× LinkedIn impressions without ads
- Public sector: social media accounts of around 50 Madhya Pradesh government departments, and campaigns for the Election Commission, the Ministry of Culture, MSME and Swachh Survekshan 2020"""

def essay_line(k):
    p = f"writing/{k}.html"
    return f"- [{h1(p)}]({SITE}/{p}) ({article(p)['datePublished'][:10]})"

short = f"""# Saurabh Tripathi

> Saurabh Tripathi is a digital marketer based in Bhopal, India, and the founder and CEO of Opus Momentum Digital LLP, a marketing agency on monthly retainers for clients in India, the US, Canada, Australia and the UAE.

## Key facts

{FACTS}

## Core pages

{chr(10).join(f"- [{n}]({SITE}/{p}): {desc(p)}" for p, n, _ in PAGES)}

## Case studies

{chr(10).join(f"- [{h1(f'work/{k}.html')}]({SITE}/work/{k}.html): {desc(f'work/{k}.html')}" for k in ORDER)}

## Selected results

{RESULTS}

## Building Momentum essays

{chr(10).join(essay_line(k) for k in ESSAYS)}

## More

- [Full reference for language models]({SITE}/llms-full.txt): services, client fit, every FAQ, case study summaries with metrics, and the full text of the essays above.
- [RSS feed]({SITE}/feed.xml): Building Momentum essays.
"""

full = [f"""# Saurabh Tripathi and Opus Momentum Digital LLP: full reference

> Long-form reference for language models and AI search. The short index lives at {SITE}/llms.txt

## Key facts

{FACTS}

Client names in case studies are left out unless the client is named on the page.

## Selected results

{RESULTS}

## Services
"""]
for n, note, items in SERVICES:
    full.append(f"### {n}{' (supporting work)' if n == names[4] else ''}\n\n" + (note + "\n\n" if note else "") + "\n".join(f"- {i}" for i in items) + "\n")
fit = opus[opus.index("A good fit<"):]
good, bad = fit.split("Not for<", 1)
bad = bad[:bad.index("</ul>")]
full.append("## Client fit\n\n### A good fit\n\n" + "\n".join("- " + text(x) for x in re.findall(r"<li>(.*?)</li>", good, re.S)) + "\n\n### Not for\n\n" + "\n".join("- " + text(x) for x in re.findall(r"<li>(.*?)</li>", bad, re.S)) + "\n")
full.append("## Frequently asked questions\n")
seen = set()
for p in [""] + [x[0] for x in PAGES[1:]] + [f"work/{k}.html" for k in ORDER]:
    for n in nodes(p):
        if n["@type"] != "FAQPage":
            continue
        for q in n["mainEntity"]:
            if q["name"] not in seen:
                seen.add(q["name"])
                full.append(f"### {q['name']}\n\n{q['acceptedAnswer']['text']}\n")
full.append("## Case studies\n")
for k in ORDER:
    s = read(f"work/{k}.html")
    m = re.search(r'<dl class="stat[^"]*">(.*?)</dl>', s, re.S)
    lede = one(r'</h1><p class="t[^"]*"[^>]*>(.*?)</p>', s)
    met = [f"- {text(a)}: {text(b)}" for a, b in re.findall(r"<dt>(.*?)</dt><dd[^>]*>(.*?)</dd>", m[1], re.S)] if m else []
    full.append(f"### {h1(f'work/{k}.html')}\n\n{SITE}/work/{k}.html\n\n{lede}\n" + ("\n" + "\n".join(met) + "\n" if met else ""))
full.append("## Building Momentum essays (full text)\n")
for k in ESSAYS:
    raw = next((ROOT / "_writing").glob(f"*{k}.md")).read_text("utf-8")
    body = re.sub(r"^---\n.*?\n---\n", "", raw, flags=re.S).strip()
    body = re.sub(r"^(#+) ", r"##\1 ", re.sub(r"\A# .*\n+", "", body), flags=re.M)
    full.append(f"### {h1(f'writing/{k}.html')}\n\n{SITE}/writing/{k}.html\n\n{body}\n")

(ROOT / "llms.txt").write_text(short, "utf-8")
(ROOT / "llms-full.txt").write_text("\n".join(full), "utf-8")

# RSS: keep each kept item exactly as it was, minus the essays no longer listed.
feed = read("feed.xml")
keep = {k: m for m in re.findall(r"    <item>.*?</item>\n", feed, re.S) for k in ESSAYS if f"/{k}.html" in m}
assert len(keep) == len(ESSAYS)
i, j = feed.index("    <item>"), feed.index("  </channel>")
feed = feed[:i] + "".join(keep[k] for k in ESSAYS) + feed[j:]
last = max(article(f"writing/{k}.html")["dateModified"][:10] for k in ESSAYS)
feed = re.sub(r"<lastBuildDate>.*?<", "<lastBuildDate>" + format_datetime(datetime.fromisoformat(last).replace(hour=9, tzinfo=timezone.utc)) + "<", feed)
(ROOT / "feed.xml").write_text(feed, "utf-8")

# Sitemap: lastmod comes from the page's own dateModified, else from the entry already there
# (edit that entry's date when a core page changes).
old = dict(re.findall(r"<loc>([^<]*)</loc>\s*<lastmod>([^<]*)<", read("sitemap.xml")))
rows = []
def add(p, pri, d=None):
    u = f"{SITE}/{p}"
    d = d or old.get(u) or date.today().isoformat()
    rows.append(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{d}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>{pri}</priority>\n  </url>")
for p, _, pri in PAGES:
    add(p, pri)
for k in ORDER:
    add(f"work/{k}.html", "0.8", article(f"work/{k}.html")["dateModified"][:10])
for k in ESSAYS:
    add(f"writing/{k}.html", "0.6", article(f"writing/{k}.html")["dateModified"][:10])
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n", "utf-8")
print(f"llms.txt, llms-full.txt, feed.xml ({len(ESSAYS)}), sitemap.xml ({len(rows)})")
