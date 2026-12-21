#!/usr/bin/env bash
# Start the site and the local editor backend together. Ctrl-C stops both.
#   scripts/dev.sh
# Map:    http://localhost:8000/
# Editor: http://localhost:8000/admin/
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PATH"
[ -d node_modules/decap-server ] || npm install --no-fund --no-audit
npx decap-server &          # saves editor changes to files on disk (port 8081)
DECAP=$!
trap 'kill $DECAP 2>/dev/null' EXIT
python3 scripts/serve.py 8000
