#!/usr/bin/env bash
# Deploys a specific git tag (or commit SHA) to production.
#
# Usage:  bash deploy.sh <tag-or-sha>     e.g.  bash deploy.sh v1.2.3
#
# How downtime stays minimal:
#   Steps 1-3 (fetch, pin version, pull image, migrate DB) all happen while the
#   CURRENT container is still running and serving traffic. The old container
#   is only stopped when `docker compose up -d --wait` swaps in the new one,
#   which takes a few seconds. Total user-visible downtime = that swap only.
#   (True zero-downtime needs a reverse proxy + blue/green containers — see
#   the deployment README.)
#
# Safety:
#   - Every release is an immutable image tagged with the git tag.
#   - If the new container never turns healthy, we automatically roll back
#     to whatever was running before (APP_IMAGE_TAG is restored in .env).
set -euo pipefail

TAG="${1:?usage: deploy.sh <git-tag-or-sha>}"
cd /opt/dtuno
COMPOSE="docker compose -f docker-compose.prod.yml"

# Version currently deployed (used for rollback). Defaults to "latest".
PREV_TAG="$(grep '^APP_IMAGE_TAG=' .env | cut -d= -f2- || true)"
PREV_TAG="${PREV_TAG:-latest}"

rollback() {
  echo "!! Deploy of '$TAG' failed — rolling back to '$PREV_TAG'"
  sed -i "s/^APP_IMAGE_TAG=.*/APP_IMAGE_TAG=$PREV_TAG/" .env
  if docker inspect dtuno-app > /dev/null 2>&1; then
    $COMPOSE pull dtuno-app || true
    $COMPOSE up -d --wait dtuno-app
    echo "!! Rollback complete. '$PREV_TAG' is live again."
  else
    echo "!! No previous deployment found on this host — nothing to roll back to."
  fi
  exit 1
}
trap rollback ERR

echo "==> Deploying '$TAG' (previous: '$PREV_TAG')"

# 1. Check out the exact commit being deployed, so the compose file and
#    migrations on disk match the image. Happens BEFORE anything is swapped.
git fetch origin main --tags --force
git checkout --force "$TAG"

# 2. Pin the image version. docker compose interpolates APP_IMAGE_TAG from
#    .env, so this single line switches the running version.
sed -i "s/^APP_IMAGE_TAG=.*/APP_IMAGE_TAG=$TAG/" .env

# 3. Pull the new image (old container still serving traffic here) and make
#    sure the database is running. On a first deploy the db container does not
#    exist yet, and migrations need a reachable database.
$COMPOSE pull dtuno-app
$COMPOSE up -d --wait db

# 4. Migrate the database FIRST, using the NEW image against the OLD database.
#    This runs inside a one-off container from the same image (the Prisma CLI,
#    schema and migrations are baked into it), so nothing runs or installs on
#    the host.
#    Migrations must be backwards-compatible so the old code keeps working
#    during the swap window.
#    NOTE: this must not prompt interactively over SSH. If `npm run db:migrate`
#    ever asks a question, add a non-interactive prod migration script instead.
$COMPOSE run --rm --no-deps dtuno-app npm run db:migrate

# 5. Swap. `--wait` blocks until the new container reports healthy; if it
#    never does, this command fails -> trap -> automatic rollback.
#    Only the app container is recreated; the database is untouched.
$COMPOSE up -d --wait dtuno-app

# 6. Extra end-to-end check from the host itself.
#    (Assumes GET / returns 200 — adjust the path if your health route differs.)
curl -fsS --max-time 10 http://localhost:3000/ > /dev/null

trap - ERR

echo "==> '$TAG' is live and healthy"
docker image prune -f > /dev/null   # keep old tags on disk from filling it up
