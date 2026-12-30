// ROCKK STYLE - show compiler
// Turns a project (layers + timeline) into the compact text protocol
// that the in-world LSL receiver (rockk_receiver.lsl) executes.
//
// Protocol (one command per line, times in seconds, positions in meters
// relative to the receiver object, colors 0..255):
//   F <t> <kind> <x> <y> <z> <r> <g> <b> <count> <size> <speed> <life> <spread> <grav> <dur>
//   S <t> <dur> <x> <y> <z> <width> <depth> <r> <g> <b> <useOrig> <ptsHex>
//   I <t> <dur> <x> <y> <z> <width> <rotDeg> <r> <g> <b> <fadeIn> <fadeOut> <uuid>
//   H <t> <ALL|IMG|SHAPE>
//   END
//
// S points: 10 hex characters per point (x, y, r, g, b; 2 chars each,
// value 0..254, uppercase hex). x,y map 0..254 -> -1..1. Points are
// sampled to at most receiver.maxPoints (number of constellation prims).
// Hex text keeps the LSL decoder simple (no binary strings, no llOrd).

const MAX_SHOW_BYTES = 16000; // keep below the LSL script memory limit
const TIME_STEP = 0.25; // receiver tick
const DEFAULT_MAX_POINTS = 32;
const MAX_POINTS_LIMIT = 244;

const HUES = [
  [255, 214, 92], [255, 120, 60], [255, 70, 120], [190, 110, 255],
  [90, 160, 255], [80, 240, 200], [255, 255, 255], [255, 190, 40],
];

function roundTime(t) {
  return Math.round((Number(t) || 0) / TIME_STEP) * TIME_STEP;
}
function num(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}
function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
function fmt(v) {
  return String(Math.round(v * 1000) / 1000);
}
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbArr(a, fallback) {
  if (!Array.isArray(a) || a.length < 3) return fallback;
  return [clamp(num(a[0], 255), 0, 255), clamp(num(a[1], 255), 0, 255), clamp(num(a[2], 255), 0, 255)];
}

// Pick up to `max` points evenly across the list (keeps shape proportions).
function samplePoints(points, max) {
  if (!Array.isArray(points) || points.length === 0) return [];
  if (points.length <= max) return points;
  const out = [];
  const step = points.length / max;
  for (let i = 0; i < max; i++) {
    out.push(points[Math.floor(i * step + step / 2)]);
  }
  return out;
}

function fxLine(t, fx) {
  const p = fx.position || { x: 0, y: 0, z: 0 };
  const rgb = rgbArr(fx.colorRgb, hexToRgb(fx.color || '#ffd65c'));
  const kind = String(fx.type || 'burst').toUpperCase();
  const count = clamp(Math.round(num(fx.count, 24)), 1, 64);
  const size = clamp(num(fx.size, 0.4), 0.05, 4);
  const speed = clamp(num(fx.speed, 8), 0.5, 30);
  const life = clamp(num(fx.life, 1.6), 0.2, 6);
  const spread = clamp(num(fx.spread, 0.6), 0, 3);
  const grav = clamp(num(fx.gravity, 2), -5, 10);
  const dur = clamp(num(fx.duration, 1.2), 0.2, 10);
  return `F ${fmt(t)} ${kind} ${fmt(num(p.x))} ${fmt(num(p.y))} ${fmt(num(p.z))} ` +
    `${Math.round(rgb[0])} ${Math.round(rgb[1])} ${Math.round(rgb[2])} ` +
    `${count} ${fmt(size)} ${fmt(speed)} ${fmt(life)} ${fmt(spread)} ${fmt(grav)} ${fmt(dur)}`;
}

