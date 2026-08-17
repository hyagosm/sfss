# The Tomatoes Will Not Wait

An interactive field essay by Hyago.

Food, land, labour, and the conditions that shape what becomes possible. Tanzania is the primary case. Northern Uganda appears as a smaller comparative field window, not as a second national case.

---

## Running it

A static site. No build step, no server-side code, no database.

```bash
python3 -m http.server 8000
# open http://127.0.0.1:8000
```

Deploy by uploading the folder to Netlify, Vercel (static), GitHub Pages, or any static host. All paths are relative.

```
index.html      the essay
styles.css      design system and film grammar
app.js          all behaviour, one isolated module per feature
sources.js      the 15 references, rendered into the drawer and bibliography
assets/
  images/       real field stills (webp)
  video/        real field clips and the embedded film
  posters/      film poster frame
  audio/        soundtrack slot (see below)
  data/         geodata, provisioning map, manifests, film notes
```

---

## Editorial rules this build holds to

- **First person.** The story is told as "I". Neutral language only in the footer and credits.
- **No em dashes** anywhere in visible copy. Periods, commas and colons instead.
- **Real media only.** Every photograph and video is real field material, cropped, resized and given subtle global tonal treatment. Nothing is stock, nothing is generated, no scene is reconstructed.
- **The hero photograph is the subject.** Type is composed only in the grass above and below him. His face, torso and body are never covered. This is verified geometrically at every tested width, not by eye: the check projects the photograph's body band through `object-fit: cover` and asserts that no text rectangle intersects it.
- **Evidence gaps stay visible.** `WHO PICKED IT?` is a real gap and is left empty. No labour photography stands in for an answer.
- **The four questions are diagnostic, not a framework.** Wait, move, refuse, conditions are questions asked of one relationship, and the copy says so.

---

## The soundtrack slot

The trip's sonic references are two Spotify tracks, credited in the footer. No audio file ships with the site, because the references are streaming links and downloading them is not an option.

The slot is live and replaceable:

1. Put a legally usable file at `assets/audio/opening_music.mp3`.
2. In `index.html`, set `data-available="true"` on the `#soundtrack` element.

Until that flag is set, the site makes **no request at all** for the file. That is deliberate: it means there is no dead sound control and no failed request for an asset that is optional by design. Playback only ever begins after the reader chooses "Enter with sound", and the film takes ownership of the audio while it plays, so two things never sound at once.

---

## The embedded film

`assets/video/field_film.mp4` is one embedded film built from Hyago's own voice recordings. Those recordings are deliberately **not** scattered across the scroll as narration; the film is the journey, and the scrollytelling is the investigation.

---

## The coffee map

Three spatial systems, drawn so they cannot be mistaken for one another. Only one layer renders at a time, because blending them would erase the distinction the map exists to make.

1. **Production geography.** Categorical only. A region is in a category or it is not. No fill anywhere encodes a quantity, and there is no regional production choropleth.
2. **Auction and institutional geography.** Moshi, Mbozi, Bukoba and Mbinga, drawn as outlines over their member regions plus a labelled node. Never rendered as production intensity.
3. **Field windows.** The two Arusha coffee encounters, labelled as illustrative and explicitly not representative.

Region boundaries are real: geoBoundaries (gbOpen) Tanzania ADM1, simplified at source and further generalised for display. That vintage contains 30 regions and predates the 2016 creation of Songwe Region, so Songwe sits inside the Mbeya polygon rather than being drawn separately. The map states this rather than implying a boundary it does not have.

Northern Uganda is not on this map. There is no Tanzania to Uganda bean route anywhere in the site, because no coffee was followed along one.

---

## Behaviour

- **Progressive enhancement.** With JavaScript disabled the entire essay is readable, the page still scrolls, the entry gate stays hidden rather than trapping the reader, and no dead sound control appears.
- **Isolated modules.** A failure in one behaviour leaves the rest working. Append `?debug` to the URL to surface anything that was swallowed.
- **Reduced motion** is honoured: transforms and reveals are dropped, content sequence is preserved.
- **Keyboard and screen reader:** visible focus states, focus trapped in the gate while it is up and returned on close, `Escape` closes the source drawer, one `h1`, alt text on every image.

Verified in Chromium at 390, 430, 768, 1024 and 1440 px: no horizontal overflow, no console errors, no uncaught exceptions, no failed requests, no duplicate ids, no em dashes and no third-person narration in the copy.
