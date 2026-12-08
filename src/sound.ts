// Web Audio API metallic clang synthesizer (zero audio files, safe no-op if unavailable)

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Create or resume the shared AudioContext inside a user gesture handler
 * (e.g., tapping the doorway completion button or "Replay clang").
 */
export function unlockAudio(): void {
  try {
    const Ctor = getAudioContextCtor();
    if (!Ctor) return;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
  } catch {
    // Silently no-op when Web Audio is unavailable or blocked
  }
}

function scheduleClang(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const duration = 0.26;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.28, now);
  master.connect(ctx.destination);

  // Partial 1: detuned triangle around 880 Hz
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(876, now);
  osc1.frequency.exponentialRampToValueAtTime(848, now + duration);
  gain1.gain.setValueAtTime(0.65, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc1.connect(gain1);
  gain1.connect(master);
  osc1.start(now);
  osc1.stop(now + duration + 0.02);

  // Partial 2: detuned square around 1320 Hz (metallic bite), gently low-passed
  const osc2 = ctx.createOscillator();
  const filter2 = ctx.createBiquadFilter();
  const gain2 = ctx.createGain();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(1328, now);
  osc2.frequency.exponentialRampToValueAtTime(1292, now + duration);
  filter2.type = 'bandpass';
  filter2.frequency.setValueAtTime(1400, now);
  filter2.Q.setValueAtTime(1.8, now);
  gain2.gain.setValueAtTime(0.32, now);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc2.connect(filter2);
  filter2.connect(gain2);
  gain2.connect(master);
  osc2.start(now);
  osc2.stop(now + duration + 0.02);

  // Short metallic impact noise click (~25 ms)
  const clickLen = Math.max(1, Math.floor(ctx.sampleRate * 0.028));
  const buffer = ctx.createBuffer(1, clickLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < clickLen; i += 1) {
    const env = 1 - i / clickLen;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.setValueAtTime(1800, now);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.55, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(now);
}

/**
 * Play one short metallic iron-plate hit (~250 ms exponential decay):
 * two detuned triangle/square partials (~880 Hz & ~1320 Hz) + short noise click.
 */
export function playClang(): void {
  try {
    const Ctor = getAudioContextCtor();
    if (!Ctor) return;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new Ctor();
    }
    const ctx = sharedCtx;
    if (ctx.state === 'running') {
      scheduleClang(ctx);
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            scheduleClang(ctx);
          }
        })
        .catch(() => {});
    }
  } catch {
    // Silently no-op if audio playback is blocked
  }
}
