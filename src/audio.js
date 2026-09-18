// Procedural audio — no asset files. AudioContext resumes on first user gesture.
let ctx = null, master = null, ambientGain = null, ambientNodes = [];
let volume = 0.7, enabled = true, started = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    ambientGain = ctx.createGain(); ambientGain.gain.value = 0; ambientGain.connect(master);
  } catch (e) { enabled = false; }
}

export function resumeAudio() {
  if (!ctx) initAudio();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  if (!started && ctx) { started = true; startAmbient(); }
}

export function setVolume(v) { volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
export function setEnabled(on) { enabled = on; if (master) master.gain.value = on ? volume : 0; }

function env(node, gain, t0, attack, decay, peak = 1) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * gain), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  node.connect(g); g.connect(master);
  return g;
}
function tone(freq, { type = 'sine', gain = 0.3, attack = 0.005, decay = 0.18, slideTo = null, when = 0 } = {}) {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + attack + decay);
  env(o, gain, t0, attack, decay);
  o.start(t0); o.stop(t0 + attack + decay + 0.05);
}
function noiseBurst({ gain = 0.2, decay = 0.15, type = 'highpass', freq = 800, when = 0 } = {}) {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * (decay + 0.05));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filt = ctx.createBiquadFilter(); filt.type = type; filt.frequency.value = freq;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  src.connect(filt); filt.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + decay + 0.05);
}

export const SFX = {
  gather()  { tone(320 + Math.random()*40, { type:'triangle', gain:0.22, decay:0.12, slideTo:180 }); noiseBurst({ gain:0.08, decay:0.08, freq:1600 }); },
  pickup()  { tone(660, { type:'sine', gain:0.2, decay:0.14, slideTo:990 }); },
  feed()    { noiseBurst({ gain:0.16, decay:0.4, type:'lowpass', freq:900 }); tone(140,{type:'sine',gain:0.18,decay:0.5,slideTo:90}); },
  stoke()   { noiseBurst({ gain:0.2, decay:0.25, type:'bandpass', freq:600 }); tone(200,{type:'sawtooth',gain:0.12,decay:0.2,slideTo:400}); },
  flare()   { tone(880,{type:'sawtooth',gain:0.18,decay:0.22,slideTo:220}); noiseBurst({gain:0.14,decay:0.18,freq:2200}); },
  thaw()    { [523,659,784,1047].forEach((f,i)=>tone(f,{type:'sine',gain:0.16,decay:0.5,when:i*0.09})); },
  wispHit() { tone(120,{type:'square',gain:0.14,decay:0.14,slideTo:60}); },
  hurt()    { tone(90,{type:'sawtooth',gain:0.22,decay:0.3,slideTo:50}); },
  warn()    { tone(440,{type:'sine',gain:0.2,decay:0.3,slideTo:330}); },
  build()   { tone(392,{type:'triangle',gain:0.2,decay:0.2}); tone(587,{type:'triangle',gain:0.16,decay:0.25,when:0.08}); },
  upgrade() { [392,494,587,784].forEach((f,i)=>tone(f,{type:'triangle',gain:0.18,decay:0.4,when:i*0.1})); },
  click()   { tone(520,{type:'sine',gain:0.12,decay:0.06}); },
  dawn()    { [262,330,392,523,659,784].forEach((f,i)=>tone(f,{type:'sine',gain:0.2,decay:1.6,attack:0.05,when:i*0.18})); },
  memory()  { [330,415,494].forEach((f,i)=>tone(f,{type:'sine',gain:0.14,decay:1.2,when:i*0.25})); },
};

// Warm ambient hum by the fire; brighter by day, colder at night.
function startAmbient() {
  if (!enabled || !ctx) return;
  const base = ctx.createOscillator(); base.type='sine'; base.frequency.value=58;
  const base2 = ctx.createOscillator(); base2.type='sine'; base2.frequency.value=87;
  const lfo = ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value=0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value=8;
  lfo.connect(lfoGain); lfoGain.connect(base.frequency);
  base.connect(ambientGain); base2.connect(ambientGain);
  base.start(); base2.start(); lfo.start();
  ambientNodes = [base, base2, lfo];
  ambientGain.gain.setTargetAtTime(0.06, ctx.currentTime, 2);
}
// t = 0 (deep night) .. 1 (bright day)
export function setAmbientMood(t) {
  if (!ambientGain || !ctx) return;
  ambientGain.gain.setTargetAtTime(0.03 + t * 0.05, ctx.currentTime, 1.5);
}
