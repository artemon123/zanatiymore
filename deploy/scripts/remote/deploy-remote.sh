#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# Деплой Zanatiymore на удалённую ВМ через SSH + Docker Compose.
#
# Что делает:
#   1. Собирает Docker-образ локально.
#   2. Сохраняет образ в tar и передаёт на ВМ (scp).
#   3. Загружает образ на ВМ (docker load).
#   4. Загружает docker-compose.remote.yml и генерирует .env (секреты).
#   5. Запускает контейнеры на ВМ (docker compose up -d).
#
# Пример:
#   VM_HOST="deployer@203.0.113.10" SSH_KEY="$HOME/.ssh/id_rsa" bash deploy/scripts/remote/deploy-remote.sh

set -euo pipefail

VM_HOST="${VM_HOST:?Set VM_HOST (e.g. user@1.2.3.4)}"
SSH_KEY="${SSH_KEY:-}"
REMOTE_DIR="${REMOTE_DIR:-zanatiymore}"
IMAGE="${IMAGE:-zanatiymore:1.0-SNAPSHOT}"
APP_PORT="${APP_PORT:-8080}"
SKIP_BUILD="${SKIP_BUILD:-0}"
RECREATE_ENV="${RECREATE_ENV:-0}"

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"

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

ssh_exists() {
  ssh "${SSH_OPTS[@]}" "$VM_HOST" "test -f $1" >/dev/null 2>&1 && return 0 || return 1
}

scp_copy() {
  echo "    [scp] $1 -> $2"
  scp "${SCP_OPTS[@]}" "$1" "${VM_HOST}:$2"
}

random_string() {
  local len="${1:-48}"
  tr -dc 'A-Za-z0-9' < /dev/urandom | head -c "$len"
}

# 1. Сборка
if [[ "$SKIP_BUILD" != "1" ]]; then
  echo "==> Building image $IMAGE ..."
  docker build -t "$IMAGE" -f "$ROOT/deploy/Dockerfile" "$ROOT"
fi

# 2. Сохранение образа
TAR_FILE="$(mktemp /tmp/zanatiymore-image.XXXXXX.tar)"
echo "==> Saving image to $TAR_FILE ..."
docker save -o "$TAR_FILE" "$IMAGE"

# 3. Передача на ВМ
echo "==> Uploading image to VM ..."
scp_copy "$TAR_FILE" "/tmp/zanatiymore-image.tar"

# 4. Загрузка на ВМ
echo "==> Loading image on VM ..."
ssh_exec "docker load -i /tmp/zanatiymore-image.tar"
ssh_exec "rm -f /tmp/zanatiymore-image.tar"

# 5. Каталог на ВМ
echo "==> Preparing remote directory $REMOTE_DIR ..."
ssh_exec "mkdir -p $REMOTE_DIR"

# 6. Compose-файл
echo "==> Uploading docker-compose.remote.yml ..."
scp_copy "$ROOT/deploy/docker-compose.remote.yml" "$REMOTE_DIR/docker-compose.remote.yml"

# 7. .env
if [[ "$RECREATE_ENV" == "1" ]] || ! ssh_exists "$REMOTE_DIR/.env"; then
  echo "==> Generating .env ..."
  ENV_FILE="$(mktemp /tmp/zanatiymore.env.XXXXXX)"
  cat > "$ENV_FILE" <<EOF
POSTGRES_DB=zanatiymore
POSTGRES_USER=zanatiymore
POSTGRES_PASSWORD=$(random_string 24)
JWT_SECRET=$(random_string 48)
CORS_ORIGINS=*
APP_IMAGE=$IMAGE
APP_PORT=$APP_PORT
EOF
  scp_copy "$ENV_FILE" "$REMOTE_DIR/.env"
  rm -f "$ENV_FILE"
else
  echo "==> .env already exists on VM (keeping it). Set RECREATE_ENV=1 to regenerate."
fi

# 8. Запуск
echo "==> Starting containers on VM ..."
ssh_exec "cd $REMOTE_DIR && docker compose --env-file .env -f docker-compose.remote.yml up -d"

# 9. Статус
echo "==> Checking status ..."
ssh_exec "cd $REMOTE_DIR && docker compose -f docker-compose.remote.yml ps"

rm -f "$TAR_FILE"

echo ""
echo "==> Deployed!"
echo "    API:      http://${VM_HOST}:${APP_PORT}/api/v1"
echo "    Swagger:  http://${VM_HOST}:${APP_PORT}/swagger-ui.html"
echo ""
echo "    Secrets stored in $REMOTE_DIR/.env on the VM."
echo "    Logs: ssh $VM_HOST 'cd $REMOTE_DIR && docker compose -f docker-compose.remote.yml logs -f app'"
