#!/usr/bin/env bash
# Start the local site. Ctrl-C stops it.
#   scripts/dev.sh
# Map:    http://localhost:8000/
# Editor: http://localhost:8000/admin/  (Chrome or Edge: "Work with Local Repository")
#
# First it pulls the latest pins from GitHub (saves made through the editor's
# GitHub sign-in go straight to GitHub). Only a safe fast-forward: if you have
# local changes or commits it just warns and carries on with what you have.
set -euo pipefail
cd "$(dirname "$0")/.."

if git diff --quiet && git diff --cached --quiet; then
  if git pull --ff-only --quiet origin main; then
    echo "Pulled the latest pins from GitHub."
  else
    echo "Warning: couldn't pull from GitHub (offline, or local commits?). Using your local copy." >&2
  fi
else
  echo "Warning: you have uncommitted changes, so the latest pins were not pulled. Run 'git pull' when ready." >&2
fi

exec python3 scripts/serve.py 8000
