#!/usr/bin/env bash
set -euo pipefail

carpeta_proyecto="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$carpeta_proyecto"

node scripts/comprobar-linux.cjs
CI=1 node node_modules/expo/bin/cli export --platform web
STUDY_ON_WATCH=1 node node_modules/electron/cli.js electron/main.js
