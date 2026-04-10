#!/usr/bin/env node

/**
 * carousel-export.js
 * Exports each slide from an Instagram carousel HTML file as a 1080x1080 PNG.
 *
 * Usage:
 *   node export.js <carousel.html> [output-folder]
 *
 * Examples:
 *   node export.js carousel.html
 *   node export.js carousel.html ./slides
 */

const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

// ─── Config ────────────────────────────────────────────────────────────────
const SLIDE_SIZE = 1080;          // Instagram square: 1080×1080
const DEVICE_SCALE = 2;           // Retina quality (outputs at 2×, still labeled 1080px)
const CHROME_PATH =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// ─── Args ───────────────────────────────────────────────────────────────────
const [,, inputFile] = process.argv;

if (!inputFile) {
  console.error('Usage: node export.js <carousel.html>');
  process.exit(1);
}

const htmlPath = path.resolve(__dirname, 'html_content', inputFile);
if (!fs.existsSync(htmlPath)) {
  console.error(`File not found: ${htmlPath}`);
  process.exit(1);
}

// ─── Output folder: named after HTML file, auto-incremented if exists ────────
const baseName = path.basename(inputFile, path.extname(inputFile));
const slidesRoot = path.join(__dirname, 'slides');
let outputDir = path.join(slidesRoot, baseName);
if (fs.existsSync(outputDir)) {
  let counter = 1;
  while (fs.existsSync(`${outputDir}_${counter}`)) counter++;
  outputDir = `${outputDir}_${counter}`;
}
fs.mkdirSync(outputDir, { recursive: true });

// ─── Main ───────────────────────────────────────────────────────────────────
(async () => {
  console.log(`\n📂  Input  : ${htmlPath}`);
  console.log(`📁  Output : ${path.resolve(outputDir)}`);
  console.log(`📐  Size   : ${SLIDE_SIZE}×${SLIDE_SIZE}px\n`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    headless: true,
  });

  const page = await browser.newPage();

  // Set viewport wide enough so the carousel renders at full width
  await page.setViewport({
    width: SLIDE_SIZE,
    height: SLIDE_SIZE,
    deviceScaleFactor: DEVICE_SCALE,
  });

  await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0' });

  // Count slides
  const slideCount = await page.$$eval('.slide', els => els.length);
  if (slideCount === 0) {
    console.error('❌  No .slide elements found. Make sure your HTML uses class="slide".');
    await browser.close();
    process.exit(1);
  }

  console.log(`🎞️  Found ${slideCount} slide${slideCount !== 1 ? 's' : ''}\n`);

  // Inject helpers — make nav/controls invisible during export, force white bg
  await page.addStyleTag({ content: `
    .snav, #ctr, button { display: none !important; }
    body { background: white !important; margin: 0 !important; padding: 0 !important; }
    .cw { padding: 0 !important; margin: 0 !important; max-width: none !important; }
  `});

  const exportedFiles = [];

  for (let i = 1; i <= slideCount; i++) {
    // Show only this slide
    await page.evaluate((n, total) => {
      for (let j = 1; j <= total; j++) {
        const el = document.getElementById('s' + j);
        if (el) el.style.display = j === n ? 'flex' : 'none';
      }
    }, i, slideCount);

    // Get the bounding box of the visible slide
    const slideEl = await page.$('#s' + i);
    if (!slideEl) {
      console.warn(`  ⚠️  Slide s${i} not found, skipping`);
      continue;
    }

    // Force the slide to exactly SLIDE_SIZE × SLIDE_SIZE before screenshotting
    await page.evaluate((n, size) => {
      const el = document.getElementById('s' + n);
      if (el) {
        el.style.width  = size + 'px';
        el.style.height = size + 'px';
        el.style.aspectRatio = '1/1';
        el.style.borderRadius = '0';   // clean edges for export
      }
    }, i, SLIDE_SIZE);

    const filename = `slide-${String(i).padStart(2, '0')}.png`;
    const filepath = path.join(outputDir, filename);

    await slideEl.screenshot({
      path: filepath,
      type: 'png',
    });

    exportedFiles.push(filepath);
    console.log(`  ✅  slide-${String(i).padStart(2, '0')}.png`);
  }

  await browser.close();

  console.log(`\n🎉  Done! ${exportedFiles.length} images saved to: ${path.resolve(outputDir)}\n`);
})();