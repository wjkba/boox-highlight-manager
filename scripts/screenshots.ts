/**
 * README screenshots and the sync GIF, taken from the sample library.
 *
 *   pnpm exec playwright install chromium   # once
 *   bun scripts/screenshots.ts              # PNGs into assets/screenshots/, plus assets/hero.png
 *   bun scripts/screenshots.ts --gif        # also assets/sync.gif (needs ffmpeg)
 *
 * Builds the app into a temp folder and serves it on spare ports, so nothing
 * you have running is touched.
 */
import { spawn, type Subprocess } from "bun";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { buildSampleLibrary } from "./sample-library";

const root = join(import.meta.dir, "..");
const outDir = join(root, "assets", "screenshots");
const tmp = mkdtempSync(join(tmpdir(), "highlights-shots-"));
const libraryFile = join(tmp, "library.json");
const clippingsFile = join(tmp, "My Clippings.txt");
const processes: Subprocess[] = [];

const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
/** The card the daily review screenshot opens on. */
const REVIEW_FIRST = "I went to the woods";

function start(cmd: string[], env: Record<string, string> = {}) {
  return spawn(cmd, { cwd: root, env: { ...process.env, ...env }, stdout: "ignore", stderr: "inherit" });
}

async function run(cmd: string[], env: Record<string, string> = {}) {
  if ((await start(cmd, env).exited) !== 0) throw new Error(`${cmd.join(" ")} failed`);
}

async function serve(cmd: string[], url: string, env: Record<string, string> = {}) {
  processes.push(start(cmd, env));
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(url).then((response) => response.ok, () => false)) return;
    await Bun.sleep(100);
  }
  throw new Error(`${url} did not start`);
}

function build(dir: string, env: Record<string, string> = {}) {
  return run(["pnpm", "exec", "vite", "build", "--outDir", dir, "--emptyOutDir", "--logLevel", "error"], env);
}

/** Light theme only: it's what the app looks like on an e-ink screen. */
async function newPage(browser: Browser, options: BrowserContextOptions) {
  const context = await browser.newContext({ ...options, colorScheme: "light", serviceWorkers: "block" });
  await context.addInitScript(() => {
    localStorage.setItem("theme", "light");
    // Seeded Math.random (mulberry32), so the daily review shuffle can be steered.
    let state = Number(sessionStorage.getItem("seed") ?? 1);
    Math.random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => { throw error; });
  return page;
}

async function restoreLibrary(page: Page, base: string) {
  await page.goto(`${base}/import`);
  await page.setInputFiles("#database-file", libraryFile);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Replace database" }).click();
  await page.getByText("Database replaced successfully").waitFor();
}

/** Reloads the review with new seeds until it opens on REVIEW_FIRST. */
async function openReview(page: Page, base: string) {
  for (let seed = 1; seed <= 100; seed++) {
    await page.evaluate((value) => sessionStorage.setItem("seed", String(value)), seed);
    await page.goto(`${base}/review`);
    await page.getByText("Highlight 1 of").waitFor();
    if (await page.getByText(REVIEW_FIRST).count()) return;
  }
  throw new Error(`No seed opens the review on "${REVIEW_FIRST}"`);
}

/** The sample library as a Kindle My Clippings.txt, for the import screenshot. */
function sampleClippings() {
  const { books, highlights } = buildSampleLibrary();
  return highlights
    .map(({ bookId, quote }, index) => {
      const book = books.find((candidate) => candidate.id === bookId)!;
      const location = 100 + index * 37;
      return `${book.bookTitle} (${book.bookAuthor})\n` +
        `- Your Highlight on Location ${location}-${location + 3} | Added on Sunday, November 1, 2026 9:15:32 PM\n\n` +
        `${quote}\n==========\n`;
    })
    .join("");
}

/** The screenshots the README shows: home on desktop, then home, review, books and a Kindle import on a phone. */
async function screenshots(browser: Browser, base: string) {
  mkdirSync(outDir, { recursive: true });
  const home = (page: Page) => page.goto(`${base}/home`).then(() => page.getByText("Newest highlights").waitFor());
  const books = (page: Page) => page.goto(`${base}/books`).then(() => page.getByText("Meditations").waitFor());
  const review = (page: Page) => openReview(page, base);
  const kindle = async (page: Page) => {
    await page.goto(`${base}/import`);
    await page.selectOption("#import-source", "kindle");
    await page.setInputFiles("#import-file", clippingsFile);
    await page.getByRole("button", { name: "Upload" }).click();
    await page.getByRole("button", { name: /^Save \d+ books$/ }).waitFor();
  };
  const devices = [
    ["desktop", DESKTOP, { home }],
    ["mobile", MOBILE, { home, review, books, kindle }],
  ] as const;
  for (const [device, options, shots] of devices) {
    const page = await newPage(browser, options);
    await restoreLibrary(page, base);
    for (const [name, open] of Object.entries(shots)) {
      await open(page);
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(outDir, `${device}-${name}.png`) });
    }
    await page.context().close();
  }
}

