#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Локальный запуск фронтенда (nginx) через Docker Compose.
# Бэкенд должен быть поднят отдельно (run-backend.sh) и доступен по BACKEND_URL.
set -euo pipefail

cd "$(dirname "$0")"

FRONTEND_PORT="${FRONTEND_PORT:-8081}"
BACKEND_URL="${BACKEND_URL:-http://host.docker.internal:8080}"
export FRONTEND_PORT BACKEND_URL

echo "==> Starting frontend (nginx) via docker compose..."
docker compose -f frontend/docker-compose.yml up -d --build

echo ""
echo "==> Frontend ready:"
echo "    Frontend: http://localhost:${FRONTEND_PORT}"
echo "    (API proxied to ${BACKEND_URL})"
echo ""
echo "    Logs: docker compose -f frontend/docker-compose.yml logs -f frontend"
