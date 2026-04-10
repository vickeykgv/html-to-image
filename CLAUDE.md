# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project does

Exports each slide from an HTML carousel file as a 1080×1080 PNG using Puppeteer and a local Chrome installation. Intended for generating Instagram carousel images.

## Running the exporter

```bash
node Export.js <filename.html> [output-folder]
```

- `<filename.html>` is resolved relative to the `html_content/` directory
- Output folder defaults to `./slides`

Examples:
```bash
node Export.js carousel.html
node Export.js mythos.html ./output
```

Set `CHROME_PATH` env var to override the default Chrome path (`C:\Program Files\Google\Chrome\Application\chrome.exe`).

## HTML carousel conventions

For `Export.js` to process a carousel correctly, HTML files must follow these conventions:

- Each slide is a `<div>` with **both** `class="slide"` and `id="s1"`, `id="s2"`, etc. (sequential, 1-based)
- Slides should be 1080×1080px
- Navigation controls (`.snav`, `#ctr`, `button`) are hidden automatically during export
- `carousel.html` is a minimal working example showing the required structure

## Key config constants (in Export.js)

| Constant | Default | Purpose |
|---|---|---|
| `SLIDE_SIZE` | `1080` | Output dimensions in px |
| `DEVICE_SCALE` | `2` | Retina 2× scale factor |
| `CHROME_PATH` | system Chrome | Path to Chrome executable |

## Dependencies

- `puppeteer-core` — Puppeteer without bundled Chromium; requires a local Chrome install
- No build step; plain Node.js CommonJS
