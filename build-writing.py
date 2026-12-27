#!/usr/bin/env python3
"""Build the Building Momentum essay pages from _writing/*.md.

Each source file is a small header above a `---` line, then the issue body in
a tiny Markdown subset: paragraphs, ### / #### headings, "- " bullets,
**bold**, *italic* and [links](url) (absolute or site-relative).

Header fields, one per line as `key: value`:
  title, date, source       required
  seo_title                 <title> override (keep it <= 60 chars)
  seo_description           meta description override (140-155 chars)
  dateModified              ISO date of the last real edit (defaults to date)
  tldr                      40-60 word summary shown above the essay
  update                    dated editor's note shown above the essay
  tags                      comma list: agency-ops, seo-growth, social-content, paid-leads
  related_work              comma list of work/<slug> case studies
  related_writing           comma list of writing/<slug> essays

Running this script:
  - writes writing/<slug>.html for every issue
  - rewrites the archive list in writing.html (between ISSUES markers)
  - rewrites the essay entries in sitemap.xml (between WRITING markers)
  - writes feed.xml (RSS 2.0) at the site root
  - runs build-llms.py to regenerate llms-full.txt

Usage: python3 build-writing.py
"""

import sys
if "--old-design" not in sys.argv:
    sys.exit("This script still writes the old page design. Edit writing/*.html directly, then run build-llms.py.")

import html
import json
import re
import subprocess
import sys
from datetime import date, datetime, timezone
from email.utils import format_datetime
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "_writing"
OUT = ROOT / "writing"
SITE = "https://saurabhtripathi.in"
NEWSLETTER = "https://www.linkedin.com/newsletters/building-momentum-7291532655647436800/"
ARROW = '<svg class="icon" aria-hidden="true"><use href="#i-arrow-ur"/></svg>'
TAG_NAMES = {
    "agency-ops": "Agency operations",
    "seo-growth": "SEO & growth",
    "social-content": "Social & content",
    "paid-leads": "Paid ads & leads",
}
GREETINGS = re.compile(r"^(hey there|namaskar)\b", re.I)


# ---------- parsing ----------

def parse(path):
    head, body = path.read_text(encoding="utf-8").split("\n---\n", 1)
    meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
    num, slug = path.stem.split("-", 1)
    meta.update(num=int(num), slug=slug, body=body.strip(),
                date=date.fromisoformat(meta["date"]))
    meta["modified"] = date.fromisoformat(meta["dateModified"]) if "dateModified" in meta else meta["date"]
    for key in ("tags", "related_work", "related_writing"):
        meta[key] = [v.strip() for v in meta.get(key, "").split(",") if v.strip()]
    unknown = set(meta["tags"]) - set(TAG_NAMES)
    if unknown:
        sys.exit(f"{path.name}: unknown tags {sorted(unknown)}")
    words = len(re.findall(r"\w+", body))
    meta["words"] = words
    meta["minutes"] = max(1, round(words / 230))
    meta["excerpt"] = excerpt(body)
    meta["description"] = meta.get("seo_description") or meta["excerpt"]
    meta["page_title"] = meta.get("seo_title") or f"{meta['title']} | Saurabh Tripathi"
    return meta


