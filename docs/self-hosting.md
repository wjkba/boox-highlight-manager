# Self-hosting

The self-hosted build is the same app with one addition: it syncs with a server you run. Every device keeps a full copy of your library in the browser, so reading, searching and editing stay instant and work offline. Changes upload in the background and other open devices pick them up within a second or two.

The server is one Docker image (Bun, Hono and SQLite, about 110 MB) and stores everything in a single SQLite file under `/data`.

## Quick start

```sh
docker run -d --name highlights -p 8080:8080 -v highlights-data:/data \
  ghcr.io/wjkba/eink-highlights:latest
```

Or with Compose, using [`compose.yaml`](../compose.yaml) from this repository:

```sh
docker compose up -d
```

Open http://localhost:8080. Without further setup there is no sign-in (`AUTH_MODE=none`), so only expose it on a network you trust. The [Authentication](#authentication) section covers the alternatives.

Images are published for `linux/amd64` and `linux/arm64`, so a Raspberry Pi works. Tags:

- `latest`: the newest release.
- `1`, `1.2`, `1.2.3`: pin a major, minor or exact version.
- `edge`: the main branch.

## Moving your library from the browser version

The browser version at eink-highlights.netlify.app (or the old booxmanager.netlify.app) keeps its data in that site's storage, which your server can't read. To bring it over:

1. In the browser version, open **Export** and use **Export backup** under "Full backup".
2. In your self-hosted app, open **Import** and use **Restore a backup** with that file.

Restoring replaces everything on the server, and other devices follow on their next sync.

## Configuration

All settings are environment variables.

| Variable | Default | Description |
|---|---|---|
| `AUTH_MODE` | `none` | `none`, `header` or `oidc`. See below. |
| `PUBLIC_URL` | | External URL, e.g. `https://highlights.example.com`. Required for `oidc`. |
| `ALLOWED_USERS` | | Comma-separated user names, emails or OIDC subjects allowed in. Empty allows anyone your auth layer lets through. |
| `AUTH_HEADER` | `Remote-User` | `header` mode: the header holding the user name. |
| `AUTH_EMAIL_HEADER` | | `header` mode: optional header holding the email. |
| `AUTH_NAME_HEADER` | | `header` mode: optional header holding the display name. |
| `OIDC_ISSUER` | | `oidc` mode: issuer URL of your identity provider. |
| `OIDC_CLIENT_ID` | | `oidc` mode: client ID. |
| `OIDC_CLIENT_SECRET` | | `oidc` mode: client secret. Leave empty for a public client; PKCE is always used. |
| `OIDC_SCOPES` | `openid profile email` | `oidc` mode: scopes to request. |
| `SESSION_TTL_DAYS` | `30` | `oidc` mode: how long a sign-in lasts. Active sessions renew themselves. |
| `PORT` | `8080` | Port to listen on. |
| `DATA_DIR` | `/data` | Where the database lives. |

## Authentication

Each signed-in user gets a separate library. Changing `AUTH_MODE` later changes who the server thinks you are, and your library will look empty. Export a backup first and restore it after switching.

### No sign-in (`AUTH_MODE=none`)

Everyone who can reach the server shares one library. This is fine on a home network or inside a Tailscale tailnet:

```sh
tailscale serve --bg 8080
```

### Reverse-proxy header (`AUTH_MODE=header`)

Your proxy signs people in and passes the user name in a header. This works with Authelia, Authentik's proxy outpost, oauth2-proxy and similar tools.

> [!WARNING]
> The server believes whatever the header says. Make sure only your proxy can reach it: don't publish port 8080, and keep the container on the proxy's Docker network.

Authelia and Authentik send `Remote-User` by default. For Tailscale Serve, use the identity headers it adds:

```yaml
environment:
  AUTH_MODE: header
  AUTH_HEADER: Tailscale-User-Login
  AUTH_NAME_HEADER: Tailscale-User-Name
```

### OpenID Connect (`AUTH_MODE=oidc`)

> [!NOTE]
> OIDC sign-in is in beta. Automated tests cover it against a test provider, but nobody has run it against a real identity provider yet. If it works with yours, or doesn't, please [open an issue](https://github.com/wjkba/eink-highlights/issues).

