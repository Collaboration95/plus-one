#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=config.sh
source "$SCRIPT_DIR/config.sh"

# Strictly read-only status check for yih-plus-one only.
if ! instance_state="$(aws_ls get-instance-state --instance-name "$NAME" --query 'state.name' --output text 2>/dev/null)"; then
  echo "Instance '${NAME}' not found in ${AWS_REGION} (profile ${AWS_PROFILE_NAME})."
  exit 1
fi

public_ip="$(get_instance_ip 2>/dev/null || true)"
echo "Instance:  ${NAME}"
echo "State:     ${instance_state}"

if [[ -z "$public_ip" ]]; then
  echo "Public IP: (none)"
  exit 1
fi

host_domain="$(ip_to_sslip_host "$public_ip")"
health_url="https://${host_domain}/healthz"

echo "Public IP: ${public_ip}"
echo "URL:       https://${host_domain}"

if health_body="$(curl -fsS --max-time 10 "$health_url" 2>/dev/null)"; then
  echo "Health:    ${health_body} (${health_url})"
else
  echo "Health:    UNREACHABLE or non-200 (${health_url})"
  exit 1
fi
