#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
[[ ${replacement:-} == replace-sarafan && ${site_host:-} == 153.51.168.78 ]] || exit 2
[[ $(hostname -s) == sarafan-vm ]] || { echo 'Unexpected VM hostname' >&2; exit 1; }
nodes=$(docker ps -a --no-trunc --filter label=io.x-k8s.kind.cluster=sarafan --format '{{.Names}} {{.ID}}' | sort)
if [[ -n "$nodes" ]]; then
  expected=$'^sarafan-control-plane 2528b4bd4f89[0-9a-f]{52}\nsarafan-worker cabdde74f5eb[0-9a-f]{52}$'
  if [[ ! $nodes =~ $expected ]]; then
    echo 'Sarafan nodes changed. Nothing deleted.' >&2
    exit 1
  fi
  echo 'Removing the two verified test nodes of kind cluster sarafan'
  KUBECONFIG="$temp/old-kubeconfig" kind delete cluster --name sarafan
  remaining=$(docker ps -aq --filter label=io.x-k8s.kind.cluster=sarafan)
  [[ -z "$remaining" ]] || { echo 'Sarafan nodes still present' >&2; exit 1; }
fi
