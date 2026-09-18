// main.js — bootstrap, game loop, scenes, save/load, First Dawn share.
import { Input } from './input.js';
import { Particles, Camera, Lighting } from './fx.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { drawWorld } from './render.js';
import { initAudio, resumeAudio, setVolume, setEnabled, SFX, setAmbientMood } from './audio.js';
import { saveGame, loadGame, hasSave, clearSave, saveSettings, loadSettings } from './save.js';
import { VERSION, HOWTO } from './content.js';
import { makeRNG, hashSeed, todaySeedString } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
let DPR = Math.min(2, window.devicePixelRatio || 1);

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * DPR);
  canvas.height = Math.floor(innerHeight * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize); resize();

// ---- shared systems ----
const input = new Input(canvas);
const particles = new Particles(1000);
const camera = new Camera();
const lighting = new Lighting();
const audio = { ...SFX, setAmbientMood };
const ui = new UI(audio);

let settings = Object.assign({ volume: 70, colorblind: false, shake: true }, loadSettings());
setVolume(settings.volume / 100);

let game = null;
let scene = 'title';           // 'title' | 'play' | 'dawn'
let overlayPause = false, settingsOpen = false, docHidden = false;
let dawnAnim = 0, dawnShown = false;

// screen helpers
const S = id => document.getElementById(id);
function showScreen(id, on) { const e = S(id); if (e) e.hidden = !on; }
function hideAllScreens() { ['titleScreen','howtoScreen','settingsScreen','dawnScreen','loadingScreen'].forEach(s=>showScreen(s,false)); }

// ---- pause sync ----
function syncPause() { if (game) game.paused = overlayPause || settingsOpen || scene !== 'play' || docHidden; }
ui.onPause = (p) => { overlayPause = p; syncPause(); };
document.addEventListener('visibilitychange', () => { docHidden = document.hidden; syncPause(); });

// ---- title / menu ----
function toTitle() {
  scene = 'title'; hideAllScreens(); showScreen('titleScreen', true); ui.hide();
  S('btnContinue').hidden = !hasSave();
  S('dailyLabel').textContent = todaySeedString();
  S('verLabel').textContent = VERSION;
  syncPause();
}

function startGame(seed, daily, saved) {
  hideAllScreens();
  game = new Game({ seed, daily, input, particles, camera, audio, ui,
    onWin: (stats) => onWin(stats), onSave: () => persist() });
  ui.bind(game);
  if (saved) { try { game.hydrate(saved.data); } catch (e) { console.warn('hydrate failed', e); } }
  const h = game.world.hearth; camera.x = game.player.x; camera.y = game.player.y;
  scene = 'play'; overlayPause = false; settingsOpen = false; dawnAnim = 0; dawnShown = false;
  ui.show(); syncPause();
  // debug/test handle (also a manual driver, since some embedded browsers throttle rAF)
  window.EMBERWAKE = { game, camera, input, ui, drive: (steps=60, dt=1/60) => {
    for (let i=0;i<steps;i++){ if (game && scene==='play' && !game.paused) game.update(dt);
      particles.update(dt); if (game) camera.follow(game.player.x, game.player.y, innerWidth, innerHeight, game.world, dt); }
    if (game && game.won && scene==='dawn'){ dawnAnim=Math.min(1,dawnAnim+steps*dt*0.5); if(dawnAnim>=0.7&&!dawnShown) showDawnScreen(); }
    render(); if (game && scene==='play') ui.update(game, steps*dt); input.endFrame(dt);
  }};
  if (!saved) ui.guide(require_wake());
}
function require_wake(){ return "So. You woke. Good. I was starting to talk to myself out here."; }

function persist() { if (game && !game.won) saveGame(game.serialize()); }

// ---- First Dawn ----
function onWin(stats) {
  scene = 'dawn'; dawnAnim = 0; dawnShown = false; clearSave(); // completed run
}
function showDawnScreen() {
  dawnShown = true;
  showScreen('dawnScreen', true);
  S('dawnSub').textContent = "The grey broke. Colour came back to the world — and there is so much more of it out there.";
  ui.drawShareCard(S('shareCard'), game);
  S('shareNote').textContent = '';
}

