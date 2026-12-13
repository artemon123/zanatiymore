#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Развёртывание в Kubernetes (kind): создаёт кластер, собирает образ,
# загружает его в kind и применяет все манифесты.
set -euo pipefail

cd "$(dirname "$0")/../.."

CLUSTER="${CLUSTER:-zanatiymore}"
IMAGE="${IMAGE:-zanatiymore:1.0-SNAPSHOT}"
NAMESPACE="zanatiymore"

command -v kind >/dev/null 2>&1 || { echo "ERROR: kind не установлен"; exit 1; }
command -v kubectl >/dev/null 2>&1 || { echo "ERROR: kubectl не установлен"; exit 1; }

if kind get clusters 2>/dev/null | grep -q "^${CLUSTER}$"; then
  echo "==> Кластер ${CLUSTER} уже существует"
else
  echo "==> Создаём kind-кластер ${CLUSTER}..."
  kind create cluster --name "${CLUSTER}" --config deploy/k8s/kind-config.yaml
fi

echo "==> Собираем образ ${IMAGE}..."
docker build -t "${IMAGE}" -f deploy/Dockerfile .

echo "==> Загружаем образ в kind..."
kind load docker-image "${IMAGE}" --name "${CLUSTER}"

echo "==> Применяем манифесты..."
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/configmap.yaml
kubectl apply -f deploy/k8s/secret.yaml
kubectl apply -f deploy/k8s/postgres.yaml
kubectl apply -f deploy/k8s/app.yaml

echo "==> Ждём rollout приложения..."
kubectl -n "${NAMESPACE}" rollout status deployment/zanatiymore-app --timeout=240s

echo ""
echo "==> Готово:"
echo "    API:      http://localhost:8080/api/v1"
echo "    Swagger:  http://localhost:8080/swagger-ui.html"
echo ""
echo "    Статус:   kubectl -n ${NAMESPACE} get pods"
echo "    Логи:     kubectl -n ${NAMESPACE} logs -f deployment/zanatiymore-app"
