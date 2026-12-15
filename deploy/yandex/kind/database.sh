#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
if [[ ! -s "$state/credentials" ]]; then
  if [[ -e "$state/data/postgres/PG_VERSION" ]] || [[ -n "$(kube get secret zanatiymore-secret --ignore-not-found -o name)" ]]; then
    echo 'Existing database or secret. Restore credentials first.' >&2
    exit 1
  fi
  db_password=$(openssl rand -hex 32)
  jwt_secret=$(openssl rand -hex 48)
  printf 'DB_PASSWORD=%s\nJWT_SECRET=%s\n' "$db_password" "$jwt_secret" > "$state/credentials.new"
  mv "$state/credentials.new" "$state/credentials"
fi
kube create secret generic zanatiymore-secret --from-env-file="$state/credentials" --dry-run=client -o yaml |
  kube apply --server-side -f -
kube apply -f storage.yaml
kube apply -f postgres.yaml
kube rollout status statefulset/postgres --timeout=300s
kube exec postgres-0 -- pg_isready -U zanatiymore -d zanatiymore
