import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  FFMPEG_BIN,
  FFPROBE_BIN,
  MEDIA_DIR,
  RAW_DIR,
  ROOT_DIR,
  VIEWPORT,
  probeMedia,
  roundSec,
  runProc,
} from './lib.mjs';

const MAX_BYTES = 50 * 1024 * 1024;
const MAX_DURATION_SEC = 300.0;

const PDFTOPPM_BIN =
  process.env.PDFTOPPM_BIN ||
  (existsSync('/opt/homebrew/bin/pdftoppm') ? '/opt/homebrew/bin/pdftoppm' : 'pdftoppm');

const DECK_PDF = path.join(MEDIA_DIR, 'deck.pdf');
const DEMO_MP4 = path.join(MEDIA_DIR, 'plus-one-demo.mp4');
const OUT_MP4 = path.join(MEDIA_DIR, 'plus-one-presentation.mp4');
const OUT_POSTER = path.join(MEDIA_DIR, 'plus-one-presentation-poster.png');

const SLIDES_DIR = path.join(RAW_DIR, 'slides');
const VO_DIR = path.join(RAW_DIR, 'vo');
const SEGS_DIR = path.join(RAW_DIR, 'pres-segs');
const SEGMENTS_JSON = path.join(VO_DIR, 'segments.json');
const CONCAT_TXT = path.join(RAW_DIR, 'pres-concat.txt');
const TIMELINE_JSON = path.join(RAW_DIR, 'presentation-timeline.json');

const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Rachel
const ELEVENLABS_MODEL = 'eleven_multilingual_v2';
const VOICE_SETTINGS = {
  stability: 0.55,
  similarity_boost: 0.75,
  style: 0.1,
  use_speaker_boost: true,
};

// Exact non-struck VO script from media/SHOTLIST.md §5
export const DEFAULT_VO_SEGMENTS = {
  'vo-00': "Hi, we're the team behind Plus-One.",
  'vo-01':
    'Picture the bell going after class. You\'ve decided to tell your form teacher you\'re struggling. The door is right there, but walking up alone is hard. This is Pango. The plate on his back says "can tahan": I can cope on my own. In a 2016 survey of 940 Singapore students aged 14 to 18, 35.1% expected most friends would see them as weak if they thought they had a mental illness. So even asking a friend to come along can feel like a risk. Plus-One lets you invite one friend to your first step.',
  'vo-02':
    "In Beyond the Label's FY2025 evaluation, 94.1% of programme participants knew about mental-health support, yet positive attitudes and willingness to seek help both fell. MOH reported this year that 70% of young persons with mental-health symptoms didn't seek professional support. And in the 2025 national survey, 86.9% of 18-to-29-year-olds said they would turn to informal support, like friends, family and others.",
  'vo-03':
    'So we start with the people they already trust. You send one friend a plus-one Pass, in your own chat. It says exactly what you need: "Can you come with me somewhere? Zero questions. Just walk me to the door." Your friend gets a Wingman card with three moves.',
  'vo-04':
    "Here's the flow. Pick your step. Rate how awkward asking feels. Pick your boundaries, like zero questions, and send it yourself in your usual chat. The pass never says where you're going or why.",
  'vo-demo-1': 'This is a dramatised demo.',
  'vo-demo-2':
    'Your friend opens the card: sit beside you, don\'t peek or quiz, mark the win. They reply "I can come", or "I can\'t today", with no explanation needed.',
  'vo-demo-3':
    'They walk over together. The friend waits outside. You tap "I spoke to my teacher".',
  'vo-demo-4': 'The plate drops.',
  'vo-demo-5':
    'In our fictional example, asking felt like an 8 out of 10 before and a 3 after.',
  'vo-05': "Real students enter their own number, even if it's higher.",
  'vo-06':
    "Plus-One is for a first step, not a crisis. Urgent help sits on top of every screen, on both phones. Nine nine five first for immediate danger, then SOS one seven six seven, SOS CareText on WhatsApp nine one five one, one seven six seven, and mindline one seven seven one. The pass carries no destination or reason, and your friend's messages never reach an AI.",
  'vo-07':
    "Singapore already has the doors: form teachers, school counsellors, mindline one seven seven one, CHAT. Today, friends are told to offer to come along: NYP's counselling page suggests it, and NUS trains peer student supporters. Plus-One flips that. The person taking the step asks, and sets the terms. It doesn't replace any service. It is the walk there.",
  'vo-08':
    'We built one pass for all three outcomes in the brief. Concrete, respectful action: your friend gets three clear moves. Inclusive spaces: no questions asked, no reason needed, and "I can\'t today" is a fine answer. Help-seeking as strength: asking is the strong move, and the plate drops.',
  'vo-09':
    'This is our proposed next step. First, counsellors and young people with lived experience review the flow. In weeks two to four, an opt-in campus pilot for students 18 and over, where consent is simpler, compares Plus-One with an ordinary private invitation. At day seven we ask four things separately: did you make contact, go, have company, and have the talk you wanted? We also ask both people about pressure and unwanted sharing. We estimate hosting at up to 400 dollars a year for ten thousand sessions, and a printed pocket card at about 15 cents.',
  'vo-10':
    'Nobody should have to take the first step alone. The prototype is live: scan the code and try it. Want company for the first step? Send one friend a plus-one Pass. Thank you.',
};