Sign in with any OpenID Connect provider, such as Pocket ID, Authentik, Authelia, Keycloak, Zitadel or Google. Register a client with the redirect URI `<PUBLIC_URL>/auth/callback`, then:

```yaml
environment:
  AUTH_MODE: oidc
  PUBLIC_URL: https://highlights.example.com
  OIDC_ISSUER: https://id.example.com
  OIDC_CLIENT_ID: highlights
  OIDC_CLIENT_SECRET: change-me
  ALLOWED_USERS: you@example.com
```

Example for [Pocket ID](https://pocket-id.org) (passkey-only sign-in): create an OIDC client named "Highlights" with callback URL `https://highlights.example.com/auth/callback`. Copy its client ID and secret, and set `OIDC_ISSUER` to your Pocket ID URL.

If your provider has open registration, such as Google, set `ALLOWED_USERS`. Otherwise anyone with an account there can sign in and get their own library. An email only counts when the provider doesn't mark it unverified (`email_verified: false`); the safest entry is the user's subject (`sub`). Removing someone from `ALLOWED_USERS` signs them out on their next request.

## Behind a reverse proxy

Live updates use Server-Sent Events on `/api/events`, which most proxies pass through unchanged. Caddy needs nothing special:

```caddy
highlights.example.com {
	reverse_proxy highlights:8080
}
```

For nginx, the server already sends `X-Accel-Buffering: no`. If you run a proxy in front of nginx, also set `proxy_buffering off;` for `/api/events`.

Serve the app over HTTPS if you can. Browsers only install the app and cache it for offline use on HTTPS or `localhost`. Plain HTTP on a LAN address still syncs, but it needs the server reachable to load.

## Backups

The whole library is the SQLite file in the `/data` volume. Back it up in any of these ways:

- Export a JSON backup from the app (**Export → Export backup**). It works with both the browser and self-hosted versions.
- Take a consistent snapshot while the server runs:
  ```sh
  docker compose exec highlights bun -e 'new (require("bun:sqlite").Database)("/data/highlights.db").exec("VACUUM INTO \"/data/backup.db\"")'
  ```
  With `docker run`, use `docker exec highlights` instead of `docker compose exec highlights`.
- Stream it continuously to S3-compatible storage with [Litestream](https://litestream.io). Fill in [`litestream.yml`](../litestream.yml), then run `docker compose --profile backup up -d`.

Keep `/data` on a local disk. SQLite on NFS or SMB shares can corrupt the database.

## Upgrading

Pull the new image and restart. The database schema upgrades itself on start. Downgrading to a server older than your database is refused, rather than risking your data.

```sh
docker compose pull && docker compose up -d
```

Before 0.10 the image was `ghcr.io/wjkba/boox-highlight-manager`. It keeps getting the same releases until 1.0, but switch the `image:` line to `ghcr.io/wjkba/eink-highlights` when you next upgrade.

## How sync works

- Every device keeps a full copy in IndexedDB. A Dexie middleware records each local write in an outbox, in the same transaction as the write. Writes never wait for the network.
- The server is a per-user versioned record log in SQLite. One `POST /api/sync` uploads the outbox and returns everything changed since the device's last version.
- Conflicts resolve per record: the last write to reach the server wins. An edit made while an upload is in flight is kept and sent next.
- Record ids are generated on the device (random 53-bit integers), so devices can create records offline without colliding.
- Settings sync too. Each setting is its own record (review delay, cards per review, excluded books), so changing different settings on two offline devices keeps both changes. Daily review days are one record per calendar day, so the streak is the same on every device.
- Versions before 0.10 kept settings and the streak in the browser's local storage. On first start after the upgrade, each device moves them into the synced library: if the settings differed between devices, the last device to start wins, and the review days of all devices add up.
- The server pushes a short "new version" event over SSE, which tells other open devices to sync.
- Each server start begins a new sync epoch, and devices download the whole library again on their next sync. This makes restoring a database backup safe: restart the server with the restored file and every device starts over from it, keeping changes it hadn't uploaded yet.

## Limitations

- **Concurrent list edits.** If two devices edit the same list while offline, the one that syncs last wins for that whole list.
