import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  CLANG_WAV,
  FFMPEG_BIN,
  MEDIA_DIR,
  RAW_DIR,
  VIEWPORT,
  detectFirstCrackedPlateFrame,
  launchBrowser,
  probeMedia,
  roundSec,
  runProc,
  settleFonts,
} from './lib.mjs';
import { generateClangWav } from './make-clang.mjs';

const MAX_BYTES = 50 * 1024 * 1024;
const TITLE_HOLD = 1.0;
const TITLE_FADE = 0.25;
const END_HOLD = 2.0;
const END_FADE = 0.3;
const CALLOUT_DURATION = 1.5;

const GOOGLE_FONTS_LINK =
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Titan+One&display=swap';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTitleCardHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${GOOGLE_FONTS_LINK}" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    background: #FFF8EC;
    color: #2B2350;
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 36px;
    text-align: center;
    padding: 0 120px;
  }
  .badge {
    width: 108px;
    height: 108px;
    border-radius: 28px;
    background: #E0703A;
    border: 4px solid #2B2350;
    box-shadow: 0 7px 0 #2B2350;
    display: grid;
    place-items: center;
    font-family: 'Titan One', 'Fredoka', system-ui, sans-serif;
    font-size: 50px;
    color: #2B2350;
    letter-spacing: -0.02em;
  }
  .headline {
    display: flex;
    align-items: baseline;
    justify-content: center;
    flex-wrap: wrap;
    gap: 20px;
    line-height: 1.15;
  }
  .brand {
    font-family: 'Titan One', 'Fredoka', system-ui, sans-serif;
    font-size: 74px;
    color: #2B2350;
    letter-spacing: 0.01em;
  }
  .dot {
    font-family: 'Fredoka', system-ui, sans-serif;
    font-size: 62px;
    font-weight: 700;
    color: #E0703A;
  }
  .tagline {
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    font-size: 54px;
    font-weight: 600;
    color: #2B2350;
  }
</style>
</head>
<body>
  <div class="wrap">
    <div class="badge">+1</div>
    <div class="headline">
      <span class="brand">Plus-One</span>
      <span class="dot">&middot;</span>
      <span class="tagline">want company for the first step?</span>
    </div>
  </div>
</body>
</html>`;
}

function buildEndCardHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${GOOGLE_FONTS_LINK}" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    background: #FFF8EC;
    color: #2B2350;
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 28px;
    text-align: center;
    padding: 0 120px;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 22px;
  }
  .badge {
    width: 82px;
    height: 82px;
    border-radius: 22px;
    background: #E0703A;
    border: 4px solid #2B2350;
    box-shadow: 0 6px 0 #2B2350;
    display: grid;
    place-items: center;
    font-family: 'Titan One', 'Fredoka', system-ui, sans-serif;
    font-size: 38px;
    color: #2B2350;
  }
  .brand {
    font-family: 'Titan One', 'Fredoka', system-ui, sans-serif;
    font-size: 72px;
    color: #2B2350;
  }
  .sub {
    font-size: 34px;
    font-weight: 500;
    color: #51487A;
  }
  .url-pill {
    margin-top: 10px;
    padding: 20px 44px;
    border-radius: 999px;
    background: #FFFFFF;
    border: 4px solid #2B2350;
    box-shadow: 0 7px 0 #2B2350;
    font-size: 40px;
    font-weight: 600;
    color: #2B2350;
    letter-spacing: 0.01em;
  }
</style>
</head>
<body>
  <div class="wrap">
    <div class="brand-row">
      <div class="badge">+1</div>
      <div class="brand">Plus-One</div>
    </div>
    <p class="sub">Want company for the first step?</p>
    <div class="url-pill">plus-one.54-251-104-130.sslip.io</div>
  </div>
</body>
</html>`;
}

function buildDemoLabelHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${GOOGLE_FONTS_LINK}" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    background: transparent;
    overflow: hidden;
  }
  .label {
    position: fixed;
    top: 14px;
    left: 24px;
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    font-size: 26px;
    font-weight: 600;
    color: #2B2350;
    letter-spacing: 0.01em;
    line-height: 1.2;
  }
