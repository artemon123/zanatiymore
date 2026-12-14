#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Локальный запуск бэкенда (PostgreSQL + Spring Boot) через Docker Compose.
# Порт на хосте задаётся переменной окружения APP_PORT (по умолчанию 8080).
set -euo pipefail

cd "$(dirname "$0")"

APP_PORT="${APP_PORT:-8080}"
export APP_PORT

compose=(docker compose -f deploy/docker-compose.yml)
mode="${LOCAL_MEDIA:-auto}"
if [[ "$mode" == auto ]]; then
  mode=file
  project=$("${compose[@]}" config | sed -n 's/^name: //p' | tr -d '\r')
  [[ -n "$project" ]] || { echo "Cannot determine Compose project." >&2; exit 1; }
  previous="${project}_minio-data"
  volumes=$(docker volume ls --format '{{.Name}}')
  if grep -Fxq "$previous" <<< "$volumes"; then
    "${compose[@]}" pull --policy missing db
    result=0
    docker run --rm --pull=never --network none --read-only --mount "type=volume,source=$previous,target=/previous,readonly" \
      --entrypoint /bin/sh postgres:16 -ec 'files=$(ls -A /previous); test ${#files} -eq 0 || exit 42' || result=$?
    if [[ $result == 42 ]]; then mode=minio; elif [[ $result != 0 ]]; then exit "$result"; fi
  fi
fi
dependencies=(db media-init)
case "$mode" in
  file) ;;
  minio) compose+=(-f deploy/docker-compose.minio.yml); dependencies+=(media-keys minio) ;;
  *) echo "LOCAL_MEDIA must be auto, file or minio." >&2; exit 1 ;;
esac
echo "==> Local photo storage: $mode"
"${compose[@]}" pull --policy missing "${dependencies[@]}"
"${compose[@]}" build app
"${compose[@]}" up -d --no-build --pull never app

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
