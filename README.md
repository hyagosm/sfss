# The Tomatoes Will Not Wait

An interactive documentary essay by Hyago.

**Research question.** Who has shaped food systems in Tanzania across decades of policy change, and who has been excluded from doing so?

Tanzania is the primary case. Northern Uganda appears only as a smaller comparative field window, where it tests or complicates a mechanism observed in Tanzania. The site is deliberately *not* built as a two-country comparison.

---

## Running it

It is a static site. No build step, no server-side code, no database, no API.

```bash
# any static server works
python3 -m http.server 8000
# then open http://127.0.0.1:8000
```

Deploy by uploading the whole folder to Netlify, Vercel (static), GitHub Pages, or any static host. All paths are relative; nothing is machine-specific.

`fallback.html` is a single self-contained file with the CSS, JavaScript and all data inlined. It opens correctly straight from disk with no server at all — useful for archiving or submission on physical media. Regenerate it after any edit:

```bash
node tools/build-fallback.mjs
```

---

## Structure

```
index.html                      the site
styles.css                      design system
app.js                          all behaviour, one module per feature
fallback.html                   self-contained single-file build (generated)
tools/scan-assets.mjs           detects which media files exist
tools/build-fallback.mjs        regenerates fallback.html
assets/
  data/
    asset-manifest.json         every media slot, its scene, and its status
    claims.json                 every marked claim, how it is held, its limit
    bibliography.json           readings, what each does, where it does it
    coffee-geography.json       the map's categorical layers
    tanzania-regions.geojson    real region boundaries
  images/  video/  audio/       documentary media
```

---

## Adding the documentary media

**The site currently ships with no photographs, video or audio.** Every media slot renders as a designed typographic plate instead. This is the intended fallback, not a broken state: where a real image does not exist, the site uses typography, diagram or negative space, and never a generated or substituted photograph.

To bring the real material in:

1. Copy files into `assets/images/`, `assets/video/`, `assets/audio/` using the filenames listed in `assets/data/asset-manifest.json`. (Or change the filenames in the manifest — either works. Prefer names without spaces or apostrophes.)
2. Run the scanner:

   ```bash
   node tools/scan-assets.mjs          # updates the manifest
   node tools/scan-assets.mjs --report # check only, changes nothing
   ```

   It sets each entry's `present` flag from what is actually on disk. The site never requests a file marked absent, which is why the page makes no failed requests while media is still being placed.
3. Fill in `caption`, `location`, `date`, `subject`, `consent` and `alt` for each entry you have added. These are left empty on purpose — they must come from the record rather than being inferred. An empty caption simply renders nothing.
4. Rebuild the self-contained copy: `node tools/build-fallback.mjs`.

### The opening frame

`hero-grass` is the opening photograph. The title composition is built around it: the display type occupies the left negative space, the reading column sits right, and the plate annotation retreats to the bottom-right corner, so a subject positioned right-of-centre is never covered. Use the real photograph unmodified — no reframing of the subject, no relighting, no substitution.

### The soundtrack

Drop an audio file at `assets/audio/opening_music.mp3` and run the scanner. Playback is never attempted before the reader chooses *Enter with sound*; if the file is absent the control never appears and nothing breaks.

### The embedded film

Place the cut at `assets/video/film.mp4`, a poster at `assets/images/film-poster.jpg` and captions at `assets/video/film.vtt`, then run the scanner. The player mounts itself, the captions track is attached, and the transcript panel populates from the caption file. Until then the section holds its title card and the narrative beat around it still reads.

Permitted image treatment (crop, exposure, white balance, gentle contrast, grain, vignette) and prohibited treatment (anything that alters the documentary content of the scene or the appearance of a person) are both recorded in `assets/data/asset-manifest.json` under `policy`.

---

## The evidence layer

Every marked claim in the prose resolves to an entry in `assets/data/claims.json`, which records how the claim is held — `OBSERVED`, `TOLD`, `FIELD WINDOW`, `EXTERNAL EVIDENCE`, `SYNTHESIS`, `UNKNOWN` — what it rests on, and where it stops. Clicking a source marker opens that record. Editing the JSON changes the site; nothing is hardcoded in the markup.

`bibliography.json` carries each reading, a short editorial compression of its argument, and the scenes it is doing work in. Those compressions are written for this site and are deliberately never presented in quotation marks. The `citation` field is empty wherever a formal reference string has not been verified against the project's own corpus — filling it in is the one content task the site cannot do for itself, and an empty field renders nothing rather than a guess.

---

## Map provenance

Region boundaries are real: geoBoundaries (gbOpen), Tanzania ADM1, simplified at source and further generalised here for display.

That boundary vintage contains 30 regions and predates the 2016 creation of Songwe Region, so Songwe's territory sits inside the Mbeya polygon. The map states this rather than drawing a boundary it does not have.

Two layers are kept strictly apart. Production geography is categorical — a region is in a category or it is not, and no fill anywhere encodes a quantity. Auction and zone geography is institutional, drawn as outline and labelled node. Zone membership is never rendered as production intensity. Northern Uganda does not appear on this map at all.

---

## Browser support and behaviour

- Progressive enhancement throughout. With JavaScript disabled, the entire narrative remains readable and no overlay blocks the page.
- Each behaviour module is isolated: a failure in one leaves the rest of the site working. Append `?debug` to the URL to surface anything that was swallowed.
- `prefers-reduced-motion` is honoured — transforms are dropped, content sequence is preserved.
- Keyboard navigable with visible focus states; the source drawer closes on `Escape`; tab lists respond to arrow keys.
- No scroll hijacking. Native scrolling is never intercepted.

Verified in Chromium at 390, 430, 768, 1024 and 1440 px: no horizontal overflow, no console errors, no uncaught exceptions, no failed requests, no duplicate ids, all images carrying alt text.