def excerpt(body, limit=165):
    for para in body.split("\n\n"):
        text = re.sub(r"[*#\[\]]|\(http[^)]*\)", "", para).strip()
        if not text or GREETINGS.match(text) or text.startswith("-"):
            continue
        if len(text) <= limit:
            return text
        sentences = re.split(r"(?<=[.!?])\s+", text)
        if sentences and len(sentences[0]) <= limit:
            out = sentences[0]
            for s in sentences[1:]:
                if len(out) + 1 + len(s) <= limit:
                    out += " " + s
                else:
                    break
            return out
        cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;:—-")
        return cut + "…"
    return ""


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)",
                  r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)
    text = re.sub(r"\[([^\]]+)\]\((/[^)]*)\)", r'<a href="\2">\1</a>', text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*(?!\s)(.+?)(?<!\s)\*(?!\*)", r"<em>\1</em>", text)
    return text


def render(body):
    out, first = [], True
    for block in body.split("\n\n"):
        block = block.strip()
        if block.startswith("#### "):
            out.append(f"<h3>{inline(block[5:])}</h3>")
        elif block.startswith("### "):
            out.append(f"<h2>{inline(block[4:])}</h2>")
        elif block.startswith("- "):
            items = [inline(l[2:]) for l in block.splitlines()]
            out.append("<ul>\n" + "\n".join(f"  <li>{i}</li>" for i in items) + "\n</ul>")
        else:
            cls = ""
            if first and not GREETINGS.match(block):
                cls, first = ' class="first-para"', False
            elif first:
                cls = ' class="greeting"'
            out.append(f"<p{cls}>{inline(block).replace(chr(10), '<br />')}</p>")
    return "\n".join(out)


def fmt(d):
    return f"{d.day} {d.strftime('%B %Y')}"


# ---------- page shell, borrowed from writing.html ----------

def shell():
    page = (ROOT / "writing.html").read_text(encoding="utf-8")
    # Stop before writing.html's own JSON-LD so essays only carry BlogPosting.
    head_links = page[page.index('  <link rel="icon"'):page.index('  <script type="application/ld+json">')]
    body_to_main = page[page.index("</head>"):page.index('  <main id="main">')]
    after_main = page[page.index("  </main>") + len("  </main>\n"):]
    return head_links, body_to_main, after_main


def work_title(slug):
    """Case study headline, read from the work page's <h1> so there is one source."""
    page = (ROOT / "work" / f"{slug}.html").read_text(encoding="utf-8")
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S).group(1)
    return html.unescape(re.sub(r"<[^>]+>", "", h1)).strip()


def og_image(it):
    return f"{SITE}/assets/img/og/writing-{it['slug']}.png"


def related_block(it, by_slug):
    links = []
    for slug in it["related_work"]:
        links.append(f'<li><a href="/work/{slug}.html"><span>Case study</span><strong>{html.escape(work_title(slug))}</strong></a></li>')
    for slug in it["related_writing"]:
        other = by_slug[slug]
        links.append(f'<li><a href="/writing/{slug}.html"><span>Essay · Issue {other["num"]:02d}</span><strong>{html.escape(other["title"])}</strong></a></li>')
    if not links:
        return ""
    body = "\n            ".join(links)
    return f"""
        <section class="related" aria-labelledby="related-h">
          <h2 id="related-h">Related work &amp; essays</h2>
          <ul>
            {body}
          </ul>
          <p class="related-note">Want this kind of thinking on your account? See how <a href="/opus-momentum.html">Opus Momentum</a> works.</p>
        </section>
"""


def note_blocks(it):
    out = ""
    if it.get("update"):
        out += f"""        <aside class="tldr update" aria-label="Update">
          <p class="label">Update · {html.escape(it.get('update_label', fmt(it['modified'])))}</p>
          <p>{inline(it['update'])}</p>
        </aside>
"""
    if it.get("tldr"):
        out += f"""        <aside class="tldr" aria-label="Summary">
          <p class="label">Summary</p>
          <p>{inline(it['tldr'])}</p>
        </aside>
"""
    return out


