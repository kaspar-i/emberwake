// world.js — seeded world generation. Coarse terrain + resource nodes + frozen statues + decor.
import { makeRNG } from './rng.js';
import { dist } from './fx.js';

export const WORLD_W = 2600;
export const WORLD_H = 2000;

export function generateWorld(seed) {
  const rng = makeRNG(seed);
  const hearth = { x: WORLD_W / 2, y: WORLD_H / 2 };
  const nodes = [];
  const statues = [];
  const decor = [];

  const farFromHearth = (x, y, min) => dist(x, y, hearth.x, hearth.y) > min;
  const spread = (x, y, arr, min) => arr.every(o => dist(x, y, o.x, o.y) > min);

  // Resource nodes
  let tries = 0;
  while (nodes.filter(n => n.type === 'wood').length < 46 && tries < 4000) {
    tries++;
    const x = rng.range(80, WORLD_W - 80), y = rng.range(80, WORLD_H - 80);
    if (farFromHearth(x, y, 150) && spread(x, y, nodes, 90))
      nodes.push({ type:'wood', x, y, max: rng.int(3,5), amount:0, cd:0 });
  }
  nodes.forEach(n => n.amount = n.max);
  tries = 0;
  while (nodes.filter(n => n.type === 'ore').length < 16 && tries < 4000) {
    tries++;
    const x = rng.range(80, WORLD_W - 80), y = rng.range(80, WORLD_H - 80);
    if (farFromHearth(x, y, 320) && spread(x, y, nodes, 130)) {
      const n = { type:'ore', x, y, max: rng.int(2,3), amount:0, cd:0 }; n.amount = n.max; nodes.push(n);
    }
  }

  // Frozen statues (companions). First one fixed & close for onboarding.
  const kinds = ['gatherer','warden','gatherer','warden','gatherer'];
  statues.push({ x: hearth.x + 210, y: hearth.y - 60, kind:'gatherer', thawed:false, revealed:false });
  let si = 1;
  tries = 0;
  while (statues.length < 5 && tries < 3000) {
    tries++;
    const x = rng.range(120, WORLD_W - 120), y = rng.range(120, WORLD_H - 120);
    if (farFromHearth(x, y, 380) && spread(x, y, statues, 300)) {
      statues.push({ x, y, kind: kinds[si++ % kinds.length], thawed:false, revealed:false });
    }
  }

  // Decorative trees & rocks (trees "grow leaves" as the world wakes)
  tries = 0;
  while (decor.length < 150 && tries < 6000) {
    tries++;
    const x = rng.range(30, WORLD_W - 30), y = rng.range(30, WORLD_H - 30);
    if (farFromHearth(x, y, 90) && spread(x, y, decor, 46)) {
      const t = rng() < 0.62 ? 'tree' : (rng() < 0.7 ? 'rock' : 'shrub');
      decor.push({ x, y, type: t, s: rng.range(0.8, 1.4), seed: rng.int(0,999) });
    }
  }

  return { w: WORLD_W, h: WORLD_H, hearth, nodes, statues, decor, seed };
}
