// ROCKK STYLE - fireworks effects: definitions, preview particle simulation
// and helpers shared by the preview player and the timeline editor.
import { hexToRgb } from './convert.js';

export const EFFECTS = [
  { id: 'burst', label: 'Esplosione classica', sl: 'Particelle LSL', defaults: { count: 36, size: 0.45, speed: 9, life: 1.6, spread: 0.6, gravity: 3, duration: 1.4 } },
  { id: 'multicolor', label: 'Esplosione multicolore', sl: '3 esplosioni LSL', defaults: { count: 36, size: 0.45, speed: 9, life: 1.7, spread: 0.6, gravity: 3, duration: 1.6 } },
  { id: 'cascade', label: 'Esplosione a cascata', sl: '4 esplosioni LSL', defaults: { count: 28, size: 0.4, speed: 8, life: 1.5, spread: 0.7, gravity: 3, duration: 1.8 } },
  { id: 'starRain', label: 'Pioggia di stelle', sl: 'Particelle LSL', defaults: { count: 48, size: 0.35, speed: 4, life: 2.2, spread: 2.2, gravity: 2, duration: 2.2 } },
  { id: 'fountain', label: 'Fontana luminosa', sl: 'Particelle LSL', defaults: { count: 56, size: 0.35, speed: 12, life: 1.8, spread: 0.4, gravity: 9, duration: 2.4 } },
  { id: 'comet', label: 'Cometa', sl: 'Particelle LSL', defaults: { count: 40, size: 0.5, speed: 15, life: 1.7, spread: 0.15, gravity: 1.5, duration: 1.8 } },
  { id: 'spiral', label: 'Spirale', sl: 'Particelle LSL', defaults: { count: 64, size: 0.38, speed: 7, life: 2.0, spread: 0.5, gravity: 0, duration: 2.0 } },
  { id: 'ring', label: 'Anello', sl: 'Particelle LSL', defaults: { count: 48, size: 0.4, speed: 8, life: 1.7, spread: 0.3, gravity: 1.5, duration: 1.8 } },
  { id: 'wave', label: 'Onda luminosa', sl: 'Particelle LSL', defaults: { count: 56, size: 0.35, speed: 5, life: 2.0, spread: 0.8, gravity: 0.5, duration: 2.0 } },
  { id: 'trails', label: 'Scie colorate', sl: 'Particelle LSL', defaults: { count: 28, size: 0.5, speed: 10, life: 2.0, spread: 0.5, gravity: 2.5, duration: 2.0 } },
  { id: 'sparkles', label: 'Scintille', sl: 'Particelle LSL', defaults: { count: 56, size: 0.3, speed: 1, life: 1.6, spread: 1.4, gravity: 0.4, duration: 1.8 } },
  { id: 'aerial', label: 'Esplosione aerea', sl: 'Particelle LSL', defaults: { count: 44, size: 0.55, speed: 11, life: 2.1, spread: 1.0, gravity: 2.2, duration: 2.0 } },
  { id: 'sync', label: 'Esplosioni sincronizzate', sl: '3 esplosioni LSL', defaults: { count: 32, size: 0.45, speed: 9, life: 1.6, spread: 0.6, gravity: 3, duration: 1.6 } },
];

export const EFFECT_MAP = Object.fromEntries(EFFECTS.map((e) => [e.id, e]));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = [[255, 110, 90], [255, 214, 92], [90, 220, 160], [90, 170, 255], [200, 120, 255], [255, 120, 190]];

// Expand high level effects into simple ones (mirrors the server compiler).
export function expandFx(fx) {
  const base = fx.position || { x: 0, y: 0, z: 0 };
  const rgb = fx.colorRgb || hexToRgb(fx.color || '#ffd65c');
  const type = fx.type || 'burst';
  if (type === 'multicolor') {
    return [0, 1, 2].map((i) => ({ ...fx, type: 'burst', colorRgb: PALETTE[(i * 2 + 1) % PALETTE.length], delay: i * 0.15 }));
  }
  if (type === 'cascade') {
    return [0, 1, 2, 3].map((i) => ({
      ...fx, type: 'burst', colorRgb: rgb, delay: i * 0.25,
      position: { x: base.x + (i - 1.5) * 1.6, y: base.y + 1.5, z: base.z },
      count: Math.max(6, Math.round((fx.count || 24) / 2)),
    }));
  }
  if (type === 'sync') {
    return [-6, 0, 6].map((dx) => ({ ...fx, type: 'burst', colorRgb: rgb, position: { x: base.x + dx, y: base.y, z: base.z } }));
  }
  return [{ ...fx, colorRgb: rgb }];
}

