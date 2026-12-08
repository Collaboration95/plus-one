# AWS resources created for Plus-One

Account profile `rewind-terraform-apply`, region `ap-southeast-1`. Only `yih-plus-one*` resources, tagged `project=yih-2026`.

| Resource | Name | Created (SGT) | Notes |
|---|---|---|---|
| Lightsail key pair | `yih-plus-one-key` | 2026-12-08 22:00 | Private key in gitignored `deploy/.keys/` |
| Lightsail instance | `yih-plus-one` | 2026-12-08 22:00 | `nano_3_0`, `ubuntu_24_04`, `ap-southeast-1a`, public IP 56.10.183.89 |
| Instance firewall | ports 22, 80, 443 on `yih-plus-one` | 2026-12-08 22:05 | `put-instance-public-ports` on this instance only |
| Static IP | — | not created | Account static-IP quota is full. Using the instance's public IP; it changes only if the instance is stopped, so never stop it. |

URL: https://56-10-183-89.sslip.io (Caddy + Let's Encrypt).
