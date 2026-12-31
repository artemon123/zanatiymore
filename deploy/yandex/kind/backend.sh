#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
kube get secret zanatiymore-secret >/dev/null
kube rollout status statefulset/postgres --timeout=180s
kube apply -f configmap.yaml
docker build -t "zanatiymore-backend:$tag" -f Dockerfile runtime
kind load docker-image "zanatiymore-backend:$tag" --name "$cluster"
sed -e "s/RELEASE/$tag/g" -e "s|SITE_ORIGIN|$origin|g" backend.yaml | kube apply -f -
kube rollout status deployment/backend --timeout=420s
if grep -q '^DADATA_API_KEY=.' "$state/credentials"; then
  expected=$(sed -n 's/^DADATA_API_KEY=//p' "$state/credentials" | sha256sum)
  actual=$(kube exec deployment/backend -c app -- sh -c 'echo "$DADATA_API_KEY" | sha256sum')
  [[ $actual == "$expected" ]] || { echo 'DaData key missing or different in backend.' >&2; exit 1; }
  echo 'DaData key verified in backend.'
fi
