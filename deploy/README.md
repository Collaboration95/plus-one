# Plus-One: deploy

**Live:** https://plus-one.54-251-104-130.sslip.io/ (landing page for all three apps: https://54-251-104-130.sslip.io/)

Plus-One shares one AWS Lightsail instance with the other two yih apps. The instance is
`yih-care-label` (micro_3_0, 1 GB RAM + 2 GB swap, Ubuntu 24.04, ap-southeast-1) and
holds static IP `yih-hi-lite-ip` = 54.251.104.130. Caddy routes by hostname and gets a
Let's Encrypt cert per sslip.io name.

| App | URL | Port | systemd unit |
|---|---|---|---|
| care-label | https://care-label.54-251-104-130.sslip.io/ | 3001 | `yih-care-label` |
| plus-one | https://plus-one.54-251-104-130.sslip.io/ | 3002 | `yih-plus-one` |
| hi-lite | https://hi-lite.54-251-104-130.sslip.io/ | 3003 | `yih-hi-lite` |

## Redeploy Plus-One (only Plus-One)

```sh
deploy/deploy.sh          # build the current working tree
deploy/deploy.sh main     # build a clean export of origin/main (any pushed branch, tag or SHA)
```

The script:

1. builds locally (`npm run build`; `npm ci` first in a clean export, or if `node_modules` is missing),
   and refuses to ship if any key value from `.env.local` appears in `dist/`;
2. copies the `OPENAI_*` / `ELEVENLABS_*` lines from the main checkout's `.env.local` to
   `/etc/yih/plus-one.env` (root, mode 600) over ssh stdin. Values are never printed;
3. rsyncs to `/opt/yih/plus-one`;
4. writes `yih-plus-one.service` (port 3002, user `plusone`) and `/etc/caddy/sites/plus-one.caddy`,
   restarts only `yih-plus-one`, waits for `http://127.0.0.1:3002/healthz`, then *reloads* Caddy;
5. checks `https://plus-one.54-251-104-130.sslip.io/healthz` from this Mac.

It never touches the other apps' files or services and makes no AWS calls.
SSH key: `deploy/.keys/yih-plus-one-key.pem` (authorized on the shared host). Host keys are kept in
`~/.ssh/known_hosts_yih_shared`.

## Debug

```sh
ssh -i deploy/.keys/yih-plus-one-key.pem -o UserKnownHostsFile=~/.ssh/known_hosts_yih_shared ubuntu@54.251.104.130
sudo journalctl -u yih-plus-one -f     # app
sudo journalctl -u caddy -f          # TLS / routing
cat /opt/yih/plus-one.deploys.log       # deploy history (UTC, ref)
```