// Expand effect kinds that the receiver does not run natively into
// several plain receiver commands.
function expandFx(cue, out, warnings) {
  const fx = cue.fx || {};
  const t = roundTime(cue.start);
  const p = fx.position || { x: 0, y: 0, z: 0 };
  const rgb = rgbArr(fx.colorRgb, hexToRgb(fx.color || '#ffd65c'));
  const type = String(fx.type || 'burst').toLowerCase();

  if (type === 'multicolor') {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const c = HUES[(i * 2 + 1) % HUES.length];
      out.push(fxLine(t + i * 0.15, { ...fx, type: 'burst', colorRgb: c }));
    }
    return;
  }
  if (type === 'cascade') {
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 1.6;
      out.push(fxLine(t + i * 0.25, {
        ...fx, type: 'burst', colorRgb: rgb,
        position: { x: num(p.x) + offset, y: num(p.y) + 1.5, z: num(p.z) },
        count: Math.max(6, Math.round(num(fx.count, 24) / 2)),
      }));
    }
    return;
  }
  if (type === 'sync') {
    for (const dx of [-6, 0, 6]) {
      out.push(fxLine(t, { ...fx, type: 'burst', position: { x: num(p.x) + dx, y: num(p.y), z: num(p.z) } }));
    }
    return;
  }
  if (type === 'figure') {
    warnings.push('L effetto "figure" richiede un livello: usa un cue livello con la figura.');
    return;
  }
  const native = ['burst', 'starRain', 'fountain', 'comet', 'ring', 'spiral', 'wave', 'trails', 'sparkles', 'aerial'];
  const match = native.find((k) => k.toLowerCase() === type);
  if (!match) {
    warnings.push(`Effetto sconosciuto "${type}": uso burst.`);
    out.push(fxLine(t, { ...fx, type: 'burst' }));
    return;
  }
  out.push(fxLine(t, { ...fx, type: match.toUpperCase() }));
}

function layerCueLines(cue, layer, out, warnings, limits) {
  if (!layer) {
    warnings.push('Cue livello senza livello collegato: ignorato.');
    return;
  }
  const t = roundTime(cue.start);
  const dur = roundTime(Math.max(TIME_STEP, num(cue.duration, 4)));
  const p = layer.position || { x: 0, y: 0, z: 0 };
  const width = clamp(num(layer.width, 10), 0.5, 80);
  const depth = clamp(num(layer.depth, 0), 0, 20);
  const baseRgb = rgbArr(layer.colorRgb, hexToRgb(layer.color || '#ffd65c'));
  const useOrig = layer.useOriginalColors !== false ? 1 : 0;
  const slMode = layer.slMode === 'texture' ? 'texture' : 'points';
  const rot = Math.round(num(layer.rotation, 0));

  if (slMode === 'texture') {
    const uuid = String(layer.textureUuid || '').trim();
    if (!/^[0-9a-f-]{32,36}$/i.test(uuid)) {
      warnings.push(`Livello "${layer.name}": modalita texture senza UUID valido, uso i punti.`);
    } else {
      if (limits.textureLayersUsed) warnings.push('Solo uno schermo texture puo essere attivo: controlla i tempi.');
      limits.textureLayersUsed = true;
      const fadeIn = clamp(num(cue.fadeIn, 0.4), 0, 10);
      const fadeOut = clamp(num(cue.fadeOut, 0.4), 0, 10);
      out.push(`I ${fmt(t)} ${fmt(dur)} ${fmt(num(p.x))} ${fmt(num(p.y))} ${fmt(num(p.z))} ` +
        `${fmt(width)} ${rot} ${Math.round(baseRgb[0])} ${Math.round(baseRgb[1])} ${Math.round(baseRgb[2])} ` +
        `${fmt(fadeIn)} ${fmt(fadeOut)} ${uuid}`);
      return;
    }
  }

  if (!Array.isArray(layer.points) || layer.points.length === 0) {
    warnings.push(`Livello "${layer.name}": nessun punto. Genera i punti prima di inviare.`);
    return;
  }
  const maxPts = limits.maxPoints;
  const chosen = samplePoints(layer.points, maxPts);
  const encoded = encodePointsExact(chosen, baseRgb, useOrig === 1);
  if (layer.points.length > maxPts) {
    warnings.push(`Livello "${layer.name}": ${layer.points.length} punti ridotti a ${maxPts} (prim disponibili).`);
  }
  out.push(`S ${fmt(t)} ${fmt(dur)} ${fmt(num(p.x))} ${fmt(num(p.y))} ${fmt(num(p.z))} ` +
    `${fmt(width)} ${fmt(depth)} ${Math.round(baseRgb[0])} ${Math.round(baseRgb[1])} ${Math.round(baseRgb[2])} ` +
    `${useOrig} ${encoded}`);
}

function hex2(v) {
  return clamp(Math.round(v), 0, 254).toString(16).padStart(2, '0').toUpperCase();
}

