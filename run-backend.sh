#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Локальный запуск бэкенда (PostgreSQL + Spring Boot) через Docker Compose.
# Порт на хосте задаётся переменной окружения APP_PORT (по умолчанию 8080).
set -euo pipefail

cd "$(dirname "$0")"

APP_PORT="${APP_PORT:-8080}"
export APP_PORT

echo "==> Starting backend (db + app) via docker compose..."
docker compose -f deploy/docker-compose.yml up -d --build

echo "==> Waiting for backend health..."
healthy=0
for _ in $(seq 1 60); do
  if curl -fsS "http://localhost:${APP_PORT}/actuator/health" >/dev/null 2>&1; then
    healthy=1
    break
  fi
  sleep 2
done

if [ "$healthy" -ne 1 ]; then
  echo "WARN: backend is not healthy yet (timeout 120s). Check logs: docker compose -f deploy/docker-compose.yml logs -f app"
fi

echo ""
echo "==> Backend ready:"
echo "    API:     http://localhost:${APP_PORT}/api/v1"
echo "    Swagger: http://localhost:${APP_PORT}/swagger-ui.html"
echo "    Health:  http://localhost:${APP_PORT}/actuator/health"