def article_page(it, prev, nxt, parts, by_slug):
    head_links, body_to_main, after_main = parts
    url = f"{SITE}/writing/{it['slug']}.html"
    title = html.escape(it["title"])
    page_title = html.escape(it["page_title"])
    desc = html.escape(it["description"])
    image = og_image(it)
    about = [{"@type": "Thing", "name": TAG_NAMES[t]} for t in it["tags"]] or [
        {"@type": "Thing", "name": "Digital Marketing"}]
    ld = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": it["title"],
        "description": it["description"],
        "datePublished": it["date"].isoformat(),
        "dateModified": it["modified"].isoformat(),
        "wordCount": it["words"],
        "url": url,
        "mainEntityOfPage": url,
        "image": image,
        "inLanguage": "en-IN",
        "about": about,
        "keywords": [TAG_NAMES[t] for t in it["tags"]],
        "isPartOf": {"@type": "Blog", "name": "Building Momentum", "url": f"{SITE}/writing.html"},
        "sameAs": it["source"],
        "author": {"@id": f"{SITE}/#person"},
        "publisher": {"@id": f"{SITE}/#person"},
    }
    if it.get("tldr"):
        ld["abstract"] = it["tldr"]
    nav = []
    if prev:
        nav.append(f'<a class="prev" href="/writing/{prev["slug"]}.html"><span>Older</span><strong>{html.escape(prev["title"])}</strong></a>')
    if nxt:
        nav.append(f'<a class="next" href="/writing/{nxt["slug"]}.html"><span>Newer</span><strong>{html.escape(nxt["title"])}</strong></a>')
    updated = ""
    if it["modified"] != it["date"]:
        updated = f'\n          <div><dt>Updated</dt><dd><time datetime="{it["modified"].isoformat()}">{fmt(it["modified"])}</time></dd></div>'
        facts_cls = "facts rise"
    else:
        facts_cls = "facts three rise"
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{page_title}</title>
  <meta name="description" content="{desc}" />
  <meta name="author" content="Saurabh Tripathi" />
  <link rel="canonical" href="{url}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Saurabh Tripathi" />
  <meta property="og:url" content="{url}" />
  <meta property="og:title" content="{title}" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:image" content="{image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="article:published_time" content="{it['date'].isoformat()}" />
  <meta property="article:modified_time" content="{it['modified'].isoformat()}" />
  <meta property="article:author" content="Saurabh Tripathi" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title}" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="{image}" />
{head_links}  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{body_to_main}  <main id="main">

    <section class="page-hero essay-hero">
      <div class="wrap" data-reveal>
        <div class="hero-meta label">
          <span><a href="/writing.html">Building Momentum</a> · Issue {it['num']:02d}</span>
        </div>
        <h1 class="display rise">{title}</h1>
        <dl class="{facts_cls}" style="--d:200ms">
          <div><dt>Published</dt><dd><time datetime="{it['date'].isoformat()}">{fmt(it['date'])}</time></dd></div>{updated}
          <div><dt>Reading time</dt><dd>{it['minutes']} min</dd></div>
          <div><dt>Written by</dt><dd>Saurabh Tripathi</dd></div>
        </dl>
      </div>
    </section>

    <section class="section" style="border-top:0;padding-top:0">
      <div class="wrap">
{note_blocks(it)}        <article class="essay">
{render(it['body'])}
        </article>
{related_block(it, by_slug)}
        <aside class="origin">
          <p>First published in <strong>Building Momentum</strong>, Saurabh's newsletter on LinkedIn.</p>
          <div class="acts">
            <a class="btn" href="{NEWSLETTER}" target="_blank" rel="noopener">Subscribe on LinkedIn {ARROW}</a>
            <a class="link-arrow" href="{html.escape(it['source'])}" target="_blank" rel="noopener">Comment on the original {ARROW}</a>
          </div>
        </aside>

        <nav class="issue-nav" aria-label="More issues">
          {chr(10).join('          ' + n for n in nav).strip()}
        </nav>
        <p class="issue-all"><a class="link-arrow" href="/writing.html">All issues {ARROW}</a></p>
      </div>
    </section>

    <section class="closing" aria-labelledby="closing-h">
      <div class="wrap" data-reveal>
        <h2 id="closing-h" class="display sm rise">Got something to <span class="hl">talk about</span>?</h2>
        <p class="lede rise">Thirty minutes, direct with Saurabh. No slides, no sales pitch.</p>
        <div class="closing-row rise">
          <a class="btn" href="https://zcal.co/opusmomentum/meet" target="_blank" rel="noopener">Book a 30-min call {ARROW}</a>
          <span class="label">Thirty minutes · Direct with Saurabh · No slides</span>
        </div>
      </div>
    </section>

  </main>
{after_main}"""


def archive(items):
    rows = []
    for it in items:
        rows.append(f"""          <li data-tags="{' '.join(it['tags'])}"><a href="/writing/{it['slug']}.html">
            <span class="n">{it['num']:02d}</span>
            <span class="main">
              <span class="meta"><time datetime="{it['date'].isoformat()}">{fmt(it['date'])}</time> · {it['minutes']} min read</span>
              <h3>{html.escape(it['title'])}</h3>
              <span class="ex">{html.escape(it['excerpt'])}</span>
            </span>
            {ARROW}
          </a></li>""")
    return "\n".join(rows)


def rfc822(d):
    return format_datetime(datetime(d.year, d.month, d.day, 9, 0, tzinfo=timezone.utc))


def feed(items):
    def x(t):
        return html.escape(t, quote=False)
    entries = []
    for it in items:
        url = f"{SITE}/writing/{it['slug']}.html"
        cats = "".join(f"\n      <category>{x(TAG_NAMES[t])}</category>" for t in it["tags"])
        entries.append(f"""    <item>
      <title>{x(it['title'])}</title>
      <link>{url}</link>
      <guid isPermaLink="true">{url}</guid>
      <pubDate>{rfc822(it['date'])}</pubDate>
      <dc:creator>Saurabh Tripathi</dc:creator>
      <description>{x(it['description'])}</description>{cats}
    </item>""")
    newest = max(it["modified"] for it in items)
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Saurabh Tripathi - Building Momentum</title>
    <link>{SITE}/writing.html</link>
    <atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Building Momentum, Saurabh Tripathi's newsletter on marketing, agencies and growth.</description>
    <language>en-in</language>
    <managingEditor>contact@saurabhtripathi.in (Saurabh Tripathi)</managingEditor>
    <lastBuildDate>{rfc822(newest)}</lastBuildDate>
{chr(10).join(entries)}
  </channel>
</rss>
"""


