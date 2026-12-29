// ROCKK STYLE - conversion engine (image / text / drawing -> point maps)
// All functions run in the browser. Points have the form [x, y, r, g, b]
// with x in [-1, 1], y in [-aspect, aspect] (y up), r/g/b in 0..255.

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Immagine non valida o formato non supportato.'));
    img.src = dataUrl;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('Lettura del file non riuscita.'));
    fr.readAsDataURL(file);
  });
}

// Downscale a source image to keep projects small (max 512 px side).
export async function makeSourceThumb(dataUrl, maxSide = 512) {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return { dataUrl: c.toDataURL('image/png'), w, h };
}

// Draw an image to a canvas with orientation transforms, return ImageData.
export function orientedPixels(img, maxSide, orientation = {}) {
  const rot = ((Number(orientation.rotate) || 0) % 360 + 360) % 360;
  const flipH = !!orientation.flipH;
  const flipV = !!orientation.flipV;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const sw = Math.max(1, Math.round(img.naturalWidth * scale));
  const sh = Math.max(1, Math.round(img.naturalHeight * scale));
  const swap = rot === 90 || rot === 270;
  const w = swap ? sh : sw;
  const h = swap ? sw : sh;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rot * Math.PI / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
  return { data: ctx.getImageData(0, 0, w, h).data, w, h };
}

// Core: raster pixels -> up to maxPoints points, one per grid cell.
export function samplePixels(data, w, h, opts = {}) {
  const maxPoints = clamp(Math.round(opts.maxPoints || 120), 4, 600);
  const density = clamp(opts.density ?? 0.6, 0, 1);
  const threshold = opts.threshold ?? 60;
  const contrast = opts.contrast ?? 1.2;
  const brightness = opts.brightness ?? 1;
  const alphaMin = opts.alphaMin ?? 0.25;
  const invert = !!opts.invert;
  const aspect = h / w;
  const cols = Math.max(1, Math.round(Math.sqrt(maxPoints / Math.max(0.1, aspect))));
  const rows = Math.max(1, Math.round(maxPoints / cols));
  const cellW = w / cols;
  const cellH = h / rows;
  // Density: low values keep only cells with many lit pixels, high values keep
  // thin strokes too (free drawing lines are only a few pixels wide).
  const minCoverage = (1 - density) * (1 - density) * 0.25 + 0.005;
  const pts = [];

  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const x0 = Math.floor(cx * cellW), x1 = Math.min(w, Math.ceil((cx + 1) * cellW));
      const y0 = Math.floor(cy * cellH), y1 = Math.min(h, Math.ceil((cy + 1) * cellH));
      const sx = Math.max(1, Math.floor((x1 - x0) / 10));
      const sy = Math.max(1, Math.floor((y1 - y0) / 10));
      let lit = 0, total = 0, sw = 0, ax = 0, ay = 0, sr = 0, sg = 0, sb = 0;
      for (let y = y0; y < y1; y += sy) {
        for (let x = x0; x < x1; x += sx) {
          total++;
          const i = (y * w + x) * 4;
          const a = data[i + 3] / 255;
          if (a < alphaMin) continue;
          let lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          lum = ((lum - 128) * contrast + 128) * brightness;
          lum = clamp(lum, 0, 255);
          const weight = invert ? (255 - lum) / 255 : lum / 255;
          if (weight * 255 < threshold) continue;
          const wgt = Math.max(0.001, weight * a);
          lit++;
          sw += wgt; ax += (x + 0.5) * wgt; ay += (y + 0.5) * wgt;
          sr += data[i] * wgt; sg += data[i + 1] * wgt; sb += data[i + 2] * wgt;
        }
      }
      if (lit === 0 || sw === 0) continue;
      if (total > 0 && lit / total < minCoverage) continue;
      const px = ax / sw, py = ay / sw;
      const nx = (px - w / 2) / (w / 2);
      const ny = -((py - h / 2) / (w / 2));
      pts.push([clamp(nx, -1, 1), clamp(ny, -1, 1), sr / sw, sg / sw, sb / sw]);
    }
  }
  return { points: pts, aspect, cols, rows };
}

