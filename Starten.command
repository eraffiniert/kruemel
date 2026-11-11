#!/bin/zsh
set -e
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  KRUEMEL_NODE="$(command -v node)"
elif [[ -x /Users/enricoleusch/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ]]; then
  KRUEMEL_NODE=/Users/enricoleusch/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node
else
  print "Für die Entwicklung bitte Node.js 24 oder neuer installieren. Die fertige Kruemel.app benötigt Node.js nicht."
  exit 1
fi
exec "$KRUEMEL_NODE" scripts/start.mjs --home
