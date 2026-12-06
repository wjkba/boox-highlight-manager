# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people who read on a Kindle, an Onyx Boox (NeoReader) or with KOReader and want to keep, organize and revisit the passages they highlight. They import exports from their reader, browse by book, group highlights into lists, star favorites, and come back through a daily review.

Secondary: self-hosters who want the same library on their phone, e-reader and desktop, and run the sync server themselves.

## Product Purpose

A local-first highlight manager: import, organize, review and export reading highlights without depending on a cloud service. Success means a reader's highlights are easy to find again, get revisited through daily review, and stay fully under the reader's control.

## Positioning

Built around e-reader exports (Kindle My Clippings.txt, Onyx Boox TXT and KOReader JSON) and local-first ownership. The browser-only version never talks to a server; multi-device sync is available only from a server the user runs themselves.

## Operating Context

- Highlights come from a Kindle My Clippings.txt (many books in one file; the user picks which), an Onyx Boox export or a KOReader JSON export; the user confirms book details before saving. Kindle notes and bookmarks are not imported.
- Used on desktop, phone, and in e-reader browsers.
- Two builds of the same app: the browser-only version at eink-highlights.netlify.app (data in the browser's IndexedDB, no account), and the self-hosted build (Docker image with Bun, Hono and SQLite) that keeps a full local copy on each device, works offline and syncs in the background. Sign-in on the self-hosted build goes through a reverse proxy or OpenID Connect (beta).
- Moving between builds happens through backup export and restore.

## Capabilities and Constraints

- Screens: home, all highlights, add highlight, books and book detail, highlight detail, lists and list detail, starred, import, export, settings, daily review (with a streak), about, help, more.
- Installable as a PWA.
- Backup files must stay importable by both builds.
- E-ink is a hard constraint: every screen must work in an e-reader browser. `EINK_UI_STYLE_GUIDE.md` holds the rules.
- Version 0.x; 1.0 is not reached yet.

## Brand Commitments

- Name: Eink Highlights (formerly Onyx Boox Highlight Manager). Not affiliated with Onyx or BOOX; device names appear only to say which exports are supported. The repo is wjkba/eink-highlights and the image `ghcr.io/wjkba/eink-highlights`; until 1.0 the image is also published under the old `ghcr.io/wjkba/boox-highlight-manager` so existing installs keep updating. booxmanager.netlify.app stays up as a frozen build (branch `booxmanager-sunset`) that asks people to carry a backup to eink-highlights.netlify.app, because its data is tied to that origin.
- Open source; issues and pull requests are welcome.

## Evidence on Hand

- Light-theme screenshots (desktop and phone) and a sync GIF in `assets/`, retaken with `scripts/screenshots.ts` on the public-domain sample library.
- App icons in `public/`.
- No testimonials, user counts or press exist; future work must not invent them.

## Product Principles

1. Local-first ownership: the reader's data lives on their devices, and the browser-only version never needs a server.
2. Never break existing users: changes keep existing browser libraries and backup files working.
3. E-ink is a first-class target, not an afterthought: a screen that fails on an e-reader browser is not done.
4. Self-hosting is optional: sync adds to the app without changing the browser-only experience.
