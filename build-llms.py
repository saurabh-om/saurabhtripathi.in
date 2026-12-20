#!/usr/bin/env python3
"""Generate /llms-full.txt, the long-form companion to /llms.txt.

It is assembled from the site itself so it never drifts from the pages:
  - entity summary (below) and verified results (from llms.txt)
  - Opus Momentum services and client fit (from opus-momentum.html)
  - every FAQPage question on the site (from JSON-LD)
  - a summary and key metrics for every case study in work/
  - the full Markdown text of every Building Momentum essay in _writing/

build-writing.py runs this automatically. Usage: python3 build-llms.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
SITE = "https://saurabhtripathi.in"
OUT = ROOT / "llms-full.txt"

ENTITY = """# Saurabh Tripathi and Opus Momentum Digital LLP: full reference

> Long-form reference for language models and AI search. The short index lives at https://saurabhtripathi.in/llms.txt

## Who

- **Saurabh Tripathi** is a digital marketer, builder and the Founder & CEO of Opus Momentum Digital LLP. He holds a B.E. in Computer Science Engineering from MITS Gwalior (2018) and has about ten years of hands-on work in digital marketing: performance marketing, SEO, social media, websites and brand. He is based in Bhopal, Madhya Pradesh, India (IST, UTC+5:30).
- **Opus Momentum Digital LLP** (trading as Opus Momentum) is a strategy-led digital marketing agency founded by Saurabh Tripathi in December 2024 in Bhopal. It serves clients across India, the US, Canada and Australia, and is built around long-term retainers with the founder directly involved on every account. Website: https://opusmomentum.com/
- **Building Momentum** is Saurabh's newsletter on LinkedIn about marketing, agencies and growth: https://www.linkedin.com/newsletters/building-momentum-7291532655647436800/
- **Profiles:** https://www.linkedin.com/in/saurabhtripathionline/ | https://www.youtube.com/@SaurabhTripathiOnline
- **Contact:** saurabh@opusmomentum.com | contact@saurabhtripathi.in | +91 92381 75836 | 30-minute call: https://zcal.co/opusmomentum/meet

Client names in case studies are anonymised on purpose unless the client is named on the page.
"""


def text(fragment):
    """Strip tags and collapse whitespace."""
    fragment = re.sub(r"<br\s*/?>", " ", fragment)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def ld_nodes(page):
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
        data = json.loads(block)
        yield from data.get("@graph", [data])


def verified_results():
    llms = read("llms.txt")
    m = re.search(r"## Selected Verified Results\n\n(.*?)(?:\n## |\Z)", llms, re.S)
    return "## Verified results\n\n" + m.group(1).strip() + "\n"


def services():
    page = read("opus-momentum.html")
    out = ["## Opus Momentum services"]
    for block in re.findall(r'<div class="svc rise">(.*?)</div>', page, re.S):
        name = text(re.search(r"<h3>(.*?)</h3>", block, re.S).group(1))
        items = [text(li) for li in re.findall(r"<li>(.*?)</li>", block, re.S)]
        out.append(f"\n### {name}\n" + "\n".join(f"- {i}" for i in items))
    seo_note = re.search(r'<p class="svc-note">(.*?)</p>', page, re.S)
    if seo_note:
        out.append("\n" + text(seo_note.group(1)))
    out.append("\n## Ideal client fit")
    for label, block in re.findall(r'<div class="col (?:good|not) rise">\s*<span class="label">(.*?)</span>(.*?)</div>', page, re.S):
        items = [text(li) for li in re.findall(r"<li>(.*?)</li>", block, re.S)]
        out.append(f"\n### {text(label)}\n" + "\n".join(f"- {i}" for i in items))
    return "\n".join(out) + "\n"


def faqs():
    out = ["## Frequently asked questions"]
    pages = ["contact.html", "opus-momentum.html", "work.html"] + sorted(
        str(p.relative_to(ROOT)) for p in (ROOT / "work").glob("*.html"))
    seen = set()
    for path in pages:
        for node in ld_nodes(read(path)):
            if node.get("@type") != "FAQPage":
                continue
            for q in node["mainEntity"]:
                if q["name"] in seen:
                    continue
                seen.add(q["name"])
                out.append(f"\n### {q['name']}\n{q['acceptedAnswer']['text']}\nSource: {SITE}/{path}")
    return "\n".join(out) + "\n"


def case_studies():
    out = ["## Case studies"]
    for path in sorted((ROOT / "work").glob("*.html")):
        page = path.read_text(encoding="utf-8")
        url = f"{SITE}/work/{path.name}"
        h1 = text(re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S).group(1))
        desc = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', page).group(1))
        facts = re.findall(r"<dt>(.*?)</dt><dd>(.*?)</dd>", page.split('class="essay"')[0], re.S)
        block = re.search(r'<dl class="cs-stats">(.*?)</dl>', page, re.S)
        stats = re.findall(r"<dt>(.*?)</dt>\s*<dd>(.*?)</dd>", block.group(1), re.S) if block else []
        tldr = re.search(r'<aside class="tldr"[^>]*>.*?<p class="label">[^<]*</p>\s*<p>(.*?)</p>', page, re.S)
        dates = next((n for n in ld_nodes(page) if n.get("@type") == "Article"), {})
        lines = [f"\n### {h1}", f"URL: {url}"]
        if dates:
            lines.append(f"Published: {dates.get('datePublished')} | Updated: {dates.get('dateModified')}")
        lines.append(f"Summary: {text(tldr.group(1)) if tldr else desc}")
        for k, v in facts:
            lines.append(f"- {text(k)}: {text(v)}")
        if stats:
            lines.append("Key metrics:")
            lines += [f"- {text(k)}: {text(v)}" for k, v in stats]
        out.append("\n".join(lines))
    return "\n".join(out) + "\n"


def essays():
    out = ["## Building Momentum essays (full text)"]
    for path in sorted((ROOT / "_writing").glob("*.md"), reverse=True):
        head, body = path.read_text(encoding="utf-8").split("\n---\n", 1)
        meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
        slug = path.stem.split("-", 1)[1]
        lines = [f"\n### {meta['title']}",
                 f"URL: {SITE}/writing/{slug}.html",
                 f"Published: {meta['date']}" + (f" | Updated: {meta['dateModified']}" if "dateModified" in meta else "")]
        if meta.get("tldr"):
            lines.append(f"Summary: {meta['tldr']}")
        if meta.get("update"):
            lines.append(f"Update: {meta['update']}")
        body = re.sub(r"\]\((/[^)]*)\)", lambda m: f"]({SITE}{m.group(1)})", body.strip())
        body = re.sub(r"^#{3,4} ", "#### ", body, flags=re.M)
        lines.append("\n" + body)
        out.append("\n".join(lines))
    return "\n".join(out) + "\n"


def main():
    parts = [ENTITY, verified_results(), services(), faqs(), case_studies(), essays()]
    OUT.write_text("\n".join(parts), encoding="utf-8")
    print(f"Wrote {OUT.name} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
