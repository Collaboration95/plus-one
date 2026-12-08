#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=config.sh
source "$SCRIPT_DIR/config.sh"

mkdir -p "$SSH_KEY_DIR"
chmod 700 "$SSH_KEY_DIR"

# 1. Key pair (yih-plus-one-key)
if aws_ls get-key-pair --key-pair-name "$KEY_PAIR_NAME" >/dev/null 2>&1; then
  echo "Key pair '${KEY_PAIR_NAME}' already exists; skipping creation."
  if [[ ! -f "$SSH_KEY_PATH" ]]; then
    echo "WARNING: Local private key missing at ${SSH_KEY_PATH}. Place the existing PEM file there before running provision.sh." >&2
  else
    chmod 600 "$SSH_KEY_PATH"
  fi
else
  echo "Creating key pair '${KEY_PAIR_NAME}'..."
  guard_name "$KEY_PAIR_NAME"
  (
    umask 077
    aws_ls create-key-pair \
      --key-pair-name "$KEY_PAIR_NAME" \
      --tags "$PROJECT_TAG" \
      --query 'privateKeyBase64' \
      --output text > "$SSH_KEY_PATH"
  )
  chmod 600 "$SSH_KEY_PATH"
  if [[ ! -s "$SSH_KEY_PATH" ]]; then
    rm -f "$SSH_KEY_PATH"
    echo "ERROR: Failed to save private key to ${SSH_KEY_PATH}." >&2
    exit 1
  fi
  echo "Saved private key to ${SSH_KEY_PATH} (chmod 600)."
fi

# 2. Instance (yih-plus-one)
if aws_ls get-instance --instance-name "$NAME" >/dev/null 2>&1; then
  echo "Instance '${NAME}' already exists; skipping creation."
else
  echo "Creating instance '${NAME}' (${BUNDLE_ID}, ${BLUEPRINT_ID}, ${AVAILABILITY_ZONE})..."
  guard_name "$NAME"
  guard_name "$KEY_PAIR_NAME"
  aws_ls create-instances \
    --instance-names "$NAME" \
    --availability-zone "$AVAILABILITY_ZONE" \
    --blueprint-id "$BLUEPRINT_ID" \
    --bundle-id "$BUNDLE_ID" \
    --key-pair-name "$KEY_PAIR_NAME" \
    --tags "$PROJECT_TAG" >/dev/null
fi

# 3. Wait until instance is running
echo "Waiting for instance '${NAME}' to reach state 'running'..."
instance_state=""
for _ in $(seq 1 60); do
  instance_state="$(aws_ls get-instance-state --instance-name "$NAME" --query 'state.name' --output text)"
  if [[ "$instance_state" == "running" ]]; then
    break
  fi
  sleep 5
done

if [[ "$instance_state" != "running" ]]; then
  echo "ERROR: Instance '${NAME}' did not reach 'running' (current state: ${instance_state})." >&2
  exit 1
fi
echo "Instance '${NAME}' is running."

# 4. Allocate static IP (yih-plus-one-ip)
if aws_ls get-static-ip --static-ip-name "$STATIC_IP_NAME" >/dev/null 2>&1; then
  echo "Static IP '${STATIC_IP_NAME}' already exists; skipping allocation."
else
  echo "Allocating static IP '${STATIC_IP_NAME}'..."
  guard_name "$STATIC_IP_NAME"
  if ! aws_ls allocate-static-ip --static-ip-name "$STATIC_IP_NAME" >/dev/null; then
    echo "WARNING: static IP quota reached; using the instance's public IP (changes only if the instance is stopped)." >&2
    NO_STATIC_IP=1
  fi
fi

# 5. Attach static IP to yih-plus-one only
if [[ "${NO_STATIC_IP:-0}" != 1 ]]; then
is_attached="$(aws_ls get-static-ip --static-ip-name "$STATIC_IP_NAME" --query 'staticIp.isAttached' --output text)"
attached_to="$(aws_ls get-static-ip --static-ip-name "$STATIC_IP_NAME" --query 'staticIp.attachedTo' --output text)"

if [[ "$is_attached" == "True" || "$is_attached" == "true" ]]; then
  if [[ "$attached_to" == "$NAME" ]]; then
    echo "Static IP '${STATIC_IP_NAME}' is already attached to '${NAME}'; skipping attach."
  else
    echo "ERROR: Static IP '${STATIC_IP_NAME}' is attached to '${attached_to}', not '${NAME}'. Refusing to modify." >&2
    exit 1
  fi
else
  echo "Attaching static IP '${STATIC_IP_NAME}' to '${NAME}'..."
  guard_name "$STATIC_IP_NAME"
  guard_name "$NAME"
  aws_ls attach-static-ip \
    --static-ip-name "$STATIC_IP_NAME" \
    --instance-name "$NAME" >/dev/null
fi
fi

# 6. Open firewall ports 22, 80, 443 on yih-plus-one only
echo "Setting public ports (22, 80, 443 TCP) on '${NAME}'..."
guard_name "$NAME"
aws_ls put-instance-public-ports \
  --instance-name "$NAME" \
  --port-infos \
    "fromPort=22,toPort=22,protocol=tcp" \
    "fromPort=80,toPort=80,protocol=tcp" \
    "fromPort=443,toPort=443,protocol=tcp" >/dev/null

# 7. Print public IP and sslip.io hostname
PUBLIC_IP="$(get_instance_ip)"
HOST_DOMAIN="$(ip_to_sslip_host "$PUBLIC_IP")"

echo ""
echo "Ready:"
echo "  Instance:  ${NAME}"
echo "  Public IP: ${PUBLIC_IP}"
echo "  Hostname:  ${HOST_DOMAIN}"
echo "  URL:       https://${HOST_DOMAIN}"
