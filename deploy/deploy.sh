#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=config.sh
source "$SCRIPT_DIR/config.sh"

require_ssh_key

echo "Building Plus-One locally..."
(
  cd "$REPO_ROOT"
  npm ci
  npm run build
)

for required_path in "$REPO_ROOT/dist" "$REPO_ROOT/server/index.mjs" "$REPO_ROOT/package.json"; do
  if [[ ! -e "$required_path" ]]; then
    echo "ERROR: Expected build artifact missing: ${required_path}" >&2
    exit 1
  fi
done

PUBLIC_IP="$(get_instance_ip)"
HOST_DOMAIN="$(ip_to_sslip_host "$PUBLIC_IP")"

ssh_cmd="ssh"
for opt in "${SSH_OPTS[@]}"; do
  ssh_cmd+=" $(printf '%q' "$opt")"
done

echo "Syncing dist/, server/, and package.json to ${NAME} (${PUBLIC_IP}:${APP_DIR})..."
rsync -az --delete \
  --exclude='.env*' \
  --exclude='node_modules' \
  --exclude='.git' \
  -e "$ssh_cmd" \
  --rsync-path="sudo rsync" \
  "$REPO_ROOT/dist" \
  "$REPO_ROOT/server" \
  "$REPO_ROOT/package.json" \
  "${SSH_USER}@${PUBLIC_IP}:${APP_DIR}/"

echo "Setting ownership and restarting ${SERVICE_NAME}.service..."
run_ssh "$PUBLIC_IP" "sudo chown -R '${APP_USER}:${APP_USER}' '${APP_DIR}' && sudo systemctl restart '${SERVICE_NAME}.service'"

HEALTH_URL="https://${HOST_DOMAIN}/healthz"
echo "Checking ${HEALTH_URL}..."
healthy=false
for _ in $(seq 1 20); do
  body="$(curl -fsS --max-time 5 "$HEALTH_URL" 2>/dev/null || true)"
  if [[ "$body" == "ok" ]]; then
    healthy=true
    break
  fi
  sleep 2
done

if [[ "$healthy" != true ]]; then
  echo "ERROR: Health check failed at ${HEALTH_URL}." >&2
  exit 1
fi

echo "Deploy healthy: https://${HOST_DOMAIN}"
