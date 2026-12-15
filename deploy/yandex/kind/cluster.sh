#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
# Called by run.sh with a private kubeconfig and a fixed name.
if [[ -z "$replacement" ]]; then source ./check-ports.sh; fi
if ! command -v docker >/dev/null || ! command -v curl >/dev/null || ! command -v openssl >/dev/null; then
  command -v apt-get >/dev/null || { echo 'Install Docker, curl and openssl first' >&2; exit 1; }
  packages=(curl ca-certificates openssl)
  command -v docker >/dev/null || packages+=(docker.io)
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y "${packages[@]}"
fi
docker info >/dev/null 2>&1 || systemctl enable --now docker
docker info >/dev/null
case $(uname -m) in
  x86_64) arch=amd64 ;;
  aarch64) arch=arm64 ;;
  *) echo 'Unsupported architecture' >&2; exit 1 ;;
esac
install -d -m 700 "$state/bin" "$state/data" "$state/data/certificates"
mkdir -p "$state/data/postgres"
install -d -o 10001 -g 10001 -m 750 "$state/data/photos"
install_tool() {
  local name=$1 url=$2 checksum=$3 expected
  [[ -x "$state/bin/$name" ]] && return
  curl -fsSL --retry 3 "$url" -o "$temp/$name"
  expected=$(curl -fsSL --retry 3 "$url.$checksum" | awk 'NR==1 {print $1}')
  [[ $expected =~ ^[a-f0-9]{64}$ ]]
  printf '%s  %s\n' "$expected" "$temp/$name" | sha256sum -c -
  install -m 755 "$temp/$name" "$state/bin/$name"
}
install_tool kind "https://github.com/kubernetes-sigs/kind/releases/download/v0.33.0/kind-linux-$arch" sha256sum
install_tool kubectl "https://dl.k8s.io/release/v1.37.0/bin/linux/$arch/kubectl" sha256
if [[ "$replacement" == replace-sarafan ]]; then
  source ./replace-sarafan.sh
  source ./check-ports.sh
fi
if ! kind get clusters | grep -Fxq "$cluster"; then
  cat > "$temp/cluster.yaml" <<EOF
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
networking:
  apiServerAddress: "127.0.0.1"
nodes:
  - role: control-plane
    extraMounts:
      - hostPath: $state/data
        containerPath: /data/zanatiymore
    extraPortMappings:
EOF
  printf '%s\n' '      - {containerPort: 30080, hostPort: 80, listenAddress: "0.0.0.0"}' \
    '      - {containerPort: 30443, hostPort: 443, listenAddress: "0.0.0.0"}' >> "$temp/cluster.yaml"
  kind create cluster --name "$cluster" --config "$temp/cluster.yaml" --wait 240s
elif [[ ! -f "$state/domain" ]]; then
  echo 'Unmanaged cluster with same name. Aborting.' >&2
  exit 1
fi
printf '%s\n' "$domain" > "$state/domain"
kind export kubeconfig --name "$cluster" --kubeconfig "$KUBECONFIG"
kubectl --context "kind-$cluster" wait --for=condition=Ready node --all --timeout=180s
kubectl --context "kind-$cluster" apply -f namespace.yaml