export async function sampleImage(source, opts) {
  const img = await loadImage(source.dataUrl || source);
  const px = orientedPixels(img, opts.resolution || 96, opts.orientation || {});
  const res = samplePixels(px.data, px.w, px.h, opts);
  res.aspect = px.h / px.w;
  return res;
}

// ---------------- Text -> points ----------------
export const FONTS = [
  { id: 'Impact', label: 'Impact (forte)' },
  { id: "'Arial Black', Arial, sans-serif", label: 'Arial Black' },
  { id: 'Arial, sans-serif', label: 'Arial' },
  { id: 'Verdana, sans-serif', label: 'Verdana' },
  { id: "'Trebuchet MS', sans-serif", label: 'Trebuchet MS' },
  { id: 'Georgia, serif', label: 'Georgia' },
  { id: "'Times New Roman', serif", label: 'Times New Roman' },
  { id: "'Courier New', monospace", label: 'Courier New' },
  { id: "'Comic Sans MS', cursive", label: 'Comic Sans MS' },
];

function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text).split(/\r?\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) { out.push(''); continue; }
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = w; }
      else line = test;
    }
    if (line) out.push(line);
  }
  return out.length ? out : [''];
}

function drawSpacedLine(ctx, line, cx, y, spacing) {
  if (!spacing) { ctx.fillText(line, cx, y); ctx.strokeText(line, cx, y); return; }
  const chars = Array.from(line);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    ctx.strokeText(chars[i], x, y);
    x += widths[i] + spacing;
  }
  ctx.textAlign = 'center';
}

// Render text to a raster, then convert to points.
export function sampleText(t) {
  const text = String(t.text || 'ROCKK STYLE');
  const fontSize = 190;
  const weight = t.weight || 900;
  const font = `${weight} ${fontSize}px ${t.font || FONTS[0].id}`;
  const spacing = Number(t.spacing) || 0;
  const strokeW = Math.max(0, Number(t.strokeWidth) || 0);
  const lineH = fontSize * 1.15;

  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const maxLineW = 2000;
  const lines = wrapLines(meas, text, maxLineW - 200);
  let widest = 0;
  for (const l of lines) {
    let w = meas.measureText(l).width;
    if (spacing) w += spacing * Math.max(0, Array.from(l).length - 1);
    widest = Math.max(widest, w);
  }
  const pad = 90 + strokeW * 2;
  const cw = Math.min(2048, Math.max(64, Math.ceil(widest + pad * 2)));
  const ch = Math.max(64, Math.ceil(lines.length * lineH + pad * 2));
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  const [r, g, b] = hexToRgb(t.color || '#ffd65c');
  ctx.fillStyle = t.colorMode === 'original' ? `rgb(${r},${g},${b})` : `rgb(${r},${g},${b})`;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = strokeW;
  if (t.neon) {
    ctx.shadowColor = t.color || '#ffd65c';
    ctx.shadowBlur = Math.max(12, strokeW * 1.5);
  }
  lines.forEach((line, i) => {
    const y = pad + lineH * i + lineH / 2;
    drawSpacedLine(ctx, line, cw / 2, y, spacing);
    if (t.neon) { drawSpacedLine(ctx, line, cw / 2, y, spacing); } // brighter core
  });
  ctx.shadowBlur = 0;

  const data = ctx.getImageData(0, 0, cw, ch).data;
  const res = samplePixels(data, cw, ch, {
    maxPoints: t.maxPoints || 160,
    density: t.density ?? 0.62,
    threshold: t.threshold ?? 70,
    contrast: t.contrast ?? 1.6,
    brightness: 1,
    alphaMin: t.neon ? 0.12 : 0.3,
    colorMode: 'original',
  });
  res.aspect = ch / cw;
  res.raster = { w: cw, h: ch };
  return res;
}