</style>
</head>
<body>
  <span class="label">Dramatised demo</span>
</body>
</html>`;
}

function buildCalloutHtml(entry) {
  const isBelowRoute = entry.route === 'below';
  const fontSize = typeof entry.fontSize === 'number' ? entry.fontSize : 26;
  const pad = isBelowRoute ? 3 : 6;
  const rx = Math.max(4, Math.round(entry.x - pad));
  const ry = Math.max(4, Math.round(entry.y - pad));
  const rw = Math.round(entry.w + pad * 2);
  const rh = Math.round(entry.h + pad * 2);
  const cx = Math.round(entry.x + entry.w / 2);
  const cy = Math.round(entry.y + entry.h / 2);

  let pillX;
  let pillY;
  let pillStyle;
  let connectorSvg;

  if (isBelowRoute) {
    // Ring target (e.g. rating "3") and route connector cleanly down the inter-column gutter
    // and horizontally below the entire rating grid so no ratings (1-10) are covered.
    const gutterX =
      typeof entry.gutterX === 'number' ? Math.round(entry.gutterX) : Math.round(rx + rw + 1);
    const belowY =
      typeof entry.belowY === 'number'
        ? Math.min(VIEWPORT.height - 96, Math.round(entry.belowY))
        : Math.min(VIEWPORT.height - 96, Math.round(ry + rh + 72));
    pillX = Math.max(rx + rw + 190, 1210);
    pillY = belowY;
    pillStyle = `left: ${pillX}px; top: ${pillY}px; transform: translateY(-50%);`;

    const tipX = gutterX;
    const tipY = ry + rh + 2;
    const cornerR = 12;
    const pathD = [
      `M ${pillX - 6} ${belowY}`,
      `L ${gutterX + cornerR} ${belowY}`,
      `Q ${gutterX} ${belowY} ${gutterX} ${belowY - cornerR}`,
      `L ${tipX} ${tipY + 2}`,
    ].join(' ');

    connectorSvg = `
      <path d="${pathD}" fill="none" stroke="#E0703A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${pathD}" fill="none" stroke="#2B2350" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="${tipX - 8},${tipY + 12} ${tipX},${tipY} ${tipX + 8},${tipY + 12}" fill="none" stroke="#2B2350" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
    `;
  } else {
    // Place pill outside the centred 390px phone frame (x: 765..1155) so it never covers phone UI.
    // If the element sits on the left half of the phone (e.g., "I can come" beside "I can't today"),
    // place the callout to the LEFT so the connector never crosses a neighbouring button.
    const isLeftHalfElement = cx < VIEWPORT.width / 2 - 30;
    const placeRight = !isLeftHalfElement && rx + rw + 420 < VIEWPORT.width - 40;
    pillY = Math.max(88, Math.min(VIEWPORT.height - 88, cy));
    pillX = placeRight ? Math.max(rx + rw + 56, 1210) : Math.min(rx - 56, 710);

    const lineX1 = placeRight ? rx + rw + 6 : rx - 6;
    const lineX2 = placeRight ? pillX - 6 : pillX + 6;
    const arrowDir = placeRight ? 1 : -1;
    const tipX = placeRight ? rx + rw + 4 : rx - 4;
    const headX = tipX + arrowDir * 14;

    pillStyle = placeRight
      ? `left: ${pillX}px; top: ${pillY}px; transform: translateY(-50%);`
      : `left: ${pillX}px; top: ${pillY}px; transform: translate(-100%, -50%);`;

    connectorSvg = `
      <line x1="${lineX1}" y1="${cy}" x2="${lineX2}" y2="${pillY}" stroke="#E0703A" stroke-width="8" stroke-linecap="round" />
      <line x1="${lineX1}" y1="${cy}" x2="${lineX2}" y2="${pillY}" stroke="#2B2350" stroke-width="4" stroke-linecap="round" />
      <polyline points="${headX},${cy - 9} ${tipX},${cy} ${headX},${cy + 9}" fill="none" stroke="#2B2350" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    `;
  }

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${GOOGLE_FONTS_LINK}" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    background: transparent;
    overflow: hidden;
    position: relative;
  }
  .ring {
    position: absolute;
    left: ${rx}px;
    top: ${ry}px;
    width: ${rw}px;
    height: ${rh}px;
    border: 4px solid #2B2350;
    border-radius: ${isBelowRoute ? 14 : 18}px;
    box-shadow: 0 0 0 3px #E0703A, 0 6px 16px rgba(43, 35, 80, 0.22);
    background: transparent;
  }
  .connector {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    pointer-events: none;
  }
  .pill {
    position: absolute;
    ${pillStyle}
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 13px 26px;
    border-radius: 999px;
    background: #E0703A;
    border: 4px solid #2B2350;
    box-shadow: 0 5px 0 #2B2350;
    color: #2B2350;
    font-family: 'Fredoka', system-ui, -apple-system, sans-serif;
    font-size: ${fontSize}px;
    font-weight: 600;
    line-height: 1.15;
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="ring"></div>
  <svg class="connector" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
    ${connectorSvg}
  </svg>
  <div class="pill">${escapeHtml(entry.label)}</div>
</body>
</html>`;
}

