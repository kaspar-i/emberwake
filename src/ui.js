// ui.js — DOM HUD & panels. Modern UX behaviour, diegetic ember-light look.
import { BUILDABLES, TIERS, RESOURCES, KINDLED } from './content.js';

const $ = id => document.getElementById(id);
const C = 2 * Math.PI * 52; // fuel ring circumference

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.el = {
      hud: $('hud'), resources: $('resources'), fuelFill: $('fuelFill'), fuelNum: $('fuelNum'),
      fuelPanel: $('fuelPanel'), fuelCap: $('fuelCap'), timeMarker: $('timeMarker'),
      dayLabel: $('dayLabel'), phaseLabel: $('phaseLabel'), kindled: $('kindledRoster'),
      actions: $('actionHints'), guide: $('guide'), guideText: $('guideText'), objective: $('objective'),
      nightBanner: $('nightBanner'), buildScrim: $('buildScrim'), buildGrid: $('buildGrid'),
      buildClose: $('buildClose'), memoryScrim: $('memoryScrim'), memoryText: $('memoryText'),
      memoryClose: $('memoryClose'), btnBuild: $('btnBuild'), btnSettings: $('btnSettings'),
    };
    this._guideTimer = 0; this._bannerTimer = 0; this.onPause = null; this.game = null;
    this._buildOpen = false;
    this._wireStatic();
  }
  _wireStatic() {
    this.el.buildClose.onclick = () => this.closeBuild();
    this.el.buildScrim.onclick = (e) => { if (e.target === this.el.buildScrim) this.closeBuild(); };
    this.el.memoryClose.onclick = () => this.closeMemory();
    this.el.btnBuild.onclick = () => this.toggleBuild();
    // settings button handled in main
  }
  bind(game) { this.game = game; }
  show() { this.el.hud.hidden = false; }
  hide() { this.el.hud.hidden = true; }

  // ---- guide voice (budgeted: one visible at a time, auto-hide) ----
  guide(text) {
    this.el.guideText.textContent = text;
    this.el.guide.hidden = false;
    this._guideTimer = Math.min(9, 3.6 + text.length * 0.03);
  }
  // ---- objective ticker ----
  objective(html) {
    if (!html) { this.el.objective.hidden = true; return; }
    if (this.el.objective.innerHTML !== html) this.el.objective.innerHTML = html;
    this.el.objective.hidden = false;
  }
  // ---- night/day banner ----
  nightBanner(kind, title, sub) {
    this.el.nightBanner.className = 'night-banner ' + kind;
    this.el.nightBanner.innerHTML = `<div class="nb-title">${title}</div><div class="nb-sub">${sub}</div>`;
    this.el.nightBanner.hidden = false; this._bannerTimer = 2.8;
  }
  // ---- toast ----
  toast(text, type='') {
    const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => { t.style.transition='opacity .4s'; t.style.opacity='0'; setTimeout(()=>t.remove(),400); }, 2600);
  }
  flashResource(key) { const r = this._resEls?.[key]; if (r) { r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); } }

  // ---- memory vignette (pauses game) ----
  memory(text) {
    this.el.memoryText.textContent = text;
    this.el.memoryScrim.hidden = false;
    this.onPause && this.onPause(true);
  }
  closeMemory() { this.el.memoryScrim.hidden = true; this.onPause && this.onPause(false); }

  // ---- build panel ----
  toggleBuild() { this._buildOpen ? this.closeBuild() : this.openBuild(); }
  openBuild() {
    if (!this.game) return;
    this._buildOpen = true; this.el.buildScrim.hidden = false; this.audio.click();
    this.onPause && this.onPause(true); this.renderBuild();
  }
  closeBuild() { this._buildOpen = false; this.el.buildScrim.hidden = true; this.onPause && this.onPause(false); }
  renderBuild() {
    const g = this.game, grid = this.el.buildGrid; grid.innerHTML = '';
    const cards = [];
    // fire upgrade card (dynamic next tier)
    const next = g.nextTier();
    if (next) cards.push({ id:'upgrade', name:`Grow to ${next.name}`, emoji:next.emoji, tag:'Fire',
      desc:`A bigger, warmer circle. Brighter world, slower burn.`, cost:next.upgrade });
    // thaw hints (info cards, non-clickable summary of nearby friends)
    for (const b of BUILDABLES) cards.push(b);

    for (const c of cards) {
      const afford = g.canAfford(c.cost);
      const btn = document.createElement('button');
      btn.className = 'build-card'; btn.disabled = !afford;
      const costHtml = Object.entries(c.cost).map(([k,v]) => {
        const have = k==='fuel'?g.fuel:(g.inv[k]||0);
        const name = k==='fuel'?'warmth':(RESOURCES[k]?.emoji||k);
        return `<span class="${have<v?'miss':''}">${Math.floor(have)}/${v} ${name}</span>`;
      }).join('');
      btn.innerHTML = `<div class="bc-top"><span class="bc-emoji">${c.emoji}</span><span class="bc-name">${c.name}</span></div>
        <span class="bc-tag">${c.tag||''}</span>
        <span class="bc-desc">${c.desc}</span>
        <span class="bc-cost">${costHtml}</span>`;
      btn.onclick = () => { if (g.doBuild(c.id)) { this.renderBuild(); } };
      grid.appendChild(btn);
    }
  }

  // ---- per-frame update ----
  update(g, dt) {
    // guide/banner timers
    if (this._guideTimer > 0) { this._guideTimer -= dt; if (this._guideTimer <= 0) this.el.guide.hidden = true; }
    if (this._bannerTimer > 0) { this._bannerTimer -= dt; if (this._bannerTimer <= 0) this.el.nightBanner.hidden = true; }

    const h = g.hud();
    // resources
    if (!this._resEls) {
      this.el.resources.innerHTML = '';
      this._resEls = {};
      for (const key of ['wood','emberstone']) {
        const r = RESOURCES[key];
        const div = document.createElement('div'); div.className='res';
        div.innerHTML = `<span class="res-icon">${r.emoji}</span><span class="res-val" data-k="${key}">0</span><span class="res-name">${r.name}</span>`;
        this.el.resources.appendChild(div); this._resEls[key] = div;
      }
    }
    this._resEls.wood.querySelector('.res-val').textContent = Math.floor(h.wood);
    this._resEls.emberstone.querySelector('.res-val').textContent = Math.floor(h.emberstone);

    // fuel ring
    const frac = Math.max(0, Math.min(1, h.fuel / h.maxFuel));
    this.el.fuelFill.style.strokeDashoffset = C * (1 - frac);
    this.el.fuelNum.textContent = Math.round(frac*100) + '%';
    this.el.fuelCap.textContent = h.tier.name;
    this.el.fuelPanel.classList.toggle('low', h.lowFuel);

    // time
    this.el.dayLabel.textContent = 'Day ' + h.day;
    this.el.phaseLabel.textContent = h.night ? (h.climax?'Long Night':'Night') : (h.dusk?'Dusk':'Day');
    const ang = -80 + Math.min(1,h.tOfDay)*160;
    this.el.timeMarker.style.transform = `rotate(${ang}deg)`;
    this.el.timeMarker.style.background = h.night
      ? 'radial-gradient(circle,#cfe0ff,#7fa8d6)' : 'radial-gradient(circle,#ffe6a8,#ff9040)';

    // kindled roster
    if (this._kinCount !== h.kindled.length) {
      this._kinCount = h.kindled.length; this.el.kindled.innerHTML='';
      for (const k of h.kindled) {
        const def = KINDLED[k.type];
        const d = document.createElement('div'); d.className='kin';
        d.innerHTML = `<div class="kin-emoji">${def.emoji}</div><div class="kin-job">${def.name}</div><div class="kin-bar"><i></i></div>`;
        this.el.kindled.appendChild(d); k._el = d.querySelector('i');
      }
    }
    for (const k of h.kindled) if (k._el) k._el.style.width = k.type==='gatherer' ? (k.prog*100)+'%' : (k.state==='fight'?'100%':'30%');

    // action hints (contextual)
    this._renderHints(g, h);
    // build button pip when affordable upgrade
    const next = g.nextTier();
    this.el.btnBuild.classList.toggle('pip', !!(next && g.canAfford(next.upgrade)));
  }

  _renderHints(g, h) {
    const hints = [];
    if (h.night) {
      hints.push(['Space','Stoke', g.cd.stoke<=0 && g.fuel>=8]);
      hints.push(['Click','Flare', h.flareCD<=0]);
      if (h.kindled.some(k=>k.type==='warden')) hints.push(['R-click','Rally', true]);
    } else {
      hints.push(['WASD','Move', true]);
      hints.push(['Click/E','Gather', true]);
      const nearH = Math.hypot(g.player.x-g.world.hearth.x, g.player.y-g.world.hearth.y) < 118;
      hints.push(['F','Feed', nearH && g.inv.wood>0]);
    }
    hints.push(['B','Build', true]);
    const key = hints.map(x=>x[0]+x[1]+(x[2]?1:0)).join(',');
    if (key === this._hintKey) return; this._hintKey = key;
    this.el.actions.innerHTML = hints.map(([k,l,hot]) =>
      `<div class="hint ${hot?'hot':'cool'}"><kbd>${k}</kbd> ${l}</div>`).join('');
  }

  // ---- share card (drawn on the dawn screen canvas) ----
  drawShareCard(canvas, g) {
    const ctx = canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    // warm gradient bg
    const bg = ctx.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,'#2a1608'); bg.addColorStop(0.5,'#7a2e0f'); bg.addColorStop(1,'#ffb861');
    ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
    // sun
    const sg = ctx.createRadialGradient(W*0.5,H*0.95,20,W*0.5,H*0.95,H*0.9);
    sg.addColorStop(0,'rgba(255,240,200,0.9)'); sg.addColorStop(0.4,'rgba(255,170,90,0.5)'); sg.addColorStop(1,'rgba(255,120,60,0)');
    ctx.fillStyle=sg; ctx.fillRect(0,0,W,H);
    // title
    ctx.textAlign='center'; ctx.fillStyle='#fff4e0';
    ctx.font='700 46px Cinzel, serif';
    ctx.fillText('The First Dawn', W/2, 84);
    ctx.font='500 20px Inter, sans-serif'; ctx.fillStyle='rgba(255,240,220,0.9)';
    ctx.fillText('I kept the fire alive, and the world woke up.', W/2, 120);
    // stats
    const s = g.stats;
    const stats = [
      ['Days held', s.days || g.time.day],
      ['Kindled thawed', s.kindled],
      ['Hollow banished', s.wisps],
      ['Deadwood gathered', s.wood],
    ];
    ctx.font='700 15px Inter, sans-serif';
    const bx = 90, bw = (W-180)/4;
    stats.forEach(([label,val],i) => {
      const x = bx + bw*i + bw/2;
      ctx.fillStyle='rgba(0,0,0,0.28)'; roundRect(ctx, bx+bw*i+8, 168, bw-16, 96, 12); ctx.fill();
      ctx.fillStyle='#fff4e0'; ctx.font='800 34px Inter, sans-serif';
      ctx.fillText(String(val), x, 214);
      ctx.fillStyle='rgba(255,240,220,0.8)'; ctx.font='600 13px Inter, sans-serif';
      ctx.fillText(label, x, 244);
    });
    // footer
    ctx.fillStyle='rgba(255,240,220,0.85)'; ctx.font='600 16px Inter, sans-serif';
    ctx.fillText('EMBERWAKE', W/2, 316);
    ctx.font='500 13px Inter, sans-serif'; ctx.fillStyle='rgba(255,240,220,0.6)';
    ctx.fillText(`world seed ${g.seed}${g.daily?' · daily':''} — can you bring back the dawn?`, W/2, 342);
  }
}

function roundRect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
