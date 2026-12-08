#!/bin/sh
# Подставляет BACKEND_URL в nginx-конфиг и добавляет дефолт, если переменная не задана.
set -e

: "${BACKEND_URL:=http://host.docker.internal:8080}"
export BACKEND_URL

echo "nginx will proxy /api -> ${BACKEND_URL}"