async function renderHtmlPng(page, html, outPath, { transparent = false } = {}) {
  await page.setContent(html, { waitUntil: 'load' });
  await settleFonts(page, 2500);
  await page.screenshot({
    path: outPath,
    omitBackground: transparent,
    type: 'png',
  });
}

async function ensureValidOutput(mp4Path, label) {
  const probe = await probeMedia(mp4Path);
  const mb = (probe.sizeBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `[${label}] ${mp4Path} -> ${probe.width}x${probe.height}, ${probe.duration.toFixed(2)}s, ${mb} MB, audio=${probe.hasAudio}`,
  );
  if (probe.width !== VIEWPORT.width || probe.height !== VIEWPORT.height) {
    throw new Error(
      `[${label}] Expected ${VIEWPORT.width}x${VIEWPORT.height}, got ${probe.width}x${probe.height}`,
    );
  }
  if (probe.sizeBytes > MAX_BYTES) {
    throw new Error(`[${label}] Output ${mb} MB exceeds 50 MB limit`);
  }
  return probe;
}

async function composeDemo(page, tmpDir) {
  const stageWebm = path.join(RAW_DIR, 'stage.webm');
  const stageJson = path.join(RAW_DIR, 'stage.json');
  const outMp4 = path.join(MEDIA_DIR, 'plus-one-demo.mp4');
  const outPoster = path.join(MEDIA_DIR, 'plus-one-demo-poster.png');

  if (!existsSync(stageWebm) || !existsSync(stageJson)) {
    throw new Error(`Missing ${stageWebm} or ${stageJson}. Run record-stage.mjs first.`);
  }

  const meta = JSON.parse(await fs.readFile(stageJson, 'utf8'));
  const srcProbe = await probeMedia(stageWebm);
  const trimStart = Math.max(0, Number(meta.trimStart || 0));
  const mainDur = Math.max(1, srcProbe.duration - trimStart);

  const titlePng = path.join(tmpDir, 'demo-title.png');
  const endPng = path.join(tmpDir, 'demo-end.png');
  const demoLabelPng = path.join(tmpDir, 'demo-label.png');
  await renderHtmlPng(page, buildTitleCardHtml(), titlePng);
  await renderHtmlPng(page, buildEndCardHtml(), endPng);
  await renderHtmlPng(page, buildDemoLabelHtml(), demoLabelPng, { transparent: true });

  const titleDur = roundSec(TITLE_HOLD + TITLE_FADE);
  const endDur = roundSec(END_HOLD + END_FADE);
  const endOffset = roundSec(TITLE_HOLD + mainDur - END_FADE);
  const totalDur = roundSec(TITLE_HOLD + mainDur + END_HOLD);

  const approxClangAtMain = Math.max(0, Number(meta.clangAt || 0) - trimStart);
  const visualClang = await detectFirstCrackedPlateFrame({
    webmPath: stageWebm,
    trimStart,
    approxClangMainSec: approxClangAtMain,
    clangSvgBox: meta.clangSvgBox,
    fps: 30,
  });
  const clangAtMain = visualClang ? visualClang.mainSec : approxClangAtMain;
  const clangOutputSec = roundSec(TITLE_HOLD + clangAtMain);
  const clangDelayMs = Math.max(0, Math.round(clangOutputSec * 1000));

  if (visualClang) {
    console.log(
      `[demo] Visual clang lock: frame=${visualClang.frame} (${visualClang.mainSec}s main -> ${clangOutputSec}s out; DOM est=${roundSec(approxClangAtMain)}s, roiDiff=${visualClang.prevRoiDiff}->${visualClang.atRoiDiff}, chipDiff=${visualClang.prevChipDiff}->${visualClang.atChipDiff})`,
    );
  } else {
    console.warn(`[demo] Visual clang lock unavailable; using DOM estimate ${clangOutputSec}s`);
  }

  // Inputs:
  // 0: titlePng
  // 1: stageWebm
  // 2: endPng
  // 3: CLANG_WAV
  // 4: demoLabelPng (26 px "Dramatised demo" overlaid after fades over entire timeline)
  const filterComplex = [
    `[0:v]fps=30,format=yuv420p,setsar=1[vtitle]`,
    `[1:v]trim=start=${roundSec(trimStart)},setpts=PTS-STARTPTS,fps=30,format=yuv420p,setsar=1[vmain]`,
    `[2:v]fps=30,format=yuv420p,setsar=1[vend]`,
    `[vtitle][vmain]xfade=transition=fade:duration=${TITLE_FADE}:offset=${TITLE_HOLD}[v01]`,
    `[v01][vend]xfade=transition=fade:duration=${END_FADE}:offset=${endOffset},format=rgba[vmerged]`,
    `[vmerged][4:v]overlay=0:0:eof_action=repeat,format=yuv420p[vout]`,
    `anullsrc=r=48000:cl=stereo:d=${totalDur}[asilence]`,
    `[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${clangDelayMs}|${clangDelayMs}[aclang]`,
    `[asilence][aclang]amix=inputs=2:duration=first:normalize=0[aout]`,
  ].join(';');

  console.log(
    `Composing demo (trimStart=${trimStart}s, mainDur=${roundSec(mainDur)}s, clangAtOut=${clangOutputSec}s) ...`,
  );

  await runProc(FFMPEG_BIN, [
    '-y',
    '-loop',
    '1',
    '-t',
    String(titleDur),
    '-i',
    titlePng,
    '-i',
    stageWebm,
    '-loop',
    '1',
    '-t',
    String(endDur),
    '-i',
    endPng,
    '-i',
    CLANG_WAV,
    '-i',
    demoLabelPng,
    '-filter_complex',
    filterComplex,
    '-map',
    '[vout]',
    '-map',
    '[aout]',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-t',
    String(totalDur),
    outMp4,
  ]);

  // Export poster PNG from the ending of the Stage footage (Beat 6 "8 -> 3", before end card)
  const posterTs = roundSec(Math.max(TITLE_HOLD + 0.5, endOffset - 0.5));
  await runProc(FFMPEG_BIN, [
    '-y',
    '-ss',
    String(posterTs),
    '-i',
    outMp4,
    '-frames:v',
    '1',
    '-update',
    '1',
    outPoster,
  ]);

  const probe = await ensureValidOutput(outMp4, 'demo');
  console.log(`[demo] Poster saved -> ${outPoster} (at ${posterTs}s)`);
  return probe;
}

