<p align="center">
  <img src="assets/icon.png" width="72" alt="">
</p>

<h1 align="center">Eink Highlights</h1>

<p align="center">
  <b>Your e-reader highlights, back every day.</b><br>
  Import what you highlighted on a Kindle, a Boox or in KOReader.<br>
  Each day Eink Highlights shows you five of them again, on your phone, your computer or the e-reader itself.
</p>

<p align="center">
  <a href="https://eink-highlights.netlify.app/"><b>Open in your browser</b></a>
  &nbsp;·&nbsp;
  <a href="#on-your-own-server"><b>Host it yourself</b></a>
  &nbsp;·&nbsp;
  <a href="https://eink-highlights.netlify.app/help">Getting highlights off your e-reader</a>
</p>

<p align="center">
  <img alt="Daily review on a phone, in front of the home screen on a computer" src="assets/hero.png">
</p>

<p align="center">
  <sub>Free and open source · No account · Works offline · Built for e-ink screens</sub>
</p>

A free, open-source and self-hostable take on Readwise's daily review, made
for people who read on an e-reader.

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
  <img alt="Home on a phone" src="assets/screenshots/mobile-home.png" width="30%">
  <img alt="Books on a phone" src="assets/screenshots/mobile-books.png" width="30%">
  <img alt="Picking which books to bring in from a Kindle's My Clippings.txt" src="assets/screenshots/mobile-kindle.png" width="30%">
</p>

## Two ways to use it

### In your browser

Open [eink-highlights.netlify.app](https://eink-highlights.netlify.app/) and import a
file. There is no account and no server: the library lives in that browser's
storage, so make a backup now and then.

### On your own server

For the same library on your e-reader, phone and computer, run the server:

```sh
docker run -d --name highlights -p 8080:8080 -v highlights-data:/data \
  ghcr.io/wjkba/eink-highlights:latest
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
[issue](https://github.com/wjkba/eink-highlights/issues) to report a bug
or suggest an improvement, or submit a
[pull request](https://github.com/wjkba/eink-highlights/pulls) with a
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
