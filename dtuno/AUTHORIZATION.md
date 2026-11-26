# Authorization

This document is the authoritative map of **what is protected and what is public** in
this application. Every endpoint is listed below. If you add or change an endpoint,
update this file in the same change.

---

## The default-deny rule

**Anything not explicitly listed as public in this document is DENIED by default.**

This is enforced centrally in [`src/proxy.ts`](src/proxy.ts) (Next.js 16's renamed
middleware convention — `middleware.ts` is deprecated in this version). The proxy runs
on every request except pure static assets and checks a single **allowlist**:

| Allowlist entry | Why it is public |
| --- | --- |
| `/` | Welcome / login screen |
| `/api/auth/*` | Auth.js handlers (sign-in, sign-out, session, CSRF) and `POST /api/auth/register` |
| `/_next/*`, `/uno/*`, `/favicon.ico` | Static assets (framework build output, card images, favicon) |

Any other path requires an authenticated session (Auth.js JWT session cookie):

- API routes (`/api/*`) receive **`401` with `{"error":{"code":"UNAUTHENTICATED",...}}`**
- Pages are **redirected to `/`** (the login screen)

Consequences of default deny:

- **Unlisted = blocked.** A brand-new route is protected from the moment it is
  created — no one has to remember to add auth to it. To make something public you
  must deliberately edit the allowlist in `src/proxy.ts` and add it to the public
  table below.
- **Unknown paths** (e.g. `/api/some-future-endpoint`, `/_next/data/...`) are blocked
  for unauthenticated visitors instead of falling through.
- Unreferenced leftovers in `public/` (e.g. `/file.svg`, `/next.svg`) are **not** on
  the allowlist and are denied for unauthenticated visitors.

The proxy is the outer wall, not the only wall (defense in depth):

- All lobby API routes **additionally** verify the session themselves via
  `withAuthenticatedLobbyUser` (`src/backend/services/lobbies/lobbyRouteHelpers.ts`)
  — never rely on the proxy alone.
- The `/users` page verifies the session in its server component.
- The WebSocket server verifies its own JWT in `server.mjs`.

---

## Public endpoints (the complete allowlist)

| Method | Path | Description |
| --- | --- | --- |
| GET / POST | `/` | Welcome screen with login form (shows the dashboard when signed in) |
| GET / POST | `/api/auth/session`, `/api/auth/signin`, `/api/auth/signout`, `/api/auth/csrf`, `/api/auth/callback/credentials`, ... | Auth.js v5 handlers (`src/app/api/auth/[...nextauth]/route.ts`) — must be public or login breaks |
| POST | `/api/auth/register` | Account registration (`src/app/api/auth/register/route.ts`) |
| GET | `/_next/*`, `/uno/*`, `/favicon.ico` | Static assets (framework output, UNO card images, favicon) |

There is **no** public health endpoint; the Docker healthcheck hits the public `/`.

## Protected endpoints — any authenticated user

Enforced by the proxy; the lobby routes re-check the session per request
(`withAuthenticatedLobbyUser` returns `401 UNAUTHENTICATED` without a valid session).

| Method | Path | Additional resource-level rules |
| --- | --- | --- |
| GET | `/api/lobbies` | None (list lobbies) |
| POST | `/api/lobbies` | Creator becomes lobby owner |
| GET | `/api/lobbies/me` | None (own membership) |
| POST | `/api/lobbies/socket-token` | Returns a short-lived (2 min) JWT for the WebSocket handshake |
| GET | `/api/lobbies/[lobbyId]` | None |
| POST | `/api/lobbies/[lobbyId]/members` | Join the lobby (`409` if full / already a member elsewhere) |
| DELETE | `/api/lobbies/[lobbyId]/members/me` | Leave the lobby |
| GET | `/api/lobbies/[lobbyId]/game` | **Member only** — `403 NOT_A_LOBBY_MEMBER` |
| POST | `/api/lobbies/[lobbyId]/game` (action `start`) | **Member only** |
| POST | `/api/lobbies/[lobbyId]/game/actions` (`play`, `draw`, `end`, `uno`, `change-color`) | **Member only** — game rules enforced by `UnoGameService` |
| DELETE | `/api/lobbies/[lobbyId]` | **Owner only** — `403 NOT_LOBBY_OWNER` (checked in `prismaLobbyRepository.ts`) |

### Protected pages

Unauthenticated visitors are redirected to `/` by the proxy.

| Path | Notes |
| --- | --- |
| `/lobbies` | Lobby dashboard |
| `/lobbies/[lobbyId]` | Lobby detail |
| `/game`, `/game/[lobbyId]` | Game views (their data APIs enforce membership) |

### Protected endpoints — admins only

The proxy requires a session; the route itself then additionally requires
`session.user.role === "ADMIN"`. Non-admins are denied.

| Method | Path | Rules |
| --- | --- | --- |
| GET | `/users` | Lists all users incl. roles. `session.user.role === "ADMIN"` checked in the server component (`src/app/users/page.tsx`) — non-admins are redirected to `/`. Previously this page lived at `src/users/page.tsx` **outside the router with no auth gate** — that hole is closed. |

### WebSocket

| Endpoint | Rules |
| --- | --- |
| socket.io connection (`/socket.io/`, websocket transport) | Authenticated: `io.use(...)` in `server.mjs` verifies a jose HS256 JWT (subject = userId, 2-minute expiry, signed with `AUTH_SECRET`). The token can only be obtained from the protected `POST /api/lobbies/socket-token`. |

---

## Roles

Users have a `role` column (`user.role`, default `"USER"`). Two roles exist:

- **`USER`** — default for everyone, granted at registration
- **`ADMIN`** — gates the admin-only endpoints listed above (currently `/users`)

The role travels: DB → `AuthenticationService` → Auth.js token (`token.role`) →
session (`session.user.role`, typed in `types/next-auth.d.ts`).

To gate another route by role, check `session.user.role` in the route handler or
server component (see `src/app/users/page.tsx` for the pattern), and record the
rule in this document.

Promoting an admin is a manual DB operation:

```sql
UPDATE "user" SET role = 'ADMIN' WHERE username = 'somebody';
```

(the promoted user must sign in again to pick up the new role in their JWT).

### Schema migration

`role` was added by the migration `migrations/app/20261123T2000_add_user_role`
(`ALTER TABLE "public"."user" ADD COLUMN "role" text DEFAULT 'USER' NOT NULL` —
purely additive, backfills every existing row to `USER`). It is applied by the usual
`npm run db:migrate` (CI runs it before every deploy; locally run it against your dev
database).

---

## Adding or changing endpoints

1. A new endpoint is **protected automatically** — default deny covers it.
2. If it must be public, add it to the allowlist in `src/proxy.ts` **and** to the
   public table above — and have a good reason.
3. Resource-level rules (owner/member/role checks) live in the route handler or
   service layer, never only in the proxy.
4. Update the tables in this document in the same commit.

## Verification

The policy is unit-tested in `test/unit/proxy.test.ts`: public allowlist paths pass,
protected APIs return 401, protected pages redirect, unknown API routes are denied,
and the matcher skips only static assets.
