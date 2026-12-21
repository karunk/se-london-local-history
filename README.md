# SE London Local History

An open, citable map of local history for Deptford, Lewisham, Greenwich, Brockley and St Johns.

It's a plain static site: HTML, CSS and JavaScript with [Leaflet](https://leafletjs.com/) and [Allmaps](https://allmaps.org/), loaded from CDNs. There's no build step and no backend.

**Live site:** <https://karunk.github.io/se-london-local-history/>
**Editor:** <https://karunk.github.io/se-london-local-history/admin/>

## Run it locally

```bash
cd ~/Projects/LocalHistory
scripts/dev.sh
```

Then open <http://localhost:8000>. `scripts/dev.sh` runs `scripts/serve.py`, a small web server that rebuilds `data/entries.json` from the entry files on every page load. Ctrl-C stops it.

## Editing pins

The editor at `/admin` is [Sveltia CMS](https://sveltiacms.app/), a Decap-compatible editor configured in `admin/config.yml`. Each pin is one JSON file in `data/entries/`, and uploaded images go to `images/pins/`.

**Online (any device):**

1. Create a token once: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Repository access: *Only select repositories* → `se-london-local-history`. Permissions: *Contents: Read and write*. Pick an expiry (e.g. 1 year) and copy the token.
2. Open <https://karunk.github.io/se-london-local-history/admin/>, click **Sign In Using Access Token** and paste it (not "Sign In with GitHub", which needs the optional login proxy). The browser remembers it.
3. Each save is a commit to `main`; GitHub Actions rebuilds the site in about a minute. Run `git pull` on your Mac afterwards to get the changes locally.

**Locally (Chrome or Edge):** with `scripts/dev.sh` running, open <http://localhost:8000/admin/>, choose **Work with Local Repository** and select the `LocalHistory` folder. Saves go straight to the files; commit and push with git as usual. (Safari and Firefox can't do this; use the online editor instead.)

Tips:

- To add a pin at a spot, right-click (or long-press) it on the map and choose **+ Add a pin here**. The editor opens in a new tab with the latitude and longitude filled in. The link only shows on localhost, or in a browser that has signed in at `/admin`; everyone else just sees the coordinates.
- Every timeline item needs a source ID that matches a source in the same pin, and a confidence. `scripts/build_index.py` checks this (locally in the terminal running `dev.sh`, and online in the deploy job, which fails rather than publish a broken entry).
- Keep images under about 500 KB (around 1200px on the long side). Tick "Show on the public map" only for public-domain images or ones used with permission.

## Hosting

`.github/workflows/pages.yml` builds `data/entries.json` and the georeferencing files, then publishes the site to GitHub Pages on every push to `main`, including saves from the editor.

`oauth-worker/` is an optional GitHub-login proxy (Cloudflare Worker) for when other people need to edit without making tokens. It isn't deployed.

## Layout

```
index.html                 Full-screen map, welcome dialog, historic layer switcher
about.html                 Project introduction and About me (placeholders to fill in)
research-your-house.html   Step-by-step guide for researching a house in the area
css/style.css
js/main.js                 Loads Leaflet and the Allmaps plugin (ES modules), then the map
js/layers.js               Historic OS map layers (National Library of Scotland)
js/app.js                  Map, pins and pop-ups
data/georef/               1914 and 1938 sheet georeferencing (see below)
data/entries/*.json        One file per place: the source of truth
data/entries.json          Generated from data/entries/ (not committed)
admin/                     Sveltia CMS editor (config.yml defines the pin form)
images/pins/               Images uploaded through the editor
oauth-worker/              Optional GitHub login proxy for the editor (not deployed)
images/postcards/          Postcard scans for pop-ups
scripts/build_index.py     Validates entries and builds data/entries.json
scripts/build_georef.py    Builds data/georef/<layer>.json from sheets.json
scripts/serve.py, dev.sh   Local web server (dev.sh is the short way to start it)
```

## Adding an entry

The easiest way is the editor (see above). To add one by hand:

1. Copy the template below to `data/entries/<id>.json`. The `id` must match the file name.
2. Run `python3 scripts/build_index.py`. It checks that every timeline item cites a listed source and has a confidence rating, and that every image has a rights status.
3. Reload the map. (`scripts/serve.py` runs step 2 for you on each reload.)

```json
{
  "id": "example-street-12",
  "title": "Short name of the place",
  "area": "Deptford | Lewisham | Greenwich | Brockley | St Johns",
  "place": "Street and postcode district, e.g. Deptford High Street, SE8",
  "lat": 51.4790,
  "lon": -0.0260,
  "summary": "Two or three sentences, using only facts cited in the timeline.",
  "timeline": [
    {
      "date": "1871 or 1871-04-02 or 1713/1730 for a range",
      "event": "What happened, and who was involved.",
      "source": "census-1871",
      "confidence": "Confirmed | Likely | Lore"
    }
  ],
  "sources": [
    {
      "id": "census-1871",
      "citation": "1871 Census, RG10/xxx, folio x, page x",
      "url": "optional link",
      "accessed": "YYYY-MM-DD"
    }
  ],
  "images": [
    {
      "file": "images/postcards/example.jpg",
      "caption": "What the image shows",
      "date": "c.1905",
      "rights": "Public domain (published before 1900) | With permission of ... | Unknown",
      "publish": true
    }
  ],
  "open_questions": ["Things we don't know yet."]
}
```

### Rules for entries

- **Every fact has a source and a confidence.** *Confirmed*: primary or authoritative source (census, directory, OS map, LMA record, statutory listing). *Likely*: reliable secondary source not yet checked against a primary one (for example Wikipedia). *Lore*: community memory, unverified.
- **Never guess.** Put unknowns in `open_questions`.
- **No living people, private family records or home addresses.**
- **Images**: only set `"publish": true` if the image is out of copyright or used with permission. Pre-1900 postcards are approved for publishing.
- **Coordinates**: for listed buildings, convert the National Grid Reference in the Historic England entry to latitude and longitude (WGS84).

## Historic map layers

All historic layers are Ordnance Survey maps scanned by the [National Library of Scotland](https://maps.nls.uk/) and re-usable under CC-BY with the credit "Reproduced with the permission of the National Library of Scotland", which appears in the map's attribution line. Layer definitions are in `js/layers.js`; more NLS layers can be found through the [NLS layers guide](https://maps.nls.uk/guides/georeferencing/layers-list/).

Between 1888 and 1913 the OS revised this area only once (1893–94), so there is no separate layer for those years. NLS's seamless six-inch 1888–1913 tileset is marked by NLS as not for use in other applications, so we don't use it.

### The 1914 and 1938 layers

NLS has scanned these sheets but not stitched them into a layer, so we georeference them ourselves:

1. `data/georef/sheets.json` lists each sheet's NLS image id, the pixel position of its four map-border corners, and the corners' longitude/latitude from the NLS sheet index.
2. `python3 scripts/build_georef.py` turns that into Allmaps [Georeference Annotations](https://iiif.io/api/extension/georef/) in `data/georef/<layer>.json`.
3. The map draws them in the browser with the [Allmaps Leaflet plugin](https://allmaps.org/), straight from NLS's IIIF image server.

Corners come from the sheet index, which is rounded to 4 decimal places (about 7 m), so alignment is good to roughly 5 to 10 m. To add a sheet, find it in the [NLS map finder](https://maps.nls.uk/geo/find/), note its image id, measure its corners, and add it to `sheets.json`.

| Layer | Years | Scale |
|---|---|---|
| OS London | 1848–51 | 1:5,280 |
| OS London Town Plan | 1862–74 | 1:1,056 (gaps in central Lewisham) |
| OS London Town Plan | 1893–95 | 1:1,056 |
| OS 25 inch London (6 sheets, stitched by us) | revised 1914, published 1916 | 1:2,500 |
| OS six inch London (sheets O and P, stitched by us) | 1913–14 revision with 1938 additions, published c.1946 | 1:10,560 |
| OS National Grid | 1947–64 | 1:1,250 / 1:2,500 |

The modern base map is © OpenStreetMap contributors. If the site gets heavy traffic, switch to a tile provider, because the OpenStreetMap tile servers have a usage policy for heavy users.
