/** Tiny synthesized sound effects (Web Audio, no files). Browser-only; every call is a safe no-op on the server. */
let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(m: boolean) { muted = m; if (m) stopMusic(); }
export function isMuted() { return muted; }

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; to?: number } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + (opts.at ?? 0);
  const o = a.createOscillator(); const g = a.createGain();
  o.type = opts.type ?? "square";
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(opts.vol ?? 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur: number, opts: { vol?: number; at?: number; freq?: number; q?: number } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + (opts.at ?? 0);
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = opts.freq ?? 2000; f.Q.value = opts.q ?? 1;
  const g = a.createGain();
  g.gain.setValueAtTime(opts.vol ?? 0.1, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

// ---- booth
export const sfx = {
  tick() { tone(880, 0.06, { type: "sine", vol: 0.05 }); },
  shutter() {
    noise(0.05, { vol: 0.12, freq: 3500, q: 0.8 });
    noise(0.07, { vol: 0.09, freq: 1800, q: 1.2, at: 0.07 });
  },
  print(seconds = 2.8) {
    // motor whirr with paper ratchet clicks, ending in a soft drop
    const a = ac(); if (!a || muted) return;
    const t = a.currentTime;
    const o = a.createOscillator(); const g = a.createGain(); const f = a.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + seconds);
    f.type = "lowpass"; f.frequency.value = 500;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.15);
    g.gain.setValueAtTime(0.035, t + seconds - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + seconds + 0.05);
    for (let s = 0.1; s < seconds - 0.1; s += 0.11) noise(0.025, { vol: 0.035, freq: 2600, q: 3, at: s });
    noise(0.12, { vol: 0.06, freq: 600, q: 0.7, at: seconds });
    tone(1320, 0.18, { type: "sine", vol: 0.05, at: seconds + 0.05 });
  },
  // ---- runner
  start() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, { vol: 0.06, at: i * 0.07 })); },
  jump() { tone(320, 0.14, { vol: 0.06, to: 720 }); },
  doubleJump() { tone(520, 0.12, { vol: 0.06, to: 1100 }); tone(780, 0.1, { vol: 0.04, at: 0.05, to: 1500 }); },
  land() { noise(0.05, { vol: 0.05, freq: 300, q: 0.8 }); },
  point() { tone(988, 0.06, { vol: 0.045 }); tone(1319, 0.12, { vol: 0.045, at: 0.06 }); },
  milestone() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.1, { vol: 0.05, type: "triangle", at: i * 0.06 })); },
  crash() {
    noise(0.35, { vol: 0.18, freq: 400, q: 0.6 });
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, { vol: 0.07, at: 0.1 + i * 0.14, type: "square" }));
  },
};

// ---- looping chiptune for the runner
let musicTimer: ReturnType<typeof setInterval> | null = null;
const BASS = [131, 131, 196, 131, 175, 175, 196, 147];
const LEAD = [523, 0, 659, 784, 698, 0, 659, 523, 587, 0, 659, 587, 523, 0, 392, 0];

export function startMusic() {
  if (musicTimer || muted || !ac()) return;
  let step = 0;
  const beat = 0.15;
  musicTimer = setInterval(() => {
    if (muted) return;
    const lead = LEAD[step % LEAD.length] ?? 0;
    if (lead) tone(lead, beat * 0.9, { vol: 0.025, type: "square" });
    if (step % 2 === 0) tone(BASS[(step / 2) % BASS.length] ?? 131, beat * 1.8, { vol: 0.035, type: "triangle" });
    if (step % 4 === 2) noise(0.04, { vol: 0.03, freq: 6000, q: 0.5 });
    step++;
  }, beat * 1000);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
