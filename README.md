# Vedic Chants web app

A reader for the chants on the [Vedic Chants Google site](https://sites.google.com/view/vedic-chants), with:

- **26 scripts.** Devanagari, Telugu, Kannada, Tamil, Malayalam, Grantha, Bengali, Assamese, Gujarati, Odia, Gurmukhi, Sinhala, IAST, ISO 15919, Śāradā, Modi, Siddham, Brāhmī, Tirhuta, Newa, Nandināgarī, Ṭākrī, Thai, Burmese, Khmer and Tibetan. Every chant is converted ahead of time with [Aksharamukha](https://github.com/virtualvinodh/aksharamukha), the same engine as aksharamukha.com, so the app works offline from static files and needs no API.
- **Color-coded svaras**, using the colors of the Śrī Rudram Android app (`shrirudram_rev2`): svarita (॑) red, anudātta (॒) blue, dīrgha svarita (᳚) green. Four display modes: color the marks, color the whole syllable, marks without color, or hide the marks.
- Section chips for each chant (Rudram is split into its 11 + 11 anuvākas, rudra mantras and śānti mantras), adjustable text size, a Copy button per section, light and dark themes, and it remembers your script, size and reading position.
- No audio, by design for now.

## Layout

```
site/            the app: static files, open site/index.html through any web server
  index.html
  style.css
  app.js
  data/index.json             chant list with titles and previews in every script
  data/<Script>.json          every chant in one script
tools/
  parse_site.py   turns saved Google Site pages into structured JSON
  build.py        converts every chant into every script and writes site/data
```

## Run locally

```
cd site && python3 -m http.server 8000
# open http://localhost:8000
```

## Rebuild the data after the Google site changes

```
pip install aksharamukha
mkdir -p pages && cd pages
for p in durgasuktam ganapathi-atharvashirsham ganapati-puja-vidhi k-y-sandhyavandanamt laghunyasam \
         mahanyasam mantrapushpam purushasuktam rudrabhishekam rudram sreesuktam; do
  curl -sSL "https://sites.google.com/view/vedic-chants/$p" -o "$p.html"
done
python3 ../tools/parse_site.py *.html      # writes <page>.json next to each page
cd .. && python3 tools/build.py pages site # rewrites site/data
```

To add a chant, add its page to the loop above and a line to `CHANTS` in `tools/build.py`.

## How the accents are drawn

Fonts rarely include the Vedic accent signs for every script, and browsers paint a combining sign in the same color as its letter, so coloring the sign directly does not work on the web. `render()` in `app.js` removes the combining signs and draws them on the syllable with CSS: a tick above for svarita, a bar below for anudātta and a double tick for dīrgha svarita. Scripts where Aksharamukha writes the accents as arrows (↑ ↓ ↑↑) color the arrows directly.

## Hosting

Any static host works (GitHub Pages, Netlify, Cloudflare Pages). For GitHub Pages, publish the `site/` folder.

## Corrections

`tools/corrections.py` applies the proofreading fixes on top of the site text before conversion,
so they reach every script. It holds a list of `(pages, wrong, right)` replacements checked against
two accented editions (stotrasamhita/vedamantra-book and Vaidika Vignanam), and two spelling
conventions: a matching nasal for an anusvara inside a word before a stop (संच → सञ्च), and ꣳ for
the Telugu page's గ్ం. The build stops if any fix no longer matches.

## PDF download

The reader's **Download PDF** button (`site/pdf.js`) draws each A4 page on a canvas with the
browser's own text shaping, draws the svara marks in color, and signs every page footer
"Mamillasoft Tech". jsPDF 2.5.1 (`site/lib/`, MIT) turns the pages into a PDF. Inside Claude the
file is saved through the artifact `downloads` capability; elsewhere it uses a normal download link.

## Installable app (PWA)

`site/manifest.webmanifest`, `site/sw.js` and `site/pwa.js` make the site installable, with an
**Install app** button where the browser supports it. The service worker caches the app and, the
first time a script is opened, every chant in that script, so it keeps working offline. Bump
`VERSION` in `sw.js` when the app shell changes.

`.github/workflows/pages.yml` deploys `site/` to GitHub Pages on every push to `main`. Turn it on
once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

It can also be hosted on Vercel at its own root address, the same way as TithiSmriti: import this
repository in Vercel, set **Root Directory** to `site` and **Framework Preset** to `Other`, and
deploy. `site/vercel.json` keeps the service worker from being cached.

## Stotras

`sources/stotras/*.json` hold six stotras (Liṅgāṣṭakam, Bilvāṣṭakam, Śivāṣṭakam, Śiva Pañcākṣara,
Kṛṣṇāṣṭakam, Mahāgaṇeśa Pañcaratnam, Kālabhairavāṣṭakam, Saundarya Laharī, Śivānanda Laharī). Most come from
[stotrasamhita/stotra-sangrahah](https://github.com/stotrasamhita/stotra-sangrahah) via
`tools/tex_stotra.py`; Śivāṣṭakam and Śivānanda Laharī come from kaustubhk24/sangrah. Each was compared with Vaidika
Vignanam and differences settled by majority reading. The build reads them when a page is not in
the site folder.
