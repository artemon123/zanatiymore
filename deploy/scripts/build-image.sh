#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Сборка Docker-образа приложения.
set -euo pipefail

cd "$(dirname "$0")/../.."

IMAGE="${IMAGE:-zanatiymore:1.0-SNAPSHOT}"

echo "==> Building Docker image: ${IMAGE}"
docker build -t "${IMAGE}" -f deploy/Dockerfile .

echo "==> Done: ${IMAGE}"
