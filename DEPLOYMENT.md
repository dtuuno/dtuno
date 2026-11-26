# Deployment Guide (CD)

How this app gets deployed to the production server.

**How it works, in one paragraph:** you create a git tag (e.g. `v1.2.3`), then manually run the **CD** workflow in GitHub Actions. It builds a Docker image from that tag, pushes it to GitHub Container Registry (ghcr.io), runs the database migrations from the workflow itself (via an SSH tunnel to the production database — images carry no migration tooling), then SSHes into the server and runs `deploy.sh`, which pulls that exact image, swaps the container, health-checks it, and **rolls back automatically** if anything fails.

```
git tag v1.2.3  →  Actions tab → Run workflow (CD, enter tag)
                        │
                        ▼
              build image → push ghcr.io
                        │
                        ▼
        SSH tunnel → db:migrate from the workflow runner
                        │
                        ▼
        SSH → deploy.sh v1.2.3  (check out → pin → pull → swap
                                   └─ fail? → auto-rollback to previous tag)
```

Before migrations and the swap, the workflow also `scp`s the freshly checked-out `deploy.sh` and `docker-compose.prod.yml` to the server: the server's own copy is whatever the last-deployed tag contained, so it must be updated from this deploy's tag *before* it is run (fresh `--init-env` paths, tunnel port mapping, etc.).

Downtime: the whole stack is recreated on each deploy (the image pull and DB migration happen while the old version is still running; then `docker compose down` + `up -d --wait` rebuilds everything from the files that deploy shipped, so no stale configuration can survive). Expect tens of seconds of unavailability per deploy — an accepted trade-off for the guarantee that every deploy fully applies.

**Files involved:**

| File | Purpose |
|---|---|
| `.github/workflows/cd.yml` | The CD workflow: builds images, runs migrations (SSH tunnel), deploys |
| `deploy.sh` | Runs on the server: pin → pull → swap → verify → rollback |
| `docker-compose.prod.yml` | Production compose — pulls a tagged image, no `build:`, DB not exposed to the internet |
| `Caddyfile` | TLS reverse proxy: self-signed HTTPS for the server IP, HTTP→HTTPS redirect |

---

## Part 1 — One-time server setup

SSH into the server as root and run:

### 1.1 Install Docker

```bash
curl -fsSL https://get.docker.com | sh
```

### 1.2 Create a deploy user (don't deploy as root)

```bash
useradd -m -s /bin/bash deploy
usermod -aG docker deploy
mkdir -p /opt/dtuno && chown deploy:deploy /opt/dtuno
```

### 1.3 Firewall — only SSH/HTTP/HTTPS open. **Postgres (5432) stays closed.**

```bash
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw --force enable
```

### 1.4 SSH keys only, no passwords

```bash
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh
```

### 1.5 Generate a key for GitHub Actions (on YOUR machine, not the server)

```bash
ssh-keygen -t ed25519 -f cd_deploy_key -N "" -C "github-actions-cd"
```

This creates `cd_deploy_key` (private — goes into GitHub) and `cd_deploy_key.pub` (public — goes on the server).

Install the **public** key on the server:

```bash
# on the server, as deploy user:
mkdir -p ~/.ssh && chmod 700 ~/.ssh
echo "ssh-ed25519 AAAA... github-actions-cd" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

---

## Part 2 — One-time server environment setup

As the `deploy` user on the server:

> **No `git clone` needed.** The CD pipeline pushes `deploy.sh` and
> `docker-compose.prod.yml` onto the server on every deploy — on disk the
> server only ever needs `/opt/dtuno/.env` (below) and Docker.

### 2.1 Create the production `.env`

Either create it manually:

```bash
nano /opt/dtuno/.env
```

This is the **only** place production secrets live (it is never committed to git):

```bash
# PostgreSQL settings
POSTGRES_USER=dtuno
POSTGRES_PASSWORD=<generate a strong password>
POSTGRES_DB=dtuno

# Hostname/IP the Caddy reverse proxy signs its self-signed TLS certificate
# for — the public address users browse to. deploy.sh detects this
# automatically (via api.ipify.org); edit it if detection guesses wrong.
SITE_HOST=<server-ip>

