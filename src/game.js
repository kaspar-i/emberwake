// game.js — the world simulation & all gameplay systems for Act I.
import { TUNE, TIERS, KINDLED, BUILDABLES, DAY_PLAN, DAWN_GIFTS, GUIDE, MEMORIES, RESOURCES } from './content.js';
import { generateWorld } from './world.js';
import { clamp, dist } from './fx.js';
import { makeRNG } from './rng.js';

const PHASE = { DAY:'day', NIGHT:'night' };
const GATHER_RANGE = 74, STATUE_RANGE = 60, HEARTH_RANGE = 118, WOOD_TO_FUEL = 7;

export class Game {
  constructor({ seed, daily, input, particles, camera, audio, ui, onWin, onSave }) {
    this.seed = seed >>> 0; this.daily = !!daily;
    this.input = input; this.particles = particles; this.camera = camera;
    this.audio = audio; this.ui = ui; this.onWin = onWin; this.onSave = onSave;
    this.rng = makeRNG(this.seed ^ 0x9e3779b9);
    this.flags = new Set();
    this.paused = false;
    this._reset();
  }

  _reset() {
    this.world = generateWorld(this.seed);
    const h = this.world.hearth;
    this.player = { x: h.x - 40, y: h.y + 40, fx: 1, fy: 0, anim: 0 };
    this.inv = { wood: 6, emberstone: 0 };
    this.tierIndex = 0;
    this.fuel = 55;
    this.radius = TIERS[0].radius;
    this.encroach = 0;
    this.worldColor = 0.12;
    this.time = { day: 1, phase: PHASE.DAY, t: 0, dusk: false };
    this.kindled = [];
    this.wisps = [];
    this.wards = [];
    this.memories = [
      { x: h.x - 210, y: h.y + 140, text: MEMORIES[0], revealed:false, used:false },
    ];
    this.buffs = { gather: 0 };
    this.cd = { stoke: 0, flare: 0, feed: 0, lowfuel: 0, memHint: 0 };
    this.autoGather = null;      // {node} one unit per click
    this.gatherProgress = 0;
    this.rallyPoint = null;
    this.pendingClimax = false;  // set when Hearth reached
    this.climaxNight = false;
    this.climaxFailed = false;
    this.won = false;
    this.stats = { days:0, wood:0, kindled:0, wisps:0, stokes:0, seed:this.seed };
    this.autosaveTimer = 0;
  }

  get tier() { return TIERS[this.tierIndex]; }
  get maxFuel() { return this.tier.maxFuel; }

  // ---- story helper: fire a guide line once ----
  flag(name) { if (this.flags.has(name)) return false; this.flags.add(name); return true; }
  guideOnce(name, text) { if (this.flag(name)) this.ui.guide(text); }

  // =====================================================================
  update(dt) {
    if (this.paused || this.won) return;
    dt = Math.min(dt, 0.05); // clamp (paranoia; loop already clamps)
    this._tickTimers(dt);
    this._movePlayer(dt);
    this._interact(dt);
    this._hearthFuel(dt);
    this._kindled(dt);
    this.tickNodes(dt);
    this._time(dt);
    if (this.time.phase === PHASE.NIGHT) this._night(dt);
    this._radius(dt);
    this._memories(dt);
    this._objective();
    this._autosave(dt);
  }

  _tickTimers(dt) {
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.buffs.gather = Math.max(0, this.buffs.gather - dt);
    this.player.anim += dt;
  }

