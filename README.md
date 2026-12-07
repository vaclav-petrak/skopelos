# Dům na Skopelosu: website

A static one-page site with no build step. Fonts (Lora, Poppins, Great Vibes; all with Czech characters) load from Google Fonts.

| File | What it is |
|---|---|
| `index.html` | The main page: all sections and texts |
| `en.html` | The English version of the main page (same sections, ids and photos). Keep it in step when you change `index.html`. `script.js` picks its texts (calendar, lightbox) by the page's `lang`. |
| `pro-hosty.html` | The guest guide: address, keys, Wi-Fi, checkout list. Kept only locally (git-ignored), because the repo is public. Save it as PDF and send it to guests once a stay is agreed. |
| `style.css`, `script.js` | Look, mobile menu, photo galleries with the full-screen view, occupancy calendar |
| `favicon.svg`, `apple-touch-icon.png` | Browser tab icon and the icon for a phone home screen (teal square with a Lora "S") |
| `images/` | Original photos. Not deployed. |
| `img/` | Web versions generated from `images/` (800 / 1600 px, metadata including GPS stripped) |
| `tools/optimize-images.sh` | Regenerates `img/` from `images/` |

## Things to fill in
Every unknown detail is marked as `<mark class="todo">…</mark>` and shows in yellow on the page.
To find them, run `grep -n 'class="todo"' *.html`. Once you have filled one in, delete the `<mark>` tag around it.

## Occupancy calendar
The "Obsazenost" section draws its calendar in the browser from `https://petrak.io/flights/data.json`, which the flight price tracker (`~/Code/flight_price_tracker`) publishes every hour. It uses the stays (`booking/booking.xlsx` there; only dates are published) and the direct-flight days. To add a stay, add it to that workbook; the house site needs no change. It shows two months at a time, starting with May of the tracker's season year (or the current month, if later); the arrows move one month, from the current month up to December of the season year.

## Adding photos
1. Put the original (JPG/HEIC/PNG) into the folder for its section: `images/house/` (hero and house gallery), `images/island/` (island gallery), `images/beaches/` (beach cards) or `images/activities/` (trip and activity cards). `img/` mirrors the same folders.
2. Run `./tools/optimize-images.sh` (needs ImageMagick).
3. In a gallery, copy one `<figure class="slide">…</figure>` line and change the file names, `width`/`height` (the size of the `-800` file) and the caption. For a beach, trip or activity, copy one `<article class="card">…</article>`.

## Deploying
The site is published with GitHub Pages from the `main` branch of the public repo `vaclav-petrak/skopelos`: every push to `main` goes live within a minute or two. Original photos (`images/`) and the guest guide are git-ignored, so they never reach GitHub.
The page has `noindex, nofollow`, so search engines won't list it.
