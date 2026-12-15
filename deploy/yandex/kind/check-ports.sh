#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
if [[ ! -f "/var/lib/zanatiymore-kind/domain" ]]; then
  listeners=''
  published=''
  if command -v ss >/dev/null; then
    listeners=$(ss -H -ltnp '( sport = :80 or sport = :443 )')
  fi
  if command -v docker >/dev/null && docker info >/dev/null 2>&1; then
    published=$(docker ps --format '{{.Names}} {{.Ports}}' | awk '/:(80|443)->/')
  fi
  if [[ -n "$listeners$published" ]]; then
    printf 'Ports 80 or 443 already in use. Existing services left running.\n%s\n%s\n' "$listeners" "$published" >&2
    exit 42
  fi
fi
