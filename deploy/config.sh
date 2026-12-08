#!/usr/bin/env bash
# Shared configuration and safety helpers for Plus-One AWS Lightsail scripts.
# Intended to be sourced by the other scripts in deploy/.

# shellcheck disable=SC2034
{
  RESOURCE_PREFIX="yih-plus-one"
  NAME="yih-plus-one"
  STATIC_IP_NAME="yih-plus-one-ip"
  KEY_PAIR_NAME="yih-plus-one-key"
  PROJECT_TAG="key=project,value=yih-2026"

  AWS_PROFILE_NAME="rewind-terraform-apply"
  AWS_REGION="ap-southeast-1"
  AVAILABILITY_ZONE="ap-southeast-1a"

  # Verified via `aws lightsail get-bundles --region ap-southeast-1`:
  # nano_3_0 is the smallest dual-stack Linux bundle (512 MB RAM, 2 vCPU, 20 GB SSD).
  # Dual-stack is required to attach an IPv4 static IP (unlike nano_ipv6_3_0).
  BUNDLE_ID="nano_3_0"

  # Verified via `aws lightsail get-blueprints --region ap-southeast-1`:
  # ubuntu_24_04 is the latest Ubuntu LTS OS blueprint (Ubuntu 24.04 LTS).
  BLUEPRINT_ID="ubuntu_24_04"

  DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  REPO_ROOT="$(cd "$DEPLOY_DIR/.." && pwd)"
  SSH_KEY_DIR="$DEPLOY_DIR/.keys"
  SSH_KEY_PATH="$SSH_KEY_DIR/${KEY_PAIR_NAME}.pem"

  SSH_USER="ubuntu"
  APP_USER="plusone"
  APP_DIR="/opt/plus-one"
  APP_PORT="8080"
  APP_HOST="127.0.0.1"
  SERVICE_NAME="plus-one"
  REMOTE_ENV_FILE="/etc/plus-one.env"
  LOCAL_ENV_FILE="$REPO_ROOT/.env.local"

  SSH_OPTS=(
    -i "$SSH_KEY_PATH"
    -o IdentitiesOnly=yes
    -o StrictHostKeyChecking=accept-new
    -o BatchMode=yes
    -o ConnectTimeout=10
  )
}

guard_name() {
  local target="${1:-}"
  if [[ -z "$target" || "$target" != "${RESOURCE_PREFIX}"* ]]; then
    echo "ERROR: Refusing to operate on resource '${target}' (name must start with '${RESOURCE_PREFIX}')." >&2
    exit 1
  fi
}

aws_ls() {
  AWS_PROFILE="$AWS_PROFILE_NAME" aws --region "$AWS_REGION" --no-cli-pager lightsail "$@"
}

ip_to_sslip_host() {
  local ip="${1:-}"
  if [[ -z "$ip" ]]; then
    echo "ERROR: Empty IP address." >&2
    return 1
  fi
  printf '%s.sslip.io\n' "${ip//./-}"
}

require_ssh_key() {
  if [[ ! -f "$SSH_KEY_PATH" ]]; then
    echo "ERROR: SSH private key not found at ${SSH_KEY_PATH}. Run deploy/create.sh first." >&2
    exit 1
  fi
  chmod 600 "$SSH_KEY_PATH"
}

get_instance_ip() {
  local ip=""
  ip="$(aws_ls get-static-ip --static-ip-name "$STATIC_IP_NAME" --query 'staticIp.ipAddress' --output text 2>/dev/null || true)"
  if [[ -z "$ip" || "$ip" == "None" ]]; then
    ip="$(aws_ls get-instance --instance-name "$NAME" --query 'instance.publicIpAddress' --output text 2>/dev/null || true)"
  fi
  if [[ -z "$ip" || "$ip" == "None" ]]; then
    echo "ERROR: Could not determine public IP for '${NAME}'." >&2
    return 1
  fi
  printf '%s\n' "$ip"
}

run_ssh() {
  local host="$1"
  shift
  # shellcheck disable=SC2029
  ssh "${SSH_OPTS[@]}" "${SSH_USER}@${host}" "$@"
}
