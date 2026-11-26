# unoOnlineDevOps
Uno rewrite for DevOps course.

This is a multiplayer UNO web app built by our group for DTU's Complex Systems and DevOps course. Players can register, create or join a lobby, and play together in real time.

We had made this game in a previous course as a final delivery project. We use the updated project to practise building and running a complete web system, not just the game itself. It has a Next.js and React frontend with client-side navigation, API routes and a PostgreSQL backend, plus a GitHub Actions pipeline that builds and deploys a Docker image.

## Running it locally

You will need Node.js 22 or newer, npm 11.4 or newer, and Docker Compose.

There are two environment files for local development: one at the repository root for Docker Compose, and one in `dtuno` for the app. Copy the examples:

```bash
cp .env.example .env
cp dtuno/.env.example dtuno/.env
```

Use the same PostgreSQL username, password, and database name in both files. The app's `DATABASE_URL` should point to `localhost:5432` when you run the app outside Docker. Set a fresh `AUTH_SECRET` in both `.env` files; the root one is used by Docker Compose and the one in `dtuno` is used when running the app directly. For example, generate a secret with:

```bash
openssl rand -base64 32
```

Don't use a sample secret in production or commit your `.env` files.

Start the database and app:

```bash
docker compose up -d db
cd dtuno
npm install --global npm@11.6.2
npm ci
npm run db:sync
npm run dev
```

The app is available at [http://localhost:3000](http://localhost:3000). To run the app and database together as containers instead, configure the root `.env` (it also needs an `AUTH_SECRET`) and run `docker compose up --build` — the stack is then served with HTTPS at [https://localhost](https://localhost) through the Caddy proxy (self-signed certificate, see [SECURITY.md](./SECURITY.md) for the certificate warning and the cookie flags it enables).

## How it fits together

The app uses Next.js with React. Pages move between the lobby and game screens with client-side navigation, without reloading the document. The shared providers stay mounted as the user moves around, and a reducer in `dtuno/src/app/state/appState.tsx` holds the current lobby list, lobby, and game view.

The browser talks to the app's API routes for authentication, lobby membership, and game actions. The backend and UNO game service remain authoritative for game rules and lobby state. Socket.IO sends lobby and game updates to connected players. PostgreSQL stores users and lobby memberships.

## Checks

The CI workflow runs the build, lint, typecheck, and unit tests on pushes and pull requests to `main`, `master`, and `development`.

## Building and deploying

The CD workflow builds a Docker image and pushes it to GitHub Container Registry. Pull requests to `main` and `development` build verification images but don't deploy them. A pushed `v*` tag starts a production deployment, the workflow can also be started manually with a tag or commit SHA. For a release, make the tag from a commit on `main`.

The production deployment uses Docker Compose and a PostgreSQL container. The database is not published on a public port. The deploy script pulls the requested image, runs database migrations, starts the new app container, and checks its health. If the deployment fails, it tries to restore the previous app image. See [DEPLOYMENT.md](./DEPLOYMENT.md) for the server and GitHub setup.

Before calling a release ready, check that the app is reachable after deployment, inspect the container health and logs, and record which image tag is running. The app rollback does not undo a database migration, so migrations need to be compatible with the previous app version.

## Looking after the deployment

The Compose files include health checks for the app and database, and Docker restarts containers that stop unexpectedly. For basic troubleshooting on the server:

```bash
docker compose -f docker-compose.prod.yml ps
docker logs dtuno-app
docker logs dtuno-db
```
