// fx.js — camera, screen shake, pooled particles, cached-gradient lighting, colour lerp.

// ---------- colour utilities (grayscale -> colour progression) ----------
export function hexToRgb(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
}
export function lerpColor(coldHex, warmHex, t) {
  const a = hexToRgb(coldHex), b = hexToRgb(warmHex);
  const r = Math.round(a[0]+(b[0]-a[0])*t), g = Math.round(a[1]+(b[1]-a[1])*t), bl = Math.round(a[2]+(b[2]-a[2])*t);
  return `rgb(${r},${g},${bl})`;
}
export function grayOf(hex, keep = 0.15) {
  const [r,g,b] = hexToRgb(hex);
  const l = Math.round(0.299*r + 0.587*g + 0.114*b);
  // desaturate toward luminance, then darken slightly for the "cold dead world" look
  const rr = Math.round((l + (r-l)*keep) * 0.7), gg = Math.round((l + (g-l)*keep) * 0.72), bb = Math.round((l + (b-l)*keep) * 0.8);
  return `rgb(${rr},${gg},${bb})`;
}

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.shake = 0; this.sx = 0; this.sy = 0; }
  follow(tx, ty, vw, vh, world, dt) {
    // smooth follow
    this.x += (tx - this.x) * Math.min(1, dt * 6);
    this.y += (ty - this.y) * Math.min(1, dt * 6);
    // clamp to world
    this.x = Math.max(vw/2, Math.min(world.w - vw/2, this.x));
    this.y = Math.max(vh/2, Math.min(world.h - vh/2, this.y));
    // shake
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      const m = this.shake * 12;
      this.sx = (Math.random()*2-1) * m; this.sy = (Math.random()*2-1) * m;
    } else { this.sx = this.sy = 0; }
  }
  addShake(a) { this.shake = Math.min(1.2, this.shake + a); }
  get ox() { return this.x - innerWidth/2 + this.sx; }
  get oy() { return this.y - innerHeight/2 + this.sy; }
}

// ---------- particles (pooled) ----------
export class Particles {
  constructor(max = 900) {
    this.max = max; this.pool = [];
    for (let i = 0; i < max; i++) this.pool.push({ active:false });
    this.head = 0;
  }
  spawn(x, y, opts = {}) {
    const p = this.pool[this.head]; this.head = (this.head + 1) % this.max;
    p.active = true; p.x = x; p.y = y;
    const ang = opts.ang ?? Math.random()*Math.PI*2;
    const spd = opts.spd ?? (20 + Math.random()*60);
    p.vx = opts.vx ?? Math.cos(ang)*spd; p.vy = opts.vy ?? Math.sin(ang)*spd;
    p.life = p.maxLife = opts.life ?? (0.4 + Math.random()*0.6);
    p.size = opts.size ?? (2 + Math.random()*3);
    p.color = opts.color ?? '#ffb861';
    p.grav = opts.grav ?? 0; p.glow = opts.glow ?? true; p.fade = opts.fade ?? true;
  }
  burst(x, y, n, opts = {}) { for (let i = 0; i < n; i++) this.spawn(x, y, opts); }
  update(dt) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx*dt; p.y += p.vy*dt; p.vy += p.grav*dt;
      p.vx *= 0.98; p.vy *= 0.98;
    }
  }
  draw(ctx, cam) {
    ctx.save();
    for (const p of this.pool) {
      if (!p.active) continue;
      const a = p.fade ? Math.max(0, p.life/p.maxLife) : 1;
      ctx.globalAlpha = a;
      if (p.glow) { ctx.globalCompositeOperation = 'lighter'; }
      else { ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.ox, p.y - cam.oy, p.size * (p.fade ? (0.4+0.6*a) : 1), 0, Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ---------- lighting (cached sprites, no occlusion — ADR-1) ----------
export class Lighting {
  constructor() {
    this.overlay = document.createElement('canvas');
    this.octx = this.overlay.getContext('2d');
    this.mask = this._makeMaskSprite(256);
    this.glowCache = {};
    this.w = this.h = 0;
  }
  resize(w, h) { this.w = w; this.h = h; this.overlay.width = w; this.overlay.height = h; }
  _makeMaskSprite(size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.96)');
    grad.addColorStop(0.8, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0,0,size,size);
    return c;
  }
  _glowSprite(color) {
    if (this.glowCache[color]) return this.glowCache[color];
    const size = 256, c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    grad.addColorStop(0, color); grad.addColorStop(0.5, color.replace('rgb','rgba').replace(')',',0.35)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0,0,size,size);
    this.glowCache[color] = c; return c;
  }
  // lights: [{x,y,r,warm?}] in screen space. darkness: 0..1 overlay strength. tint: rgb string.
  render(ctx, lights, darkness, tint) {
    if (this.w !== innerWidth || this.h !== innerHeight) this.resize(innerWidth, innerHeight);
    const o = this.octx;
    o.globalCompositeOperation = 'source-over';
    o.clearRect(0,0,this.w,this.h);
    o.fillStyle = tint;
    o.globalAlpha = darkness;
    o.fillRect(0,0,this.w,this.h);
    // punch out lights
    o.globalCompositeOperation = 'destination-out';
    o.globalAlpha = 1;
    for (const L of lights) {
      const d = L.r * 2;
      o.drawImage(this.mask, L.x - L.r, L.y - L.r, d, d);
    }
    o.globalCompositeOperation = 'source-over';
    // draw overlay onto main
    ctx.drawImage(this.overlay, 0, 0);
    // warm additive bloom on top of the light cores
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.warm) continue;
      const spr = this._glowSprite(L.warm);
      const d = L.r * 1.15;
      ctx.globalAlpha = L.bloom ?? 0.4;
      ctx.drawImage(spr, L.x - d/2, L.y - d/2, d, d);
    }
    ctx.restore();
  }
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax-bx, ay-by); }
