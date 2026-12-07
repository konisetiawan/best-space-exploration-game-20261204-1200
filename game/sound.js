const MASTER_LEVEL = 0.15;

function audioContext() {
  if (typeof window === 'undefined') return null;
  return window.__trawlerAudio || null;
}

function masterGain(ctx) {
  if (!ctx.__trawlerMaster) {
    const gain = ctx.createGain();
    gain.gain.value = MASTER_LEVEL;
    gain.connect(ctx.destination);
    ctx.__trawlerMaster = gain;
  }
  return ctx.__trawlerMaster;
}

function tone(ctx, options) {
  const {
    type = 'sine',
    freq = 440,
    endFreq = null,
    start = 0,
    dur = 0.12,
    level = 1,
  } = options;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  gain.gain.setValueAtTime(level, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(masterGain(ctx));
  osc.start(t0);
  osc.stop(t0 + dur);
}

export function ensureAudio() {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!window.__trawlerAudio) window.__trawlerAudio = new AudioCtor();
    const ctx = window.__trawlerAudio;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
    return ctx;
  } catch (error) {
    return null;
  }
}

export function playSound(name) {
  const ctx = audioContext();
  if (!ctx) return;
  switch (name) {
    case 'ping':
      tone(ctx, { freq: 880, dur: 0.12 });
      break;
    case 'chime':
      tone(ctx, { freq: 659.25, dur: 0.15 });
      tone(ctx, { freq: 987.77, dur: 0.15, start: 0.09 });
      break;
    case 'dock':
      tone(ctx, { type: 'square', freq: 140, dur: 0.18, level: 0.8 });
      break;
    case 'alarm':
      for (let i = 0; i < 3; i += 1) {
        tone(ctx, { type: 'sawtooth', freq: 520, dur: 0.12, start: i * 0.16 });
      }
      break;
    case 'victory': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, index) => {
        tone(ctx, { freq, dur: 0.5, start: index * 0.12 });
      });
      break;
    }
    case 'hit':
      tone(ctx, { type: 'sawtooth', freq: 90, endFreq: 50, dur: 0.25 });
      break;
    case 'click':
      tone(ctx, { type: 'square', freq: 1200, dur: 0.05, level: 0.6 });
      break;
    default:
      break;
  }
}

export function setThrust(on) {
  const ctx = audioContext();
  if (!ctx) return;
  if (on) {
    if (ctx.__trawlerHum) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    gain.gain.value = 0.05;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain(ctx));
    osc.start();
    ctx.__trawlerHum = { osc, gain };
  } else if (ctx.__trawlerHum) {
    const hum = ctx.__trawlerHum;
    ctx.__trawlerHum = null;
    try {
      hum.gain.gain.setValueAtTime(0, ctx.currentTime);
      hum.osc.stop();
    } catch (error) {
      // The hum may already have stopped; nothing else to clean up.
    }
  }
}
