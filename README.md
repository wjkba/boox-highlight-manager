<p align="center">
  <img src="assets/icon.png" width="72" alt="">
</p>

<h1 align="center">Eink Highlights</h1>

<p align="center">
  <b>Your e-reader highlights, back every day.</b><br>
  Import what you highlighted on a Boox, a Kindle or in KOReader.<br>
  Each day you get five of them back, on your phone, your computer or the e-reader itself.
</p>

<p align="center">
  <a href="https://eink-highlights.netlify.app/"><b>Open in your browser</b></a>
  &nbsp;·&nbsp;
  <a href="#on-your-own-server"><b>Host it yourself</b></a>
  &nbsp;·&nbsp;
  <a href="https://eink-highlights.netlify.app/help">Get your highlights off the e-reader</a>
</p>

<p align="center">
  <img alt="Daily review on a phone, in front of the home screen on a computer" src="assets/hero.png">
</p>

<p align="center">
  <sub>Free and open source · No account · Works offline · Built for e-ink screens</sub>
</p>

A free, open-source and self-hostable take on Readwise's daily review, made
for people who read on an e-reader.

## How it works

1. **Export your highlights.** NeoReader on a Boox saves each book's
   annotations as a text file, a Kindle keeps all of them in My Clippings.txt,
   and KOReader exports JSON.
2. **Import the files.** Choose them all at once, check the titles and
   authors, and save. Importing the same book again later only adds what's new.
3. **Review five a day.** The home screen offers a short review of
   highlights you haven't seen for at least a week. Both are only defaults:
   change either one in Settings at any time.

No export files at hand? The welcome screen has a sample library of
public-domain books to look around with, and you can remove it in one tap.

## Features

- **Daily review** with a streak. You choose how many highlights you get and
  how long one rests before it can come back, and you can leave whole books out.
- **Boox, Kindle and KOReader imports.** Many files go in at once, and Boox
  titles lose their file-name noise (author names, underscores, download-site tails).
- **Stars, lists and search** across all your highlights.
- **Markdown export** for each book, and a **full backup** as a single JSON file.
- **Made for e-ink:** black and white, no animations, 44 px tap targets, tested
  on a Boox. On a phone or computer it installs as an app, with a dark theme
  for screens that aren't e-ink.

<table>
  <tr>
    <td width="33%"><img alt="Home on a phone" src="assets/screenshots/mobile-home.png"></td>
    <td width="33%"><img alt="Checking the books from an import before saving" src="assets/screenshots/mobile-kindle.png"></td>
    <td width="33%"><img alt="Books on a phone" src="assets/screenshots/mobile-books.png"></td>
  </tr>
  <tr>
    <td align="center"><sub>Home</sub></td>
    <td align="center"><sub>Checking an import</sub></td>
    <td align="center"><sub>Books</sub></td>
  </tr>
</table>

## Supported e-readers

| E-reader | What to import | How to get it |
| --- | --- | --- |
| Boox (NeoReader) | One annotations `.txt` per book | [Steps](https://eink-highlights.netlify.app/help#boox) |
| Kindle | `My Clippings.txt`, with every book in it | [Steps](https://eink-highlights.netlify.app/help#kindle) |
| KOReader | One highlights `.json` per book | [Steps](https://eink-highlights.netlify.app/help#koreader) |

You can also type in highlights by hand.

## Two ways to use it

### In your browser

Open [eink-highlights.netlify.app](https://eink-highlights.netlify.app/) and
import your files. There is no account and no server: the library lives in that
browser's storage.

> [!TIP]
> Make a backup now and then (More → Export). It's one JSON file, and it
> imports into any later version.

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

- The image is about 110 MB (Bun and SQLite) and runs on amd64 and arm64, so a
  Raspberry Pi works.
- Sign-in goes through your reverse proxy, or OpenID Connect (beta).
- Setup, backups and moving your library over from the browser version are in
  [docs/self-hosting.md](docs/self-hosting.md).

## Status

The app is at 0.x. The browser version has had real users for a while; the
self-hosted server is new, and the sync protocol may still change before 1.0.
Backups made by any version keep importing into newer ones.

## Contributing

Bug reports and ideas are welcome as
[issues](https://github.com/wjkba/eink-highlights/issues), and changes as
[pull requests](https://github.com/wjkba/eink-highlights/pulls).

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

The screenshots come from the sample library in `src/lib/sample/library.ts`.
To retake them after a UI change:

```sh
pnpm exec playwright install chromium   # once
bun scripts/screenshots.ts --gif        # needs ffmpeg for the GIF
```

## License

[AGPL-3.0](LICENSE)

Eink Highlights was called Onyx Boox Highlight Manager until version 0.9. It is
not affiliated with Onyx or BOOX.
