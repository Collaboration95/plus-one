import fs from 'node:fs/promises';
import path from 'node:path';
import { CLANG_WAV } from './lib.mjs';

const SAMPLE_RATE = 48000;
const DURATION_SEC = 0.36;
const NUM_CHANNELS = 2;

function createPrng(seed = 0x51a7c1a9) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function createBandpass(fc, q, fsRate) {
  const w0 = (2 * Math.PI * fc) / fsRate;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw0 = Math.cos(w0);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const b1 = 0;
  const b2 = -alpha / a0;
  const a1 = (-2 * cosw0) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

function createHighpass(fc, q, fsRate) {
  const w0 = (2 * Math.PI * fc) / fsRate;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw0 = Math.cos(w0);
  const a0 = 1 + alpha;
  const b0 = ((1 + cosw0) / 2) / a0;
  const b1 = -(1 + cosw0) / a0;
  const b2 = ((1 + cosw0) / 2) / a0;
  const a1 = (-2 * cosw0) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

function triangleWave(phase) {
  const p = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
}

function squareWave(phase) {
  const p = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  return p < 0.5 ? 1 : -1;
}

/**
 * Synthesizes Plus-One's iron-plate metallic clang matching src/sound.ts:
 * - Partial 1: 876 -> 848 Hz triangle, ~260 ms exponential decay
 * - Partial 2: 1328 -> 1292 Hz square through 1400 Hz bandpass (Q=1.8), ~220 ms decay
 * - Click: 28 ms high-passed noise burst (1800 Hz)
 */
export function synthesizeClangSamples() {
  const totalSamples = Math.floor(SAMPLE_RATE * DURATION_SEC);
  const mono = new Float64Array(totalSamples);
  const rand = createPrng();
  const bp2 = createBandpass(1400, 1.8, SAMPLE_RATE);
  const hpNoise = createHighpass(1800, 0.707, SAMPLE_RATE);

  const decayDur = 0.26;
  const clickDur = 0.028;
  let phase1 = 0;
  let phase2 = 0;
  let peak = 0;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / SAMPLE_RATE;

    // Partial 1: detuned triangle 876 -> 848 Hz
    let s1 = 0;
    if (t <= decayDur + 0.04) {
      const ratio1 = Math.min(1, t / decayDur);
      const freq1 = 876 * Math.pow(848 / 876, ratio1);
      phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
      const env1 = 0.65 * Math.pow(0.001, t / decayDur);
      s1 = triangleWave(phase1) * env1;
    }

    // Partial 2: detuned square 1328 -> 1292 Hz, bandpassed around 1400 Hz
    let s2 = 0;
    if (t <= decayDur + 0.04) {
      const ratio2 = Math.min(1, t / decayDur);
      const freq2 = 1328 * Math.pow(1292 / 1328, ratio2);
      phase2 += (2 * Math.PI * freq2) / SAMPLE_RATE;
      const filtered = bp2(squareWave(phase2));
      const env2 = 0.32 * Math.pow(0.001, t / 0.22);
      s2 = filtered * env2;
    } else {
      bp2(0);
    }

    // Short metallic impact noise click (~28 ms)
    let click = 0;
    if (t < clickDur) {
      const linEnv = 1 - t / clickDur;
      const rawNoise = rand() * linEnv * linEnv;
      const hp = hpNoise(rawNoise);
      const expEnv = 0.55 * Math.pow(0.001, t / clickDur);
      click = hp * expEnv;
    } else {
      hpNoise(0);
    }

    // Gentle fade-out in final 15 ms to guarantee zero DC/click at file end
    const tailFade =
      t > DURATION_SEC - 0.015 ? Math.max(0, (DURATION_SEC - t) / 0.015) : 1;

    const sample = (s1 + s2 + click) * tailFade;
    mono[i] = sample;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  // Normalize peak to ~0.72 (-2.8 dBFS) so it cuts cleanly in MP4 playback
  const targetPeak = 0.72;
  const gain = peak > 0 ? targetPeak / peak : 1;
  for (let i = 0; i < totalSamples; i += 1) {
    mono[i] *= gain;
  }
  return mono;
}

export function encodeWav16BitStereo(monoSamples, sampleRate = SAMPLE_RATE) {
  const numFrames = monoSamples.length;
  const blockAlign = NUM_CHANNELS * 2;
  const byteRate = sampleRate * blockAlign;
  const dataBytes = numFrames * blockAlign;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0, 4, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 4, 'ascii');
  buf.write('fmt ', 12, 4, 'ascii');
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(NUM_CHANNELS, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write('data', 36, 4, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i += 1) {
    const clamped = Math.max(-1, Math.min(1, monoSamples[i]));
    const pcm = Math.round(clamped * 32767);
    buf.writeInt16LE(pcm, offset);
    buf.writeInt16LE(pcm, offset + 2);
    offset += 4;
  }
  return buf;
}

export async function generateClangWav(outputPath = CLANG_WAV) {
  const samples = synthesizeClangSamples();
  const wav = encodeWav16BitStereo(samples, SAMPLE_RATE);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, wav);
  return outputPath;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const out = process.argv[2] ? path.resolve(process.argv[2]) : CLANG_WAV;
  generateClangWav(out)
    .then((p) => {
      console.log(`Generated clang WAV: ${p}`);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
