#!/usr/bin/env bash
# Остановка фронтенд-контейнера.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Stopping frontend container..."
docker compose down
