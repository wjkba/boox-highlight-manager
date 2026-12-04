# Onyx Boox Highlight Manager

A local-first highlight manager for Onyx Boox NeoReader and KOReader. Import, organize, review, and export your reading highlights without sending them to a server.

![Desktop](assets/preview.png)

## Try it out

Use the app in your browser: https://booxmanager.netlify.app/

Your highlights are stored locally in your browser using IndexedDB. No account or cloud service is required.

## Self-hosting

Want the same library on your phone, e-reader and desktop? Run your own server. It's one small Docker image with a SQLite database, and the app keeps working offline and syncs when it can reach the server.

```sh
docker run -d --name highlights -p 8080:8080 -v highlights-data:/data \
  ghcr.io/wjkba/boox-highlight-manager:latest
```

Then open http://localhost:8080. To bring your existing library over, export a backup from the browser version and restore it on your server.

Sign-in through your reverse proxy or an OpenID Connect provider (beta), backups and the full configuration are covered in [docs/self-hosting.md](docs/self-hosting.md). The browser-only app above is unchanged and never talks to a server.

## Features

### 🗄️ Local-first storage

Your highlights stay in your browser. Export them to keep a backup or move them to another device, then import the backup whenever you need it.

### 📥 Import from Onyx Boox or KOReader

This is not limited to Onyx Boox devices. Import highlights from an Onyx Boox export or a KOReader JSON export, then confirm the book details before saving them.

### 📤 Export highlights

Export your highlights to a file for backups, sharing, or transferring your library to another device.

### 📅 Daily review and lists

Revisit highlights with daily review and organize them into custom lists.


## PRs and issues are welcome

Contributions are welcome. Please open an [issue](https://github.com/wjkba/boox-highlight-manager/issues) to report a bug or suggest an improvement, or submit a [pull request](https://github.com/wjkba/boox-highlight-manager/pulls) with a proposed change.

## Development

Requires Node.js 22+ and pnpm 11.

```sh
pnpm install
pnpm run dev
pnpm run build
pnpm run lint
```

The self-hosted server lives in `server/` and needs [Bun](https://bun.sh) 1.3+:

```sh
pnpm run server       # sync server on :8080, data in server/data
pnpm run dev:server   # the app in self-hosted mode, proxied to that server
pnpm run test         # server tests
```
