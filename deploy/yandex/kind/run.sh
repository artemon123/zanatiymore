#!/usr/bin/env bash
# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
[[ $EUID == 0 ]] || { echo 'Run via sudo' >&2; exit 1; }
action=${1:-all}
replacement=${5:-}
cluster=zanatiymore-cloud
state=/var/lib/zanatiymore-kind
install -d -m 700 "$state"
exec 9>"$state/deploy.lock"
flock -n 9 || { echo 'Deployment already running' >&2; exit 1; }
if [[ ${PWD##*/} =~ ^zanatiymore-kind-([0-9a-f]{32})$ ]]; then
  printf 'zanatiymore-deploy-%s.service\n' "${BASH_REMATCH[1]}" > "$state/last-unit"
fi
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
export PATH="$state/bin:$PATH" KUBECONFIG="$state/kubeconfig" KIND_EXPERIMENTAL_PROVIDER=docker
domain=${2:-}
if [[ -z "$domain" && -f "$state/domain" ]]; then domain=$(cat "$state/domain"); fi
[[ -z "$domain" || $domain =~ ^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$ ]] || exit 2
if [[ -f "$state/domain" && $(cat "$state/domain") != "$domain" ]]; then
  echo 'Domain differs from saved cluster configuration' >&2
  exit 1
fi
site_host=${3:-153.51.168.78}
if [[ -n "$replacement" ]]; then
  [[ "$replacement" == replace-sarafan && "$action" == all && "$site_host" == 153.51.168.78 ]] || exit 2
  [[ -s runtime/app.jar && -s dist/index.html && -s ingress.yaml ]] || exit 2
  [[ -n "$domain" || -n "${4:-}" || -s "$state/acme-email" ]] || exit 2
fi
[[ $site_host =~ ^[A-Za-z0-9][A-Za-z0-9.-]*$ ]] || exit 2
origin="https://${domain:-$site_host}"
tag="$(date -u +%Y%m%d%H%M%S)-$$"
kube() { kubectl --context "kind-$cluster" -n zanatiymore "$@"; }
case "$action" in
  cluster|all) source ./cluster.sh ;;
  resume)
    [[ -s "$KUBECONFIG" && -x "$state/bin/kind" && -x "$state/bin/kubectl" ]] ||
      { echo 'Missing cluster configuration or tools. Run diagnose.' >&2; exit 1; }
    mount=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/data/zanatiymore"}}{{.Source}}{{end}}{{end}}' "$cluster-control-plane")
    [[ "$mount" == "$state/data" ]] || { echo 'Unexpected storage mount. Stopping.' >&2; exit 1; }
    kube wait --for=condition=Ready "node/$cluster-control-plane" --timeout=90s
    kube apply -f namespace.yaml
    if [[ ! -f "$state/domain" ]]; then printf '%s\n' "$domain" > "$state/domain"; fi
    action=all ;;
  database|backend|frontend|ingress|app|status) test -s "$KUBECONFIG" || { echo 'Deploy cluster first' >&2; exit 1; } ;;
  *) echo 'Unknown action' >&2; exit 2 ;;
esac
case "$action" in
  ingress|frontend|app|all)
    if [[ -z "$domain" ]]; then
      [[ $site_host =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] || { echo 'Use the public IPv4 address or set SITE_DOMAIN' >&2; exit 2; }
      ports=$(docker port "$cluster-control-plane")
      if ! grep -Fxq '30080/tcp -> 0.0.0.0:80' <<< "$ports" ||
         ! grep -Fxq '30443/tcp -> 0.0.0.0:443' <<< "$ports"; then
        echo 'Existing kind node needs host ports 80 and 443 mapped to 30080 and 30443. No workloads changed.' >&2
        exit 1
      fi
      email=${4:-}
      if [[ -z "$email" && -s "$state/acme-email" ]]; then email=$(cat "$state/acme-email"); fi
      [[ $email =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]] || { echo 'Set ACME_EMAIL for Lets Encrypt' >&2; exit 2; }
      printf '%s\n' "$email" > "$state/acme-email"
      install -d -o 65532 -g 65532 -m 700 "$state/data/acme"
    fi ;;
esac
case "$action" in database|all) source ./database.sh ;; esac
case "$action" in backend|app|all) source ./backend.sh ;; esac
case "$action" in frontend|app|all) source ./frontend.sh ;; esac
case "$action" in
  ingress|frontend|app|all)
    if [[ -n "$domain" ]]; then
      kube apply -f domain-service.yaml
    else
      sed -e "s/PUBLIC_IP/$site_host/g" -e "s/ACME_EMAIL/$email/g" ingress.yaml | kube apply -f -
      kube rollout status deployment/traefik --timeout=180s
    fi ;;
esac
kube get pods,svc,pvc,ingress
case "$action" in
  ingress|app|all|status)
    echo 'Checking HTTPS pages and API...'
    resolve=(--connect-to "${domain:-$site_host}:443:127.0.0.1:443")
    for path in / /editor /support /profile /admin /api/v1/map; do
      echo "Checking $path"
      curl -fsS --connect-timeout 5 --max-time 20 --retry 24 --retry-all-errors --retry-delay 5 \
        "${resolve[@]}" "$origin$path" -o /dev/null
    done
    redirect=$(curl -fsS --max-time 10 --connect-to "${domain:-$site_host}:80:127.0.0.1:80" \
      -o /dev/null -w '%{redirect_url}' "http://${domain:-$site_host}/")
    [[ $redirect == "$origin/" || $redirect == "$origin:443/" ]] || { echo 'HTTPS redirect missing' >&2; exit 1; }
    echo "Ready: $origin" ;;
esac
