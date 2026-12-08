#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=config.sh
source "$SCRIPT_DIR/config.sh"

require_ssh_key

PUBLIC_IP="$(get_instance_ip)"
HOST_DOMAIN="$(ip_to_sslip_host "$PUBLIC_IP")"

echo "Waiting for SSH on ${SSH_USER}@${PUBLIC_IP}..."
ssh_ready=false
for _ in $(seq 1 24); do
  if run_ssh "$PUBLIC_IP" true >/dev/null 2>&1; then
    ssh_ready=true
    break
  fi
  sleep 5
done

if [[ "$ssh_ready" != true ]]; then
  echo "ERROR: Could not connect via SSH to ${SSH_USER}@${PUBLIC_IP}." >&2
  exit 1
fi

echo "Provisioning ${NAME} (${PUBLIC_IP}, host ${HOST_DOMAIN})..."
remote_cmd="sudo bash -s --"
for arg in "$HOST_DOMAIN" "$APP_USER" "$APP_DIR" "$APP_PORT" "$APP_HOST" "$SERVICE_NAME" "$REMOTE_ENV_FILE"; do
  remote_cmd+=" $(printf '%q' "$arg")"
done

run_ssh "$PUBLIC_IP" "$remote_cmd" <<'EOF'
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

HOST_DOMAIN="$1"
APP_USER="$2"
APP_DIR="$3"
APP_PORT="$4"
APP_HOST="$5"
SERVICE_NAME="$6"
REMOTE_ENV_FILE="$7"

# 1. 1 GB swap file (for nano instance)
if [[ ! -f /swapfile ]]; then
  fallocate -l 1G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=1024 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
fi
if ! swapon --show=NAME --noheadings | grep -qx '/swapfile'; then
  swapon /swapfile
fi
if ! grep -qE '^/swapfile[[:space:]]' /etc/fstab; then
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# 2. Base packages
apt-get update -y
apt-get install -y \
  ca-certificates \
  curl \
  gnupg \
  rsync \
  debian-keyring \
  debian-archive-keyring \
  apt-transport-https

# 3. Node.js 22 LTS (NodeSource apt repo -> /usr/bin/node)
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v22.* ]]; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
    | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  chmod a+r /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" \
    > /etc/apt/sources.list.d/nodesource.list
  apt-get update -y
  apt-get install -y nodejs
fi

# 4. Caddy (official apt repo)
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  chmod a+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  chmod a+r /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

# 5. App user and directory
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi
mkdir -p "$APP_DIR"
chown -R "${APP_USER}:${APP_USER}" "$APP_DIR"

# 6. Env file placeholder (chmod 600, owned by root)
if [[ ! -f "$REMOTE_ENV_FILE" ]]; then
  install -m 600 -o root -g root /dev/null "$REMOTE_ENV_FILE"
else
  chown root:root "$REMOTE_ENV_FILE"
  chmod 600 "$REMOTE_ENV_FILE"
fi

# 7. Systemd service unit
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<UNIT
[Unit]
Description=Plus-One web application
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${REMOTE_ENV_FILE}
Environment=PORT=${APP_PORT}
Environment=HOST=${APP_HOST}
ExecStart=/usr/bin/node server/index.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable "${SERVICE_NAME}.service"

# 8. Caddy reverse proxy with automatic HTTPS for sslip.io host
cat > /etc/caddy/Caddyfile <<CADDY
${HOST_DOMAIN} {
	encode zstd gzip
	reverse_proxy ${APP_HOST}:${APP_PORT}
}
CADDY

caddy validate --config /etc/caddy/Caddyfile
systemctl enable caddy
systemctl reload-or-restart caddy

echo "Provisioning complete: Node $(/usr/bin/node -v), $(caddy version), host ${HOST_DOMAIN}."
EOF
