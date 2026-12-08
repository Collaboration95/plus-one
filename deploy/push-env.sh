#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=config.sh
source "$SCRIPT_DIR/config.sh"

require_ssh_key

if [[ ! -f "$LOCAL_ENV_FILE" ]]; then
  echo "ERROR: Local env file not found at ${LOCAL_ENV_FILE}." >&2
  exit 1
fi

openai_api_key=""
openai_model=""

while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
  line="${raw_line%$'\r'}"
  [[ "$line" =~ ^[[:space:]]*(#|$) ]] && continue
  line="${line#export }"

  if [[ "$line" =~ ^[[:space:]]*(OPENAI_API_KEY|OPENAI_MODEL)[[:space:]]*=[[:space:]]*(.*)$ ]]; then
    key="${BASH_REMATCH[1]}"
    val="${BASH_REMATCH[2]}"
    val="${val%"${val##*[![:space:]]}"}"

    if [[ "$val" =~ ^\"(.*)\"$ ]]; then
      val="${BASH_REMATCH[1]}"
    elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    fi

    if [[ "$key" == "OPENAI_API_KEY" ]]; then
      openai_api_key="$val"
    elif [[ "$key" == "OPENAI_MODEL" ]]; then
      openai_model="$val"
    fi
  fi
done < "$LOCAL_ENV_FILE"

if [[ -z "$openai_api_key" ]]; then
  echo "ERROR: OPENAI_API_KEY is missing or empty in ${LOCAL_ENV_FILE}." >&2
  exit 1
fi

PUBLIC_IP="$(get_instance_ip)"

{
  printf 'OPENAI_API_KEY=%s\n' "$openai_api_key"
  if [[ -n "$openai_model" ]]; then
    printf 'OPENAI_MODEL=%s\n' "$openai_model"
  fi
} | run_ssh "$PUBLIC_IP" "umask 077 && sudo tee '${REMOTE_ENV_FILE}' >/dev/null && sudo chown root:root '${REMOTE_ENV_FILE}' && sudo chmod 600 '${REMOTE_ENV_FILE}'"

# Restart app if it is already running so updated secrets take effect immediately.
run_ssh "$PUBLIC_IP" "if sudo systemctl is-active --quiet '${SERVICE_NAME}.service'; then sudo systemctl restart '${SERVICE_NAME}.service'; fi"

pushed_keys="OPENAI_API_KEY"
if [[ -n "$openai_model" ]]; then
  pushed_keys+=", OPENAI_MODEL"
fi
echo "Pushed ${pushed_keys} to ${REMOTE_ENV_FILE} on ${NAME} (${PUBLIC_IP}) with mode 600 (root:root)."
