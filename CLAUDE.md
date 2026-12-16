# CLAUDE.md

Project guide and current state for `saurabhtripathi.in` (GitHub Pages static site for Saurabh Tripathi and Opus Momentum Digital LLP, `main` branch).

## Architecture

- **Core pages (`index.html`, `about.html`, `work.html`, `opus-momentum.html`, `writing.html`, `contact.html`):** Static HTML in the dark studio system using `assets/css/studio.css` and `assets/js/{studio,cookie-banner}.js`.
- **Essays (`writing/*.html`):** Built from `_writing/*.md` via `python3 build-writing.py`, which also updates the archive list in `writing.html` (`<!-- ISSUES:START/END -->`) and essay entries in `sitemap.xml` (`<!-- WRITING:START/END -->`).

## Build & Preview

```bash
python3 build-writing.py
python3 -m http.server 8000
```

## Recent State (Dec 2, 2026)

Completed an AEO and GEO optimization pass on `main`:
- Added `/llms.txt` at the site root summarizing Saurabh Tripathi, Opus Momentum Digital LLP, verified results, services, and all 12 *Building Momentum* essays.
- Updated `sitemap.xml` with `<lastmod>2026-12-02</lastmod>` on all 6 main pages.
- Enriched `Person` and `Organization` JSON-LD in `index.html`.
- Added JSON-LD structured data to all remaining core pages: `ProfilePage` on `about.html`, `CollectionPage` + `ItemList` on `work.html`, `ProfessionalService` + `OfferCatalog` + `FAQPage` on `opus-momentum.html` (plus a visible FAQ section), `Blog` on `writing.html`, and `ContactPage` + `FAQPage` on `contact.html`.
- Updated `build-writing.py` to prefer complete-sentence meta descriptions and include `wordCount`, `dateModified`, and `about` topics in `BlogPosting` JSON-LD, then rebuilt all 12 `writing/*.html` pages.
- Aligned footer country lists (`India, the US, Canada, and Australia`) across all core pages.

## Next Steps

1. Push `main` to `origin` (`git push origin main`) to publish the updates to GitHub Pages.
2. Optional: in `robots.txt`, add explicit `Allow: /` stanzas for `OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, and `Google-Extended` (currently `User-agent: * Allow: /` already permits them).
3. Done Dec 16, 2026: GA4 live (`G-K1F9JJ0139`, account "Saurabh Tripathi", loaded only after cookie consent). Search Console URL-prefix property `https://saurabhtripathi.in/` verified via `google13e538914708ca90.html` (never delete it), sitemap submitted, linked to GA4.
