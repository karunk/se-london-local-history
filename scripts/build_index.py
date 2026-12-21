#!/usr/bin/env python3
"""Combine data/entries/*.json into data/entries.json for the map.

Run after adding or editing an entry:  python3 scripts/build_index.py
Checks each entry for the required fields and that every timeline item
cites a source listed in the entry.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENTRIES = ROOT / "data" / "entries"
OUT = ROOT / "data" / "entries.json"
REQUIRED = ["id", "title", "area", "lat", "lon", "summary", "timeline", "sources"]
CONFIDENCE = {"Confirmed", "Likely", "Lore"}


def check(path, e):
    problems = [f"missing '{k}'" for k in REQUIRED if k not in e]
    if e.get("id") != path.stem:
        problems.append(f"id '{e.get('id')}' should match the file name '{path.stem}'")
    ids = {s.get("id") for s in e.get("sources", [])}
    for i, t in enumerate(e.get("timeline", []), 1):
        if t.get("source") not in ids:
            problems.append(f"timeline item {i} cites unknown source '{t.get('source')}'")
        if t.get("confidence") not in CONFIDENCE:
            problems.append(f"timeline item {i} needs confidence Confirmed, Likely or Lore")
    for im in e.get("images", []):
        if not im.get("rights"):
            problems.append(f"image {im.get('file')} needs a rights status")
        elif not (ROOT / im.get("file", "")).exists():
            problems.append(f"image file not found: {im.get('file')}")
    return problems


def main():
    entries, failed = [], False
    for path in sorted(ENTRIES.glob("*.json")):
        try:
            e = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as err:
            print(f"{path.name}: invalid JSON ({err})")
            failed = True
            continue
        problems = check(path, e)
        for p in problems:
            print(f"{path.name}: {p}")
        failed |= bool(problems)
        entries.append(e)
    if failed:
        sys.exit("Fix the problems above, then run again.")
    OUT.write_text(json.dumps(entries, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(entries)} entries to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
