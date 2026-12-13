#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Удаление kind-кластера вместе со всеми ресурсами.
set -euo pipefail

CLUSTER="${CLUSTER:-zanatiymore}"

echo "==> Удаляем kind-кластер ${CLUSTER}..."
kind delete cluster --name "${CLUSTER}"