# Which image version is deployed. deploy.sh rewrites this line on every deploy.
APP_IMAGE_TAG=latest
```

…or skip this entirely: on the first CD deploy, the workflow syncs `deploy.sh`
and runs `deploy.sh --init-env`, which generates the `.env` automatically with a
strong random `POSTGRES_PASSWORD` (and starts the database).

> `DATABASE_URL` is **not** needed in `.env` — `docker-compose.prod.yml` builds it from the three `POSTGRES_*` values.

### 2.2 Point the compose file at YOUR image (in the repo, not the server)

The server's `docker-compose.prod.yml` is overwritten by every CD deploy, so
its image name is kept right in the repo. Check that `docker-compose.prod.yml`
in the repo points at your image:

```yaml
image: ghcr.io/YOUR_USERNAME/unoonlinedevops:${APP_IMAGE_TAG:-latest}
```

⚠️ The repo part must be **all lowercase** (ghcr.io requirement) — e.g. `ghcr.io/nikla/unoonlinedevops`, matching what the workflow pushes (`ghcr.io/nikla/unoonlinedevops:v1.2.3`).

---

## Part 3 — One-time GitHub setup

In your repo on GitHub:

### 3.1 Add the Actions secrets

Go to **Settings → Secrets and variables → Actions → New repository secret**:

| Secret name | Value |
|---|---|
| `DEPLOY_SSH_KEY` | Full contents of `cd_deploy_key` (the **private** key file) |
| `DEPLOY_HOST` | Server IP or hostname, e.g. `203.0.113.10` |
| `DEPLOY_USER` | `deploy` |

### 3.2 Create the `production` environment (optional but recommended)

Go to **Settings → Environments → New environment** → name it exactly `production`.

- Every deploy gets recorded in a deployment history you can view.
- Optionally add **Required reviewers** → you must click "Approve" before the deploy step runs. If your plan doesn't offer this, the workflow still works — it just deploys immediately after a manual run.

---

## Part 4 — Deploying

### 4.1 Create a tag

```bash
git tag v0.1.0
git push origin v0.1.0
```

### 4.2 Run the CD workflow (manual, every time)

GitHub → **Actions** tab → **CD** → **Run workflow** → enter `v0.1.0` → **Run workflow**.

The workflow will never start on its own — pushes, PRs and tag creation do nothing. It only runs when you click the button.

### 4.3 What "success" looks like

Both jobs green, and the **Verify** step prints something like:

```
ghcr.io/you/unoonlinedevops:v0.1.0 Up 20 seconds (healthy)
dtuno-caddy Up 20 seconds
```

Your app is live on **`https://<server-ip>`** — plain `http://` requests are
redirected to HTTPS by the Caddy proxy. Browsers show a certificate warning
because the certificate is self-signed (no domain): that is expected, and
your machine can remove it by importing Caddy's root certificate — see
[SECURITY.md](./SECURITY.md). Subsequent deploys: create a new tag, run the
workflow again with the new tag.

---

## Rolling back

**Option A — redeploy an old tag (normal way):** run the CD workflow again, entering the previous tag (e.g. `v0.1.0`). Old images stay in ghcr.io forever, so this always works.

**Option B — emergency, directly on the server** (skips migrations — only safe if the old version's schema still matches the database, which it does unless the failed deploy's migrations changed it):

```bash
cd /opt/dtuno
docker image ls ghcr.io/dtuuno/dtuno     # which versions are still on disk?
sed -i 's/^APP_IMAGE_TAG=.*/APP_IMAGE_TAG=v0.1.0/' .env
docker compose -f docker-compose.prod.yml up -d --wait dtuno-app
```

To save disk space, every successful deploy keeps only the live image plus the **5 newest older versions** on the server and deletes the rest (`KEEP_OLD_VERSIONS` in `deploy.sh`). Option B works for those; for anything older use Option A, which pulls the image from ghcr.io again.

**Automatic rollback:** if a deploy fails the health check, `deploy.sh` already rolled back for you before the workflow even shows red.

---

## Troubleshooting

```bash
# on the server, as deploy user:
docker compose -f docker-compose.prod.yml ps                 # what's running & healthy?
docker logs -f dtuno-app                                     # app logs
docker logs -f dtuno-db                                      # database logs
docker logs -f dtuno-caddy                                   # TLS proxy logs
grep APP_IMAGE_TAG .env                                      # which version is deployed?
```

- **Browser shows a certificate warning** → expected with the self-signed
  certificate; import Caddy's root CA on your machine
  ([SECURITY.md](./SECURITY.md)) or click through. Traffic is still fully
  encrypted.
- **HTTPS fails / wrong certificate** → check that `grep SITE_HOST .env`
  matches the address you browse to, then
  `docker compose -f docker-compose.prod.yml up -d caddy` to recreate the
  proxy.
- **`tlsv1 alert internal error` from curl, or browsers can't reach
  `https://<ip>`** → clients do not send SNI for IP addresses, so Caddy needs
  the `default_sni` global option (already in the `Caddyfile`). If the error
  came back, the server's `Caddyfile` predates that fix — the next deploy
  re-syncs it from the deployed tag.
- **Workflow fails at "Run deploy script"** → SSH problem. Check `DEPLOY_HOST`/`DEPLOY_USER` secrets and that the public key is in `/home/deploy/.ssh/authorized_keys`.
- **Fails at image pull on server** → private image + not logged in on the server → the workflow pipes a short-lived GITHUB_TOKEN into `docker login ghcr.io` on the server automatically; if this keeps failing, check the package visibility.
- **Fails at a migration step in CI** → `db:migrate` prompted or the SSH tunnel dropped. The deploy never started, so the old version is still serving — fix and rerun the workflow.
- **Workflow runs but app is 404 / wrong version** → `grep APP_IMAGE_TAG .env` to confirm which tag actually went out; the workflow deploys exactly the tag you typed, typos included.
