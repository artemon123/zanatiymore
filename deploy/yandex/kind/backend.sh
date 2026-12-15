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