def replace_between(text, start, end, new):
    a, b = text.index(start) + len(start), text.index(end)
    return text[:a] + "\n" + new + "\n" + text[b:]


def check(items, by_slug):
    for it in items:
        for slug in it["related_work"]:
            if not (ROOT / "work" / f"{slug}.html").exists():
                sys.exit(f"{it['slug']}: related_work '{slug}' not found")
        for slug in it["related_writing"]:
            if slug not in by_slug:
                sys.exit(f"{it['slug']}: related_writing '{slug}' not found")
        if len(it["page_title"]) > 60:
            print(f"warning: {it['slug']} title is {len(it['page_title'])} chars")


def main():
    items = sorted((parse(p) for p in SRC.glob("*.md")), key=lambda i: i["num"])
    by_slug = {it["slug"]: it for it in items}
    check(items, by_slug)
    OUT.mkdir(exist_ok=True)
    parts = shell()
    for i, it in enumerate(items):
        prev = items[i - 1] if i > 0 else None
        nxt = items[i + 1] if i + 1 < len(items) else None
        (OUT / f"{it['slug']}.html").write_text(article_page(it, prev, nxt, parts, by_slug), encoding="utf-8")

    newest_first = list(reversed(items))
    w = ROOT / "writing.html"
    w.write_text(replace_between(w.read_text(encoding="utf-8"),
                 "<!-- ISSUES:START -->", "          <!-- ISSUES:END -->",
                 archive(newest_first)), encoding="utf-8")

    entries = "\n".join(f"""  <url>
    <loc>{SITE}/writing/{it['slug']}.html</loc>
    <lastmod>{it['modified'].isoformat()}</lastmod>
    <priority>0.7</priority>
  </url>""" for it in newest_first)
    s = ROOT / "sitemap.xml"
    s.write_text(replace_between(s.read_text(encoding="utf-8"),
                 "<!-- WRITING:START -->", "  <!-- WRITING:END -->", entries), encoding="utf-8")

    (ROOT / "feed.xml").write_text(feed(newest_first), encoding="utf-8")
    print(f"Built {len(items)} issues and feed.xml.")

    subprocess.run([sys.executable, str(ROOT / "build-llms.py")], check=True)


if __name__ == "__main__":
    main()
