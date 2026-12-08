#!/usr/bin/env bash
# Сборка Docker-образа приложения.
set -euo pipefail

cd "$(dirname "$0")/../.."

IMAGE="${IMAGE:-zanatiymore:1.0-SNAPSHOT}"

echo "==> Building Docker image: ${IMAGE}"
docker build -t "${IMAGE}" -f deploy/Dockerfile .

echo "==> Done: ${IMAGE}"
