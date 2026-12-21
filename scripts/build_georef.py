#!/usr/bin/env python3
"""Build Allmaps Georeference Annotations from data/georef/sheets.json.

Writes data/georef/<layer-id>.json (an AnnotationPage per layer) that the
map renders with the Allmaps Leaflet plugin. Run after editing sheets.json:
    python3 scripts/build_georef.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "georef" / "sheets.json"
CONTEXT = ["http://iiif.io/api/extension/georef/1/context.json", "http://iiif.io/api/presentation/3/context.json"]


def annotation(sheet):
    img = sheet["image"]
    w, h = sheet["size"]
    service = f"https://map-view.nls.uk/iiif/2/{img[:5]}%2F{img}"
    points = " ".join(f"{x},{y}" for x, y in sheet["pixels"])
    return {
        "id": f"https://maps.nls.uk/view/{img}",
        "type": "Annotation",
        "@context": CONTEXT,
        "motivation": "georeferencing",
        "target": {
            "type": "SpecificResource",
            "source": {"id": service, "type": "ImageService2", "width": w, "height": h},
            "selector": {"type": "SvgSelector", "value": f'<svg width="{w}" height="{h}"><polygon points="{points}" /></svg>'},
        },
        "body": {
            "type": "FeatureCollection",
            "transformation": {"type": "projective"},
            "features": [
                {"type": "Feature", "properties": {"resourceCoords": px}, "geometry": {"type": "Point", "coordinates": ll}}
                for px, ll in zip(sheet["pixels"], sheet["lonlat"])
            ],
        },
    }


def main():
    src = json.loads(SRC.read_text(encoding="utf-8"))
    for layer_id, layer in src["layers"].items():
        page = {
            "type": "AnnotationPage",
            "@context": "http://www.w3.org/ns/anno.jsonld",
            "items": [annotation(s) for s in layer["sheets"]],
        }
        out = ROOT / "data" / "georef" / f"{layer_id}.json"
        out.write_text(json.dumps(page, indent=1) + "\n", encoding="utf-8")
        print(f"Wrote {out.relative_to(ROOT)} ({len(page['items'])} sheets)")


if __name__ == "__main__":
    main()
