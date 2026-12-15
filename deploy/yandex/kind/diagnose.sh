#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -eu
state=/var/lib/zanatiymore-kind
if [[ ! -e "$state/deploy.lock" ]] || flock -n -E 42 "$state/deploy.lock" true; then
  echo 'Deployment lock: FREE'
elif [[ $? == 42 ]]; then
  echo 'Deployment lock: BUSY'
  lslocks -no PID,COMMAND,PATH | grep -F "$state/deploy.lock" || true
else
  echo 'Deployment lock: UNKNOWN'
fi
docker ps -a --filter label=io.x-k8s.kind.cluster --format '{{.Names}}  {{.Status}}  {{.Ports}}'
if [[ -s "$state/kubeconfig" && -x "$state/bin/kubectl" ]]; then
  "$state/bin/kubectl" --kubeconfig "$state/kubeconfig" --context kind-zanatiymore-cloud \
    --request-timeout=6s -n zanatiymore get nodes,deployments,statefulsets,pods,svc,pvc,ingress || true
else
  echo 'New cluster kubeconfig not available yet'
fi
if [[ -s "$state/last-unit" ]] && command -v journalctl >/dev/null; then
  unit=$(cat "$state/last-unit")
  if [[ $unit =~ ^zanatiymore-deploy-[0-9a-f]{32}\.service$ ]]; then
    journalctl -q --no-pager -o cat -u "$unit" -n 15 || true
  fi
else
  echo 'No systemd deployment log recorded yet'
fi