function encodePointsExact(pts, baseRgb, useOrig) {
  let out = '';
  for (const p of pts) {
    const x = clamp(num(p[0]), -1, 1);
    const y = clamp(num(p[1]), -1, 1);
    const rgb = useOrig ? rgbArr(p.slice(2, 5), baseRgb) : baseRgb;
    out += hex2((x + 1) / 2 * 254);
    out += hex2((y + 1) / 2 * 254);
    out += hex2(rgb[0] / 255 * 254);
    out += hex2(rgb[1] / 255 * 254);
    out += hex2(rgb[2] / 255 * 254);
  }
  return out;
}

function compile(project) {
  const warnings = [];
  const layers = new Map();
  for (const l of project.layers || []) layers.set(l.id, l);
  const timeline = [...(project.timeline || [])].sort((a, b) => num(a.start) - num(b.start));

  const lines = [];
  let maxPoints = clamp(Math.round(num(project.receiver && project.receiver.maxPoints, DEFAULT_MAX_POINTS)), 1, MAX_POINTS_LIMIT);
  const limits = { maxPoints, textureLayersUsed: false };
  let duration = 0;

  for (const cue of timeline) {
    if (cue.kind === 'hide') {
      const t = roundTime(cue.start);
      lines.push(`H ${fmt(t)} ${['ALL', 'IMG', 'SHAPE'].includes(cue.target) ? cue.target : 'ALL'}`);
      duration = Math.max(duration, t);
      continue;
    }
    if (cue.kind === 'fx') {
      expandFx(cue, lines, warnings);
      duration = Math.max(duration, roundTime(cue.start) + num(cue.fx && cue.fx.duration, 1.2));
      continue;
    }
    if (cue.kind === 'morph') {
      const a = layers.get(cue.layerId);
      const b = layers.get(cue.layerId2);
      if (!a || !b) { warnings.push('Trasformazione senza livelli collegati: ignorata.'); continue; }
      if (!Array.isArray(a.points) || !a.points.length || !Array.isArray(b.points) || !b.points.length) {
        warnings.push('Trasformazione ignorata: un livello non ha punti luminosi.');
        continue;
      }
      const t = roundTime(cue.start);
      const dur = roundTime(Math.max(TIME_STEP, num(cue.duration, 2.5)));
      const p = a.position || { x: 0, y: 0, z: 0 };
      const width = clamp(num(a.width, 10), 0.5, 80);
      const rgbA = rgbArr(a.colorRgb, hexToRgb(a.color || '#ffd65c'));
      const rgbB = rgbArr(b.colorRgb, hexToRgb(b.color || '#ffd65c'));
      const origA = a.useOriginalColors !== false ? 1 : 0;
      const origB = b.useOriginalColors !== false ? 1 : 0;
      const ptsA = encodePointsExact(samplePoints(a.points, limits.maxPoints), rgbA, origA === 1);
      const ptsB = encodePointsExact(samplePoints(b.points, limits.maxPoints), rgbB, origB === 1);
      lines.push(`M ${fmt(t)} ${fmt(dur)} ${fmt(num(p.x))} ${fmt(num(p.y))} ${fmt(num(p.z))} ${fmt(width)} ` +
        `${Math.round(rgbA[0])} ${Math.round(rgbA[1])} ${Math.round(rgbA[2])} ` +
        `${Math.round(rgbB[0])} ${Math.round(rgbB[1])} ${Math.round(rgbB[2])} ${origA} ${origB} ${ptsA} ${ptsB}`);
      duration = Math.max(duration, t + dur);
      continue;
    }
    // layer
    const layer = layers.get(cue.layerId);
    layerCueLines(cue, layer, lines, warnings, limits);
    duration = Math.max(duration, roundTime(cue.start) + roundTime(Math.max(TIME_STEP, num(cue.duration, 4))));
  }

  lines.push('END');
  let text = lines.join('\n') + '\n';
  if (Buffer.byteLength(text) > MAX_SHOW_BYTES) {
    warnings.push(`Spettacolo troppo grande (${Buffer.byteLength(text)} byte, limite ${MAX_SHOW_BYTES}). Riduci i cue o i punti, oppure usa la modalita texture.`);
  }
  return {
    protocol: 'rockk-1',
    text,
    bytes: Buffer.byteLength(text),
    duration: Math.round(duration * 1000) / 1000,
    cues: lines.length - 1,
    warnings,
    maxBytes: MAX_SHOW_BYTES,
  };
}

module.exports = {
  compile, fxLine, expandFx, samplePoints, encodePointsExact,
  MAX_SHOW_BYTES, MAX_POINTS_LIMIT, DEFAULT_MAX_POINTS, TIME_STEP, hexToRgb,
};