// Slide spec matching SHOTLIST §7B (PDF pages 1..11 = Slides 0..10)
const SLIDE_SPECS = [
  { idx: '00', page: 1, voId: 'vo-00', padAfter: 0.8 },
  { idx: '01', page: 2, voId: 'vo-01', padAfter: 1.0 },
  { idx: '02', page: 3, voId: 'vo-02', padAfter: 1.0 },
  { idx: '03', page: 4, voId: 'vo-03', padAfter: 1.0 },
  { idx: '04', page: 5, voId: 'vo-04', padAfter: 1.0 },
  { idx: '05', page: 6, voId: 'vo-05', padAfter: 1.8 },
  { idx: '06', page: 7, voId: 'vo-06', padAfter: 2.0 },
  { idx: '07', page: 8, voId: 'vo-07', padAfter: 1.0 },
  { idx: '08', page: 9, voId: 'vo-08', padAfter: 1.0 },
  { idx: '09', page: 10, voId: 'vo-09', padAfter: 1.0 },
  { idx: '10', page: 11, voId: 'vo-10', padAfter: 2.3 },
];

// Default Stage cut-in VO offsets (in seconds from Stage body start @ 1.25 s of plus-one-demo.mp4)
const DEMO_VO_OFFSETS_SEC = {
  'vo-demo-1': 0.4,
  'vo-demo-2': 6.9,
  'vo-demo-3': 17.85,
  'vo-demo-4': 25.0,
  'vo-demo-5': 27.0,
};

const LEAD_IN_SEC = 0.3;
const DEMO_START_SEC = 1.25; // Matches TITLE_HOLD (1.0) + TITLE_FADE (0.25) in compose.mjs
const DEMO_END_FADE_TAIL_SEC = 2.3; // Matches END_HOLD (2.0) + END_FADE (0.30) in compose.mjs

function parseArgs(argv) {
  const opts = {
    skipSlides: false,
    skipTts: false,
    forceTts: false,
    onlyTts: null,
    resetSegments: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--skip-slides') opts.skipSlides = true;
    else if (a === '--skip-tts') opts.skipTts = true;
    else if (a === '--force-tts') opts.forceTts = true;
    else if (a === '--reset-segments') opts.resetSegments = true;
    else if (a === '--only-tts') {
      opts.onlyTts = argv[i + 1] ? argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean) : [];
      i += 1;
    } else if (a === '--help' || a === '-h') {
      console.log(
        [
          'Usage: node media/tools/compose-presentation.mjs [options]',
          'Options:',
          '  --skip-slides      Reuse existing media/raw/slides/slide-*.png',
          '  --skip-tts         Reuse existing media/raw/vo/*.mp3 (no ElevenLabs calls)',
          '  --force-tts        Re-synthesize all 16 VO MP3s via ElevenLabs',
          '  --only-tts id1,... Re-synthesize only specified segment IDs, then re-compose',
          '  --reset-segments   Overwrite media/raw/vo/segments.json with default §5 text',
        ].join('\n'),
      );
      process.exit(0);
    }
  }
  return opts;
}

