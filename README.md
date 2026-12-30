# Apps for Nextcloud — website and support pages

Public site of the Apps for Nextcloud Android app, served with GitHub Pages. Plain static files, no
framework.

- Home: https://nextcloudapps.desarrollodroide.es/
- FAQ: https://nextcloudapps.desarrollodroide.es/faq/
- Press kit: https://nextcloudapps.desarrollodroide.es/press/
- Help: https://nextcloudapps.desarrollodroide.es/help/
- Privacy: https://nextcloudapps.desarrollodroide.es/privacy/

## Changing the site's address

The absolute URL lives in one place: `base_url` in `site.json`. After changing it, run:

```sh
python3 tools/build.py
```

That rewrites the generated `<head>` block of the home, FAQ and press pages (title, description, canonical,
Open Graph, Twitter card, JSON-LD) plus `sitemap.xml` and `robots.txt`. Titles and descriptions of
those pages are also edited in `site.json`. Every other link is relative.

## Files

- `index.html` — the home page. Each section lets the visitor do what the app does: drag a card, edit a
  note, scroll the news, filter by tag, turn on airplane mode, choose a palette.
- `faq/`, `press/`, `help/`, `privacy/` — `help/` and `privacy/` are linked from Google Play and from the
  app; keep these URLs and the ids inside them.
- `assets/site.css`, `assets/site.js` — the style and the behaviour of every page. No dependencies. Without
  JavaScript, or with reduced motion, the pages still show everything.
- `assets/img/` — screenshots (WebP; the `-s` ones are for phones), the Open Graph image and Google's Play
  badge (unmodified). The cover pictures of the cards are CC0 photos from StockSnap; the pictures of the
  articles are from NASA Image of the Day. The photos of the trip are from Unsplash (Lisbon and Sintra) and StockSnap.
- `assets/press/` — full-size images, GIFs and promo video. After changing a file, rebuild the zip (and
  update the sizes on the page):
  `cd assets/press && rm apps-for-nextcloud-press-kit.zip && zip -X apps-for-nextcloud-press-kit.zip *.png *.gif *.mp4`