  _movePlayer(dt) {
    const i = this.input; let dx = 0, dy = 0;
    if (i.down('a') || i.down('arrowleft')) dx -= 1;
    if (i.down('d') || i.down('arrowright')) dx += 1;
    if (i.down('w') || i.down('arrowup')) dy -= 1;
    if (i.down('s') || i.down('arrowdown')) dy += 1;
    // pointer drag / click-hold to move (touch + mouse), when no keys pressed
    if (!dx && !dy && i.pointer.down && (i.pointer.moved || i.pointer.held > 0.12)) {
      const tx = i.pointer.x + this.camera.ox, ty = i.pointer.y + this.camera.oy;
      const d = dist(this.player.x, this.player.y, tx, ty);
      if (d > 12) { dx = (tx-this.player.x)/d; dy = (ty-this.player.y)/d; }
    }
    if (dx || dy) {
      const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      this.player.x = clamp(this.player.x + dx*TUNE.playerSpeed*dt, 20, this.world.w-20);
      this.player.y = clamp(this.player.y + dy*TUNE.playerSpeed*dt, 20, this.world.h-20);
      this.player.fx = dx; this.player.fy = dy; this.player.moving = true;
    } else this.player.moving = false;

    // stoke (Space) — surge the light, push back the dark
    if (i.justPressed(' ')) this.tryStoke();
    // rally warden (right click)
    if (i.pointer.rightClicked) {
      this.rallyPoint = { x: i.pointer.x + this.camera.ox, y: i.pointer.y + this.camera.oy, t: 5 };
    }
    if (this.rallyPoint) { this.rallyPoint.t -= dt; if (this.rallyPoint.t <= 0) this.rallyPoint = null; }
  }