/** The README's top image: the phone's daily review in front of the desktop home screen. */
async function hero(browser: Browser) {
  const image = (name: string) =>
    `data:image/png;base64,${readFileSync(join(outDir, `${name}.png`)).toString("base64")}`;
  const page = await browser.newPage({ viewport: { width: 1400, height: 940 }, deviceScaleFactor: 1.5 });
  await page.setContent(`<style>
    body { margin: 0; }
    img { position: absolute; display: block; border: 1px solid #a3a3a3; box-shadow: 0 12px 40px rgb(0 0 0 / 0.18); }
    .desktop { left: 20px; top: 20px; width: 1200px; border-radius: 10px; }
    .phone { right: 20px; bottom: 20px; width: 380px; border: 8px solid #171717; border-radius: 36px; }
  </style>
  <img class="desktop" src="${image("desktop-home")}"><img class="phone" src="${image("mobile-review")}">`);
  await page.screenshot({ path: join(root, "assets", "hero.png"), omitBackground: true });
  await page.close();
}

/** A phone adds a highlight; the desktop next to it shows it a moment later. */
async function syncGif(browser: Browser, base: string) {
  const setup = await newPage(browser, DESKTOP);
  await restoreLibrary(setup, base);
  // The restore uploads in the background; closing the context earlier loses it.
  await setup.goto(`${base}/home`);
  await setup.getByText("Synced", { exact: true }).waitFor();
  await setup.context().close();

  const height = 720;
  const videoDir = join(tmp, "video");
  const desktopSize = { width: 1280, height };
  const phoneSize = { width: 390, height };
  const desktop = await newPage(browser, { viewport: desktopSize, recordVideo: { dir: videoDir, size: desktopSize } });
  const phone = await newPage(browser, { viewport: phoneSize, isMobile: true, hasTouch: true, recordVideo: { dir: videoDir, size: phoneSize } });
  const started = Date.now();

  await Promise.all([desktop.goto(`${base}/home`), phone.goto(`${base}/add`)]);
  await desktop.getByText("Newest highlights").waitFor();
  await desktop.getByText("Reading is thinking").waitFor();
  await phone.fill("#add-highlight-title", "Walden");
  await phone.fill("#add-highlight-author", "Henry David Thoreau");
  const trimStart = (Date.now() - started) / 1000;

  await phone.waitForTimeout(800);
  await phone.click("#add-highlight-quote");
  await phone.keyboard.type("Rather than love, than money, than fame, give me truth.", { delay: 45 });
  await phone.waitForTimeout(400);
  await phone.getByRole("button", { name: "Add highlight" }).click();
  await desktop.getByText("Rather than love").waitFor({ timeout: 10_000 });
  await desktop.waitForTimeout(2500);
  const duration = (Date.now() - started) / 1000 - trimStart;

  const desktopVideo = desktop.video()!;
  const phoneVideo = phone.video()!;
  await desktop.context().close();
  await phone.context().close();

  const gap = 24;
  await run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-ss", String(trimStart), "-t", String(duration), "-i", await desktopVideo.path(),
    "-ss", String(trimStart), "-t", String(duration), "-i", await phoneVideo.path(),
    "-filter_complex",
    `[0]pad=iw+${gap}:ih:0:0:color=#d4d4d4[a];[a][1]hstack=inputs=2,fps=12,scale=1400:-1:flags=lanczos,split[s0][s1];` +
      "[s0]palettegen=max_colors=64[p];[s1][p]paletteuse=dither=none",
    join(root, "assets", "sync.gif"),
  ]);
}

try {
  writeFileSync(libraryFile, JSON.stringify(buildSampleLibrary()));
  writeFileSync(clippingsFile, sampleClippings());
  const withGif = process.argv.includes("--gif");
  await build(join(tmp, "web"));
  if (withGif) await build(join(tmp, "web-sync"), { VITE_BACKEND: "server" });

  const localBase = "http://localhost:4791";
  await serve(["pnpm", "exec", "vite", "preview", "--outDir", join(tmp, "web"), "--port", "4791", "--strictPort"], localBase);
  const browser = await chromium.launch();
  await screenshots(browser, localBase);
  await hero(browser);

  if (withGif) {
    const syncBase = "http://localhost:4792";
    await serve(["bun", "server/src/index.ts"], `${syncBase}/healthz`, {
      PORT: "4792", AUTH_MODE: "none", DATA_DIR: join(tmp, "data"), WEB_DIR: join(tmp, "web-sync"),
    });
    await syncGif(browser, syncBase);
  }
  await browser.close();
  console.log(`Saved to ${outDir}${withGif ? " and assets/sync.gif" : ""}`);
} finally {
  processes.forEach((proc) => proc.kill());
  rmSync(tmp, { recursive: true, force: true });
}
