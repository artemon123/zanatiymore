#!/usr/bin/env bash
# Запуск бэкенда, затем фронтенда (по очереди).
set -euo pipefail

cd "$(dirname "$0")"

APP_PORT="${APP_PORT:-8080}"
FRONTEND_PORT="${FRONTEND_PORT:-8081}"

echo "============================================================"
echo "  Zanatiymore: запуск бэкенда, затем фронтенда"
echo "============================================================"
echo ""

bash run-backend.sh
bash run-frontend.sh

echo ""
echo "==> Всё запущено:"
echo "    Frontend: http://localhost:${FRONTEND_PORT}"
echo "    API:      http://localhost:${APP_PORT}/api/v1"
echo "    Swagger:  http://localhost:${APP_PORT}/swagger-ui.html"
