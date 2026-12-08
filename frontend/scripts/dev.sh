#!/usr/bin/env bash
# Локальный запуск dev-сервера Vite (HMR).
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -d node_modules ]]; then
  echo "==> Installing dependencies..."
  npm install
fi

echo "==> Starting Vite dev server at http://localhost:5173"
echo "    (API проксируется на ${VITE_DEV_PROXY_TARGET:-http://localhost:8080})"
npm run dev
