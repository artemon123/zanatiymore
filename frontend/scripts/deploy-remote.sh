#!/usr/bin/env bash
# Деплой фронтенда на удалённую ВМ через SSH + Docker.
# Собирает образ -> передаёт на ВМ -> docker load -> docker run (nginx).
#
# Пример:
#   VM_HOST="deployer@203.0.113.10" SSH_KEY="$HOME/.ssh/id_rsa" BACKEND_URL="http://127.0.0.1:8080" bash scripts/deploy-remote.sh

set -euo pipefail

VM_HOST="${VM_HOST:?Set VM_HOST (e.g. user@1.2.3.4)}"
SSH_KEY="${SSH_KEY:-}"
IMAGE="${IMAGE:-zanatiymore-frontend:0.1.0}"
CONTAINER_NAME="${CONTAINER_NAME:-zanatiymore-frontend}"
FRONTEND_PORT="${FRONTEND_PORT:-8081}"
BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:8080}"
SKIP_BUILD="${SKIP_BUILD:-0}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SSH_OPTS=()
SCP_OPTS=()
if [[ -n "$SSH_KEY" ]]; then
  SSH_OPTS+=(-i "$SSH_KEY")
  SCP_OPTS+=(-i "$SSH_KEY")
fi

ssh_exec() {
  echo "    [ssh] $1"
  ssh "${SSH_OPTS[@]}" "$VM_HOST" "$1"
}

# 1. Сборка образа
if [[ "$SKIP_BUILD" != "1" ]]; then
  echo "==> Building image $IMAGE ..."
  docker build -t "$IMAGE" "$ROOT"
fi

# 2. Сохранение и передача
TAR_FILE="$(mktemp /tmp/zanatiymore-frontend.XXXXXX.tar)"
echo "==> Saving image..."
docker save -o "$TAR_FILE" "$IMAGE"

echo "==> Uploading image to VM..."
scp "${SCP_OPTS[@]}" "$TAR_FILE" "${VM_HOST}:/tmp/zanatiymore-frontend.tar"

# 3. Загрузка и запуск
echo "==> Loading and starting container on VM..."
ssh_exec "docker load -i /tmp/zanatiymore-frontend.tar && rm -f /tmp/zanatiymore-frontend.tar"
ssh_exec "docker rm -f ${CONTAINER_NAME} 2>/dev/null || true"
ssh_exec "docker run -d --name ${CONTAINER_NAME} --restart unless-stopped -p ${FRONTEND_PORT}:80 -e BACKEND_URL=${BACKEND_URL} ${IMAGE}"

rm -f "$TAR_FILE"

echo ""
echo "==> Deployed!"
echo "    Frontend: http://${VM_HOST}:${FRONTEND_PORT}"
echo "    (API проксируется на ${BACKEND_URL})"
echo "    Logs: ssh ${VM_HOST} 'docker logs -f ${CONTAINER_NAME}'"
