// ROCKK STYLE - preview renderer (canvas 2D)
// Draws layers, morphs and fireworks in a sky view. This is the browser
// preview; the in-world receiver renders the compiled show in Second Life.
import { hexToRgb, resample, clamp } from './convert.js';
import { fxCueParticles } from './fx.js';

export function projectDuration(project) {
  let end = 0;
  for (const c of project.timeline || []) {
    const d = c.kind === 'fx' ? Number(c.fx && c.fx.duration) || 1.4 : Number(c.duration) || 0;
    end = Math.max(end, (Number(c.start) || 0) + d);
  }
  return Math.max(2, Math.ceil(end));
}

function easeInOut(v) { return v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; }

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fxCache = new Map();
    this.stars = [];
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 140; i++) this.stars.push({ x: rnd(), y: rnd() * 0.8, r: rnd() * 1.3 + 0.3, a: rnd() * 0.6 + 0.2 });
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(140, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.w = w; this.h = h; this.dpr = dpr;
    this.ppm = Math.min(w / 38, h / 25);
    this.cx = w / 2;
    this.cy = h * 0.54;
  }

  _proj(x, y, z) {
    const persp = clamp(1 / (1 + (z || 0) * 0.025), 0.35, 2.2);
    const s = this.ppm * persp;
    return { x: this.cx + x * s, y: this.cy - y * s, s, persp };
  }

  drawBackground() {
    const { ctx, w, h } = this;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#03040c');
    g.addColorStop(0.62, '#0a1030');
    g.addColorStop(1, '#1c1030');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const s of this.stars) {
      ctx.globalAlpha = s.a;
      ctx.fillStyle = '#cfe0ff';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const hg = ctx.createRadialGradient(w / 2, h * 1.05, 10, w / 2, h * 1.05, w * 0.7);
    hg.addColorStop(0, 'rgba(120, 80, 200, 0.28)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
  }

  // Draw one constellation of points.
  drawPoints(points, o) {
    const { ctx, ppm } = this;
    if (!points || !points.length || o.alpha <= 0.005) return;
    const rad = (o.rot || 0) * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const stretch = o.stretchY || 1;
    const half = (o.width || 10) / 2;
    const override = o.useOrig ? null : hexToRgb(o.color || '#ffd65c');
    const revealCount = o.progress == null ? points.length : Math.ceil(points.length * clamp(o.progress, 0, 1));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < revealCount; i++) {
      const p = points[i];
      const lx = p[0] * half;
      const ly = p[1] * stretch * half;
      const rx = lx * cos - ly * sin;
      const ry = lx * sin + ly * cos;
      const pr = this._proj((o.x || 0) + rx, (o.y || 0) + ry, (o.z || 0) + Math.sin(i * 1.7 + (o.t || 0)) * (o.depth || 0));
      const size = (o.pointSize || 0.16) * ppm * pr.s / ppm * pr.persp * 1.6;
      const [r, g, b] = override || [p[2], p[3], p[4]];
      let a = o.alpha;
      if (o.sparkle) a *= 0.55 + 0.45 * Math.sin((o.t || 0) * 14 + i * 2.3);
      if (a <= 0.01) continue;
      const rr = Math.max(1.1, size * 2.2);
      ctx.globalAlpha = clamp(a * 0.22, 0, 1);
      ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, rr, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(0.8, size * 0.75), 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = clamp(a * 0.85, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(0.5, size * 0.28), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawLayerStatic(layer, o = {}) {
    if (!layer || layer.visible === false) return;
    this.drawPoints(layer.points, {
      x: o.x ?? layer.position.x, y: o.y ?? layer.position.y, z: o.z ?? layer.position.z,
      width: (layer.width || 10) * (o.scaleMul || 1),
      stretchY: layer.stretchY || 1,
      rot: (o.rot || 0), depth: layer.depth || 0,
      alpha: (o.alpha ?? 1) * (layer.opacity ?? 1),
      color: layer.color, useOrig: layer.useOriginalColors !== false,
      pointSize: layer.pointSize || 0.16,
      progress: o.progress, sparkle: o.sparkle, t: o.t || 0,
    });
  }

  drawFxParticles(parts, t, alphaMul = 1) {
    const { ctx, ppm } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const age = t - p.t0;
      if (age < 0 || age > p.life) continue;
      const k = age / p.life;
      const x = p.x + p.vx * age;
      const y = p.y + p.vy * age - 0.5 * p.g * age * age;
      const z = p.z + p.vz * age;
      let a = Math.pow(1 - k, 1.25) * alphaMul;
      if (p.twinkle) a *= 0.45 + 0.55 * Math.abs(Math.sin(age * 22 + i * 1.3));
      if (a <= 0.01) continue;
      const pr = this._proj(x, y, z);
      if (p.trail > 0.05) {
        const tx = x - p.vx * 0.055 * p.trail;
        const ty = y - (p.vy - p.g * age) * 0.055 * p.trail;
        const pt = this._proj(tx, ty, z - p.vz * 0.055 * p.trail);
        ctx.globalAlpha = clamp(a * 0.55, 0, 1);
        ctx.strokeStyle = `rgb(${p.r | 0},${p.gr | 0},${p.b | 0})`;
        ctx.lineWidth = Math.max(1, p.size * ppm * 0.35 * pr.persp);
        ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pr.x, pr.y); ctx.stroke();
      }
      const rad = Math.max(1, p.size * ppm * 0.55 * pr.persp * (0.6 + 0.4 * (1 - k)));
      ctx.globalAlpha = clamp(a * 0.25, 0, 1);
      ctx.fillStyle = `rgb(${p.r | 0},${p.gr | 0},${p.b | 0})`;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, rad * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.beginPath(); ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, rad * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _partsFor(cue, idx) {
    const key = cue.id + '|' + JSON.stringify(cue.fx || {});
    if (!this.fxCache.has(key)) {
      this.fxCache.set(key, fxCueParticles(cue, idx + 1));
      if (this.fxCache.size > 120) this.fxCache.delete(this.fxCache.keys().next().value);
    }
    return this.fxCache.get(key);
  }

  // Render the whole timeline at time t.
  renderStory(project, t) {
    const layers = new Map((project.layers || []).map((l) => [l.id, l]));
    const tl = project.timeline || []; for (let i = 0; i < tl.length; i++) {
      payCue(this, tl[i], layers, t, project, i);
    }
  }

  clear() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
}

function payCue(stage, cue, layers, t, project, idx = 0) {
  const start = Number(cue.start) || 0;
  if (cue.kind === 'fx') {
    const fxDur = Number(cue.fx && cue.fx.duration) || 1.4; const fxLife = Number(cue.fx && cue.fx.life) || 2.2; if (t < start - 0.05 || t > start + fxDur + fxLife + 1.2) return; const parts = stage._partsFor(cue, idx);
    stage.drawFxParticles(parts, t);
    return;
  }
  if (cue.kind === 'morph') {
    const a = layers.get(cue.layerId), b = layers.get(cue.layerId2);
    const dur = Math.max(0.25, Number(cue.duration) || 2);
    if (!a || !b || t < start || t > start + dur) return;
    const k = clamp((t - start) / dur, 0, 1);
    const e = easeInOut(k);
    const count = clamp(Math.max(24, Math.min(64, (project.receiver && project.receiver.maxPoints) || 32)), 8, 64);
    const pa = resample(a.points || [], count), pb = resample(b.points || [], count);
    if (!pa.length || !pb.length) return;
    const mixed = pa.map((p, i) => {
      const q = pb[i];
      return [
        p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e,
        p[2] + (q[2] - p[2]) * e, p[3] + (q[3] - p[3]) * e, p[4] + (q[4] - p[4]) * e,
      ];
    });
    const alpha = clamp(k / 0.12, 0, 1) * clamp((1 - k) / 0.12 + 0.35, 0, 1);
    stage.drawPoints(mixed, {
      x: a.position.x + (b.position.x - a.position.x) * e,
      y: a.position.y + (b.position.y - a.position.y) * e,
      z: a.position.z + (b.position.z - a.position.z) * e,
      width: (a.width + (b.width - a.width) * e) * 0.98,
      stretchY: 1,
      rot: (a.rotation || 0) + ((b.rotation || 0) - (a.rotation || 0)) * e,
      depth: a.depth || 0, alpha, color: a.color, useOrig: true,
      pointSize: a.pointSize || 0.16, t: 0,
    });
    return;
  }
  // layer
  const layer = layers.get(cue.layerId);
  if (!layer || layer.visible === false) return;
  const dur = Math.max(0.25, Number(cue.duration) || 4);
  if (t < start || t > start + dur) return;
  const local = t - start;
  const k = clamp(local / dur, 0, 1);
  const fadeIn = Math.max(0, Number(cue.fadeIn) || 0);
  const fadeOut = Math.max(0, Number(cue.fadeOut) || 0);
  let alpha = 1;
  if (fadeIn > 0) alpha *= clamp(local / fadeIn, 0, 1);
  if (fadeOut > 0) alpha *= clamp((dur - local) / fadeOut, 0, 1);
  let progress = null, sparkle = false, scaleMul = 1;
  const move = cue.move || { dx: 0, dy: 0, dz: 0 };
  const e = easeInOut(k);
  if (cue.animIn === 'progressive') progress = clamp(local / (dur * 0.55), 0, 1);
  if (cue.animIn === 'sparkle') sparkle = true;
  if (cue.animIn === 'grow') scaleMul = 0.15 + 0.85 * clamp(local / Math.max(0.3, dur * 0.35), 0, 1);
  if (cue.scaleTo) scaleMul *= 1 + (Number(cue.scaleTo) - 1) * e;
  let x = layer.position.x + (Number(move.dx) || 0) * e;
  let y = layer.position.y + (Number(move.dy) || 0) * e;
  let z = layer.position.z + (Number(move.dz) || 0) * e;
  const rot = (Number(layer.rotation) || 0) + (Number(cue.rotateTo) || 0) * e;
  stage.drawLayerStatic(layer, { x, y, z, alpha, progress, sparkle, t, rot, scaleMul });
}

// Render a single layer as a static preview (for the editors).
export function renderLayerPreview(stage, layer, t = 0) {
  if (!layer) return;
  stage.drawLayerStatic(layer, { alpha: 1, t, sparkle: false });
}

// Build a 1024x1024 transparent PNG of the point map, ready to upload to
// Second Life and show on the SCREEN prim (texture mode).
export function exportTexture(layer, softness = 1, watermark = '') {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'lighter';
  const pts = layer.points || [];
  const useOrig = layer.useOriginalColors !== false;
  const base = hexToRgb(layer.color || '#ffd65c');
  const half = size * 0.46;
  const aspect = Math.max(0.2, Math.min(5, layer.aspect || 1));
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i % 3 === 0 && false) continue;
    const x = size / 2 + p[0] * half;
    const y = size / 2 - (p[1] / aspect) * half;
    const [r, g, b] = useOrig ? [p[2], p[3], p[4]] : base;
    const radius = (size * 0.012 + softness * 9) * (0.8 + 0.5 * Math.sin(i * 3.1));
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.6);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, `rgba(${r | 0},${g | 0},${b | 0},0.95)`);
    grad.addColorStop(0.6, `rgba(${r | 0},${g | 0},${b | 0},0.35)`);
    grad.addColorStop(1, `rgba(${r | 0},${g | 0},${b | 0},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, radius * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (watermark) {
    // Demo version: exported texture carries a visible DEMO mark.
    ctx.font = '900 88px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(watermark, size - 30, size - 26);
    ctx.fillStyle = 'rgba(255,214,92,0.95)';
    ctx.fillText(watermark, size - 34, size - 30);
  }
  return c.toDataURL('image/png');
}