// Build deterministic particles for one simple fx cue (relative times).
export function spawnParticles(fx, seed = 1) {
  const rng = mulberry32(seed * 7919 + 13);
  const p0 = fx.position || { x: 0, y: 0, z: 0 };
  const rgb = fx.colorRgb || hexToRgb(fx.color || '#ffd65c');
  const count = Math.max(1, Math.round(fx.count || 30));
  const speed = Number(fx.speed ?? 9);
  const life = Number(fx.life ?? 1.6);
  const spread = Number(fx.spread ?? 0.6);
  const gravity = Number(fx.gravity ?? 3);
  const size = Number(fx.size ?? 0.4);
  const dur = Number(fx.duration ?? 1.4);
  const type = fx.type || 'burst';
  const parts = [];
  const rnd = (a, b) => a + (b - a) * rng();

  const add = (t0, l, x, y, z, vx, vy, vz, c, s, trail = 1, twinkle = 0) => {
    parts.push({ t0, life: l, x, y, z, vx, vy, vz, g: gravity, r: c[0], gr: c[1], b: c[2], size: s, trail, twinkle });
  };

  if (type === 'burst' || type === 'aerial') {
    const yOff = type === 'aerial' ? 4 : 0;
    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const v = speed * rnd(0.55, 1.05);
      add(0, life * rnd(0.65, 1.05), p0.x, p0.y + yOff, p0.z, Math.cos(a) * s * v * (type === 'aerial' ? 1.3 : 1), u * v + (type === 'aerial' ? 2 : 0), Math.sin(a) * s * v, rgb, size * rnd(0.7, 1.2));
    }
  } else if (type === 'trails') {
    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const v = speed * rnd(0.6, 1);
      add(0, life * rnd(0.7, 1), p0.x, p0.y, p0.z, Math.cos(a) * s * v, u * v, Math.sin(a) * s * v, rgb, size * rnd(0.8, 1.1), 3.5);
    }
  } else if (type === 'starRain') {
    for (let i = 0; i < count; i++) {
      const t0 = rng() * Math.max(0.2, dur - 1);
      add(t0, life * rnd(0.7, 1.1), p0.x + rnd(-spread * 2, spread * 2), p0.y + rnd(2, 5), p0.z, rnd(-1, 1) * 0.6, -speed * rnd(0.4, 0.9), 0, rgb, size * rnd(0.7, 1.1), 1.6, 1);
    }
  } else if (type === 'fountain') {
    for (let i = 0; i < count; i++) {
      const t0 = rng() * dur * 0.75;
      add(t0, life * rnd(0.6, 1), p0.x + rnd(-0.2, 0.2), p0.y, p0.z, rnd(-1, 1) * spread * 3.2, speed * rnd(0.75, 1.05) * 0.6, rnd(-1, 1) * spread * 1.5, rgb, size * rnd(0.7, 1.1), 2.2);
    }
  } else if (type === 'comet') {
    const n = 1;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < count; i++) {
        const t0 = rng() * 0.12 + (i / count) * 0.35;
        add(t0, rnd(0.35, 0.7), p0.x + rnd(-0.12, 0.12), p0.y, p0.z, rnd(-1, 1) * spread * 4, speed * rnd(1.15, 1.45), 0, rgb, size * rnd(0.6, 1.1), 4.2);
      }
    }
  } else if (type === 'spiral') {
    const arms = 3;
    for (let i = 0; i < count; i++) {
      const arm = i % arms;
      const a = (arm / arms) * Math.PI * 2 + rng() * 0.15;
      const radial = rnd(0.5, 1.0) * speed * 0.7;
      const tangent = speed * 0.8 * (0.35 + rng() * 0.3);
      add(0, life * rnd(0.7, 1), p0.x, p0.y, p0.z, Math.cos(a) * radial - Math.sin(a) * tangent, Math.sin(a) * radial + Math.cos(a) * tangent, 0, rgb, size * rnd(0.7, 1.1), 2.2);
    }
  } else if (type === 'ring') {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const v = speed * rnd(0.75, 1.0);
      add(0, life * rnd(0.75, 1), p0.x + Math.cos(a) * 0.4, p0.y + Math.sin(a) * 0.4, p0.z, Math.cos(a) * v, Math.sin(a) * v, 0, rgb, size * rnd(0.75, 1.1), 2);
    }
  } else if (type === 'wave') {
    for (let i = 0; i < count; i++) {
      const t = i / count - 0.5;
      const x = t * (8 + spread * 6);
      add(0, life * rnd(0.7, 1), p0.x + x, p0.y + Math.sin(t * Math.PI * 4) * 1.4, p0.z, t * speed * 0.6, Math.cos(t * Math.PI * 4) * 0.8, 0, rgb, size * rnd(0.7, 1.1), 1.4, 1);
    }
  } else {
    // sparkles
    for (let i = 0; i < count; i++) {
      add(rng() * dur * 0.6, life * rnd(0.6, 1), p0.x + rnd(-spread * 2.2, spread * 2.2), p0.y + rnd(-spread * 1.6, spread * 1.6), p0.z, rnd(-0.4, 0.4), rnd(-0.2, 0.3), 0, rgb, size * rnd(0.5, 1.0), 0.3, 1);
    }
  }
  return parts;
}

// Compile an fx cue into preview particles (absolute times).
export function fxCueParticles(cue, seedBase = 1) {
  const out = [];
  const subs = expandFx({ ...(cue.fx || {}), position: cue.fx && cue.fx.position });
  subs.forEach((sub, i) => {
    const delay = Number(sub.delay) || 0;
    const parts = spawnParticles(sub, seedBase * 131 + i);
    for (const p of parts) {
      out.push({ ...p, t0: cue.start + delay + p.t0 });
    }
  });
  return out;
}
