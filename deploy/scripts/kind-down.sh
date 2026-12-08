#!/usr/bin/env bash
# Удаление kind-кластера вместе со всеми ресурсами.
set -euo pipefail

CLUSTER="${CLUSTER:-zanatiymore}"

echo "==> Удаляем kind-кластер ${CLUSTER}..."
kind delete cluster --name "${CLUSTER}"
