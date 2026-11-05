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

Downtime: a few seconds during the container swap only — the image pull and DB migration happen while the old container is still running.

**Files involved:**

| File | Purpose |
|---|---|
| `.github/workflows/cd.yml` | The CD workflow: builds images, runs migrations (SSH tunnel), deploys |
| `deploy.sh` | Runs on the server: pin → pull → swap → verify → rollback |
| `docker-compose.prod.yml` | Production compose — pulls a tagged image, no `build:`, DB not exposed to the internet |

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

### 2.1 Clone the repo

```bash
cd /opt/dtuno
git clone https://github.com/YOUR_USERNAME/unoOnlineDevOps.git .
```

### 2.2 Create the production `.env`

```bash
cp .env.example .env && nano .env
```

Fill it in — this is the **only** place production secrets live (it is gitignored, never commit it):

```bash
# PostgreSQL settings
POSTGRES_USER=dtuno
POSTGRES_PASSWORD=<generate a strong password>
POSTGRES_DB=dtuno

# Which image version is deployed. deploy.sh rewrites this line on every deploy.
APP_IMAGE_TAG=latest
```

> `DATABASE_URL` is **not** needed here — `docker-compose.prod.yml` builds it from the three `POSTGRES_*` values.

### 2.3 Point the compose file at YOUR image

Edit `docker-compose.prod.yml` and replace the image line:

```yaml
image: ghcr.io/YOUR_USERNAME/unoonlinedevops:${APP_IMAGE_TAG:-latest}
```

⚠️ The repo part must be **all lowercase** (ghcr.io requirement) — e.g. `ghcr.io/nikla/unoonlinedevops`, matching what the workflow pushes (`ghcr.io/nikla/unoonlinedevops:v1.2.3`).

### 2.4 Sanity-check the compose file

```bash
docker compose -f docker-compose.prod.yml config
```

Should print the resolved config with no errors. (The app can't start yet — no image exists in ghcr.io until the first workflow run.)

### 2.5 If your repo/image is private, log in to ghcr.io once

```bash
docker login ghcr.io -u YOUR_GITHUB_USERNAME
# password: a personal access token (classic) with `read:packages` scope
```

Skip this if the package is public (GitHub packages are public by default for public repos).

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
```

Your app is live on `http://<server-ip>:3000`. Subsequent deploys: create a new tag, run the workflow again with the new tag.

---

## Rolling back

**Option A — redeploy an old tag (normal way):** run the CD workflow again, entering the previous tag (e.g. `v0.1.0`). Old images stay in ghcr.io forever, so this always works.

**Option B — emergency, directly on the server** (skips migrations — only safe if the old version's schema still matches the database, which it does unless the failed deploy's migrations changed it):

```bash
cd /opt/dtuno
sed -i 's/^APP_IMAGE_TAG=.*/APP_IMAGE_TAG=v0.1.0/' .env
docker compose -f docker-compose.prod.yml up -d --wait dtuno-app
```

**Automatic rollback:** if a deploy fails the health check, `deploy.sh` already rolled back for you before the workflow even shows red.

---

## Troubleshooting

```bash
# on the server, as deploy user:
docker compose -f docker-compose.prod.yml ps                 # what's running & healthy?
docker logs -f dtuno-app                                     # app logs
docker logs -f dtuno-db                                      # database logs
grep APP_IMAGE_TAG .env                                      # which version is deployed?
```

- **Workflow fails at "Run deploy script"** → SSH problem. Check `DEPLOY_HOST`/`DEPLOY_USER` secrets and that the public key is in `/home/deploy/.ssh/authorized_keys`.
- **Fails at image pull on server** → private image + not logged in on the server → the workflow pipes a short-lived GITHUB_TOKEN into `docker login ghcr.io` on the server automatically; if this keeps failing, check the package visibility.
- **Fails at a migration step in CI** → `db:migrate` prompted or the SSH tunnel dropped. The deploy never started, so the old version is still serving — fix and rerun the workflow.
- **Workflow runs but app is 404 / wrong version** → `grep APP_IMAGE_TAG .env` to confirm which tag actually went out; the workflow deploys exactly the tag you typed, typos included.
