# HTTPS & Cookies (local setup)

This documents how HTTPS is enabled locally **without a domain** and exactly
what every cookie is set to — written so it can be dropped into a report.

## How to run

```bash
docker compose up --build
```

Then open **https://localhost** (not port 3000 — the Caddy proxy serves
HTTPS on the standard port).

In **production** the same `Caddyfile` and proxy container are used
(`docker-compose.prod.yml`); the only difference is that `SITE_HOST` is set
to the server's public IP (written into the server's `.env` automatically by
`deploy.sh`), so the certificate is issued for `https://<server-ip>` instead
of `https://localhost`. Everything below applies identically.

Your browser will show a certificate warning. That is expected: we have no
domain, so no public certificate authority will issue us a certificate.
Instead the `caddy` container acts as its **own small certificate authority**
(`tls internal` in the `Caddyfile`): it generates a root certificate
(kept in the `caddy_data` Docker volume) and signs a certificate for
`localhost` with it. The TLS connection itself is completely normal HTTPS —
same key exchange, same encryption — the warning only says the browser
doesn't know this particular CA. Click through it ("Advanced → Proceed"),
or remove the warning permanently on your machine:

```bash
# export Caddy's root certificate:
docker compose exec caddy cat /data/caddy/pki/authorities/local/root.crt > caddy-root.crt
```

```powershell
# Windows (PowerShell as Administrator):
Import-Certificate -FilePath .\caddy-root.crt -CertStoreLocation Cert:\LocalMachine\Root
```

(Firefox keeps its own trust store: Settings → Privacy & Security →
Certificates → View Certificates → Import, tick "Trust this CA to identify
websites".)

## Why HTTPS is required for the cookies

The session is a cookie holding a signed JWT. Auth.js (`next-auth@5`)
automatically marks its cookies `Secure` **only when the request arrives
over HTTPS** (it reads the `X-Forwarded-Proto` header Caddy sets; our
config has `trustHost: true` so it trusts the proxy headers). Over plain
HTTP the cookies were sent without any transport protection. Over HTTPS
they additionally get the hardened `__Secure-` / `__Host-` name prefixes
(browsers refuse to store `__Host-`/`__Secure-` cookies unless they are
Secure — see below).

## What every cookie is set to

Over HTTPS, exactly these cookies are set (values verified against the
pinned `@auth/core` version in `package-lock.json`, plus the two
`SameSite=Strict` overrides in
`dtuno/src/backend/services/authentication/authConfig.ts`):

| Cookie | HttpOnly | Secure | SameSite | Lifetime | Purpose |
|---|---|---|---|---|---|
| `__Secure-authjs.session-token` | yes | yes | **Strict** | `Expires` = now + 30 days, refreshed on every session read | The login session: signed JWT with user id + username, signed with `AUTH_SECRET`. Set by the sign-in POST `/api/auth/callback/credentials`, deleted on sign-out. |
| `__Host-authjs.csrf-token` | yes | yes | Lax | cleared when the browser closes | CSRF double-submit token from `GET /api/auth/csrf`; the login form posts it back and Auth.js compares it with the cookie. |
| `__Secure-authjs.callback-url` | yes | yes | **Strict** | cleared when the browser closes | Remembers where to redirect after sign-in. |

Auth.js also defines four OAuth-flow cookies (`__Secure-authjs.state`,
`__Secure-authjs.pkce.code_verifier`, `__Secure-authjs.nonce`,
`__Secure-authjs.challenge`, all HttpOnly + Secure + Lax). This app only
has the credentials provider, so **they are never set** — and they
deliberately keep the default `Lax`, because an OAuth provider redirects
back to us as a cross-site top-level request, which `Strict` would break.

Nothing else sets cookies: Socket.IO authenticates lobbies with a
short-lived JWT in the WebSocket handshake (not a cookie), and the game API
is cookie-free.

## What each flag defends against

* **Secure** — the browser only sends/accepts the cookie over HTTPS → it
  cannot be sniffed or injected on a plaintext link.
* **HttpOnly** — JavaScript cannot read it (`document.cookie` doesn't
  show it) → an XSS bug cannot steal the session.
* **SameSite=Strict** — the cookie is not attached to *any* cross-site
  request → CSRF and cross-site leakage. Safe here because every auth call
  in this app is a same-origin `fetch()` from the app's own pages.
* **`__Secure-` / `__Host-` prefixes** — the browser refuses these cookies
  unless they are `Secure` (`__Host-` additionally requires `Path=/` and no
  `Domain`), so a plain-HTTP response can never overwrite them.

## How to verify

```bash
curl -kI https://localhost/    # → 200 over self-signed TLS
curl -kv https://localhost/api/auth/csrf 2>&1 | grep -i set-cookie
# → __Host-authjs.csrf-token=...; Path=/; HttpOnly; Secure; SameSite=Lax
```

Or in the browser: sign in, then DevTools → Application → Cookies — every
`authjs` cookie shows ticks in the **HttpOnly** and **Secure** columns, and
`Strict`/`Lax` under **SameSite**, matching the table above.
