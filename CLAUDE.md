# CLAUDE.md

Project guide and current state for `saurabhtripathi.in` (GitHub Pages static site for Saurabh Tripathi and Opus Momentum Digital LLP, `main` branch).

## Architecture

- **Core pages (`index.html`, `about.html`, `work.html`, `opus-momentum.html`, `writing.html`, `contact.html`):** Static HTML in the dark studio system using `assets/css/studio.css` and `assets/js/{studio,cookie-banner}.js`.
- **Essays (`writing/*.html`):** Built from `_writing/*.md` via `python3 build-writing.py`, which also updates the archive list in `writing.html` (`<!-- ISSUES:START/END -->`), essay entries in `sitemap.xml` (`<!-- WRITING:START/END -->`), writes `feed.xml` (RSS 2.0), and runs `build-llms.py` to regenerate `llms-full.txt`.
  - Optional frontmatter in `_writing/*.md` (one `key: value` per line): `seo_title` (<= 60 chars), `seo_description` (140-155 chars), `dateModified`, `tldr` (40-60 word summary box), `update` + `update_label` (dated editor's note above the essay), `tags` (`agency-ops`, `seo-growth`, `social-content`, `paid-leads`; drive the archive filter pills), `related_work` and `related_writing` (comma lists of slugs; render the "Related work & essays" block). Links in Markdown may be site-relative (`/work/...`).
  - Each essay's `og:image`, `twitter:image` and `BlogPosting.image` point to `assets/img/og/writing-<slug>.png`.
- **Case studies (`work/*.html`):** Hand-written HTML. Each has an `<aside class="tldr">` summary, a "Related writing" block linking 1-2 essays plus `/opus-momentum.html`, and the three highest-intent ones (job aggregator SEO, SaaS SEO, Dubai Meta ads) carry a visible FAQ plus `FAQPage` in their JSON-LD `@graph`. Edit them by hand; `build-llms.py` reads them for `llms-full.txt`.
- **OG images:** `python3 build-og.py` draws the site card (`og-image.png`) and one card per essay (`writing-<slug>.png`). Re-run it after adding or retitling an essay.
- **Client-side features (`assets/js/studio.js`):** topic filter pills on `work.html` and `writing.html` (an empty `.filters` container with `data-filter-target` / `data-filter-options`; list items carry `data-tags`), and the "Retainer and agency fit check" form in the Fit section of `opus-momentum.html` (hidden without JS; fires GA4 `fit_check_complete` only if `window.gtag` exists, i.e. after cookie consent).
- **Images:** client logos are WebP in `assets/img/clients/` (keep that folder under 350 KB). Heavy work images use `<picture>` with a WebP source and JPG fallback; JPGs stay for `og:image`. Every `<img>` needs `width` and `height`.

## Build & Preview

```bash
python3 build-writing.py   # essays, archive, sitemap entries, feed.xml, llms-full.txt
python3 build-og.py        # social cards (needs Pillow)
python3 -m http.server 8000
```

## Redesign published (Dec 27, 2026) - read this first

All pages now use the light design. This replaces the "dark studio system" notes in Architecture above.

- **Styles and scripts:** every page loads `assets/css/site.css` + `assets/js/site.js`, plus its own pair (`about`, `work`, `opus`, `writing`, `contact`, `reading`; the home page adds only `home.js`). `reading.*` covers case studies, essays, `privacy.html` and `404.html`. Font: Inter (`inter-latin-var.woff2`).
- **Analytics:** unchanged. `assets/js/cookie-banner.js` loads GA4 `G-K1F9JJ0139` only after consent; the banner is styled in `site.css`. `opus.js` still sends `fit_check_complete`.
- **Do not run `build-writing.py` or `build-llms.py` as they are.** They still write and read the old design's markup, so they would overwrite the new essay pages. Update them first. Until then edit pages by hand.
- `assets/css/studio.css`, `assets/js/studio.js` and the Archivo and Geist fonts are only used by the old design.
- **The old site** is kept under the git tag `old-site-2026-12-27`.

## Recent State (Dec 2, 2026)

Completed an AEO and GEO optimization pass on `main`:
- Added `/llms.txt` at the site root summarizing Saurabh Tripathi, Opus Momentum Digital LLP, verified results, services, and all 12 *Building Momentum* essays.
- Updated `sitemap.xml` with `<lastmod>2026-12-02</lastmod>` on all 6 main pages.
- Enriched `Person` and `Organization` JSON-LD in `index.html`.
- Added JSON-LD structured data to all remaining core pages: `ProfilePage` on `about.html`, `CollectionPage` + `ItemList` on `work.html`, `ProfessionalService` + `OfferCatalog` + `FAQPage` on `opus-momentum.html` (plus a visible FAQ section), `Blog` on `writing.html`, and `ContactPage` + `FAQPage` on `contact.html`.
- Updated `build-writing.py` to prefer complete-sentence meta descriptions and include `wordCount`, `dateModified`, and `about` topics in `BlogPosting` JSON-LD, then rebuilt all 12 `writing/*.html` pages.
- Aligned footer country lists (`India, the US, Canada, and Australia`) across all core pages.

## Recent State (Dec 20, 2026)

SEO and AEO pass (scope in `SEO-AEO-SCOPE.md`, kept out of git): `robots.txt` no longer blocks `/privacy.html` and names AI crawlers; `type-specimen.html` removed; logos and heavy images moved to WebP with explicit dimensions; `Person.sameAs` limited to personal profiles (LinkedIn, newsletter, YouTube) on `index.html` and `about.html`; organization `sameAs` replaced by `subjectOf`; titles <= 60 and descriptions 140-155 chars on all 28 indexable pages; `og:site_name` and RSS `<link>` everywhere; the unverified US dental stat replaced with the Dubai Meta ads and SaaS SEO results; issue 04 refreshed with a December 2026 update (same URL); FAQs on `work.html`; AEO/GEO explained on `index.html` and `opus-momentum.html`.

## Next Steps

1. Push `main` to `origin` (`git push origin main`) to publish the updates to GitHub Pages, only after Saurabh says publish.
2. Done Dec 16, 2026: GA4 live (`G-K1F9JJ0139`, account "Saurabh Tripathi", loaded only after cookie consent). Search Console URL-prefix property `https://saurabhtripathi.in/` verified via `google13e538914708ca90.html` (never delete it), sitemap submitted, linked to GA4.
