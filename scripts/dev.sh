#!/usr/bin/env bash
# Start the local site. Ctrl-C stops it.
#   scripts/dev.sh
# Map:    http://localhost:8000/
# Editor: http://localhost:8000/admin/  (Chrome or Edge: "Work with Local Repository")
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/serve.py 8000