  _nearestNode(range) {
    let best = null, bd = range;
    for (const n of this.world.nodes) {
      if (n.amount <= 0) continue;
      const d = dist(n.x, n.y, this.player.x, this.player.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  _nearestStatue(range) {
    let best = null, bd = range;
    for (const s of this.world.statues) {
      if (s.thawed || !s.revealed) continue;
      const d = dist(s.x, s.y, this.player.x, this.player.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  _interact(dt) {
    const i = this.input, night = this.time.phase === PHASE.NIGHT;
    const node = this._nearestNode(GATHER_RANGE);
    const statue = this._nearestStatue(STATUE_RANGE);
    const mem = this.memories.find(m => m.revealed && !m.used && dist(m.x,m.y,this.player.x,this.player.y) < STATUE_RANGE);

    // NIGHT: tap = flare. DAY: tap = interact. (holding/dragging moves instead.)
    if (i.pointer.tap) {
      if (night) this._flare();
      else if (statue) this._thaw(statue);
      else if (mem) this._warmMemory(mem);
      else if (node) this.autoGather = { node };
    }
    // E always interacts
    if (i.justPressed('e')) {
      if (statue) this._thaw(statue);
      else if (mem) this._warmMemory(mem);
      else if (node) this.autoGather = { node };
    }
    // feed (F) near hearth
    const nearHearth = dist(this.player.x, this.player.y, this.world.hearth.x, this.world.hearth.y) < HEARTH_RANGE;
    if ((i.down('f')) && nearHearth && this.inv.wood > 0 && this.fuel < this.maxFuel - WOOD_TO_FUEL*0.5) {
      this.cd.feed -= dt;
      if (this.cd.feed <= 0) {
        this.cd.feed = 0.11;
        this.inv.wood--; this.fuel = Math.min(this.maxFuel, this.fuel + WOOD_TO_FUEL);
        const h = this.world.hearth;
        this.particles.burst(h.x, h.y-10, 3, { color:'#ffab55', spd:60, life:0.5, grav:-40 });
        if (this.cd.feed <= 0) {}
        this.audio.feed();
        this.guideOnce('firstFeed', GUIDE.firstFeed);
        this.ui.flashResource('wood');
      }
    }

    // gather progress (hold E, or one unit per click)
    const gHeld = i.down('e') && node;
    if (this.autoGather && (!this.autoGather.node || this.autoGather.node.amount <= 0)) this.autoGather = null;
    if (gHeld || this.autoGather) {
      const target = gHeld ? node : this.autoGather.node;
      if (target && dist(target.x, target.y, this.player.x, this.player.y) < GATHER_RANGE + 8) {
        const rate = (this.buffs.gather > 0 ? 1.6 : 1) / TUNE.gatherTime;
        this.gatherProgress += rate * dt;
        if (this.gatherProgress >= 1) {
          this.gatherProgress = 0;
          this._harvest(target);
          if (this.autoGather) this.autoGather = null; // one unit per click
        }
      } else { this.gatherProgress = 0; this.autoGather = null; }
    } else this.gatherProgress = 0;
  }

  _harvest(node) {
    node.amount--;
    if (node.type === 'wood') { this.inv.wood++; this.stats.wood++; this.ui.flashResource('wood'); }
    else { this.inv.emberstone++; this.ui.flashResource('emberstone'); }
    if (node.amount <= 0) node.cd = TUNE.nodeRespawn;
    const col = node.type === 'wood' ? '#c79a63' : '#ff9a4d';
    this.particles.burst(node.x, node.y, 8, { color: col, spd:70, life:0.5, grav:120 });
    this.audio.gather(); this.audio.pickup();
    this.guideOnce('firstGather', GUIDE.firstGather);
  }

  _thaw(s) {
    const def = KINDLED[s.kind];
    if (this.kindled.length >= TUNE.kindledCap) { this.ui.toast('Your fire can hold no more Kindled.', 'bad'); return; }
    if (this.fuel < (def.thaw.fuel||0) || this.inv.emberstone < (def.thaw.emberstone||0)) {
      this.ui.toast(`Need ${def.thaw.fuel} warmth${def.thaw.emberstone?` + ${def.thaw.emberstone} emberstone`:''} to thaw.`, 'bad'); return;
    }
    this.fuel -= def.thaw.fuel||0; this.inv.emberstone -= def.thaw.emberstone||0;
    s.thawed = true;
    this.kindled.push({ type:s.kind, x:s.x, y:s.y, tx:s.x, ty:s.y, state:'idle', target:null, prog:0, glow:0 });
    this.stats.kindled++;
    this.particles.burst(s.x, s.y, 40, { color:'#bfe3ff', spd:130, life:0.9 });
    this.particles.burst(s.x, s.y, 30, { color:'#ffd27a', spd:90, life:1.1 });
    this.audio.thaw(); this.camera.addShake(0.3);
    this.guideOnce('firstKindled', GUIDE.firstKindled);
  }

  _warmMemory(m) {
    m.used = true;
    this.audio.memory();
    this.worldColor = Math.min(1, this.worldColor + 0.05);
    this.ui.memory(m.text);
    this.guideOnce('memoryFirst', GUIDE.memoryFirst);
  }

  tryStoke() {
    if (this.cd.stoke > 0 || this.fuel < TUNE.stokeCost) return false;
    this.fuel -= TUNE.stokeCost;
    this.encroach = Math.max(0, this.encroach - TUNE.stokeSurge);
    this.cd.stoke = TUNE.stokeCooldown; this.stats.stokes++;
    const h = this.world.hearth;
    this.particles.burst(h.x, h.y, 26, { color:'#ffd27a', spd:120, life:0.6 });
    this.camera.addShake(0.25); this.audio.stoke();
    for (const w of this.wisps) if (dist(w.x,w.y,h.x,h.y) < this.radius) w.hp -= 26;
    this.guideOnce('firstStoke', "Good. Push it back. The dark hates a bright circle.");
    return true;
  }

  feedBurst() { // for the on-screen Feed button (touch-friendly)
    const nearHearth = dist(this.player.x, this.player.y, this.world.hearth.x, this.world.hearth.y) < HEARTH_RANGE;
    if (!nearHearth) { this.ui.toast('Stand by the fire to feed it.', 'bad'); return; }
    let fed = 0;
    while (this.inv.wood > 0 && this.fuel < this.maxFuel - WOOD_TO_FUEL*0.5 && fed < 8) {
      this.inv.wood--; this.fuel = Math.min(this.maxFuel, this.fuel + WOOD_TO_FUEL); fed++;
    }
    if (fed) { const h=this.world.hearth; this.particles.burst(h.x,h.y-10,fed*2,{color:'#ffab55',spd:70,life:0.5,grav:-40});
      this.audio.feed(); this.guideOnce('firstFeed', GUIDE.firstFeed); this.ui.flashResource('wood'); }
    else if (this.fuel >= this.maxFuel - WOOD_TO_FUEL*0.5) this.ui.toast('The fire is full.', '');
    else this.ui.toast('No deadwood to feed.', 'bad');
  }

  _flare() {
    if (this.cd.flare > 0) return;
    this.cd.flare = TUNE.flareCooldown;
    const px = this.player.x, py = this.player.y;
    const tx = this.input.pointer.x + this.camera.ox, ty = this.input.pointer.y + this.camera.oy;
    const ang = Math.atan2(ty - py, tx - px);
    const fx = px + Math.cos(ang) * Math.min(TUNE.flareRange, dist(px,py,tx,ty));
    const fy = py + Math.sin(ang) * Math.min(TUNE.flareRange, dist(px,py,tx,ty));
    this.flareFx = { x:fx, y:fy, t:0.35 };
    this.particles.burst(fx, fy, 34, { color:'#ffe1a0', spd:170, life:0.5 });
    this.audio.flare(); this.camera.addShake(0.2);
    for (const w of this.wisps) if (dist(w.x,w.y,fx,fy) < TUNE.flareRadius) { w.hp -= 40; }
  }

  _hearthFuel(dt) {
    const night = this.time.phase === PHASE.NIGHT;
    let burn = 2.0 * this.tier.burnMul * (night ? 2.0 : 1.0);
    if (this.blizzard) burn *= 1.5;
    this.fuel = Math.max(0, this.fuel - burn * dt);
    if (this.fuel <= this.maxFuel * 0.18 && this.cd.lowfuel <= 0) {
      this.cd.lowfuel = 8; this.audio.warn();
      this.guideOnce('lowFuel', GUIDE.lowFuel);
      if (!this.flags.has('lowFuel')) {}
    }
  }

  _kindled(dt) {
    const night = this.time.phase === PHASE.NIGHT;
    const h = this.world.hearth;
    for (const k of this.kindled) {
      const def = KINDLED[k.type];
      k.glow = Math.min(1, k.glow + dt*2);
      if (k.type === 'gatherer') {
        if (night) { // shelter by the hearth at night
          this._moveKin(k, h.x + Math.cos(k.x)*40, h.y + 30, def.moveSpeed, dt); k.state='shelter'; continue;
        }
        // find a wood node within operating range
        if (!k.target || k.target.amount <= 0) {
          let best=null, bd=760;
          for (const n of this.world.nodes) {
            if (n.type!=='wood'||n.amount<=0) continue;
            const d = dist(n.x,n.y,h.x,h.y); if (d<bd){bd=d;best=n;}
          }
          k.target = best; k.prog = 0;
        }
        if (k.target) {
          const d = dist(k.x,k.y,k.target.x,k.target.y);
          if (d > 30) { this._moveKin(k, k.target.x, k.target.y, def.moveSpeed, dt); k.state='move'; }
          else {
            k.state='work';
            if (this.fuel > 0) {
              this.fuel = Math.max(0, this.fuel - def.upkeep*dt);
              k.prog += dt / (TUNE.gatherTime*1.4);
              if (k.prog >= 1) { k.prog=0; k.target.amount--; this.inv.wood++; this.stats.wood++;
                this.particles.burst(k.target.x,k.target.y,4,{color:'#c79a63',spd:50,life:0.4,grav:100});
                if (k.target.amount<=0) k.target.cd = TUNE.nodeRespawn;
                this.ui.flashResource('wood');
              }
            }
          }
        } else { this._moveKin(k, h.x+60, h.y-40, def.moveSpeed*0.5, dt); k.state='idle'; }
      } else { // warden
        if (night) {
          let tgt = null, bd = 520;
          const rp = this.rallyPoint;
          for (const w of this.wisps) {
            const ref = rp ? rp : this.player;
            const d = dist(w.x,w.y, ref.x, ref.y);
            if (d < bd) { bd = d; tgt = w; }
          }
          if (tgt) {
            const d = dist(k.x,k.y,tgt.x,tgt.y);
            if (d > def.range) this._moveKin(k, tgt.x, tgt.y, def.moveSpeed, dt);
            else { tgt.hp -= def.attackDPS*dt; k.state='fight';
              if (this.fuel>0) this.fuel = Math.max(0,this.fuel - def.upkeep*dt);
              if (Math.random()<0.3) this.particles.spawn(tgt.x,tgt.y,{color:'#ffd27a',spd:60,life:0.3});
            }
          } else if (rp) { this._moveKin(k, rp.x, rp.y, def.moveSpeed, dt); k.state='move'; }
          else { this._moveKin(k, h.x-50, h.y+20, def.moveSpeed*0.6, dt); k.state='guard'; }
        } else { this._moveKin(k, h.x-60, h.y+40, def.moveSpeed*0.5, dt); k.state='rest'; }
      }
    }
  }
  _moveKin(k, tx, ty, spd, dt) {
    const d = dist(k.x,k.y,tx,ty); if (d < 1) return;
    k.x += (tx-k.x)/d * spd * dt; k.y += (ty-k.y)/d * spd * dt;
  }

  // ---- day/night cycle ----
  _time(dt) {
    const t = this.time; t.t += dt;
    if (t.phase === PHASE.DAY) {
      t.dusk = t.t > TUNE.dayLength - TUNE.duskWarn;
      if (t.dusk && this.flag('dusk_'+t.day)) {
        this.ui.nightBanner('day', this.climaxNight ? 'The long night is coming' : 'Night is coming', 'Keep the circle bright');
        if (this.climaxNight) this.ui.guide(GUIDE.climaxDusk);
        else this.guideOnce('duskFirst', GUIDE.duskFirst);
      }
      if (t.t >= TUNE.dayLength) this._toNight();
    } else {
      if (t.t >= TUNE.nightLength) this._toDawn();
    }
  }

  _toNight() {
    const t = this.time; t.phase = PHASE.NIGHT; t.t = 0; t.dusk = false;
    this.wisps = []; this.encroach = 0;
    // director: intensity & twist
    const plan = DAY_PLAN[Math.min(t.day, DAY_PLAN.length) - 1] || DAY_PLAN[DAY_PLAN.length-1];
    this.nightIntensity = this.climaxNight ? 1.7 : (plan.calm ? 0 : plan.intensity);
    this.nightTwist = this.climaxNight ? 'warden' : plan.twist;
    this.blizzard = this.nightTwist === 'blizzard';
    this.tideAngle = this.nightTwist === 'tide' ? this.rng.range(0, Math.PI*2) : null;
    this.wispTimer = 0;
    this.ui.nightBanner('night', this.climaxNight ? 'The Long Night' : `Night ${t.day}`,
      this.nightIntensity===0 ? 'Rest. Tonight is quiet.' : 'Stoke · Flare · Hold the light');
    this.audio.setAmbientMood(0.1);
  }

  _toDawn() {
    const t = this.time;
    // climax resolution
    if (this.climaxNight) {
      if (!this.climaxFailed) { this._win(); return; }
      this.climaxFailed = false; // retry next night, still climax
      this.ui.guide("The night broke us, but not the fire. We hold again tomorrow.");
    }
    t.phase = PHASE.DAY; t.t = 0; t.day++; this.stats.days++;
    this.wisps = [];
    this.audio.setAmbientMood(0.9);
    // reveal onboarding statue + memory after first night
    if (t.day === 2) {
      const s = this.world.statues[0]; if (s) { s.revealed = true; this.ui.objective(''); this.ui.guide(GUIDE.firstStatue); }
      this.memories[0].revealed = true;
      this.guideOnce('firstDawn', GUIDE.firstDawn);
    } else {
      this._dawnGift();
    }
    // set climax for next night if Hearth reached
    if (this.pendingClimax && !this.climaxNight) { this.climaxNight = true; }
    // small colour creep each dawn
    this.worldColor = Math.min(0.9, this.worldColor + 0.015);
    this.ui.nightBanner('day', `Day ${t.day}`, 'The circle held.');
    this.onSave && this.onSave();
  }

  _dawnGift() {
    const total = DAWN_GIFTS.reduce((s,g)=>s+g.weight,0);
    let r = this.rng.range(0,total), pick = DAWN_GIFTS[0];
    for (const g of DAWN_GIFTS) { if (r < g.weight) { pick = g; break; } r -= g.weight; }
    if (pick.id === 'cache') { const n = this.rng.int(8,16); this.inv.wood += n; this.ui.toast(`Dawn gift: +${n} deadwood`, 'good'); }
    else if (pick.id === 'ore') { const n = this.rng.int(3,6); this.inv.emberstone += n; this.ui.toast(`Dawn gift: +${n} emberstone`, 'good'); }
    else if (pick.id === 'statue') {
      const s = this.world.statues.find(s => !s.revealed && !s.thawed);
      if (s) { s.revealed = true; this.ui.toast('A new frozen friend appears in the light.', 'good'); }
      else { this.inv.wood += 10; this.ui.toast('Dawn gift: +10 deadwood', 'good'); }
    }
  }

  // ---- night tug-of-war ----
  _night(dt) {
    const h = this.world.hearth;
    // dark presses the radius inward
    this.encroach += TUNE.encroachRate * this.nightIntensity * (this.blizzard?1.35:1) * dt;
    // spawn wisps
    if (this.nightIntensity > 0) {
      this.wispTimer -= dt;
      const interval = 1.5 / (0.4 + this.nightIntensity);
      if (this.wispTimer <= 0) {
        this.wispTimer = interval;
        const count = 1 + (Math.random() < this.nightIntensity - 1 ? 1 : 0);
        for (let c=0;c<count;c++) this._spawnWisp();
      }
    }
    // update wisps
    for (const w of this.wisps) {
      const d = dist(w.x,w.y,h.x,h.y);
      const inLight = d < this.radius;
      // light damage
      if (inLight) w.hp -= TUNE.lightDPS * dt;
      for (const wd of this.wards) if (dist(w.x,w.y,wd.x,wd.y) < 120) w.hp -= TUNE.lightDPS*1.2*dt;
      // move toward hearth (slower in light)
      const spd = TUNE.wispSpeed * (inLight ? 0.45 : 1) * (0.8 + this.nightIntensity*0.25);
      w.x += (h.x-w.x)/d * spd * dt; w.y += (h.y-w.y)/d * spd * dt;
      w.wob += dt*6;
      if (d < 46) { // reached the hearth
        w.dead = true;
        if (this.fuel > 0) { this.fuel = Math.max(0, this.fuel - TUNE.wispDamage); this.audio.hurt(); this.camera.addShake(0.3); }
        else { this.encroach += 30; if (this.inv.wood>0) this.inv.wood = Math.max(0,this.inv.wood-2);
          if (this.climaxNight) this.climaxFailed = true; this.camera.addShake(0.5); this.audio.hurt(); }
        this.particles.burst(h.x,h.y,10,{color:'#7b6cff',spd:80,life:0.4});
      }
      if (w.hp <= 0) { w.dead = true; this.stats.wisps++;
        this.particles.burst(w.x,w.y,12,{color:'#cbb8ff',spd:90,life:0.5}); this.audio.wispHit(); }
    }
    this.wisps = this.wisps.filter(w => !w.dead);
    if (this.flareFx) { this.flareFx.t -= dt; if (this.flareFx.t<=0) this.flareFx=null; }
  }

  _spawnWisp() {
    const h = this.world.hearth;
    let ang = this.rng.range(0, Math.PI*2);
    if (this.tideAngle != null) ang = this.tideAngle + this.rng.range(-0.7,0.7);
    const r = this.radius + this.rng.range(180, 340);
    const x = clamp(h.x + Math.cos(ang)*r, 20, this.world.w-20);
    const y = clamp(h.y + Math.sin(ang)*r, 20, this.world.h-20);
    this.wisps.push({ x, y, hp: 18 + this.nightIntensity*10, wob: Math.random()*6 });
  }

  _radius(dt) {
    const fuelFactor = 0.55 + 0.45 * (this.fuel / this.maxFuel);
    let target = this.tier.radius * fuelFactor - this.encroach;
    target = Math.max(58, target);
    this.radius += (target - this.radius) * Math.min(1, dt * 5);
  }

  _memories(dt) {
    const m = this.memories[0];
    if (m && m.revealed && !m.used && this.cd.memHint <= 0 && !this.flags.has('memHintShown')) {
      const d = dist(m.x,m.y,this.player.x,this.player.y);
      if (d < 260) { this.flags.add('memHintShown'); this.ui.toast('A cold cinder hums nearby — warm it? (E)', 'good'); }
    }
  }

  // ---- build actions ----
  canAfford(cost) { return Object.entries(cost||{}).every(([k,v]) => (k==='fuel'?this.fuel:this.inv[k]||0) >= v); }
  pay(cost) { for (const [k,v] of Object.entries(cost||{})) { if (k==='fuel') this.fuel-=v; else this.inv[k]-=v; } }

  nextTier() { return TIERS[this.tierIndex+1] || null; }

  doBuild(id) {
    if (id === 'upgrade') return this._upgrade();
    const b = BUILDABLES.find(x => x.id === id); if (!b) return false;
    if (!this.canAfford(b.cost)) { this.ui.toast('Not enough to build that.', 'bad'); return false; }
    this.pay(b.cost);
    if (b.action === 'ward') {
      this.wards.push({ x:this.player.x, y:this.player.y });
      this.particles.burst(this.player.x,this.player.y,20,{color:'#ffd27a',spd:90,life:0.7});
      this.guideOnce('wardPlaced', GUIDE.wardPlaced); this.audio.build();
    } else if (b.action === 'broth') {
      this.buffs.gather = 32; this.audio.build(); this.ui.toast('Emberbroth: gathering faster!', 'good');
    } else if (b.action === 'reveal') {
      let n=0; for (const s of this.world.statues) if (!s.revealed && !s.thawed && dist(s.x,s.y,this.world.hearth.x,this.world.hearth.y) < 1400) { s.revealed=true; n++; }
      for (const o of this.world.nodes) if (o.type==='ore') o.hint=true;
      this.audio.build(); this.ui.toast(n?`Revealed ${n} frozen friend(s).`:'Emberstone veins glow across the dark.', 'good');
    }
    return true;
  }

  _upgrade() {
    const next = this.nextTier(); if (!next) return false;
    if (!this.canAfford(next.upgrade)) { this.ui.toast('Not enough to grow the fire.', 'bad'); return false; }
    this.pay(next.upgrade);
    this.tierIndex++;
    this.worldColor = Math.max(this.worldColor, [0.12,0.32,0.52,0.72][this.tierIndex]);
    this.fuel = Math.min(this.maxFuel, this.fuel + 20);
    this.audio.upgrade(); this.camera.addShake(0.4);
    const h = this.world.hearth;
    this.particles.burst(h.x,h.y,50,{color:'#ffd27a',spd:150,life:1.1});
    const lines = { torch:GUIDE.tierTorch, campfire:GUIDE.tierCampfire, hearth:GUIDE.tierHearth };
    this.ui.guide(lines[this.tier.id] || 'The fire grows.');
    if (this.tier.id === 'hearth') this.pendingClimax = true;
    return true;
  }

  _win() {
    this.won = true;
    this.time.phase = PHASE.DAY; this.time.t = 0;
    this.audio.dawn();
    this.dawnAnim = 0;
    this.onWin && this.onWin(this.stats);
  }

  _objective() {
    let s = '';
    const next = this.nextTier();
    if (this.time.phase === PHASE.NIGHT) {
      s = this.climaxNight ? '<b>Hold the Long Night.</b> Stoke, flare, and keep the circle until dawn.'
                           : '<b>Survive the night.</b> Keep the fire fed and stoked.';
    } else if (this.fuel < this.maxFuel*0.25) s = 'Your fire is low — <b>gather deadwood and press F</b> by the hearth to feed it.';
    else if (!this.flags.has('firstFeed')) s = 'Gather deadwood, then stand by the fire and press <b>F</b> to feed it.';
    else if (this.world.statues[0]?.revealed && !this.world.statues[0]?.thawed) s = 'A friend is frozen nearby — walk to it and <b>thaw</b> it.';
    else if (this.tier.id === 'hearth') s = this.climaxNight ? '<b>Hold the Long Night to bring the First Dawn.</b>' : 'Prepare — the Long Night is near. Build <b>Wards</b> (B).';
    else if (next) {
      const need = Object.entries(next.upgrade).map(([k,v]) => { const have = k==='fuel'?this.fuel:this.inv[k]||0; return have<v?`${v-Math.floor(have)} ${RESOURCES[k]?.name||k}`:null; }).filter(Boolean);
      s = need.length ? `Toward <b>${next.name}</b>: gather ${need.join(', ')}.` : `Press <b>B</b> to grow your fire into a <b>${next.name}</b>.`;
    }
    this.ui.objective(s);
  }

  _autosave(dt) {
    this.autosaveTimer += dt;
    if (this.autosaveTimer > 12) { this.autosaveTimer = 0; this.onSave && this.onSave(); }
  }

  // ---- HUD snapshot ----
  hud() {
    return {
      wood: this.inv.wood, emberstone: this.inv.emberstone,
      fuel: this.fuel, maxFuel: this.maxFuel, tier: this.tier,
      day: this.time.day, phase: this.time.phase, tOfDay: this.time.t / (this.time.phase===PHASE.DAY?TUNE.dayLength:TUNE.nightLength),
      dusk: this.time.dusk, kindled: this.kindled, night: this.time.phase===PHASE.NIGHT,
      lowFuel: this.fuel < this.maxFuel*0.18, climax: this.climaxNight,
      flareCD: this.cd.flare, flareMax: TUNE.flareCooldown,
    };
  }

  // ---- serialize / hydrate ----
  serialize() {
    return {
      seed: this.seed, daily: this.daily,
      player: { x:this.player.x, y:this.player.y },
      inv: this.inv, tierIndex: this.tierIndex, fuel: this.fuel, worldColor: this.worldColor,
      time: this.time, flags: [...this.flags],
      nodes: this.world.nodes.map(n => ({ a:n.amount, c:n.cd })),
      statues: this.world.statues.map(s => ({ r:s.revealed, t:s.thawed })),
      kindled: this.kindled.map(k => ({ type:k.type, x:k.x, y:k.y })),
      wards: this.wards, memories: this.memories.map(m => ({ r:m.revealed, u:m.used })),
      pendingClimax: this.pendingClimax, climaxNight: this.climaxNight, stats: this.stats,
    };
  }
  hydrate(d) {
    if (!d || d.seed == null) return false;
    this.seed = d.seed >>> 0; this.daily = !!d.daily; this._reset();
    this.player.x = d.player.x; this.player.y = d.player.y;
    this.inv = d.inv; this.tierIndex = d.tierIndex; this.fuel = d.fuel; this.worldColor = d.worldColor;
    this.time = d.time; this.flags = new Set(d.flags||[]);
    d.nodes?.forEach((n,i)=>{ if(this.world.nodes[i]){ this.world.nodes[i].amount=n.a; this.world.nodes[i].cd=n.c; } });
    d.statues?.forEach((s,i)=>{ if(this.world.statues[i]){ this.world.statues[i].revealed=s.r; this.world.statues[i].thawed=s.t; } });
    this.kindled = (d.kindled||[]).map(k => ({ type:k.type, x:k.x, y:k.y, tx:k.x, ty:k.y, state:'idle', target:null, prog:0, glow:1 }));
    this.wards = d.wards||[]; (d.memories||[]).forEach((m,i)=>{ if(this.memories[i]){ this.memories[i].revealed=m.r; this.memories[i].used=m.u; } });
    this.pendingClimax = d.pendingClimax; this.climaxNight = d.climaxNight; this.stats = d.stats||this.stats;
    this.radius = this.tier.radius;
    return true;
  }

  // node respawn tick (call in update via _time? put here for clarity, called each frame)
  tickNodes(dt) {
    for (const n of this.world.nodes) if (n.amount<=0 && n.cd>0 && this.time.phase===PHASE.DAY) { n.cd-=dt; if (n.cd<=0) n.amount = n.max; }
  }
}