// ---- buttons ----
S('btnPlay').onclick = () => { resumeAudio(); const seed = (Math.random()*1e9)>>>0; clearSave(); startGame(seed, false); };
S('btnDaily').onclick = () => { resumeAudio(); startGame(hashSeed('daily-'+todaySeedString()), true); };
S('btnContinue').onclick = () => { resumeAudio(); const s = loadGame(); if (s) startGame(s.data.seed, s.data.daily, s); else toTitle(); };
S('btnHowto').onclick = () => { showScreen('titleScreen', false); showScreen('howtoScreen', true); };
S('howtoBack').onclick = () => { showScreen('howtoScreen', false); showScreen('titleScreen', true); };
S('btnSettings').onclick = () => openSettings();
ui.el.btnSettings.onclick = () => openSettings();
S('btnFeed').onclick = () => { if (game && scene==='play' && !game.paused) game.feedBurst(); };
S('btnStoke').onclick = () => { if (game && scene==='play' && !game.paused) game.tryStoke(); };

function openSettings() {
  settingsOpen = true; showScreen('settingsScreen', true); syncPause();
  S('setVolume').value = settings.volume; S('setColorblind').checked = settings.colorblind; S('setShake').checked = settings.shake;
}
function closeSettings() { settingsOpen = false; showScreen('settingsScreen', false); syncPause(); }
S('btnResume').onclick = closeSettings;
S('btnToTitle').onclick = () => { closeSettings(); persist(); toTitle(); };
S('btnReset').onclick = () => { if (confirm('Erase your saved fire? This cannot be undone.')) { clearSave(); closeSettings(); toTitle(); } };
S('setVolume').oninput = (e) => { settings.volume = +e.target.value; setVolume(settings.volume/100); saveSettings(settings); };
S('setColorblind').onchange = (e) => { settings.colorblind = e.target.checked; saveSettings(settings); };
S('setShake').onchange = (e) => { settings.shake = e.target.checked; saveSettings(settings); if (!settings.shake) camera.shake = 0; };

S('btnKeepPlaying').onclick = () => { showScreen('dawnScreen', false); scene = 'play'; game.won = false; syncPause(); ui.guide("The fire's still ours. Stay as long as you like — I've grown fond of the company."); };
S('btnShare').onclick = () => shareCard();

async function shareCard() {
  const cv = S('shareCard');
  try {
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      S('shareNote').textContent = 'Copied! Paste it anywhere to share your dawn.';
    } else throw new Error('no clipboard');
  } catch (e) {
    // fallback: download
    const a = document.createElement('a'); a.download = 'emberwake-first-dawn.png'; a.href = cv.toDataURL('image/png');
    a.click(); S('shareNote').textContent = 'Saved as an image you can share.';
  }
}

// how-to content
S('howtoList').innerHTML = HOWTO.map(h => `<li><span class="k"><kbd>${h.k}</kbd></span><span>${h.t}</span></li>`).join('');

// keyboard shortcuts (global)
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (scene !== 'play') return;
  if (k === 'escape') { settingsOpen ? closeSettings() : (ui._buildOpen ? ui.closeBuild() : openSettings()); }
  if (k === 'b' && !settingsOpen) ui.toggleBuild();
});
canvas.addEventListener('pointerdown', () => resumeAudio(), { once: false });

// ---- main loop (fixed timestep sim, interpolated-ish render) ----
let last = performance.now(), acc = 0; const STEP = 1/60;
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;              // clamp (tab refocus)
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    if (game && scene === 'play' && !game.paused) game.update(STEP);
    acc -= STEP; steps++;
  }
  // always-updating visuals
  particles.update(dt);
  if (game) {
    camera.follow(game.player.x, game.player.y, innerWidth, innerHeight, game.world, dt);
    if (!settings.shake) camera.shake = 0;
  }
  // dawn bloom
  if (game && game.won && scene === 'dawn') {
    dawnAnim = Math.min(1, dawnAnim + dt * 0.5);
    if (dawnAnim >= 0.7 && !dawnShown) showDawnScreen();
  }
  render();
  ui_update(dt);
  input.endFrame(dt);
  requestAnimationFrame(frame);
}

function render() {
  if (game && (scene === 'play' || scene === 'dawn')) {
    drawWorld(ctx, game, lighting, particles, camera, { colorblind: settings.colorblind, dawn: game.won ? dawnAnim : 0 });
    setAmbientMood(game.time.phase === 'night' ? 0.1 : 0.85);
  } else {
    ctx.fillStyle = '#07080e'; ctx.fillRect(0, 0, innerWidth, innerHeight);
  }
}
function ui_update(dt) { if (game && scene === 'play') ui.update(game, dt); }

// ---- boot ----
window.addEventListener('load', () => {
  initAudio();
  setTimeout(() => { showScreen('loadingScreen', false); toTitle(); }, 500);
  requestAnimationFrame(frame);
});
// safety: if load already fired
if (document.readyState === 'complete') { showScreen('loadingScreen', false); toTitle(); }
