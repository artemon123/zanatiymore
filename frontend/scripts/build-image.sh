#!/usr/bin/env bash
# Сборка Docker-образа фронтенда (nginx).
set -euo pipefail

cd "$(dirname "$0")/.."

IMAGE="${IMAGE:-zanatiymore-frontend:0.1.0}"

echo "==> Building Docker image: ${IMAGE}"
docker build -t "${IMAGE}" .

echo "==> Done: ${IMAGE}"
