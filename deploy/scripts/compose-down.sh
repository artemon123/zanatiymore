#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Остановка локального окружения.
# С флагом -v удаляет тома PostgreSQL, фотографий и ключей MinIO.
set -euo pipefail

cd "$(dirname "$0")/../.."

ARGS=("down")
if [[ "${1:-}" == "-v" ]]; then
  ARGS+=("-v")
  echo "==> Останавливаем и УДАЛЯЕМ данные БД, фотографии и ключи MinIO..."
else
  echo "==> Останавливаем контейнеры с сохранением БД и фотографий..."
fi

docker compose -f deploy/docker-compose.yml "${ARGS[@]}"
