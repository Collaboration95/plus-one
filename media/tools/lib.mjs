import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
export const TOOLS_DIR = path.dirname(__filename);
export const MEDIA_DIR = path.resolve(TOOLS_DIR, '..');
export const ROOT_DIR = path.resolve(MEDIA_DIR, '..');
export const RAW_DIR = path.join(MEDIA_DIR, 'raw');
export const CLANG_WAV = path.join(TOOLS_DIR, 'clang.wav');

export const CHROME_PATH =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const FFMPEG_BIN =
  process.env.FFMPEG_BIN ||
  (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');

export const FFPROBE_BIN =
  process.env.FFPROBE_BIN ||
  (existsSync('/opt/homebrew/bin/ffprobe') ? '/opt/homebrew/bin/ffprobe' : 'ffprobe');

export const DEFAULT_PORT = Number(process.env.PORT || 5199);
export const BASE_URL = (process.env.BASE_URL || `http://localhost:${DEFAULT_PORT}`).replace(
  /\/+$/,
  '',
);

export const VIEWPORT = { width: 1920, height: 1080 };

export async function isServerUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

export async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerUp(url)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

export async function ensureServer() {
  if (await isServerUp(BASE_URL)) {
    return { child: null, started: false };
  }

  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    throw new Error(
      `No server running at ${BASE_URL} and dist/index.html not found. Run "npm run build" first.`,
    );
  }

  const parsed = new URL(BASE_URL);
  const port = parsed.port || String(DEFAULT_PORT);

  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'server', 'index.mjs')], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(port) },
  });

  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });

  await waitForServer(`${BASE_URL}/healthz`);
  return { child, started: true };
}

export async function launchBrowser() {
  if (existsSync(CHROME_PATH)) {
    return chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    });
  }
  return chromium.launch({ headless: true });
}

export async function settleFonts(page, timeoutMs = 2500) {
  for (const frame of page.frames()) {
    try {
      await frame.evaluate(async (limit) => {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => setTimeout(r, limit)),
          ]);
        }
      }, timeoutMs);
    } catch {
      // Frame may be navigating or detached
    }
  }
}

export function runProc(bin, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      ...opts,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        const err = new Error(
          `${path.basename(bin)} exited with code ${code}\nArgs: ${args.join(' ')}\n${stderr.slice(-2000)}`,
        );
        err.code = code;
        err.stdout = stdout;
        err.stderr = stderr;
        reject(err);
      }
    });
  });
}

export async function probeMedia(filePath) {
  const { stdout } = await runProc(FFPROBE_BIN, [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);
  const info = JSON.parse(stdout);
  const vStream = (info.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (info.streams || []).find((s) => s.codec_type === 'audio');
  const stat = await fs.stat(filePath);
  const duration = Number(info.format?.duration || vStream?.duration || 0);
  return {
    duration,
    width: vStream?.width || 0,
    height: vStream?.height || 0,
    fps: vStream?.avg_frame_rate || vStream?.r_frame_rate || '',
    hasAudio: Boolean(aStream),
    sizeBytes: stat.size,
  };
}

export async function moveFile(src, dest) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  try {
    await fs.rename(src, dest);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      await fs.copyFile(src, dest);
      await fs.unlink(src);
    } else {
      throw err;
    }
  }
}

export function runProcBuffer(bin, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      ...opts,
    });
    const chunks = [];
    let stderr = '';
    child.stdout.on('data', (d) => {
      chunks.push(d);
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout: Buffer.concat(chunks), stderr });
      } else {
        const err = new Error(
          `${path.basename(bin)} exited with code ${code}\nArgs: ${args.join(' ')}\n${stderr.slice(-2000)}`,
        );
        err.code = code;
        err.stderr = stderr;
        reject(err);
      }
    });
  });
}

/**
 * Visually locks onto the exact first 30 fps frame in the post-trim video stream
 * where Pango's CAN TAHAN plate lands and cracks on the floor.
 *
 * Uses the exact same `trim=start=...,setpts=PTS-STARTPTS,fps=30` chain as compose.mjs
 * so the returned frame index maps 1:1 to `TITLE_HOLD + frame / fps` in the final MP4.
 */
