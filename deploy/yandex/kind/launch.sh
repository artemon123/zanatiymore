#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
id=$1
shift
[[ $id =~ ^[0-9a-f]{32}$ && "$PWD" == "$HOME/zanatiymore-kind-$id" ]] || exit 2
unit="zanatiymore-deploy-$id.service"
if [[ $1 == --worker ]]; then
  shift
  # Only the service that uses the archive may clean it up.
  trap 'cd "$HOME" && rm -rf -- "zanatiymore-kind-$id"' EXIT
  sudo -n bash run.sh "$@"
  exit 0
fi

# The client can disconnect without interrupting the service or removing its files.
result=0
sudo -n systemd-run --quiet --collect --wait --unit="$unit" --uid="$(id -un)" \
  --working-directory="$PWD" --setenv="HOME=$HOME" --property=Type=exec \
  /bin/bash launch.sh "$id" --worker "$@" &
runner=$!
started=$SECONDS
while kill -0 "$runner" 2>/dev/null; do
  sleep 2
  if (( SECONDS - started >= 15 )); then
    echo "Deployment running ($SECONDS s)."
    started=$SECONDS
  fi
done
wait "$runner" || result=$?
sudo -n journalctl -q --no-pager -o cat -u "$unit" -n 40 || true
exit "$result"
