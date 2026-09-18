// render.js — draws the world to canvas: colour-lerped terrain, entities, hearth, lighting.
import { lerpColor, grayOf, clamp, dist } from './fx.js';
import { TUNE } from './content.js';

export function drawWorld(ctx, g, lighting, particles, cam, opts = {}) {
  const W = innerWidth, H = innerHeight;
  const dawn = opts.dawn || 0;
  const cb = opts.colorblind;
  const wc = Math.max(g.worldColor, dawn);
  const ox = cam.ox, oy = cam.oy;
  const sx = x => x - ox, sy = y => y - oy;
  const hearth = g.world.hearth;
  const night = g.time.phase === 'night';

  // litness at a world point: 1 inside warm circle, fading to worldColor floor outside
  const litAt = (x, y) => {
    const d = dist(x, y, hearth.x, hearth.y);
    let l = d < g.radius ? 1 : clamp(1 - (d - g.radius) / 90, 0, 1);
    for (const wd of g.wards) if (dist(x,y,wd.x,wd.y) < 120) l = Math.max(l, 0.9);
    if (dist(x,y,g.player.x,g.player.y) < 80) l = Math.max(l, 0.7);
    return Math.max(l, wc * (cb ? 0.75 : 0.55));
  };
  const col = (cold, warm, l) => lerpColor(cb ? grayOf(warm,0.35) : cold, warm, cb ? Math.min(1,l*1.15) : l);

  // ---- ground: cold slate everywhere, warm living land inside the circle ----
  const groundWarm = '#4a3d24', groundCold = '#242832';
  // global floor warms slightly as the world wakes (worldColor)
  ctx.fillStyle = lerpColor(groundCold, groundWarm, wc*0.45 + dawn*0.5);
  ctx.fillRect(0,0,W,H);
  // warm revived land within the hearth radius (and wards)
  const paintLand = (cx, cy, r, a) => {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, `rgba(90,74,44,${a})`);
    grad.addColorStop(0.7, `rgba(74,61,36,${a*0.8})`);
    grad.addColorStop(1, 'rgba(74,61,36,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();
  };
  paintLand(sx(hearth.x), sy(hearth.y), g.radius*1.05, 0.95);
  for (const wd of g.wards) paintLand(sx(wd.x), sy(wd.y), 130, 0.7);
  // faint snow / ash speckle (cheap texture, deterministic-ish)
  ctx.save(); ctx.globalAlpha = 0.5;
  const step = 90;
  for (let gx = Math.floor(ox/step)*step; gx < ox+W+step; gx+=step)
    for (let gy = Math.floor(oy/step)*step; gy < oy+H+step; gy+=step) {
      const l = litAt(gx,gy);
      ctx.fillStyle = lerpColor('#3a3f4a', l>0.5? '#3f4a2f':'#4a4030', l);
      ctx.fillRect(sx(gx)+((gx*13)%step)/3, sy(gy)+((gy*7)%step)/3, 2.5, 2.5);
    }
  ctx.restore();

  const inView = (x,y,m=80) => x> ox-m && x< ox+W+m && y> oy-m && y< oy+H+m;

  // ---- decor (trees grow leaves as the world wakes) ----
  for (const d of g.world.decor) {
    if (!inView(d.x,d.y)) continue;
    const l = litAt(d.x,d.y);
    const X = sx(d.x), Y = sy(d.y), s = d.s;
    if (d.type === 'tree') {
      ctx.strokeStyle = col('#3a3330', '#5b4636', l); ctx.lineWidth = 4*s;
      ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y-30*s); ctx.stroke();
      // branches
      ctx.lineWidth = 2*s;
      ctx.beginPath(); ctx.moveTo(X,Y-18*s); ctx.lineTo(X-10*s,Y-28*s); ctx.moveTo(X,Y-22*s); ctx.lineTo(X+10*s,Y-30*s); ctx.stroke();
      // foliage appears with litness
      const leaf = Math.max(0, l - 0.35);
      if (leaf > 0.02) {
        ctx.globalAlpha = clamp(leaf*1.6,0,1);
        ctx.fillStyle = col('#4a5238', '#5f7d3a', l);
        ctx.beginPath(); ctx.arc(X, Y-34*s, 13*s*(0.5+leaf), 0, Math.PI*2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (d.type === 'rock') {
      ctx.fillStyle = col('#3d4048', '#6a5d4e', l);
      ctx.beginPath(); ctx.ellipse(X, Y, 12*s, 8*s, 0, 0, Math.PI*2); ctx.fill();
    } else { // shrub
      ctx.fillStyle = col('#333a33', '#4d6636', l);
      ctx.beginPath(); ctx.arc(X, Y, 7*s, 0, Math.PI*2); ctx.fill();
    }
  }

  // ---- resource nodes ----
  for (const n of g.world.nodes) {
    if (n.amount<=0 || !inView(n.x,n.y)) continue;
    const l = litAt(n.x,n.y), X=sx(n.x), Y=sy(n.y);
    if (n.type === 'wood') {
      ctx.fillStyle = col('#4a4038', '#7a5a34', l);
      for (let i=0;i<n.amount && i<4;i++){ ctx.save(); ctx.translate(X, Y-i*3); ctx.rotate((i*1.3)%1-0.5);
        ctx.fillRect(-11, -3, 22, 6); ctx.restore(); }
      ctx.strokeStyle = col('#2c2620','#5a4020',l); ctx.lineWidth=1;
    } else {
      const pulse = 0.6+0.4*Math.sin(g.player.anim*3 + n.x);
      ctx.fillStyle = col('#4a4650', '#ff9a4d', Math.max(l,0.5));
      ctx.beginPath();
      for (let i=0;i<6;i++){ const a=i/6*Math.PI*2; const r=(i%2?6:11); ctx.lineTo(X+Math.cos(a)*r, Y+Math.sin(a)*r); }
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.4*pulse*Math.max(l,0.4);
      ctx.fillStyle='#ff9a4d'; ctx.beginPath(); ctx.arc(X,Y,16,0,Math.PI*2); ctx.fill();
      ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
    }
  }

  // ---- memory embers ----
  for (const m of g.memories) {
    if (m.used || !m.revealed || !inView(m.x,m.y)) continue;
    const X=sx(m.x), Y=sy(m.y), pulse=0.5+0.5*Math.sin(g.player.anim*2.5);
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=`rgba(255,190,110,${0.5*pulse})`;
    ctx.beginPath(); ctx.arc(X,Y,10+pulse*4,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#ffcf8a'; ctx.beginPath(); ctx.arc(X,Y,4,0,Math.PI*2); ctx.fill();
  }

  // ---- statues (frozen friends) ----
  for (const s of g.world.statues) {
    if (s.thawed || !s.revealed || !inView(s.x,s.y)) continue;
    const X=sx(s.x), Y=sy(s.y), pulse=0.5+0.5*Math.sin(g.player.anim*2+X);
    ctx.fillStyle=`rgba(150,200,235,${0.85})`;
    drawCreature(ctx, X, Y, s.kind, '#bfe0f2', '#9fc8e6');
    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.3*pulse;
    ctx.fillStyle='#bfe0f2'; ctx.beginPath(); ctx.arc(X,Y-8,20,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
    // "thaw" prompt ring if near
    if (dist(s.x,s.y,g.player.x,g.player.y) < 90) ring(ctx,X,Y-8,26,'#bfe0f2');
  }

  // ---- wards ----
  for (const wd of g.wards) {
    if (!inView(wd.x,wd.y)) continue;
    const X=sx(wd.x), Y=sy(wd.y), pulse=0.6+0.4*Math.sin(g.player.anim*4);
    ctx.fillStyle='#6a5540'; ctx.fillRect(X-4, Y-4, 8, 20);
    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.6*pulse;
    ctx.fillStyle='#ffd27a'; ctx.beginPath(); ctx.arc(X,Y-10,10,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
    ctx.fillStyle='#ffe6a8'; ctx.beginPath(); ctx.arc(X,Y-10,4,0,Math.PI*2); ctx.fill();
  }

  // ---- the warmth radius ring (the contested territory, made visible) ----
  const ringX=sx(hearth.x), ringY=sy(hearth.y);
  ctx.save();
  ctx.lineWidth = 2;
  const shrinking = night && g.encroach > 4;
  ctx.strokeStyle = shrinking ? `rgba(255,120,90,${0.35+0.25*Math.sin(g.player.anim*6)})` : 'rgba(255,180,110,0.28)';
  ctx.setLineDash([10, 14]); ctx.lineDashOffset = -g.player.anim*20;
  ctx.beginPath(); ctx.arc(ringX, ringY, g.radius, 0, Math.PI*2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // ---- hearth flame ----
  drawHearth(ctx, ringX, ringY, g);

  // ---- kindled ----
  for (const k of g.kindled) {
    if (!inView(k.x,k.y)) continue;
    const X=sx(k.x), Y=sy(k.y), warm = k.type==='gatherer' ? ['#7a8a5a','#a8c06a'] : ['#5a5560','#c98a6a'];
    drawCreature(ctx, X, Y, k.type==='gatherer'?'gatherer':'warden', warm[1], warm[0]);
    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.25*k.glow;
    ctx.fillStyle = k.type==='warden'&&k.state==='fight' ? '#ff8a55' : '#ffd27a';
    ctx.beginPath(); ctx.arc(X,Y-6,16,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
  }

  // ---- wisps (the Hollow) ----
  for (const w of g.wisps) {
    if (!inView(w.x,w.y)) continue;
    const X=sx(w.x), Y=sy(w.y), wob=Math.sin(w.wob)*3;
    ctx.fillStyle='rgba(30,20,50,0.85)';
    ctx.beginPath(); ctx.ellipse(X, Y+wob, 12, 15, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(60,40,90,0.6)';
    ctx.beginPath(); ctx.ellipse(X, Y-6+wob, 8, 10, 0, 0, Math.PI*2); ctx.fill();
    // cold eyes
    ctx.fillStyle='#b9a0ff';
    ctx.beginPath(); ctx.arc(X-3,Y-4+wob,1.6,0,Math.PI*2); ctx.arc(X+3,Y-4+wob,1.6,0,Math.PI*2); ctx.fill();
  }

  // ---- flare fx ----
  if (g.flareFx) {
    const X=sx(g.flareFx.x), Y=sy(g.flareFx.y), a=g.flareFx.t/0.35;
    ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=a;
    ctx.fillStyle='#ffe6a8'; ctx.beginPath(); ctx.arc(X,Y,TUNE.flareRadius*(1.2-a*0.4),0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
  }

  // ---- player ----
  drawPlayer(ctx, sx(g.player.x), sy(g.player.y), g);
  // gather progress arc
  if (g.gatherProgress > 0.02) {
    const X=sx(g.player.x), Y=sy(g.player.y)-34;
    ctx.strokeStyle='rgba(255,210,120,0.9)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(X,Y,10,-Math.PI/2, -Math.PI/2 + g.gatherProgress*Math.PI*2); ctx.stroke();
  }

  // ---- particles ----
  particles.draw(ctx, cam);

  // ---- lighting composite ----
  const lights = [{ x: ringX, y: ringY, r: g.radius, warm: g.tier.glow.replace('#', ''), bloom: 0.55 }];
  const glowHex = tintToRgb(g.tier.glow);
  lights[0].warm = glowHex;
  for (const wd of g.wards) lights.push({ x:sx(wd.x), y:sy(wd.y), r:120, warm:'rgb(255,210,122)', bloom:0.5 });
  for (const k of g.kindled) lights.push({ x:sx(k.x), y:sy(k.y), r:56, warm:'rgb(255,200,120)', bloom:0.35 });
  lights.push({ x:sx(g.player.x), y:sy(g.player.y), r:78, warm:'rgb(255,190,110)', bloom:0.4 });
  if (g.flareFx) lights.push({ x:sx(g.flareFx.x), y:sy(g.flareFx.y), r:TUNE.flareRadius, warm:'rgb(255,230,168)', bloom:0.6 });
  for (const m of g.memories) if (m.revealed && !m.used) lights.push({ x:sx(m.x), y:sy(m.y), r:70, warm:'rgb(255,200,130)', bloom:0.4 });

  const tod = g.time.t / (night ? TUNE.nightLength : TUNE.dayLength);
  let darkness;
  if (night) darkness = clamp(0.92 - wc*0.10 - dawn*0.88, 0.06, 0.95);
  else {
    const duskAmt = g.time.dusk ? clamp((g.time.t-(TUNE.dayLength-TUNE.duskWarn))/TUNE.duskWarn,0,1) : 0;
    darkness = clamp(0.52 - wc*0.24 + duskAmt*0.35 - dawn*0.6, 0.06, 0.9);
  }
  const tint = night ? '#05070f' : '#12151f';
  lighting.render(ctx, lights, darkness, tint);
}

function tintToRgb(hex){ const h=hex.replace('#',''); return `rgb(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)})`; }

function ring(ctx,x,y,r,color){ ctx.save(); ctx.strokeStyle=color; ctx.globalAlpha=0.6; ctx.lineWidth=2; ctx.setLineDash([4,5]); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.stroke(); ctx.restore(); }

function drawHearth(ctx, x, y, g) {
  const t = g.player.anim;
  // stone ring
  ctx.fillStyle = '#2a2620';
  ctx.beginPath(); ctx.ellipse(x, y+8, 34, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#403a30';
  for (let i=0;i<8;i++){ const a=i/8*Math.PI*2; ctx.beginPath(); ctx.ellipse(x+Math.cos(a)*30, y+8+Math.sin(a)*12, 6, 5, 0,0,Math.PI*2); ctx.fill(); }
  // flame (scales with tier & fuel)
  const scale = (0.7 + g.tierIndex*0.18) * (0.6 + 0.4*(g.fuel/g.maxFuel));
  const flick = 1 + Math.sin(t*12)*0.08 + Math.sin(t*7)*0.05;
  ctx.globalCompositeOperation='lighter';
  const layers = [['#7a2a10',34],['#e2591f',26],['#ff9040',18],['#ffd27a',10],['#fff4d0',5]];
  for (const [c,r] of layers) {
    ctx.fillStyle=c;
    ctx.beginPath();
    const rr=r*scale*flick;
    ctx.moveTo(x, y-rr*1.8);
    ctx.quadraticCurveTo(x+rr, y-rr*0.4, x, y+rr*0.5);
    ctx.quadraticCurveTo(x-rr, y-rr*0.4, x, y-rr*1.8);
    ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
}

function drawCreature(ctx, x, y, kind, main, dark) {
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(x, y, 12, 8, 0, 0, Math.PI*2); ctx.fill();          // body
  ctx.fillStyle = main;
  ctx.beginPath(); ctx.arc(x+ (kind==='warden'?9:8), y-6, 5.5, 0, Math.PI*2); ctx.fill(); // head
  ctx.strokeStyle = dark; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x-8,y+6); ctx.lineTo(x-8,y+12); ctx.moveTo(x+6,y+6); ctx.lineTo(x+6,y+12); ctx.stroke(); // legs
  if (kind==='gatherer'){ // antlers
    ctx.beginPath(); ctx.moveTo(x+9,y-10); ctx.lineTo(x+7,y-16); ctx.moveTo(x+9,y-10); ctx.lineTo(x+12,y-15); ctx.stroke();
  } else { // wolf ears + tail
    ctx.fillStyle=main; ctx.beginPath(); ctx.moveTo(x+7,y-10); ctx.lineTo(x+5,y-15); ctx.lineTo(x+9,y-13); ctx.fill();
    ctx.strokeStyle=dark; ctx.beginPath(); ctx.moveTo(x-11,y-2); ctx.quadraticCurveTo(x-18,y-6,x-15,y-10); ctx.stroke();
  }
}

function drawPlayer(ctx, x, y, g) {
  const t = g.player.anim, bob = g.player.moving ? Math.sin(t*12)*2 : Math.sin(t*3)*1;
  // cloak
  ctx.fillStyle = '#3a2f45';
  ctx.beginPath(); ctx.moveTo(x, y-24+bob); ctx.lineTo(x-11, y+10+bob); ctx.lineTo(x+11, y+10+bob); ctx.closePath(); ctx.fill();
  // hood
  ctx.fillStyle = '#2c2436';
  ctx.beginPath(); ctx.arc(x, y-22+bob, 7, 0, Math.PI*2); ctx.fill();
  // carried ember (light source made visible)
  const ex = x + (g.player.fx>=0?12:-12), ey = y-4+bob;
  ctx.globalCompositeOperation='lighter';
  ctx.fillStyle='rgba(255,180,90,0.7)'; ctx.beginPath(); ctx.arc(ex,ey,8,0,Math.PI*2); ctx.fill();
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#ffe0a0'; ctx.beginPath(); ctx.arc(ex,ey,3,0,Math.PI*2); ctx.fill();
}
