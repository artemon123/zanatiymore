#!/usr/bin/env bash
# Продакшен-сборка статики в frontend/dist.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Installing dependencies (npm ci)..."
npm ci

echo "==> Building production bundle..."
npm run build

echo "==> Done: frontend/dist"
