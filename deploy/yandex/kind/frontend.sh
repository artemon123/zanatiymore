#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
mkdir -p "$temp/web"
cp -r dist Caddyfile "$temp/web/"
docker build -t "zanatiymore-frontend:$tag" -f Frontend.Dockerfile "$temp/web"
kind load docker-image "zanatiymore-frontend:$tag" --name "$cluster"
sed -e "s/RELEASE/$tag/g" -e "s|SITE_ADDRESS|${domain:-:80}|g" frontend.yaml | kube apply -f -
kube rollout status deployment/frontend --timeout=180s
