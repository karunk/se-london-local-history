#!/usr/bin/env python3
"""Combine data/entries/*.json into data/entries.json for the map.

Run after adding or editing an entry:  python3 scripts/build_index.py
(scripts/serve.py runs it for you on every page load.)

Each pin's id is its file name. A pin that can't be shown (bad JSON, no
title or no location) is left off the map with a warning; smaller problems
are warnings only, so one unfinished pin never stops the site from building.

  --unpublished-images   print the image files that are not ticked
                         "Show on the public map" (the deploy job deletes
                         them from the published site)
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENTRIES = ROOT / "data" / "entries"
OUT = ROOT / "data" / "entries.json"
CONFIDENCE = {"Confirmed", "Likely", "Lore"}


def clean_path(f):
    return str(f or "").lstrip("/")


def load():
    """Yield (path, entry, fatal problems, warnings)."""
    for path in sorted(ENTRIES.glob("*.json")):
        try:
            e = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as err:
            yield path, None, [f"invalid JSON ({err})"], []
            continue
        e["id"] = path.stem
        fatal, warn = [], []
        if not e.get("title"):
            fatal.append("needs a title")
        if not isinstance(e.get("lat"), (int, float)) or not isinstance(e.get("lon"), (int, float)):
            fatal.append("needs a latitude and longitude")
        if not e.get("summary"):
            warn.append("has no description")
        if not e.get("sources"):
            warn.append("has no sources")
        if e.get("confidence") and e["confidence"] not in CONFIDENCE:
            warn.append(f"unknown confidence '{e['confidence']}'")
        n = len(e.get("sources") or [])
        for i, t in enumerate(e.get("timeline") or [], 1):
            s = t.get("source")
            if s is not None and not (isinstance(s, int) and 1 <= s <= n):
                warn.append(f"timeline item {i} cites source {s!r}, but there are {n} sources")
                t.pop("source", None)
        for im in e.get("images") or []:
            im["file"] = clean_path(im.get("file"))
            if not (ROOT / im["file"]).is_file():
                warn.append(f"image file not found: {im['file']}")
        yield path, e, fatal, warn


def main():
    if "--unpublished-images" in sys.argv:
        published, all_files = set(), set()
        for _, e, _, _ in load():
            for im in (e or {}).get("images") or []:
                (published if im.get("publish") else all_files).add(im["file"])
        listed = {str(p.relative_to(ROOT)) for p in (ROOT / "images" / "pins").glob("*") if p.name != ".gitkeep"}
        for f in sorted((all_files | listed) - published):
            print(f)
        return

    entries = []
    for path, e, fatal, warn in load():
        for p in fatal:
            print(f"SKIPPED {path.name}: {p}")
        for p in warn:
            print(f"warning {path.name}: {p}")
        if e is not None and not fatal:
            entries.append(e)
    OUT.write_text(json.dumps(entries, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(entries)} entries to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
