# SE London Local History

An open, citable map of local history for Deptford, Lewisham, Greenwich, Brockley and St Johns.

It's a plain static site: HTML, CSS and JavaScript with [Leaflet](https://leafletjs.com/). There's no build step and no backend.

## Run it locally

```bash
cd ~/Projects/LocalHistory
python3 -m http.server 8000
```

Then open <http://localhost:8000>. (Opening `index.html` straight from disk won't load the pins, because browsers block `fetch` on `file://`.)

## Layout

```
index.html                 Full-screen map, welcome dialog, historic layer switcher
about.html                 Project introduction and About me (placeholders to fill in)
research-your-house.html   Step-by-step guide for researching a house in the area
css/style.css
js/layers.js               Historic OS map layers (National Library of Scotland tiles)
js/app.js                  Map, pins and pop-ups
data/entries/*.json        One file per place: the source of truth
data/entries.json          Generated from data/entries/ by scripts/build_index.py
images/postcards/          Postcard scans for pop-ups
scripts/build_index.py     Validates entries and builds data/entries.json
```

## Adding an entry

1. Copy the template below to `data/entries/<id>.json`. The `id` must match the file name.
2. Run `python3 scripts/build_index.py`. It checks that every timeline item cites a listed source and has a confidence rating, and that every image has a rights status.
3. Reload the map.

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

All historic layers are georeferenced Ordnance Survey maps from the [National Library of Scotland](https://maps.nls.uk/), which lists them as re-usable under CC-BY with credit to NLS. The credit appears in the map's attribution line. Tile URLs are in `js/layers.js`; more layers can be found through the [NLS layers guide](https://maps.nls.uk/guides/georeferencing/layers-list/).

| Layer | Years | Scale |
|---|---|---|
| OS London | 1848–51 | 1:5,280 |
| OS London Town Plan | 1862–74 | 1:1,056 (gaps in central Lewisham) |
| OS London Town Plan | 1893–95 | 1:1,056 |
| OS Six Inch, 2nd edition | 1888–1913 | 1:10,560 |
| OS National Grid | 1947–64 | 1:1,250 / 1:2,500 |

The modern base map is © OpenStreetMap contributors. If the site gets heavy traffic, switch to a tile provider, because the OpenStreetMap tile servers have a usage policy for heavy users.