// ---------------- Drawing -> points ----------------
// strokes: [{ type:'path'|'line'|'rect'|'ellipse'|'polygon'|'text', points:[{x,y}], color, width, text, fontSize }]
// coordinates are in a 1000 x 1000*? draw space (square 1000x1000, y down).
export function renderDrawing(strokes, maxSide = 640) {
  const c = document.createElement('canvas');
  c.width = maxSide; c.height = maxSide;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const k = maxSide / 1000;
  const lineWidth = (s) => Math.max(1, (s.width || 8) * k);
  for (const s of strokes) {
    if (s.hidden) continue;
    ctx.strokeStyle = s.color || '#ffffff';
    ctx.fillStyle = s.color || '#ffffff';
    ctx.lineWidth = lineWidth(s);
    const pts = (s.points || []).map((p) => ({ x: p.x * k, y: p.y * k }));
    const closed = s.type === 'rect' || s.type === 'ellipse' || s.type === 'polygon';
    if (s.type === 'text') {
      ctx.font = `${s.weight || 800} ${(s.fontSize || 90) * k}px ${s.font || FONTS[0].id}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (pts[0]) ctx.fillText(s.text || 'Testo', pts[0].x, pts[0].y);
      continue;
    }
    ctx.beginPath();
    if (pts.length === 1) { ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
    if (s.type === 'ellipse' && pts.length >= 2) {
      const [a, b] = pts;
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (closed) ctx.closePath();
    }
    ctx.stroke();
    if (s.fill && closed) { ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
  }
  return { canvas: c, ctx, data: ctx.getImageData(0, 0, maxSide, maxSide).data, w: maxSide, h: maxSide };
}

export function sampleDrawing(strokes, opts = {}) {
  const r = renderDrawing(strokes, opts.rasterSide || 512);
  const res = samplePixels(r.data, r.w, r.h, {
    maxPoints: opts.maxPoints || 160,
    density: opts.density ?? 0.6,
    threshold: opts.threshold ?? 30,
    contrast: 1,
    brightness: 1,
    alphaMin: 0.2,
  });
  res.aspect = 1;
  return res;
}

// Procedural shapes (used by the demo show and the Shapes buttons).
export function shapePoints(kind, count = 96) {
  const pts = [];
  const n = Math.max(8, count);
  if (kind === 'heart') {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x / 19, y / 19, 255, 70, 120]);
    }
  } else if (kind === 'star') {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 1 : 0.45;
      const k = Math.round(i * 5 / n) % 2;
      const rr = (i / n * 5) % 1 < 0.5 ? 1 : 0.46;
      void r; void k;
      pts.push([Math.cos(t) * rr, Math.sin(t) * rr, 255, 214, 92]);
    }
  } else if (kind === 'ring' || kind === 'circle') {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      pts.push([Math.cos(t), Math.sin(t), 90, 200, 255]);
    }
  } else if (kind === 'square') {
    const side = 4;
    for (let i = 0; i < n; i++) {
      const p = (i / n) * side;
      const e = Math.floor(p) % 4, f = p - Math.floor(p);
      const pos = [[-1 + 2 * f, -1], [1, -1 + 2 * f], [1 - 2 * f, 1], [-1, 1 - 2 * f]][e];
      pts.push([pos[0], pos[1], 120, 255, 200]);
    }
  } else if (kind === 'triangle') {
    const v = [[0, 1], [-0.95, -0.8], [0.95, -0.8]];
    for (let i = 0; i < n; i++) {
      const p = (i / n) * 3, e = Math.floor(p) % 3, f = p - Math.floor(p);
      const a = v[e], b = v[(e + 1) % 3];
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 180, 130, 255]);
    }
  } else {
    // circle
    return shapePoints('circle', count);
  }
  return pts;
}

// Resample a point list to exactly n points (evenly along the array).
export function resample(list, n) {
  const out = [];
  if (!list || list.length === 0) return out;
  for (let i = 0; i < n; i++) out.push(list[Math.floor(i * list.length / n)]);
  return out;
}
