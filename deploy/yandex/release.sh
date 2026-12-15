#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
base="$HOME/zanatiymore"
exec 9>"$base/deploy.lock"
flock -n 9 || { echo "Deployment already running" >&2; exit 1; }
export SITE_DOMAIN="${1:?Missing domain}"
[[ $SITE_DOMAIN =~ ^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$ ]] || exit 2
export APP_IMAGE="zanatiymore:$(basename "$PWD")"
docker info >/dev/null
if [[ ! -e "$base/.env" ]]; then
    if docker volume inspect zanatiymore_pgdata >/dev/null 2>&1; then
        echo "Existing database detected. Restore ~/zanatiymore/.env first." >&2
        exit 1
    fi
    db_password=$(openssl rand -hex 32)
    jwt_secret=$(openssl rand -hex 48)
    printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$db_password" "$jwt_secret" > "$base/.env"
fi
compose=(docker compose --env-file "$base/.env" -p zanatiymore -f docker-compose.remote.yml -f cloud.yml)
"${compose[@]}" config --quiet
chmod 644 Caddyfile
chmod -R a+rX dist
docker build -t "$APP_IMAGE" -f Dockerfile runtime
rm runtime/app.jar
"${compose[@]}" run --rm --no-deps web caddy validate --config /etc/caddy/Caddyfile
"${compose[@]}" up -d --wait --wait-timeout 240
curl --retry 10 --retry-delay 4 --retry-all-errors --fail --silent --show-error \
    --resolve "$SITE_DOMAIN:443:127.0.0.1" "https://$SITE_DOMAIN/" | grep -q 'id="root"'
curl -fsS --resolve "$SITE_DOMAIN:443:127.0.0.1" "https://$SITE_DOMAIN/api/v1/map" -o /dev/null
ln -sfn "$PWD" "$base/current"
echo "https://$SITE_DOMAIN/"