async function composeWalkthrough(page, tmpDir) {
  const walkWebm = path.join(RAW_DIR, 'walkthrough.webm');
  const walkJson = path.join(RAW_DIR, 'walkthrough.json');
  const walkMetaPath = path.join(RAW_DIR, 'walkthrough-meta.json');
  const outMp4 = path.join(MEDIA_DIR, 'plus-one-walkthrough.mp4');
  const outPoster = path.join(MEDIA_DIR, 'plus-one-walkthrough-poster.png');

  if (!existsSync(walkWebm) || !existsSync(walkJson)) {
    throw new Error(`Missing ${walkWebm} or ${walkJson}. Run record-walkthrough.mjs first.`);
  }

  const callouts = JSON.parse(await fs.readFile(walkJson, 'utf8'));
  const meta = existsSync(walkMetaPath)
    ? JSON.parse(await fs.readFile(walkMetaPath, 'utf8'))
    : {};

  const srcProbe = await probeMedia(walkWebm);
  const trimStart = Math.max(0, Number(meta.trimStart || 0));
  const mainDur = Math.max(1, srcProbe.duration - trimStart);

  const titlePng = path.join(tmpDir, 'walk-title.png');
  const endPng = path.join(tmpDir, 'walk-end.png');
  const demoLabelPng = path.join(tmpDir, 'walk-demo-label.png');

  await renderHtmlPng(page, buildTitleCardHtml(), titlePng);
  await renderHtmlPng(page, buildEndCardHtml(), endPng);
  await renderHtmlPng(page, buildDemoLabelHtml(), demoLabelPng, { transparent: true });

  const calloutPngs = [];
  for (let i = 0; i < callouts.length; i += 1) {
    const c = callouts[i];
    const pngPath = path.join(tmpDir, `callout-${String(i).padStart(2, '0')}.png`);
    await renderHtmlPng(page, buildCalloutHtml(c), pngPath, { transparent: true });
    const startMain = Math.max(0, Number(c.t) - trimStart);
    const dur = Number(c.duration || CALLOUT_DURATION);
    const endMain = Math.min(mainDur, startMain + dur);
    calloutPngs.push({ pngPath, start: roundSec(startMain), end: roundSec(endMain) });
  }

  const titleDur = roundSec(TITLE_HOLD + TITLE_FADE);
  const endDur = roundSec(END_HOLD + END_FADE);
  const endOffset = roundSec(TITLE_HOLD + mainDur - END_FADE);
  const totalDur = roundSec(TITLE_HOLD + mainDur + END_HOLD);

  // Inputs:
  // 0: titlePng
  // 1: walkWebm
  // 2: endPng
  // 3: demoLabelPng
  // 4: CLANG_WAV
  // 5..5+N-1: callout PNGs
  const inputArgs = [
    '-loop',
    '1',
    '-t',
    String(titleDur),
    '-i',
    titlePng,
    '-i',
    walkWebm,
    '-loop',
    '1',
    '-t',
    String(endDur),
    '-i',
    endPng,
    '-i',
    demoLabelPng,
    '-i',
    CLANG_WAV,
  ];

  for (const item of calloutPngs) {
    inputArgs.push('-i', item.pngPath);
  }

  const filters = [
    `[0:v]fps=30,format=yuv420p,setsar=1[vtitle]`,
    `[1:v]trim=start=${roundSec(trimStart)},setpts=PTS-STARTPTS,fps=30,format=rgba,setsar=1[vbase]`,
  ];

  let prevLabel = 'vbase';
  for (let i = 0; i < calloutPngs.length; i += 1) {
    const inputIdx = 5 + i;
    const nextLabel = i === calloutPngs.length - 1 ? 'vmain_rgba' : `vc${i}`;
    const { start, end } = calloutPngs[i];
    filters.push(
      `[${prevLabel}][${inputIdx}:v]overlay=0:0:eof_action=repeat:enable='between(t,${start},${end})'[${nextLabel}]`,
    );
    prevLabel = nextLabel;
  }

  const mainFinalLabel = calloutPngs.length > 0 ? 'vmain_rgba' : 'vbase';
  filters.push(`[${mainFinalLabel}]format=yuv420p[vmain]`);
  filters.push(`[2:v]fps=30,format=yuv420p,setsar=1[vend]`);
  filters.push(`[vtitle][vmain]xfade=transition=fade:duration=${TITLE_FADE}:offset=${TITLE_HOLD}[v01]`);
  filters.push(`[v01][vend]xfade=transition=fade:duration=${END_FADE}:offset=${endOffset},format=rgba[vmerged]`);
  // Overlay the single 26 px "Dramatised demo" label AFTER fades across the entire composed timeline
  filters.push(`[vmerged][3:v]overlay=0:0:eof_action=repeat,format=yuv420p[vout]`);

  // Audio track: silent bed + clang WAV aligned to the exact first cracked-plate frame
  filters.push(`anullsrc=r=48000:cl=stereo:d=${totalDur}[asilence]`);
  if (typeof meta.clangAt === 'number') {
    const approxClangAtMain = Math.max(0, meta.clangAt - trimStart);
    const visualClang = await detectFirstCrackedPlateFrame({
      webmPath: walkWebm,
      trimStart,
      approxClangMainSec: approxClangAtMain,
      clangSvgBox: meta.clangSvgBox,
      fps: 30,
    });
    const clangAtMain = visualClang ? visualClang.mainSec : approxClangAtMain;
    const clangOutSec = roundSec(TITLE_HOLD + clangAtMain);
    const clangDelayMs = Math.max(0, Math.round(clangOutSec * 1000));
    if (visualClang) {
      console.log(
        `[walkthrough] Visual clang lock: frame=${visualClang.frame} (${visualClang.mainSec}s main -> ${clangOutSec}s out; DOM est=${roundSec(approxClangAtMain)}s, roiDiff=${visualClang.prevRoiDiff}->${visualClang.atRoiDiff}, chipDiff=${visualClang.prevChipDiff}->${visualClang.atChipDiff})`,
      );
    } else {
      console.warn(`[walkthrough] Visual clang lock unavailable; using DOM estimate ${clangOutSec}s`);
    }
    filters.push(
      `[4:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${clangDelayMs}|${clangDelayMs}[aclang]`,
    );
    filters.push(`[asilence][aclang]amix=inputs=2:duration=first:normalize=0[aout]`);
  } else {
    filters.push(`[asilence]anull[aout]`);
  }

  console.log(
    `Composing walkthrough (trimStart=${trimStart}s, mainDur=${roundSec(mainDur)}s, ${calloutPngs.length} callouts) ...`,
  );

  await runProc(FFMPEG_BIN, [
    '-y',
    ...inputArgs,
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[vout]',
    '-map',
    '[aout]',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-t',
    String(totalDur),
    outMp4,
  ]);

  // Poster PNG: climax "8 -> 3" frame if recorded, else near ending of walkthrough footage
  const posterAtMain =
    typeof meta.posterAt === 'number'
      ? Math.max(0.5, meta.posterAt - trimStart)
      : Math.max(0.5, mainDur - 1.0);
  const posterTs = roundSec(Math.min(endOffset - 0.5, TITLE_HOLD + posterAtMain));

  await runProc(FFMPEG_BIN, [
    '-y',
    '-ss',
    String(posterTs),
    '-i',
    outMp4,
    '-frames:v',
    '1',
    '-update',
    '1',
    outPoster,
  ]);

  const probe = await ensureValidOutput(outMp4, 'walkthrough');
  console.log(`[walkthrough] Poster saved -> ${outPoster} (at ${posterTs}s)`);
  return probe;
}

async function main() {
  const arg = (process.argv[2] || 'all').toLowerCase();
  if (!['all', 'demo', 'walkthrough'].includes(arg)) {
    console.error('Usage: node media/tools/compose.mjs [all|demo|walkthrough]');
    process.exit(1);
  }

  if (!existsSync(CLANG_WAV)) {
    await generateClangWav(CLANG_WAV);
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'plus-one-compose-'));
  let browser;

  try {
    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    if (arg === 'all' || arg === 'demo') {
      await composeDemo(page, tmpDir);
    }
    if (arg === 'all' || arg === 'walkthrough') {
      await composeWalkthrough(page, tmpDir);
    }

    await context.close();
  } finally {
    if (browser) await browser.close();
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
