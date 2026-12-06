# Eink Highlights

[![CI](https://github.com/wjkba/boox-highlight-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/wjkba/boox-highlight-manager/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/wjkba/boox-highlight-manager?include_prereleases)](https://github.com/wjkba/boox-highlight-manager/releases)
[![License](https://img.shields.io/github/license/wjkba/boox-highlight-manager)](LICENSE)

A self-hosted Readwise alternative for e-reader highlights. Import what you
highlighted on a Kindle, a Boox or in KOReader, and Eink Highlights brings a few
passages back every day so you actually see them again.

<img alt="Home screen with the daily review and the newest highlights" src="assets/screenshots/desktop-home.png">

## What it does

Copy My Clippings.txt off your Kindle, export a book's annotations from your
Boox (NeoReader saves them as a text file) or from KOReader as JSON, and import
the file. You check the titles and authors, and the highlights land under their
books. The Kindle file holds every book, so you pick which ones to bring in,
and importing it again later only adds what's new.

Every day the home screen offers a short review: five highlights you haven't
seen for at least a week. Finishing it keeps your streak going. Both numbers
can be changed in Settings, and books you'd rather not revisit can be left out.

Besides that there are lists, stars, a Markdown export for each book and a
full backup as a single JSON file.

The interface is built around e-ink screens: black and white, no animations,
44 px tap targets, and every screen is checked in the Boox browser. On a phone
or computer it installs as an app, and there's a dark theme for screens that
aren't e-ink.

<p align="center">
  <img alt="Daily review on a phone" src="assets/screenshots/mobile-review.png" width="30%">
  <img alt="Home on a phone" src="assets/screenshots/mobile-home.png" width="30%">
  <img alt="Books on a phone" src="assets/screenshots/mobile-books.png" width="30%">
</p>

## Two ways to use it

### In your browser

Open [booxmanager.netlify.app](https://booxmanager.netlify.app/) and import a
file. There is no account and no server: the library lives in that browser's
storage, so make a backup now and then.

### On your own server

For the same library on your e-reader, phone and computer, run the server:

```sh
docker run -d --name highlights -p 8080:8080 -v highlights-data:/data \
  ghcr.io/wjkba/boox-highlight-manager:latest
```

Open http://localhost:8080. Each device keeps a full copy of the library, so
it works offline, and changes show up on your other devices within a second or
two.

![A highlight added on a phone appears on the desktop a moment later](assets/sync.gif)

The image is about 110 MB (Bun and SQLite) and runs on amd64 and arm64, so a
Raspberry Pi works. Sign-in goes through your reverse proxy, or OpenID Connect (beta).
Setup, backups and moving your library over from the browser version are in
[docs/self-hosting.md](docs/self-hosting.md).

## Status

The app is at 0.x. The browser version has had real users for a while; the
self-hosted server is new, and the sync protocol may still change before 1.0.
Backups made by any version keep importing into newer ones.

## PRs and issues are welcome

Contributions are welcome. Please open an
[issue](https://github.com/wjkba/boox-highlight-manager/issues) to report a bug
or suggest an improvement, or submit a
[pull request](https://github.com/wjkba/boox-highlight-manager/pulls) with a
proposed change.

## Development

Requires Node.js 22+, pnpm 11 and [Bun](https://bun.sh) 1.3+.

```sh
pnpm install
pnpm dev            # the browser version
pnpm server         # sync server on :8080, data in server/data
pnpm dev:server     # the self-hosted version, proxied to that server
pnpm test
pnpm lint
```

The screenshots above come from a sample library of public-domain books
(`scripts/sample-library.ts`). To retake them after a UI change:

```sh
pnpm exec playwright install chromium   # once
bun scripts/screenshots.ts --gif        # needs ffmpeg for the GIF
```

## License

[AGPL-3.0](LICENSE)

Eink Highlights was called Onyx Boox Highlight Manager until version 0.9. It is not
affiliated with Onyx or BOOX.