async function loadDotEnvLocal() {
  if (process.env.ELEVENLABS_API_KEY) return;
  const envPath = path.join(ROOT_DIR, '.env.local');
  if (!existsSync(envPath)) return;
  const raw = await fs.readFile(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).replace(/^export\s+/, '').trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function probeDuration(filePath) {
  const { stdout } = await runProc(FFPROBE_BIN, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'csv=p=0',
    filePath,
  ]);
  return Number(stdout.trim());
}

async function probeImageDims(filePath) {
  const { stdout } = await runProc(FFPROBE_BIN, [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height',
    '-of',
    'csv=p=0:s=x',
    filePath,
  ]);
  const [w, h] = stdout.trim().split('x').map(Number);
  return { width: w, height: h };
}

async function detectClangOnsetInDemo(demoMp4Path) {
  // Find first non-silent audio onset in plus-one-demo.mp4 (which only contains silence + clang.wav)
  const { stderr } = await runProc(FFMPEG_BIN, [
    '-hide_banner',
    '-i',
    demoMp4Path,
    '-af',
    'silencedetect=noise=-40dB:d=0.05',
    '-f',
    'null',
    '-',
  ]);
  const match = stderr.match(/silence_end:\s*([0-9.]+)/);
  return match ? Number(match[1]) : null;
}

async function rasterizeSlides() {
  if (!existsSync(DECK_PDF)) {
    throw new Error(`Missing deck PDF: ${DECK_PDF}`);
  }
  await fs.rm(SLIDES_DIR, { recursive: true, force: true });
  await fs.mkdir(SLIDES_DIR, { recursive: true });
  console.log(`Rasterizing ${DECK_PDF} pages 1-11 at 96 dpi ...`);
  await runProc(PDFTOPPM_BIN, [
    '-png',
    '-r',
    '96',
    '-f',
    '1',
    '-l',
    '11',
    DECK_PDF,
    path.join(SLIDES_DIR, 'slide'),
  ]);

  for (const spec of SLIDE_SPECS) {
    const pngPath = slidePngPath(spec.page);
    if (!existsSync(pngPath)) {
      throw new Error(`Expected rasterized slide not found: ${pngPath}`);
    }
    const { width, height } = await probeImageDims(pngPath);
    if (width !== VIEWPORT.width || height !== VIEWPORT.height) {
      throw new Error(
        `Slide page ${spec.page} (${pngPath}) has dimensions ${width}x${height}, expected ${VIEWPORT.width}x${VIEWPORT.height}`,
      );
    }
  }
  console.log('Verified all 11 rasterized slides are exact 1920x1080 PNGs.');
}

function slidePngPath(pageNum) {
  const padded = path.join(SLIDES_DIR, `slide-${String(pageNum).padStart(2, '0')}.png`);
  if (existsSync(padded)) return padded;
  const plain = path.join(SLIDES_DIR, `slide-${pageNum}.png`);
  if (existsSync(plain)) return plain;
  return padded;
}

async function ensureSegmentsJson(resetSegments) {
  await fs.mkdir(VO_DIR, { recursive: true });
  if (resetSegments || !existsSync(SEGMENTS_JSON)) {
    await fs.writeFile(SEGMENTS_JSON, `${JSON.stringify(DEFAULT_VO_SEGMENTS, null, 2)}\n`, 'utf8');
  }
  return JSON.parse(await fs.readFile(SEGMENTS_JSON, 'utf8'));
}

async function synthesizeVoiceover(segments, { skipTts, forceTts, onlyTts }) {
  await loadDotEnvLocal();
  const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
  const apiKey = process.env.ELEVENLABS_API_KEY || '';

  const ids = Object.keys(segments);
  const toGenerate = ids.filter((id) => {
    if (onlyTts && onlyTts.length > 0) return onlyTts.includes(id);
    if (skipTts) return false;
    if (forceTts) return true;
    return !existsSync(path.join(VO_DIR, `${id}.mp3`));
  });

  if (toGenerate.length > 0) {
    if (!apiKey) {
      throw new Error(
        'ELEVENLABS_API_KEY is required to synthesize VO segments (set in environment or .env.local).',
      );
    }
    console.log(
      `Synthesizing ${toGenerate.length} VO segment(s) with ElevenLabs (model=${ELEVENLABS_MODEL}, voice=${voiceId}) ...`,
    );
    for (const id of toGenerate) {
      const text = segments[id];
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model_id: ELEVENLABS_MODEL,
          text,
          voice_settings: VOICE_SETTINGS,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`ElevenLabs TTS failed for ${id}: HTTP ${res.status} ${body.slice(0, 300)}`);
      }
      const mp3Buf = Buffer.from(await res.arrayBuffer());
      const outPath = path.join(VO_DIR, `${id}.mp3`);
      await fs.writeFile(outPath, mp3Buf);
      const dur = await probeDuration(outPath);
      console.log(`  Saved ${path.relative(ROOT_DIR, outPath)} (${dur.toFixed(2)}s, ${mp3Buf.length} bytes)`);
    }
  } else {
    console.log('Reusing existing VO MP3s in media/raw/vo/.');
  }

  const durations = {};
  for (const id of ids) {
    const mp3Path = path.join(VO_DIR, `${id}.mp3`);
    if (!existsSync(mp3Path)) {
      throw new Error(`Missing VO audio file: ${mp3Path}`);
    }
    durations[id] = await probeDuration(mp3Path);
  }
  return { voiceId, durations };
}

