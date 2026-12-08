#!/usr/bin/env bash
# Запуск фронтенда через Docker Compose (nginx, отдельно от бэкенда).
# Бэкенд должен быть поднят отдельно и доступен по BACKEND_URL.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Starting frontend (nginx) via docker compose..."
docker compose up -d --build

PORT="${FRONTEND_PORT:-8081}"
echo ""
echo "==> Done:"
echo "    Frontend: http://localhost:${PORT}"
echo "    (API проксируется на ${BACKEND_URL:-http://host.docker.internal:8080})"
echo ""
echo "    Logs: docker compose logs -f frontend"