export async function detectFirstCrackedPlateFrame({
  webmPath,
  trimStart,
  approxClangMainSec,
  clangSvgBox,
  fps = 30,
  windowRadiusSec = 2.0,
}) {
  if (
    !clangSvgBox ||
    typeof clangSvgBox.x !== 'number' ||
    typeof clangSvgBox.y !== 'number' ||
    !(clangSvgBox.w > 0) ||
    !(clangSvgBox.h > 0)
  ) {
    return null;
  }

  // Pango WinPose SVG viewBox is "0 66 280 202":
  // - Chip polygon (only rendered when isLanded === true): x 56..67, y 240..249
  // - Landed plate + crack: x 83..203, y 215..262
  // - Impact rays are above y <= 220; Milo cups are above y <= 196.
  // Crop strictly below y=222 so the plate+chip ROI is completely static after landing.
  const { x, y, w, h } = clangSvgBox;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const cropX = clamp(Math.floor(x + (50 / 280) * w), 0, VIEWPORT.width - 16);
  const cropY = clamp(Math.floor(y + ((222 - 66) / 202) * h), 0, VIEWPORT.height - 12);
  const cropRight = clamp(Math.ceil(x + (208 / 280) * w), cropX + 16, VIEWPORT.width);
  const cropBottom = clamp(Math.ceil(y + ((265 - 66) / 202) * h), cropY + 12, VIEWPORT.height);
  const cropW = cropRight - cropX;
  const cropH = cropBottom - cropY;

  // Sub-box inside the crop covering the chip polygon (x 53..70, y 237..252)
  const chipX0 = clamp(Math.floor(x + (53 / 280) * w) - cropX, 0, cropW - 4);
  const chipY0 = clamp(Math.floor(y + ((237 - 66) / 202) * h) - cropY, 0, cropH - 4);
  const chipX1 = clamp(Math.ceil(x + (70 / 280) * w) - cropX, chipX0 + 4, cropW);
  const chipY1 = clamp(Math.ceil(y + ((252 - 66) / 202) * h) - cropY, chipY0 + 4, cropH);

  const approxFrame = Math.max(0, Math.round(approxClangMainSec * fps));
  const radiusFrames = Math.round(windowRadiusSec * fps);
  const winStartFrame = Math.max(0, approxFrame - radiusFrames);
  const winEndFrame = approxFrame + radiusFrames;

  const vf = [
    `trim=start=${roundSec(trimStart)}`,
    'setpts=PTS-STARTPTS',
    `fps=${fps}`,
    `trim=start_frame=${winStartFrame}:end_frame=${winEndFrame}`,
    'format=rgb24',
    `crop=${cropW}:${cropH}:${cropX}:${cropY}`,
  ].join(',');

  const { stdout } = await runProcBuffer(FFMPEG_BIN, [
    '-v',
    'error',
    '-i',
    webmPath,
    '-vf',
    vf,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    'pipe:1',
  ]);

  const frameBytes = cropW * cropH * 3;
  const numFrames = Math.floor(stdout.length / frameBytes);
  if (numFrames < 10) {
    return null;
  }

  const meanAbsDiffRect = (idxA, idxB, x0, y0, x1, y1) => {
    const baseA = idxA * frameBytes;
    const baseB = idxB * frameBytes;
    let sum = 0;
    let count = 0;
    for (let py = y0; py < y1; py += 1) {
      let offA = baseA + (py * cropW + x0) * 3;
      let offB = baseB + (py * cropW + x0) * 3;
      for (let px = x0; px < x1; px += 1) {
        sum +=
          Math.abs(stdout[offA] - stdout[offB]) +
          Math.abs(stdout[offA + 1] - stdout[offB + 1]) +
          Math.abs(stdout[offA + 2] - stdout[offB + 2]);
        offA += 3;
        offB += 3;
        count += 3;
      }
    }
    return count > 0 ? sum / count : 0;
  };

  const darkFractionRect = (idx, x0, y0, x1, y1) => {
    const base = idx * frameBytes;
    let dark = 0;
    let total = 0;
    for (let py = y0; py < y1; py += 1) {
      let off = base + (py * cropW + x0) * 3;
      for (let px = x0; px < x1; px += 1) {
        const luma = 0.299 * stdout[off] + 0.587 * stdout[off + 1] + 0.114 * stdout[off + 2];
        if (luma < 150) dark += 1;
        total += 1;
        off += 3;
      }
    }
    return total > 0 ? dark / total : 0;
  };

  // Locate a steady post-impact reference frame (landed cracked plate + chip motionless for >= 4 frames)
  const expectedLocal = clamp(approxFrame - winStartFrame, 0, numFrames - 1);
  const targetRefLocal = clamp(expectedLocal + Math.round(0.35 * fps), 4, numFrames - 5);

  let refLocal = null;
  for (let delta = 0; delta < numFrames; delta += 1) {
    const candidates = delta === 0 ? [targetRefLocal] : [targetRefLocal + delta, targetRefLocal - delta];
    for (const c of candidates) {
      if (c < 4 || c > numFrames - 5) continue;
      const d1 = meanAbsDiffRect(c, c + 1, 0, 0, cropW, cropH);
      const d2 = meanAbsDiffRect(c, c + 2, 0, 0, cropW, cropH);
      const d3 = meanAbsDiffRect(c, c + 3, 0, 0, cropW, cropH);
      const plateDark = darkFractionRect(c, 0, 0, cropW, cropH);
      const chipDark = darkFractionRect(c, chipX0, chipY0, chipX1, chipY1);
      if (d1 < 1.5 && d2 < 1.5 && d3 < 1.5 && plateDark > 0.22 && chipDark > 0.08) {
        refLocal = c;
        break;
      }
    }
    if (refLocal !== null) break;
  }

  if (refLocal === null) {
    return null;
  }

  // Scan backwards from the steady cracked-plate reference frame to find the exact FIRST frame
  // that matches the landed cracked plate + chip state.
  const ROI_MATCH_THRESH = 3.5;
  const CHIP_MATCH_THRESH = 5.0;

  let firstLocal = refLocal;
  while (firstLocal > 0) {
    const prev = firstLocal - 1;
    const roiDiff = meanAbsDiffRect(prev, refLocal, 0, 0, cropW, cropH);
    const chipDiff = meanAbsDiffRect(prev, refLocal, chipX0, chipY0, chipX1, chipY1);
    if (roiDiff < ROI_MATCH_THRESH && chipDiff < CHIP_MATCH_THRESH) {
      firstLocal = prev;
    } else {
      break;
    }
  }

  const globalFrame = winStartFrame + firstLocal;
  const prevRoiDiff =
    firstLocal > 0 ? meanAbsDiffRect(firstLocal - 1, refLocal, 0, 0, cropW, cropH) : null;
  const prevChipDiff =
    firstLocal > 0 ? meanAbsDiffRect(firstLocal - 1, refLocal, chipX0, chipY0, chipX1, chipY1) : null;
  const atRoiDiff = meanAbsDiffRect(firstLocal, refLocal, 0, 0, cropW, cropH);
  const atChipDiff = meanAbsDiffRect(firstLocal, refLocal, chipX0, chipY0, chipX1, chipY1);

  return {
    frame: globalFrame,
    mainSec: roundSec(globalFrame / fps),
    refFrame: winStartFrame + refLocal,
    atRoiDiff: roundSec(atRoiDiff),
    atChipDiff: roundSec(atChipDiff),
    prevRoiDiff: prevRoiDiff !== null ? roundSec(prevRoiDiff) : null,
    prevChipDiff: prevChipDiff !== null ? roundSec(prevChipDiff) : null,
    crop: { x: cropX, y: cropY, w: cropW, h: cropH },
  };
}

export function roundSec(val) {
  return Math.round(val * 1000) / 1000;
}
