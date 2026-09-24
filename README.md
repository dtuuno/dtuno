# UNO Online

A full-stack web reimplementation of the original Java UNO game (originally built
on `jspace` / `pspace` tuple spaces) as a live-multiplayer web application.

> **About this rewrite** — the Java `jspace` tuple-space / GameController concurrency
> model was replaced entirely with real-time **Socket.IO** sockets, layered over a
> modern Node/TypeScript backend, a SvelteKit frontend, and a PostgreSQL database.
> The game-state machine (turns, stacking draw cards, sequential same-value plays,
> UNO-shout penalty, reverse/skip rules) was ported faithfully from `Uno.java`.

## Tech stack

| Layer        | Choice                     |
| ------------ | -------------------------- |
| Frontend     | **SvelteKit** (Svelte 5 runes, SPA mode) |
| Real-time    | **Socket.IO** (server + client) |
| Backend      | **NestJS** (Node + TypeScript)  |
| Database     | **PostgreSQL** via **Prisma**   |
| Auth         | AES password hashing (salted), JWT access + refresh tokens, `helmet` headers, rate limiting |

## Architecture

- **[shared/](shared/)** — a small TypeScript package holding the single source of
  truth for card types, game-state snapshots, and the Socket.IO event names used by
  both the frontend and the backend.
- **[backend/](backend/)** — a NestJS app. It exposes REST routes for auth under
  `/auth` and a single Socket.IO gateway (`GameGateway`) for lobbies, chat, and all
  gameplay. The actual UNO rules live in a pure, in-memory `GameEngine` that was
  ported from the Java `Uno.java` state machine. An ORM layer (Prisma) talks to
  PostgreSQL for user + refresh-token persistence.
- **[frontend/](frontend/)** — a SvelteKit SPA using Svelte 5 runes for state. It
  connects to the backend Socket.IO gateway and keeps a central `game` store that
  the lobby list, game table, and chat components all read from.

## Running locally

### Prerequisites
- Node.js (LTS) + npm
- PostgreSQL running locally (or point `DATABASE_URL` at any hosted Postgres)

### 1. Configure + migrate the database

```bash
cd backend
cp .env.example .env   # then edit DATABASE_URL if needed
npx prisma migrate dev --name init
```

### 2. Start the backend

```bash
cd backend
npm install
npm run start:dev      # http://localhost:3000
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Open http://localhost:5173, register a couple of users, create a lobby, and play.

## Running with Docker

A `docker-compose.yml` wires together PostgreSQL, the backend, and the frontend:

```bash
docker compose up --build
```

The frontend is served at http://localhost:5173 and the backend at http://localhost:3000.

## Security

- Passwords are stored as AES-256-GCM ciphertext over a scrypt-derived key with a
  per-password random salt — no plaintext or reversible hash ever persists.
- Login returns a short-lived **access token** (JWT) and a long-lived **refresh token**.
  The access token is sent as a `Bearer` header on REST calls and as a Socket.IO
  handshake auth token for the live game.
- `helmet` sets hardened HTTP response headers, and a global rate limiter throttles
  auth endpoints.

## Extending it (DevOps course)

The project is structured so that common course requirements can be layered on
without restructuring:

- **Application state** — the frontend already funnels all server state through a
  single reactive store, which is the natural place to plug in a dedicated state
  manager.
- **CI/CD & containers** — the three services each have a `Dockerfile`, and
  `docker-compose.yml` gives you a ready-made multi-container setup to extend with
  build/test/deploy pipelines.
- **Testing** — the `GameEngine` and rule helpers are pure functions with no I/O,
  so they are straightforward to unit-test; HTTP endpoints and the Socket.IO gateway
  can be exercised through Nest's testing utilities.
