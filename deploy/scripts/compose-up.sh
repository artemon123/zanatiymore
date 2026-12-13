#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Локальный запуск через Docker Compose (app + PostgreSQL).
set -euo pipefail

cd "$(dirname "$0")/../.."

echo "==> Starting app + db via docker compose..."
docker compose -f deploy/docker-compose.yml up -d --build

echo ""
echo "==> Готово:"
echo "    API:      http://localhost:8080/api/v1"
echo "    Swagger:  http://localhost:8080/swagger-ui.html"
echo "    Health:   http://localhost:8080/actuator/health"
echo ""
echo "    Логи:     docker compose -f deploy/docker-compose.yml logs -f app"