async function renderSlideSegment(spec, voDuration) {
  const pngPath = slidePngPath(spec.page);
  const voPath = path.join(VO_DIR, `${spec.voId}.mp3`);
  const outPath = path.join(SEGS_DIR, `${spec.idx}.mp4`);
  const totalDur = roundSec(LEAD_IN_SEC + voDuration + spec.padAfter);
  const delayMs = Math.round(LEAD_IN_SEC * 1000);

  const filterComplex = [
    `[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#FFF8EC,fps=30,format=yuv420p,setsar=1[v]`,
    `anullsrc=r=48000:cl=stereo:d=${totalDur}[sil]`,
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs}[vo]`,
    `[sil][vo]amix=inputs=2:duration=first:normalize=0[a]`,
  ].join(';');

  await runProc(FFMPEG_BIN, [
    '-hide_banner',
    '-loglevel',
    'warning',
    '-y',
    '-loop',
    '1',
    '-t',
    String(totalDur),
    '-i',
    pngPath,
    '-i',
    voPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[v]',
    '-map',
    '[a]',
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
    '-t',
    String(totalDur),
    outPath,
  ]);

  return { idx: spec.idx, outPath, duration: totalDur, voDuration };
}

async function renderDemoCutIn(voDurations) {
  if (!existsSync(DEMO_MP4)) {
    throw new Error(`Missing demo video: ${DEMO_MP4}. Run compose.mjs demo first.`);
  }
  const demoProbe = await probeMedia(DEMO_MP4);
  const clangOutSec = await detectClangOnsetInDemo(DEMO_MP4);

  // Trim strictly between end of title fade (1.25 s) and start of end-card fade (demoDur - 2.30 s)
  const safeEndSec = roundSec(demoProbe.duration - DEMO_END_FADE_TAIL_SEC - 0.04);
  const cutEndSec = Math.min(35.75, safeEndSec);
  const cutDurSec = roundSec(cutEndSec - DEMO_START_SEC);
  const clangInCutSec = clangOutSec !== null ? roundSec(clangOutSec - DEMO_START_SEC) : null;

  // Verify and gently guard demo VO placements so vo-demo-3 finishes before clang,
  // vo-demo-4 starts after clang, and vo-demo-5 never clips at cut-out.
  const offsets = { ...DEMO_VO_OFFSETS_SEC };

  if (clangInCutSec !== null) {
    const d3End = offsets['vo-demo-3'] + voDurations['vo-demo-3'];
    const maxD3End = clangInCutSec - 0.35;
    if (d3End > maxD3End) {
      const targetD3Start = roundSec(maxD3End - voDurations['vo-demo-3']);
      const minD2End = offsets['vo-demo-2'] + voDurations['vo-demo-2'];
      if (minD2End + 0.25 > targetD3Start) {
        const shiftedD2 = Math.max(6.5, roundSec(targetD3Start - 0.25 - voDurations['vo-demo-2']));
        console.log(
          `[demo-cut] Shifting vo-demo-2 start from +${offsets['vo-demo-2']}s to +${shiftedD2}s to make room before clang`,
        );
        offsets['vo-demo-2'] = shiftedD2;
      }
      const shiftedD3 = Math.max(
        roundSec(offsets['vo-demo-2'] + voDurations['vo-demo-2'] + 0.15),
        targetD3Start,
      );
      console.log(
        `[demo-cut] Shifting vo-demo-3 start from +${offsets['vo-demo-3']}s to +${shiftedD3}s to clear clang at +${clangInCutSec}s`,
      );
      offsets['vo-demo-3'] = shiftedD3;
    }

    const minD4Start = roundSec(clangInCutSec + 0.85);
    if (offsets['vo-demo-4'] < minD4Start) {
      console.log(
        `[demo-cut] Shifting vo-demo-4 start from +${offsets['vo-demo-4']}s to +${minD4Start}s to clear clang at +${clangInCutSec}s`,
      );
      offsets['vo-demo-4'] = minD4Start;
    }
  }

  const minD5Start = roundSec(offsets['vo-demo-4'] + voDurations['vo-demo-4'] + 0.35);
  if (offsets['vo-demo-5'] < minD5Start) {
    offsets['vo-demo-5'] = minD5Start;
  }
  const d5End = offsets['vo-demo-5'] + voDurations['vo-demo-5'];
  if (d5End > cutDurSec - 0.15) {
    const shifted = Math.max(minD5Start, roundSec(cutDurSec - 0.15 - voDurations['vo-demo-5']));
    console.log(
      `[demo-cut] Shifting vo-demo-5 start from +${offsets['vo-demo-5']}s to +${shifted}s to avoid cut-out clipping (cutDur=${cutDurSec}s)`,
    );
    offsets['vo-demo-5'] = shifted;
  }

  const outPath = path.join(SEGS_DIR, '04b-demo.mp4');
  const d1 = Math.round(offsets['vo-demo-1'] * 1000);
  const d2 = Math.round(offsets['vo-demo-2'] * 1000);
  const d3 = Math.round(offsets['vo-demo-3'] * 1000);
  const d4 = Math.round(offsets['vo-demo-4'] * 1000);
  const d5 = Math.round(offsets['vo-demo-5'] * 1000);

  const filterComplex = [
    `[0:v]fps=30,format=yuv420p,setsar=1[v]`,
    `[0:a]aresample=48000,aformat=channel_layouts=stereo[aclang]`,
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d1}|${d1}[v1]`,
    `[2:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d2}|${d2}[v2]`,
    `[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d3}|${d3}[v3]`,
    `[4:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d4}|${d4}[v4]`,
    `[5:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${d5}|${d5}[v5]`,
    `[aclang][v1][v2][v3][v4][v5]amix=inputs=6:duration=first:normalize=0[a]`,
  ].join(';');

  console.log(
    `Building demo cut-in (${DEMO_START_SEC}s..${cutEndSec}s = ${cutDurSec}s, clangInCut=${clangInCutSec}s) ...`,
  );

  await runProc(FFMPEG_BIN, [
    '-hide_banner',
    '-loglevel',
    'warning',
    '-y',
    '-ss',
    String(DEMO_START_SEC),
    '-to',
    String(cutEndSec),
    '-i',
    DEMO_MP4,
    '-i',
    path.join(VO_DIR, 'vo-demo-1.mp3'),
    '-i',
    path.join(VO_DIR, 'vo-demo-2.mp3'),
    '-i',
    path.join(VO_DIR, 'vo-demo-3.mp3'),
    '-i',
    path.join(VO_DIR, 'vo-demo-4.mp3'),
    '-i',
    path.join(VO_DIR, 'vo-demo-5.mp3'),
    '-filter_complex',
    filterComplex,
    '-map',
    '[v]',
    '-map',
    '[a]',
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
    '-t',
    String(cutDurSec),
    outPath,
  ]);

  return {
    outPath,
    duration: cutDurSec,
    demoStartSec: DEMO_START_SEC,
    demoEndSec: cutEndSec,
    clangInCutSec,
    offsets,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(SEGS_DIR, { recursive: true });

  // 1. Rasterize deck slides 1..11 (Slides 0..10) at exact 1920x1080
  if (!opts.skipSlides) {
    await rasterizeSlides();
  } else {
    console.log('Skipping slide rasterization (--skip-slides).');
  }

  // 2. Load/write segments.json and synthesize VO segments via ElevenLabs
  const segments = await ensureSegmentsJson(opts.resetSegments);
  const { voiceId, durations: voDurations } = await synthesizeVoiceover(segments, opts);

  // 3. Render static slide segments 00..04 and 05..10
  console.log('Rendering 11 static slide segments ...');
  const renderedSlides = new Map();
  for (const spec of SLIDE_SPECS) {
    const seg = await renderSlideSegment(spec, voDurations[spec.voId]);
    renderedSlides.set(spec.idx, seg);
    console.log(
      `  Slide ${spec.idx} (p.${spec.page}, ${spec.voId}): vo=${voDurations[spec.voId].toFixed(2)}s + pad=${spec.padAfter}s -> ${seg.duration.toFixed(2)}s`,
    );
  }

  // 4. Build Demo cut-in segment (Stage body + synced VO around CLANG)
  const demoSeg = await renderDemoCutIn(voDurations);

  // 5. Concat all 12 segments cleanly -> media/plus-one-presentation.mp4 + poster PNG
  const orderedFiles = [
    'pres-segs/00.mp4',
    'pres-segs/01.mp4',
    'pres-segs/02.mp4',
    'pres-segs/03.mp4',
    'pres-segs/04.mp4',
    'pres-segs/04b-demo.mp4',
    'pres-segs/05.mp4',
    'pres-segs/06.mp4',
    'pres-segs/07.mp4',
    'pres-segs/08.mp4',
    'pres-segs/09.mp4',
    'pres-segs/10.mp4',
  ];
  const concatLines = orderedFiles.map((f) => `file '${f}'`).join('\n') + '\n';
  await fs.writeFile(CONCAT_TXT, concatLines, 'utf8');

  console.log(`Concatenating 12 segments -> ${path.relative(ROOT_DIR, OUT_MP4)} ...`);
  await runProc(FFMPEG_BIN, [
    '-hide_banner',
    '-loglevel',
    'warning',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    CONCAT_TXT,
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    OUT_MP4,
  ]);

  await runProc(FFMPEG_BIN, [
    '-hide_banner',
    '-loglevel',
    'warning',
    '-y',
    '-ss',
    '1.0',
    '-i',
    OUT_MP4,
    '-frames:v',
    '1',
    '-update',
    '1',
    OUT_POSTER,
  ]);

  // 6. Write timeline metadata & verify constraints
  const timeline = [];
  let cursor = 0;
  for (const rel of orderedFiles) {
    const full = path.join(RAW_DIR, rel);
    const dur = await probeDuration(full);
    const entry = {
      segment: path.basename(rel, '.mp4'),
      startSec: roundSec(cursor),
      endSec: roundSec(cursor + dur),
      durationSec: roundSec(dur),
    };
    if (entry.segment === '04b-demo') {
      entry.demoCut = {
        demoStartSec: demoSeg.demoStartSec,
        demoEndSec: demoSeg.demoEndSec,
        clangAtPresentationSec:
          demoSeg.clangInCutSec !== null ? roundSec(cursor + demoSeg.clangInCutSec) : null,
        voOffsetsInCut: demoSeg.offsets,
      };
    }
    timeline.push(entry);
    cursor += dur;
  }

  const probe = await probeMedia(OUT_MP4);
  const mb = (probe.sizeBytes / (1024 * 1024)).toFixed(2);
  await fs.writeFile(
    TIMELINE_JSON,
    `${JSON.stringify({ voiceId, model: ELEVENLABS_MODEL, totalDurationSec: roundSec(probe.duration), sizeBytes: probe.sizeBytes, timeline }, null, 2)}\n`,
    'utf8',
  );

  console.log(
    `[presentation] ${OUT_MP4} -> ${probe.width}x${probe.height}, ${probe.duration.toFixed(2)}s, ${mb} MB, audio=${probe.hasAudio}`,
  );
  console.log(`[presentation] Poster saved -> ${OUT_POSTER}`);
  console.log(`[presentation] Timeline saved -> ${TIMELINE_JSON}`);

  if (probe.width !== VIEWPORT.width || probe.height !== VIEWPORT.height) {
    throw new Error(
      `[presentation] Expected ${VIEWPORT.width}x${VIEWPORT.height}, got ${probe.width}x${probe.height}`,
    );
  }
  if (probe.sizeBytes > MAX_BYTES) {
    throw new Error(`[presentation] Output ${mb} MB exceeds 50 MB limit`);
  }
  if (probe.duration > MAX_DURATION_SEC) {
    throw new Error(
      `[presentation] Duration ${probe.duration.toFixed(2)}s exceeds 300s (5:00) limit`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
