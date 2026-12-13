#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Остановка локального окружения.
# С флагом -v дополнительно удаляет том с данными БД.
set -euo pipefail

cd "$(dirname "$0")/../.."

ARGS=("down")
if [[ "${1:-}" == "-v" ]]; then
  ARGS+=("-v")
  echo "==> Останавливаем и УДАЛЯЕМ том с данными БД..."
else
  echo "==> Останавливаем контейнеры (данные БД сохраняются)..."
  echo "    (для полного сброса БД: $0 -v)"
fi

docker compose -f deploy/docker-compose.yml "${ARGS[@]}"
