# Plus-One Lightsail Deploy

Deploys Plus-One to AWS Lightsail (`ap-southeast-1`, profile `rewind-terraform-apply`).
Resources created (prefix `yih-plus-one`): instance `yih-plus-one` (`nano_3_0`, `ubuntu_24_04`, tag `project=yih-2026`, ports 22/80/443), static IP `yih-plus-one-ip`, and key pair `yih-plus-one-key` (stored in gitignored `deploy/.keys/`).

## Run Order
1. `./deploy/create.sh` — create key pair, instance, static IP, and firewall rules (idempotent)
2. `./deploy/provision.sh` — install Node 22, Caddy (`<ip>.sslip.io` TLS), 1 GB swap, and `plus-one.service`
3. `./deploy/push-env.sh` — push `OPENAI_API_KEY` (and optional `OPENAI_MODEL`) from `.env.local` to `/etc/plus-one.env`
4. `./deploy/deploy.sh` — run `npm ci && npm run build`, rsync to `/opt/plus-one`, restart, verify `/healthz`
5. `./deploy/status.sh` — read-only check of `yih-plus-one` state, IP, and `/healthz`

## Safety & Cost
- **Account safety**: Every mutating AWS call is gated by `guard_name` (`yih-plus-one*` only). Never touch unrelated resources.
- **Cost**: Uses the smallest dual-stack Linux bundle (`nano_3_0`); check the AWS Lightsail pricing page for current pricing.

## Teardown (Manual, `yih-plus-one*` Only)
```bash
source deploy/config.sh
guard_name "$STATIC_IP_NAME" && aws_ls detach-static-ip --static-ip-name "$STATIC_IP_NAME"
guard_name "$STATIC_IP_NAME" && aws_ls release-static-ip --static-ip-name "$STATIC_IP_NAME"
guard_name "$NAME" && aws_ls delete-instance --instance-name "$NAME"
guard_name "$KEY_PAIR_NAME" && aws_ls delete-key-pair --key-pair-name "$KEY_PAIR_NAME"
```
