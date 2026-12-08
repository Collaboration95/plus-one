import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'art');
const OUT_DIR = path.join(ROOT, 'docs', 'art');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const POSES = [
  { id: 'armoured', label: 'ARMOURED' },
  { id: 'wingman', label: 'WINGMAN' },
  { id: 'win', label: 'UNARMOURED WIN' },
  { id: 'still', label: 'STILL (SAFETY)' },
];

const GOOGLE_FONTS_LINK =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Titan+One&display=swap">';

async function loadPlaywright() {
  try {
    return await import('playwright-core');
  } catch {
    const candidates = [
      ...(process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : []),
      ...(process.env.PATH
        ? process.env.PATH.split(path.delimiter)
            .filter((entry) => entry.endsWith(path.join('node_modules', '.bin')))
            .map((entry) => path.dirname(entry))
        : []),
    ];

    for (const dir of candidates) {
      try {
        const req = createRequire(path.join(dir, '_placeholder.js'));
        return req('playwright-core');
      } catch {
        // try next path
      }
    }
    throw new Error(
      'playwright-core not found. Run with: npx -y -p playwright-core@1.49.1 node scripts/render-art.mjs'
    );
  }
}

async function renderHtmlToPng(browser, html, { width, height, outPath, omitBackground }) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  try {
    try {
      await page.setContent(html, { waitUntil: 'networkidle', timeout: 8000 });
    } catch {
      await page.setContent(html, { waitUntil: 'load', timeout: 5000 });
    }
    await page.evaluate(async () => {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // ignore offline font errors
      }
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
    });
    await page.screenshot({ path: outPath, omitBackground });
  } finally {
    await page.close();
  }
}

function buildSingleHtml(svgMarkup, size) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${GOOGLE_FONTS_LINK}
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${size}px;
    height: ${size}px;
    background: transparent;
    overflow: hidden;
    display: grid;
    place-items: center;
  }
  svg {
    width: ${size}px;
    height: ${size}px;
    display: block;
  }
</style>
</head>
<body>${svgMarkup}</body>
</html>`;
}

function buildSheetHtml(svgsByPose) {
  const cells = POSES.map(({ id, label }) => {
    const isStill = id === 'still';
    const labelColor = isStill ? '#5A5F70' : '#2B2350';
    return `<div class="cell">
      <div class="art">${svgsByPose[id]}</div>
      <div class="caption" style="color:${labelColor}">${label}</div>
    </div>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${GOOGLE_FONTS_LINK}
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 2048px;
    height: 600px;
    background: #FFF8EC;
    overflow: hidden;
  }
  .sheet {
    width: 2048px;
    height: 600px;
    padding: 20px 32px 24px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    align-items: center;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .art {
    width: 472px;
    height: 472px;
    display: grid;
    place-items: center;
  }
  .art svg {
    width: 472px;
    height: 472px;
    display: block;
  }
  .caption {
    font-family: 'Titan One', 'Fredoka', 'Arial Rounded MT Bold', system-ui, sans-serif;
    font-size: 24px;
    letter-spacing: 0.05em;
    line-height: 1.1;
  }
</style>
</head>
<body>
  <main class="sheet">${cells}</main>
</body>
</html>`;
}

function buildDoorSceneHtml(svgMarkup, width, height) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${GOOGLE_FONTS_LINK}
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    background: #FFF8EC;
    overflow: hidden;
    display: grid;
    place-items: center;
  }
  svg {
    width: ${width}px;
    height: ${height}px;
    display: block;
  }
</style>
</head>
<body>${svgMarkup}</body>
</html>`;
}

async function main() {
  const { chromium } = await loadPlaywright();
  await fs.mkdir(OUT_DIR, { recursive: true });

  const svgs = {};
  for (const { id } of POSES) {
    const svgPath = path.join(ART_DIR, `pango-${id}.svg`);
    svgs[id] = await fs.readFile(svgPath, 'utf8');
  }
  const doorSvgPath = path.join(ART_DIR, 'door-scene.svg');
  const doorSvg = await fs.readFile(doorSvgPath, 'utf8');

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    // 1. Render 512x512 transparent PNGs for each pose
    for (const { id } of POSES) {
      const outPath = path.join(OUT_DIR, `pango-${id}.png`);
      await renderHtmlToPng(browser, buildSingleHtml(svgs[id], 512), {
        width: 512,
        height: 512,
        outPath,
        omitBackground: true,
      });
      console.log(`Rendered ${path.relative(ROOT, outPath)} (512x512)`);
    }

    // 2. Render 1024x1024 hero PNG of wingman pose
    const heroPath = path.join(OUT_DIR, 'pango-hero.png');
    await renderHtmlToPng(browser, buildSingleHtml(svgs.wingman, 1024), {
      width: 1024,
      height: 1024,
      outPath: heroPath,
      omitBackground: true,
    });
    console.log(`Rendered ${path.relative(ROOT, heroPath)} (1024x1024)`);

    // 3. Render 2048x600 cream sheet with all four poses side by side
    const sheetPath = path.join(OUT_DIR, 'pango-sheet.png');
    await renderHtmlToPng(browser, buildSheetHtml(svgs), {
      width: 2048,
      height: 600,
      outPath: sheetPath,
      omitBackground: false,
    });
    console.log(`Rendered ${path.relative(ROOT, sheetPath)} (2048x600)`);

    // 4. Render 1020x630 classroom door scene PNG
    const doorPath = path.join(OUT_DIR, 'door-scene.png');
    await renderHtmlToPng(browser, buildDoorSceneHtml(doorSvg, 1020, 630), {
      width: 1020,
      height: 630,
      outPath: doorPath,
      omitBackground: false,
    });
    console.log(`Rendered ${path.relative(ROOT, doorPath)} (1020x630)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
