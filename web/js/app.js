import { getLang, setLang, t, tr, fxLabel, fxSlLabel, applyStaticI18n } from './i18n.js';
import { playFxAudio, isAudioEnabled, setAudioEnabled, unlockAudio } from "./sound.js";
// ROCKK STYLE - FIREWORKS ART CREATOR - web application (vanilla JS modules)
import {
  hexToRgb, clamp, loadImage, fileToDataUrl, makeSourceThumb, sampleImage,
  sampleText, FONTS, sampleDrawing, shapePoints, resample,
} from './convert.js';
import { EFFECTS, EFFECT_MAP, fxCueParticles } from './fx.js';
import { Stage, projectDuration, exportTexture } from './preview.js';
import { fmtClock, showPanelHtml, bindShowPanel } from './showbuilder.js'; import { SCENE_BLOCKS, appendSceneBlock, buildContinuousShow, groupScenes, moveScene, deleteScene, duplicateScene, compactTimeline } from './showbuilder.js';

// ---------------------------------------------------------------- helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = (p = 'id') => p + Math.random().toString(36).slice(2, 9);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = (n) => fmtClock(n);
const roundStep = (n) => Math.round((Number(n) || 0) * 4) / 4;

function toast(msg, kind = '', ms = 3200) {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
}

const SID = localStorage.getItem('fits_sid') || (() => { const s = 's_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('fits_sid', s); return s; })();
function readHudAuth() {
  const qp = new URLSearchParams(location.search);
  const u = qp.get('u');
  if (u) { const a = { url: u, e: qp.get('e') || 'd', g: qp.get('g') || '' }; sessionStorage.setItem('fits_hud_auth', JSON.stringify(a)); return a; }
  try { return JSON.parse(sessionStorage.getItem('fits_hud_auth') || 'null'); } catch { return null; }
}
async function api(path, body) {
  try {
    const headers = { 'X-Session': state.sessionId };
    if (body) headers['Content-Type'] = 'application/json';
    const opt = body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers };
    const r = await fetch(path, opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ...j, ok: false, status: r.status, error: j.error || t('http_err', { s: r.status }) };
    return { ...j, ok: true };
  } catch { return { ok: false, error: t('server_err') }; }
}function debounce(fn, ms = 140) {
  let t = null;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// ---------------------------------------------------------------- state
function newProject(name = tr('Nuovo spettacolo','New Show')) {
  return {
    id: null, name, description: '',
    layers: [], timeline: [],
    receiver: { maxPoints: 32 },
    schedule: { startAt: '', repeat: 0 },
  };
}

const state = {
  project: newProject(),
  selected: null,
  section: 'home',
  stageMode: 'layer',
  previewTime: 0,
  playing: false,
  loop: true,
  fxSelected: 'burst',
  fxParams: { count: 36, size: 0.45, speed: 9, life: 1.6, spread: 0.6, gravity: 3, duration: 1.4, color: '#ffd65c', position: { x: 0, y: 8, z: 0 } },
  fxClock: 0,
  anim: { targetId: '', animIn: 'fade', duration: 4, fadeIn: 0.4, fadeOut: 0.4, dx: 0, dy: 0, dz: 0, rotateTo: 0, scaleTo: 1, morphDur: 2.5 },
  draw: { strokes: [], current: null, poly: [], tool: 'pencil', color: '#ffd65c', width: 10, fontSize: 92, text: 'ROCKK', editIdx: -1, fromLayerId: null },
  status: { online: false, playing: false, receiverState: 'offline' },
  lastSend: null,
  channel: localStorage.getItem('rockk_channel') || 'rockk-demo',
  key: localStorage.getItem('rockk_key') || 'rockk-demo-key',
  remoteLink: '',
  projects: [],
  sessionId: SID, cloud: false, hudAuth: readHudAuth(), demo: false,
  limits: null, showCfg: { minutes: 15, rhythm: 'dynamic', theme: 'varied', includeLayers: true, blockId: 'varied', blockDur: 60, layerId: '' },
  selectedLayer() { return this.project.layers.find((l) => l.id === this.selected) || null; },
};

// Licence limits. The backend enforces them too; here they drive the UI.
const maxPtsCap = () => (state.limits ? state.limits.maxMaxPoints : 244);
function pushCue(cue) {
  if (state.limits && state.project.timeline.length >= state.limits.maxCues) {
    toast(t('demo_cues', { n: state.limits.maxCues }), 'err', 5000);
    return false;
  }
  state.project.timeline.push(cue);
  return true;
}
function refreshDemoBanner() {
  const b = $('#demoBanner');
  if (!b) return;
  if (state.demo && state.limits) {
    const l = state.limits;
    b.hidden = false;
    b.innerHTML = t('demo_banner', { layers: l.maxLayers, dur: l.maxDuration || 60, cues: l.maxCues, pts: l.maxMaxPoints, prj: l.maxProjects });
  } else b.hidden = true;
}
async function loadLicence() {
  const ha = state.hudAuth;
  const qs = ha && ha.url ? `?u=${encodeURIComponent(ha.url)}&e=${encodeURIComponent(ha.e||'d')}&g=${encodeURIComponent(ha.g||'')}` : '';
  const r = await api('/api/health' + qs);
  if (!r.ok) return;
  state.cloud = !!r.cloud;
  state.demo = !!r.demo;
  state.limits = r.limits || null;
  refreshDemoBanner();
  await refreshProjects();
  if (state.demo && state.limits) state.project.receiver.maxPoints = Math.min(state.project.receiver.maxPoints, maxPtsCap());
  renderPanelSafe();
}const stage = new Stage($('#preview'));

// ---------------------------------------------------------------- layers
const DEFAULT_COLOR = '#ffd65c';

function baseLayer(type, name) {
  const color = DEFAULT_COLOR;
  return {
    id: uid('ly_'), type, name, visible: true,
    position: { x: 0, y: 5, z: 0 }, width: 12, depth: 0.5, rotation: 0, stretchY: 1,
    opacity: 1, pointSize: 0.16, color, colorRgb: hexToRgb(color),
    useOriginalColors: true, slMode: 'points', textureUuid: '', aspect: 1, points: [],
  };
}

function setColor(layer, hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
  layer.color = hex.toLowerCase();
  layer.colorRgb = hexToRgb(layer.color);
}

async function rebuildLayer(layer) {
  try {
    if (layer.type === 'text') {
      const r = sampleText({ ...layer.opts, color: layer.color, maxPoints: layer.opts.maxPoints });
      layer.points = r.points; layer.aspect = r.aspect; layer.aspect = r.aspect;
    } else if (layer.type === 'image') {
      const r = await sampleImage(layer.source, layer.opts);
      layer.points = r.points; layer.aspect = r.aspect;
      layer.useOriginalColors = layer.opts.colorMode !== 'custom';
    } else if (layer.type === 'draw') {
      const r = sampleDrawing(layer.strokes, layer.opts);
      layer.points = r.points; layer.aspect = 1;
    }
    layer.stale = false;
  } catch (e) {
    toast(tr('Conversione non riuscita: ','Conversion failed: ') + e.message, 'err');
  }
  updateLayerList();
}

function makeTextLayer(opts, name = null) {
  const layer = baseLayer('text', name || (tr('Testo: ','Text: ') + String(opts.text || '').slice(0, 18)));
  layer.opts = {
    text: opts.text ?? 'ROCKK STYLE', font: opts.font ?? FONTS[0].id, weight: opts.weight ?? 900,
    spacing: opts.spacing ?? 6, strokeWidth: opts.strokeWidth ?? 0, neon: opts.neon ?? true,
    density: opts.density ?? 0.62, threshold: opts.threshold ?? 70, contrast: opts.contrast ?? 1.6,
    maxPoints: opts.maxPoints ?? 140,
  };
  setColor(layer, opts.color || DEFAULT_COLOR);
  layer.width = opts.width ?? 14; layer.position = { ...(opts.position || { x: 0, y: 5, z: 0 }) };
  layer.pointSize = opts.pointSize ?? 0.18;
  const r = sampleText({ ...layer.opts, color: layer.color });
  layer.points = r.points; layer.aspect = r.aspect;
  return layer;
}

function makeShapeLayer(kind, name) {
  const layer = baseLayer('shape', name || kind);
  layer.points = shapePoints(kind, maxPtsCap());
  layer.useOriginalColors = true; layer.color = kind === 'heart' ? '#ff4d7d' : kind === 'star' ? '#ffd65c' : '#59d8ff';
  layer.colorRgb = hexToRgb(layer.color);
  layer.width = 9; layer.position = { x: 0, y: 5, z: 0 }; layer.pointSize = 0.2;
  return layer;
}

function makeDrawLayer(strokes, name = tr('Disegno','Drawing')) {
  const layer = baseLayer('draw', name);
  layer.strokes = JSON.parse(JSON.stringify(strokes));
  layer.opts = { maxPoints: 200, density: 0.6, threshold: 30, rasterSide: 512 };
  layer.useOriginalColors = false; setColor(layer, DEFAULT_COLOR);
  const r = sampleDrawing(layer.strokes, layer.opts);
  layer.points = r.points; layer.aspect = 1;
  layer.width = 11; layer.position = { x: 0, y: 5, z: 0 };
  return layer;
}

async function makeImageLayer(file) {
  const okTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!okTypes.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    toast(tr('Formato non supportato. Usa JPG, JPEG, PNG o WEBP.','Unsupported format. Use JPG, JPEG, PNG or WEBP.'), 'err'); return null;
  }
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImage(dataUrl);
  const thumb = await makeSourceThumb(dataUrl, 512);
  const layer = baseLayer('image', tr('Immagine: ','Image: ') + file.name.replace(/\.[^.]+$/, '').slice(0, 20));
  layer.source = thumb;
  layer.sourceName = file.name;
  layer.opts = {
    resolution: 96, maxPoints: 180, density: 0.55, threshold: 70, contrast: 1.25, brightness: 1,
    alphaMin: 0.35, colorMode: 'original', orientation: { rotate: 0, flipH: false, flipV: false },
  };
  setColor(layer, DEFAULT_COLOR);
  layer.width = 12; layer.position = { x: 0, y: 5, z: 0 };
  await rebuildLayer(layer);
  layer.origW = img.naturalWidth; layer.origH = img.naturalHeight;
  return layer;
}

function selectLayer(id, opts = {}) {
  state.selected = id;
  if (opts.layerMode !== false) state.stageMode = 'layer';
  state.playing = false;
  updateLayerList();
  if (opts.rerender !== false) renderPanel();
}

function addLayer(layer, select = true) {
  if (state.limits && state.project.layers.length >= state.limits.maxLayers) {
    toast(t("demo_layers",{n:state.limits.maxLayers}), 'err', 5000);
    return;
  }
  state.project.layers.push(layer);
  if (select) { state.selected = layer.id; state.stageMode = 'layer'; }
  updateLayerList();
  if (select) renderPanel(); else renderPanelSafe();
}

function layerIcon(type) {
  return { text: 'T', image: '▣', draw: '✎', shape: '★' }[type] || '•';
}

function updateLayerList() {
  const wrap = $('#layerList');
  if (!wrap) return;
  const layers = state.project.layers;
  if (!layers.length) {
    wrap.innerHTML = `<div class="note small">${t('no_layers')}</div>`;
  } else {
    wrap.innerHTML = layers.slice().reverse().map((l) => `<div class="layer-item ${l.id === state.selected ? 'sel' : ''}" data-id="${l.id}"><span class="dot" style="background:${esc(l.color)}"></span><span class="name" title="${esc(l.name)}">${layerIcon(l.type)} ${esc(l.name)}</span><span class="cnt">${(l.points || []).length} pt</span><button class="icon-btn" data-eye="${l.id}" title="${tr('Mostra/nascondi','Show/hide')}">${l.visible === false ? '\u25CC' : '\u25C9'}</button></div>`).join('');
  }
  $$('.layer-item', wrap).forEach((it) => it.addEventListener('click', (e) => { if (e.target.dataset.eye) return; selectLayer(it.dataset.id); }));
  $$('[data-eye]', wrap).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const l = state.project.layers.find((x) => x.id === b.dataset.eye); if (l) { l.visible = l.visible === false; updateLayerList(); } }));
  updateTransport();
}function updateTransport() {
  const dur = state.stageMode === 'fx' ? Number(state.fxParams.duration) + 0.5 : projectDuration(state.project);
  const slider = $('#previewTime');
  if (slider && document.activeElement !== slider) {
    slider.max = String(dur);
    slider.value = String(Math.min(dur, state.previewTime));
  }
  $$('#stageTabs button').forEach((b) => b.classList.toggle('primary', b.dataset.mode === state.stageMode));
}

// ---------------------------------------------------------------- field helpers
function field(label, inner, val = '') {
  return `<div class="field"><span>${label}${val ? `<em>${val}</em>` : ''}</span>${inner}</div>`;
}
function numFieldLf(label, lf, min, max, step, value) {
  return field(label, `<input type="number" data-lf="${lf}" data-min="${min}" data-max="${max}" min="${min}" max="${max}" step="${step}" value="${value}">`);
}
function rangeFieldLf(label, lf, min, max, step, value, unit = '') {
  return field(label, `<input type="range" data-lf="${lf}" min="${min}" max="${max}" step="${step}" value="${value}">`, `<span data-val="${lf}" data-unit="${unit}">${value}${unit}</span>`);
}
function selectFieldLf(label, lf, options, value) {
  return field(label, `<select data-lf="${lf}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`);
}

function bindLayerFields(root, layer, onChange) {
  const regen = debounce(async () => { await rebuildLayer(layer); }, 160);
  $$('[data-lf]', root).forEach((inp) => {
    const f = inp.dataset.lf;
    const handler = () => {
      let v;
      if (inp.type === 'checkbox') v = inp.checked;
      else if (inp.type === 'range' || inp.type === 'number') {
        v = Number(inp.value);
        if (!Number.isFinite(v)) return;
        if (inp.dataset.min !== undefined) v = clamp(v, Number(inp.dataset.min), Number(inp.dataset.max));
      } else v = inp.value;
      if (f.startsWith('position.')) layer.position[f.split('.')[1]] = v;
      else if (f.startsWith('opts.')) {
        const key = f.slice(5);
        if (key.startsWith('orientation.')) layer.opts.orientation[key.slice(12)] = v;
        else layer.opts[key] = v;
      } else if (f === 'color') setColor(layer, v);
      else if (f === 'textureUuid') layer.textureUuid = v.trim();
      else if (f === 'name') layer.name = v;
      else layer[f] = v;
      const valEl = root.querySelector(`[data-val="${f}"]`);
      if (valEl) { valEl.textContent = (Math.round(v * 100) / 100) + (valEl.dataset.unit || ''); }
      if (f === 'color') { const d = root.querySelector('.layer-dot'); if (d) d.style.background = layer.color; }
      if (onChange) onChange(f);
    };
    inp.addEventListener('input', handler);
    inp.addEventListener('change', handler);
  });
}

function bindingOnChange(layer) {
  return (f) => {
    // Regenerate the point map when a sampling option changes.
    if (f.startsWith('opts.') || (layer.type === 'text' && f === 'color') || f === 'strokeWidth' || f === 'neon') {
      if (layer.type === 'text' && f === 'color') layer.opts.color = layer.color;
      if (layer.type === 'text') { const r = sampleText({ ...layer.opts, color: layer.color }); layer.points = r.points; layer.aspect = r.aspect; updateLayerList(); return; }
      if (layer.type === 'image') { layer.useOriginalColors = layer.opts.colorMode !== 'custom'; layer.opts.color = layer.color; }
      if (layer.type === 'draw') layer.opts.color = layer.color;
      debouncedRebuild(layer);
    }
    if (f === 'color') layer.colorRgb = hexToRgb(layer.color);
  };
}
const rebuildTimers = new WeakMap();
function debouncedRebuild(layer) {
  clearTimeout(rebuildTimers.get(layer));
  rebuildTimers.set(layer, setTimeout(() => rebuildLayer(layer), 170));
}

function transformFields(layer) {
  const p = layer.position;
  return `<h3>${tr('Trasformazione nello spazio','3D Transform')}</h3><div class="grid">${numFieldLf(tr('Larghezza (m)','Width (m)'),'width',0.5,80,0.5,layer.width)}${numFieldLf(tr('Proporzione verticale','Vertical stretch'),'stretchY',0.2,4,0.05,layer.stretchY??1)}${numFieldLf(tr('Rotazione (\u00B0)','Rotation (\u00B0)'),'rotation',-180,180,5,layer.rotation||0)}${numFieldLf(tr('Profondit\u00E0 (m)','Depth (m)'),'depth',0,20,0.25,layer.depth||0)}${numFieldLf(tr('Dimensione punto','Point size'),'pointSize',0.03,1.5,0.02,layer.pointSize||0.16)}${numFieldLf(tr('Opacit\u00E0','Opacity'),'opacity',0,1,0.05,layer.opacity??1)}${numFieldLf(tr('X (destra / sinistra)','X (left / right)'),'position.x',-60,60,0.5,p.x)}${numFieldLf(tr('Y (altezza nel cielo)','Y (sky height)'),'position.y',-20,80,0.5,p.y)}${numFieldLf(tr('Z (profondit\u00E0)','Z (depth)'),'position.z',-30,30,0.5,p.z)}</div>`;
}
function colorFields(layer) {
  return `<div class="grid">${field(tr('Colore','Color'),`<div class="row"><input type="color" data-lf="color" value="${esc(layer.color)}" class="fix"><span class="layer-dot" style="width:22px;height:22px;border-radius:6px;background:${esc(layer.color)};display:inline-block"></span></div>`)}${field(tr('Colori','Colors'),`<label class="row fix" style="gap:6px"><input type="checkbox" data-lf="useOriginalColors" ${layer.useOriginalColors!==false?'checked':''}> ${tr("Colori originali dell'immagine / figura",'Original image / shape colors')}</label>`)}</div>`;
}
function slModeFields(layer) {
  return `<div class="grid">${selectFieldLf(tr('Modalit\u00E0 Second Life','Second Life Mode'),'slMode',[['points',tr('Punti luminosi (costellazione di prim)','Light points (prim constellation)')],['texture',tr('Texture su schermo (max dettaglio)','Screen texture (max detail)')]],layer.slMode)}${field(tr('UUID texture SL (modalit\u00E0 texture)','SL texture UUID (texture mode)'),`<input type="text" data-lf="textureUuid" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" value="${esc(layer.textureUuid||'')}">`)}</div><div class="note small">${tr(`Punti luminosi: il ricevitore usa al massimo ${state.project.receiver.maxPoints} prim (vedi PROGETTI). Texture: carica il PNG in SL e incolla l'UUID qui.`,`Light points: receiver uses up to ${state.project.receiver.maxPoints} prims (see MY PROJECTS). Texture: upload PNG to SL and paste the UUID here.`)}</div>`;
}
function layerHeader(layer) {
  return `<div class="row" style="align-items:center;margin-bottom:8px"><span class="badge gold fix">${layerIcon(layer.type)} ${esc(layer.type.toUpperCase())}</span><input type="text" data-lf="name" value="${esc(layer.name)}" aria-label="Layer name" style="flex:1 1 160px"><span class="badge fix">${(layer.points||[]).length} ${tr('punti','points')}</span></div>`;
}// ---------------------------------------------------------------- panels
const NAV = [{ id:"home", ico:"\u2302", label:"HOME", simpleLabel:"INIZIA", enLabel:"HOME", enSimple:"START", simple:true },{ id:"show", ico:"\uD83C\uDFAC", label:"SHOW 15 MIN", simpleLabel:"SPETTACOLO 15M", enLabel:"15-MIN SHOW", enSimple:"15-MIN SHOW", simple:true },{ id:"fireworks", ico:"\u2726", label:"FIREWORKS", simpleLabel:"FUOCHI", enLabel:"FIREWORKS", enSimple:"FIREWORKS", simple:true },{ id:"text", ico:"T", label:"TEXT CREATOR", simpleLabel:"SCRITTA", enLabel:"TEXT CREATOR", enSimple:"TEXT", simple:true },{ id:"image", ico:"\u25A3", label:"IMAGE CREATOR", simpleLabel:"IMMAGINE", enLabel:"IMAGE CREATOR", enSimple:"IMAGE", simple:true },{ id:"draw", ico:"\u270E", label:"FREE DRAWING", simpleLabel:"DISEGNA", enLabel:"FREE DRAWING", enSimple:"DRAW", simple:true },{ id:"animate", ico:"\u21BB", label:"ANIMATION STUDIO", enLabel:"ANIMATION STUDIO" },{ id:"colors", ico:"\u25C9", label:"COLORS", enLabel:"COLORS" },{ id:"effects", ico:"\u2727", label:"EFFECTS", enLabel:"EFFECTS" },{ id:"timeline", ico:"\u25A4", label:"TIMELINE", enLabel:"TIMELINE" },{ id:"preview", ico:"\u25B7", label:"PREVIEW", simpleLabel:"ANTEPRIMA", enLabel:"PREVIEW", enSimple:"PREVIEW", simple:true },{ id:"projects", ico:"\u25A6", label:"MY PROJECTS", simpleLabel:"PROGETTI", enLabel:"MY PROJECTS", enSimple:"PROJECTS", simple:true },{ action:"play", ico:"\u2726", label:"TRASMETTI SL", simpleLabel:"TRASMETTI IN SL", enLabel:"STREAM TO SL", enSimple:"STREAM TO SL", cls:"action-play" },{ action:"stop", ico:"\u25A0", label:"STOP", simpleLabel:"STOP", enLabel:"STOP", enSimple:"STOP", cls:"action-stop" }];
function isSimpleMode(){ return localStorage.getItem("rockk_ui_mode") !== "advanced"; }
function applyUiMode(){ const sim=isSimpleMode(); document.body.classList.toggle("simple", sim); const btn=$("#btnModeToggle"); if(btn) btn.textContent = sim ? t("btn_adv") : t("btn_simple"); }
function navLbl(n, sim){ if(getLang()==="en") return sim ? (n.enSimple||n.enLabel||n.label) : (n.enLabel||n.label); return sim ? (n.simpleLabel||n.label) : n.label; }
function renderNav(){ const nav=$("#nav"), sim=isSimpleMode(), secs=NAV.slice(0,12).filter((n)=>!sim||n.simple), acts=NAV.slice(12); nav.innerHTML = `<div class="nav-title">${sim?t("nav_steps"):t("nav_create")}</div>` + secs.map((n)=>`<button data-sec="${n.id}" class="${state.section===n.id?"active":""}" title="${navLbl(n,sim)}"><span class="ico">${n.ico}</span><span class="lbl">${navLbl(n,sim)}</span></button>`).join("") + `<div class="nav-title">${t("nav_show")}</div>` + acts.map((n)=>`<button data-act="${n.action}" class="${n.cls}" title="${navLbl(n,sim)}"><span class="ico">${n.ico}</span><span class="lbl">${navLbl(n,sim)}</span></button>`).join(""); $$("button[data-sec]",nav).forEach((b)=>b.addEventListener("click",()=>go(b.dataset.sec))); nav.querySelector("[data-act=play]").addEventListener("click",()=>playShow()); nav.querySelector("[data-act=stop]").addEventListener("click",()=>stopShow()); }function go(section) {
  state.section = section;
  state.playing = false;
  if (section === 'preview' || section === 'timeline' || section === 'show') state.stageMode = 'story';
  if (section === 'text' || section === 'image' || section === 'colors') state.stageMode = 'layer';
  $$('#nav button[data-sec]').forEach((b) => b.classList.toggle('active', b.dataset.sec === section));
  renderPanel();
}

function renderPanelSafe() { if (state.section) renderPanel(); }

function renderPanel() {
  const p = $('#panel');
  $('#stageWrap').classList.toggle('big', state.section === 'preview');
  const fn = PANELS[state.section] || PANELS.home;
  p.innerHTML = fn.html();
  fn.bind(p);
  updateTransport();
  updateLayerList();
}

// ---- HOME
const PANELS = {};

PANELS.home = { html(){ const st=state.status, linked=!!state.remoteLink, dur=projectDuration(state.project); return `<h1><b>FIRE IN THE SKY</b> <span class="badge gold">${tr("guidato","guided")}</span></h1><p class="lead">${tr("Monta il tuo spettacolo fino a 15 minuti continui, guardalo in anteprima e trasmettilo in Second Life quando vuoi.","Build your continuous fireworks show up to 15+ minutes, preview it here and stream it live to Second Life.")}</p><div class="card step-card"><h2>${tr("1. Collega Second Life","1. Connect Second Life")} <span class="badge ${st.online?"ok":""}">${st.online?"online":(linked?tr("collegato","linked"):tr("da collegare","not linked"))}</span></h2><div class="row"><div class="field" style="flex:2 1 300px"><span>${tr("Incolla la stringa <b>ROCKK1|...</b> letta in chat toccando il ricevitore in SL","Paste the <b>ROCKK1|...</b> string shown in chat when touching the SL receiver")}</span><input type="text" id="homeLink" value="${esc(state.remoteLink||"")}" placeholder="ROCKK1|https://...|channel|key"></div><div class="btns fix"><button class="btn primary" id="homeConnect">${tr("Collega","Connect")}</button></div></div><div class="note small ${linked?"ok":""}" id="homeLinkNote">${linkNote()}</div></div><div class="card step-card"><h2>${tr("2. Monta lo spettacolo o crea gli elementi","2. Build your show or create elements")}</h2><div class="btns" style="margin-bottom:10px"><button class="btn primary" data-go="show">\uD83C\uDFAC ${tr("Monta Spettacolo 15 Minuti (senza interruzioni)","Build 15-Minute Show (non-stop)")}</button><button class="btn" id="homeDemo">\u2605 ${tr("Demo rapida","Quick Demo")}</button><button class="btn" id="homeNew">+ ${tr("Progetto vuoto","Blank Project")}</button></div><div class="quick-grid"><button class="quick-btn" data-go="fireworks"><b>\u2726 ${tr("Fuochi singoli","Single Fireworks")}</b><span>${tr("Prova effetti uno per uno","Test effects one by one")}</span></button><button class="quick-btn" data-go="text"><b>T ${tr("Scritta nel cielo","Sky Text")}</b><span>${tr("Testi luminosi colorati","Glowing colored texts")}</span></button><button class="quick-btn" data-go="image"><b>\u25A3 ${tr("Immagine o Logo","Image or Logo")}</b><span>${tr("Carica foto o grafica PNG/JPG","Upload PNG/JPG art or logo")}</span></button><button class="quick-btn" data-go="draw"><b>\u270E ${tr("Disegna o Forme","Draw or Shapes")}</b><span>${tr("Cuore, stella o disegno libero","Heart, star or freehand")}</span></button></div></div><div class="card step-card"><h2>${tr("3. Anteprima e Trasmissione in SL","3. Preview & Stream to SL")}</h2><p class="small muted" style="margin:0 0 10px">${tr("Progetto","Project")}: <b>${esc(state.project.name)}</b> \u00B7 ${state.project.timeline.length} ${tr("sequenze","cues")} \u00B7 ${tr("durata","duration")} <b>${fmtT(dur)}</b></p><div class="btns"><button class="btn cyan" id="homePrev">\u25B6 ${tr("Vedi Anteprima","Watch Preview")}</button><button class="btn primary" id="homePlay">\u2726 ${tr("TRASMETTI IN SL","STREAM TO SL")}</button><button class="btn pink" id="homeStop">\u25A0 STOP IN SL</button></div></div>`; }, bind(root){ $$("[data-go]",root).forEach((b)=>b.addEventListener("click",()=>go(b.dataset.go))); $("#homeDemo",root).addEventListener("click",()=>loadDemoShow()); $("#homeNew",root).addEventListener("click",()=>newBlankProject()); $("#homePrev",root).addEventListener("click",()=>{ go("preview"); state.stageMode="story"; state.previewTime=0; state.playing=true; renderPanel(); }); $("#homePlay",root).addEventListener("click",()=>playShow()); $("#homeStop",root).addEventListener("click",()=>stopShow()); const hl=$("#homeLink",root), hn=$("#homeLinkNote",root), hc=$("#homeConnect",root); if(hc&&hl) hc.addEventListener("click",()=>connectRemoteInput(hl,hn)); if(hl) hl.addEventListener("keydown",(e)=>{ if(e.key==="Enter") connectRemoteInput(hl,hn); }); } };function fxCard(e) {
  return `<div class="effect-card ${state.fxSelected === e.id ? 'sel' : ''}" data-fx="${e.id}"><b>${esc(fxLabel(e.id, e.label))}</b><span class="badge">${esc(fxSlLabel(e.id, e.sl))}</span><div class="btns"><button class="btn sm primary" data-fire="${e.id}">${tr('Lancia ora','Launch now')}</button><button class="btn sm" data-edit="${e.id}">${tr('Modifica','Edit')}</button></div></div>`;
}
function selectFx(id, reset = true) {
  state.fxSelected = id; const def = EFFECT_MAP[id];
  if (reset) state.fxParams = { ...def.defaults, color: '#ffd65c', position: { x: 0, y: 8, z: 0 } };
}
PANELS.fireworks = {
  html() {
    return `<h1>FIREWORKS <span class="badge gold">${tr('libreria effetti','effects library')}</span></h1><p class="lead">${tr('Scegli un effetto e lancialo subito nel cielo di Second Life, oppure aggiungilo alla timeline.','Pick an effect and launch it live into Second Life, or add it to your timeline.')}</p><div class="grid">${EFFECTS.map(fxCard).join('')}</div><div class="note">${tr('In-world il ricevitore usa le particelle LSL (llParticleSystem). Per figure personalizzate usa IMAGE CREATOR o FREE DRAWING.','In-world the receiver uses LSL particles (llParticleSystem). For custom shapes use IMAGE CREATOR or FREE DRAWING.')}</div>`;
  },
  bind(root) {
    $$('[data-fx]', root).forEach((c) => c.addEventListener('click', (e) => { if (e.target.dataset.fire || e.target.dataset.edit) return; selectFx(c.dataset.fx); go('effects'); }));
    $$('[data-edit]', root).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); selectFx(b.dataset.edit); go('effects'); }));
    $$('[data-fire]', root).forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation(); const id = b.dataset.fire, def = EFFECT_MAP[id];
      const fx = { type: id, ...def.defaults, color: '#ffd65c', position: { x: 0, y: 8, z: 0 } };
      const res = await api('/api/command', { channel: state.channel, key: state.key, action: 'FX', fx });
      if (res.ok) toast(tr(`Effetto "${fxLabel(id,def.label)}" inviato a Second Life.`,`Effect "${fxLabel(id,def.label)}" sent to Second Life.`), 'ok'); else toast(res.error, 'err', 5000);
    }));
  },
};
PANELS.effects = {
  html() {
    const fx = state.fxParams, def = EFFECT_MAP[state.fxSelected], p = fx.position;
    return `<h1>EFFECTS <span class="badge gold">${esc(fxLabel(state.fxSelected, def.label))}</span></h1><p class="lead">${tr("Modifica i parametri dell'effetto, guarda l'anteprima e aggiungilo alla timeline o lancialo in-world.",'Customize effect settings, preview on the right, then add to timeline or launch in-world.')}</p><div class="card"><div class="row">${selectFieldLf(tr('Effetto','Effect'),'fx.type',EFFECTS.map((e)=>[e.id,fxLabel(e.id,e.label)]),state.fxSelected)}${field(tr('Colore','Color'),`<input type="color" data-fxsf="color" value="${fx.color}">`)}</div><div class="grid">${rangeFieldLf(tr('Numero particelle','Particles'),'count',4,64,1,fx.count)}${rangeFieldLf(tr('Dimensione','Size'),'size',0.1,1.5,0.05,fx.size,' m')}${rangeFieldLf(tr('Velocit\u00E0','Speed'),'speed',1,25,0.5,fx.speed,' m/s')}${rangeFieldLf(tr('Durata emissione','Duration'),'duration',0.25,6,0.25,fx.duration,' s')}${rangeFieldLf(tr('Vita particella','Particle life'),'life',0.4,5,0.1,fx.life,' s')}${rangeFieldLf(tr('Apertura (spread)','Spread'),'spread',0,2.5,0.05,fx.spread)}${rangeFieldLf(tr('Gravit\u00E0','Gravity'),'gravity',-3,10,0.5,fx.gravity)}${numFieldLf('X','position.x',-40,40,0.5,p.x)}${numFieldLf(tr('Y (altezza)','Y (height)'),'position.y',-10,60,0.5,p.y)}${numFieldLf(tr('Z (profondit\u00E0)','Z (depth)'),'position.z',-20,20,0.5,p.z)}</div><div class="btns"><button class="btn primary" id="fxAdd">${tr('+ Aggiungi alla timeline','+ Add to timeline')}</button><button class="btn cyan" id="fxFire">\u2726 ${tr('Lancia ora in Second Life','Launch in Second Life')}</button><button class="btn" id="fxPreview">${tr('Ripeti anteprima','Replay preview')}</button></div><div class="note small" id="fxSlNote"></div></div>`;
  },
  bind(root) {
    const fx = state.fxParams; const started = () => { state.stageMode = 'fx'; state.fxClock = performance.now(); state.playing = false; updateTransport(); };
    const setVal = (inp) => {
      const f = inp.dataset.lf || inp.dataset.fxsf; let v = inp.type === 'range' || inp.type === 'number' ? Number(inp.value) : inp.value;
      if (inp.dataset.min !== undefined) v = clamp(v, Number(inp.dataset.min), Number(inp.dataset.max));
      if (f === 'fx.type') { selectFx(v); go('effects'); return; }
      if (f.startsWith('position.')) fx.position[f.split('.')[1]] = v; else fx[f] = v;
      const valEl = root.querySelector(`[data-val="${f}"]`); if (valEl) valEl.textContent = (Math.round(v * 100) / 100) + (valEl.dataset.unit || '');
      const note = $('#fxSlNote', root); if (note) note.textContent = fxSlNote(); started();
    };
    $$('[data-lf],[data-fxsf]', root).forEach((inp) => { inp.addEventListener('input', () => setVal(inp)); inp.addEventListener('change', () => setVal(inp)); });
    $('#fxSlNote', root).textContent = fxSlNote();
    $('#fxAdd', root).addEventListener('click', () => { addFxCue({ ...fx, position: { ...fx.position } }); toast(tr('Effetto aggiunto alla timeline.','Effect added to timeline.'), 'ok'); });
    $('#fxFire', root).addEventListener('click', async () => { const res = await api('/api/command', { channel: state.channel, key: state.key, action: 'FX', fx: { type: state.fxSelected, ...fx } }); if (res.ok) toast(tr('Effetto inviato a Second Life.','Effect sent to Second Life.'), 'ok'); else toast(res.error, 'err', 5000); started(); });
    $('#fxPreview', root).addEventListener('click', started);
    if (state.stageMode !== 'fx') started();
  },
};
function fxSlNote() {
  const def = EFFECT_MAP[state.fxSelected];
  const extra = { multicolor: tr('Diventa 3 esplosioni ravvicinate di colori diversi.','Expands into 3 close multi-color bursts.'), cascade: tr('Diventa 4 esplosioni a cascata.','Expands into 4 cascading bursts.'), sync: tr('Diventa 3 esplosioni sincronizzate a destra, centro e sinistra.','Expands into 3 synchronized bursts (left, center, right).') }[state.fxSelected] || tr('Eseguito dal ricevitore con particelle LSL (llParticleSystem).','Rendered by the SL receiver with LSL particles (llParticleSystem).');
  return `Second Life: ${fxSlLabel(state.fxSelected, def.sl)}. ${extra}`;
}// ---- shared option-field helpers (draft mode uses data-dopt)
function optAttr(mode, k) { return mode === 'edit' ? `data-lf="opts.${k}"` : `data-dopt="${k}"`; }
function optVal(mode, k) { return mode === 'edit' ? `data-val="opts.${k}"` : `data-dval="${k}"`; }
function optRange(mode, label, k, min, max, step, val, unit = '') {
  return field(label, `<input type="range" ${optAttr(mode, k)} min="${min}" max="${max}" step="${step}" value="${val}">`,
    `<span ${optVal(mode, k)} data-unit="${unit}">${val}${unit}</span>`);
}
function optNum(mode, label, k, min, max, step, val, unit = '') {
  return field(label, `<input type="number" ${optAttr(mode, k)} min="${min}" max="${max}" step="${step}" value="${val}">`,
    `<span ${optVal(mode, k)} data-unit="${unit}">${val}${unit}</span>`);
}
function optSelect(mode, label, k, options, val) {
  return field(label, `<select ${optAttr(mode, k)}>${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`);
}
function optCheck(mode, label, k, val, text = tr('attivo','on')) {
  return field(label, `<label class="row fix" style="gap:6px"><input type="checkbox" ${optAttr(mode, k)} ${val ? 'checked' : ''}> ${text}</label>`);
}

function bindDraftFields(root, opts, onChange) {
  $$('[data-dopt]', root).forEach((inp) => {
    const h = () => {
      const k = inp.dataset.dopt;
      const v = inp.type === 'checkbox' ? inp.checked : (inp.type === 'range' || inp.type === 'number' ? Number(inp.value) : inp.value);
      opts[k] = v;
      const valEl = root.querySelector(`[data-dval="${k}"]`);
      if (valEl) valEl.textContent = (Math.round(v * 100) / 100) + (valEl.dataset.unit || '');
      if (onChange) onChange(k, v);
    };
    inp.addEventListener('input', h);
    inp.addEventListener('change', h);
  });
}

// ---- TEXT CREATOR
function textDraft() {
  if (!state._textDraft) {
    state._textDraft = {
      text: 'ROCKK STYLE', font: FONTS[0].id, weight: 900, spacing: 6, strokeWidth: 0, neon: true,
      density: 0.62, threshold: 70, contrast: 1.6, maxPoints: 140, color: DEFAULT_COLOR, width: 14,
    };
  }
  return state._textDraft;
}

function textFormHtml(mode, o) {
  return `<div class="field"><span>${tr('Testo (anche pi\u00F9 righe e caratteri accentati: \u00C0 \u00C8 \u00CC \u00D2 \u00D9 \u00E7 \u00F1 \u00FC \u00DF)','Text (supports multiple lines & accents)')}</span><textarea rows="2" ${optAttr(mode, 'text')}>${esc(o.text)}</textarea></div><div class="grid">${optSelect(mode,tr('Carattere tipografico','Font'),'font',FONTS.map((f)=>[f.id,f.label]),o.font)}${optSelect(mode,tr('Spessore','Weight'),'weight',[[400,tr('Normale','Regular')],[700,'Bold'],[900,'Black']],o.weight)}${optRange(mode,tr('Spaziatura lettere','Letter spacing'),'spacing',-12,40,1,o.spacing,' px')}${optRange(mode,tr('Contorno luminoso','Glow outline'),'strokeWidth',0,20,1,o.strokeWidth,' px')}${optCheck(mode,tr('Effetto neon','Neon effect'),'neon',o.neon,tr('alone luminoso','soft glow'))}${optRange(mode,tr('Numero di punti luminosi','Light points'),'maxPoints',20,400,5,o.maxPoints)}${optRange(mode,tr('Densit\u00E0','Density'),'density',0.1,1,0.02,o.density)}${optRange(mode,tr('Soglia luminosit\u00E0','Brightness threshold'),'threshold',0,200,5,o.threshold)}${optRange(mode,tr('Contrasto','Contrast'),'contrast',0.5,3,0.05,o.contrast)}</div>`;
}
PANELS.text = {
  html() {
    const layer = state.selectedLayer(), editing = layer && layer.type === 'text';
    if (editing) {
      return `<h1>TEXT CREATOR <span class="badge gold">${tr('scritte nel cielo','sky text')}</span></h1><p class="lead">${tr("Modifica il testo e i parametri: il livello si aggiorna in tempo reale. L'anteprima \u00E8 a destra.",'Edit text and options: the layer updates live in the preview on the right.')}</p><div class="card">${layerHeader(layer)}${textFormHtml('edit',layer.opts)}<div class="grid">${field(tr('Colore','Color'),`<input type="color" data-lf="color" value="${esc(layer.color)}">`)}${numFieldLf(tr('Larghezza scritta nel cielo (m)','Sky text width (m)'),'width',1,80,0.5,layer.width)}${numFieldLf(tr('Altezza nel cielo Y (m)','Sky height Y (m)'),'position.y',-10,60,0.5,layer.position.y)}${numFieldLf(tr('Profondit\u00E0 Z (m)','Depth Z (m)'),'position.z',-20,20,0.5,layer.position.z)}</div><div class="btns"><button class="btn primary" id="txAddCue">${tr('+ Aggiungi alla timeline (comparsa progressiva)','+ Add to timeline (letter-by-letter)')}</button><button class="btn" id="txNew">${tr('Crea un altro testo','Create another text')}</button></div></div>${slModeFields(layer)}<div class="note small">${tr('Suggerimento: per la comparsa lettera per lettera scegli <b>Comparsa progressiva</b> in ANIMATION STUDIO o usa il pulsante sopra.','Tip: for letter-by-letter reveal choose <b>Progressive</b> in ANIMATION STUDIO or click the button above.')}</div>`;
    }
    const d = textDraft();
    return `<h1>TEXT CREATOR <span class="badge gold">${tr('scritte nel cielo','sky text')}</span></h1><p class="lead">${tr('Scrivi parole, frasi, nomi o messaggi in qualsiasi lingua, poi premi <b>Crea livello testo</b>.','Type words, names or messages in any language, then click <b>Create text layer</b>.')}</p><div class="card">${textFormHtml('draft',d)}<div class="grid">${field(tr('Colore','Color'),`<input type="color" data-dcolor value="${esc(d.color)}">`)}${field(tr('Larghezza nel cielo (m)','Sky width (m)'),`<input type="number" data-dnum="width" min="1" max="80" step="0.5" value="${d.width}">`)}</div><div class="btns"><button class="btn primary" id="txCreate">${tr('Crea livello testo','Create text layer')}</button></div></div>`;
  },
  bind(root) {
    const layer = state.selectedLayer(), editing = layer && layer.type === 'text';
    if (editing) {
      layer.opts.color = layer.color; bindLayerFields(root, layer, bindingOnChange(layer));
      $('#txAddCue', root).addEventListener('click', () => { addLayerCue(layer.id, { animIn: 'progressive', duration: 4.5, fadeIn: 0.3, fadeOut: 0.6 }); toast(tr('Scritta aggiunta alla timeline: comparsa progressiva.','Text added to timeline: progressive reveal.'), 'ok'); });
      $('#txNew', root).addEventListener('click', () => { state.selected = null; state.stageMode = 'layer'; renderPanel(); updateLayerList(); });
      return;
    }
    const d = textDraft(); bindDraftFields(root, d);
    root.querySelector('[data-dcolor]').addEventListener('input', (e) => { d.color = e.target.value; });
    root.querySelector('[data-dnum]').addEventListener('input', (e) => { d.width = Number(e.target.value) || 14; });
    $('#txCreate', root).addEventListener('click', () => { const nl = makeTextLayer({ ...d, position: { x: 0, y: 6, z: 0 } }); addLayer(nl); toast(tr(`Livello testo creato: ${nl.points.length} punti luminosi.`,`Text layer created: ${nl.points.length} light points.`), 'ok'); });
  },
};// ---- IMAGE CREATOR
function imageEditorHtml(layer) {
  const o = layer.opts, or = o.orientation || {};
  return `<h1>IMAGE CREATOR <span class="badge gold">image to fireworks</span></h1><p class="lead">${tr("Modifica i parametri di conversione: i punti luminosi si aggiornano in tempo reale nell'anteprima.",'Adjust conversion settings: light points update live in the preview.')}</p><div class="card">${layerHeader(layer)}<div class="grid">${optRange('edit',tr('Risoluzione di analisi (px)','Analysis resolution (px)'),'resolution',24,192,8,o.resolution)}${optRange('edit',tr('Numero massimo punti luminosi','Max light points'),'maxPoints',20,500,10,o.maxPoints)}${optRange('edit',tr('Densit\u00E0','Density'),'density',0.1,1,0.02,o.density)}${optRange('edit',tr('Soglia luminosit\u00E0','Brightness threshold'),'threshold',0,255,5,o.threshold)}${optRange('edit',tr('Contrasto','Contrast'),'contrast',0.3,3,0.05,o.contrast)}${optRange('edit',tr('Luminosit\u00E0','Brightness'),'brightness',0.3,2,0.05,o.brightness)}${optRange('edit',tr('Trasparenza (alpha min)','Transparency (min alpha)'),'alphaMin',0,1,0.05,o.alphaMin)}${optSelect('edit',tr('Colori','Colors'),'colorMode',[['original',tr("Colori originali dell'immagine",'Original image colors')],['custom',tr('Colore personalizzato','Custom color')]],o.colorMode)}${field(tr('Colore personalizzato','Custom color'),`<input type="color" data-lf="color" value="${esc(layer.color)}">`)}${optSelect('edit',tr('Orientamento (rotazione)','Rotation'),'orientation.rotate',[[0,'0\u00B0'],[90,'90\u00B0'],[180,'180\u00B0'],[270,'270\u00B0']],or.rotate||0)}${optCheck('edit',tr('Riflessione orizzontale','Flip horizontal'),'orientation.flipH',!!or.flipH,tr('specchia sinistra/destra','mirror left/right'))}${optCheck('edit',tr('Riflessione verticale','Flip vertical'),'orientation.flipV',!!or.flipV,tr('specchia alto/basso','mirror top/bottom'))}</div>${transformFields(layer)}${slModeFields(layer)}<div class="btns"><button class="btn primary" id="imAddCue">${tr('+ Aggiungi alla timeline','+ Add to timeline')}</button><button class="btn cyan" id="imTexture">\u2B07 ${tr('Scarica texture PNG (per Second Life)','Download PNG texture (for Second Life)')}</button><label class="btn fix" style="cursor:pointer">${tr('Sostituisci immagine','Replace image')}<input type="file" id="imReplace" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" class="hidden"></label><button class="btn" id="imNew">${tr('Nuova immagine','New image')}</button></div><div class="note small">${tr('Origine','Source')}: ${esc(layer.sourceName||tr('immagine','image'))} \u00B7 ${layer.source?layer.source.w+'\u00D7'+layer.source.h+' px':''}. ${tr("La modalit\u00E0 texture richiede di caricare il PNG in Second Life e incollare l'UUID sopra.",'Texture mode requires uploading the PNG to Second Life and pasting its UUID above.')}</div></div>`;
}
PANELS.image = {
  html() {
    const layer = state.selectedLayer();
    if (layer && layer.type === 'image') return imageEditorHtml(layer);
    return `<h1>IMAGE CREATOR <span class="badge gold">image to fireworks</span></h1><p class="lead">${tr("Carica una foto, un logo o un simbolo (JPG, PNG, WEBP). Il sistema lo converte in una mappa di punti luminosi.",'Upload a photo, logo or artwork (JPG, PNG, WEBP). It converts automatically into glowing sky points.')}</p><div class="card"><div class="field"><span>${tr('Immagine da caricare','Upload image')}</span><input type="file" id="imFile" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></div><p class="small muted" style="margin:0">${tr('Dopo il caricamento potrai regolare risoluzione, punti, densit\u00E0, dimensione, colori, rotazione e posizione.','After loading you can adjust resolution, point count, density, size, colors, rotation and sky position.')}</p><div id="imBusy" class="note hidden">${tr('Conversione in corso\u2026','Converting\u2026')}</div></div><div class="note">${tr('Suggerimenti: usa immagini nitide su sfondo scuro o trasparente (PNG).','Tips: high-contrast images on dark or transparent (PNG) backgrounds work best.')}</div>`;
  },
  bind(root) {
    const layer = state.selectedLayer();
    if (layer && layer.type === 'image') {
      bindLayerFields(root, layer, bindingOnChange(layer));
      $('#imAddCue', root).addEventListener('click', () => { addLayerCue(layer.id, { animIn: 'fade', duration: 5, fadeIn: 0.6, fadeOut: 0.6 }); toast(tr('Immagine aggiunta alla timeline.','Image added to timeline.'), 'ok'); });
      $('#imTexture', root).addEventListener('click', () => {
        if (!(layer.points || []).length) { toast(tr('Nessun punto: aumenta la densit\u00E0 o abbassa la soglia.','No points: increase density or lower threshold.'), 'err'); return; }
        const a = document.createElement('a'); a.href = exportTexture(layer, 1, state.demo ? 'DEMO' : '');
        a.download = 'fits-' + layer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + (state.demo ? '-demo' : '') + '.png'; a.click();
        toast(tr("Texture PNG scaricata. Caricala in SL e copia l'UUID nel campo texture.",'PNG texture downloaded. Upload it to SL and paste the UUID above.'), 'ok', 5000);
      });
      $('#imReplace', root).addEventListener('change', (e) => { const f = e.target.files[0]; if (f) uploadImageFile(f, layer); });
      $('#imNew', root).addEventListener('click', () => { state.selected = null; renderPanel(); updateLayerList(); });
      return;
    }
    $('#imFile', root).addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; $('#imBusy', root).classList.remove('hidden'); uploadImageFile(f, null); });
  },
};
async function uploadImageFile(file, replaceLayer) {
  try {
    const created = await makeImageLayer(file); if (!created) return;
    if (replaceLayer) {
      const kp = replaceLayer.position, kw = replaceLayer.width, ki = replaceLayer.id, kn = replaceLayer.name;
      Object.assign(replaceLayer, created, { id: ki, name: kn, position: kp, width: kw });
      updateLayerList(); renderPanel(); toast(tr(`Immagine sostituita: ${replaceLayer.points.length} punti.`,`Image replaced: ${replaceLayer.points.length} points.`), 'ok'); return;
    }
    addLayer(created);
    if (!created.points.length) toast(tr('Nessun punto trovato: abbassa la soglia luminosit\u00E0.','No points found: lower brightness threshold.'), '', 5000);
    else toast(tr(`Immagine convertita: ${created.points.length} punti luminosi.`,`Image converted: ${created.points.length} light points.`), 'ok');
  } catch (e) { toast(tr('Caricamento non riuscito: ','Upload failed: ') + e.message, 'err', 5000); renderPanelSafe(); }
}// ---- FREE DRAWING
function drawStrokesLocal(ctx, strokes, k) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of strokes) {
    if (s.hidden) continue;
    ctx.strokeStyle = s.color || '#ffd65c'; ctx.fillStyle = s.color || '#ffd65c';
    ctx.lineWidth = Math.max(1, (s.width || 8) * k);
    const pts = (s.points || []).map((p) => ({ x: p.x * k, y: p.y * k }));
    if (s.type === 'text') {
      ctx.font = `${s.weight || 800} ${(s.fontSize || 90) * k}px ${s.font || FONTS[0].id}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (pts[0]) ctx.fillText(s.text || 'Testo', pts[0].x, pts[0].y);
      continue;
    }
    if (!pts.length) continue;
    ctx.beginPath();
    if (pts.length === 1) { ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
    if (s.type === 'ellipse' && pts.length >= 2) {
      const [a, b] = pts;
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(1, Math.abs(b.x - a.x) / 2), Math.max(1, Math.abs(b.y - a.y) / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    if (s.type === 'rect' || s.type === 'polygon') ctx.closePath();
    ctx.stroke();
  }
}

function paintDraw() {
  const cv = $('#drawCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const k = cv.width / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = 'rgba(80,110,180,0.14)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const p = (i * cv.width) / 10;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, cv.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(cv.width, p); ctx.stroke();
  }
  const all = state.draw.strokes.slice();
  if (state.draw.current) all.push(state.draw.current);
  if (state.draw.poly.length) all.push({ type: 'polygon', points: state.draw.poly, color: state.draw.color, width: state.draw.width * 0.6 });
  drawStrokesLocal(ctx, all, k);
  if (state.draw.tool === 'edit' && state.draw.editIdx >= 0) {
    const s = state.draw.strokes[state.draw.editIdx];
    if (s && s.points) s.points.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(p.x * k, p.y * k, i === state.draw.selVert ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = i === state.draw.selVert ? '#ffffff' : '#ffd65c'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#0a1020'; ctx.stroke();
    });
  }
}

const DRAW_TOOLS = [['pencil','Matita','Pencil'],['line','Linea','Line'],['rect','Rettangolo','Rectangle'],['ellipse','Cerchio','Circle'],['polygon','Poligono','Polygon'],['text','Testo','Text'],['edit','Modifica punti','Edit points']];
PANELS.draw = {
  html() {
    const layer = state.selectedLayer(), isDraw = layer && layer.type === 'draw', d = state.draw;
    d.opts = d.opts || { maxPoints: 200, density: 0.6 }; const opts = isDraw ? layer.opts : d.opts;
    return `<h1>FREE DRAWING <span class="badge gold">${tr('disegna qualsiasi cosa','draw anything')}</span></h1><p class="lead">${tr('Disegna con il mouse o con il dito. Premi <b>Converti in livello</b> e poi aggiungilo alla timeline.','Draw freely with your mouse or finger. Click <b>Convert to layer</b> then add it to the timeline.')}</p><div class="card tight"><div class="draw-tools">${DRAW_TOOLS.map(([id,it,en])=>`<button class="btn sm ${d.tool===id?'on':''}" data-tool="${id}">${tr(it,en)}</button>`).join('')}</div><div class="row" style="gap:8px"><label class="fix small muted">${tr('Colore','Color')} <input type="color" id="drColor" value="${esc(d.color)}"></label><label class="fix small muted">${tr('Spessore','Width')} <input type="number" id="drWidth" min="1" max="60" step="1" value="${d.width}" style="width:64px"></label><label class="fix small muted">${tr('Testo','Text')} <input type="text" id="drText" value="${esc(d.text)}" style="width:120px"></label><label class="fix small muted">${tr('Dim. testo','Text size')} <input type="number" id="drFontSize" min="24" max="240" step="4" value="${d.fontSize}" style="width:64px"></label><button class="btn sm fix" id="drClosePoly">${tr('Chiudi poligono','Close polygon')}</button><button class="btn sm fix" id="drUndo">${tr('Annulla','Undo')}</button><button class="btn sm fix" id="drDelStroke">${tr('Elimina forma','Delete shape')}</button><button class="btn sm fix danger" id="drClear">${tr('Pulisci','Clear')}</button></div></div><canvas id="drawCanvas" width="1000" height="1000"></canvas><div class="card"><div class="grid">${optRange('draft',tr('Numero punti luminosi','Light points'),'maxPoints',20,400,5,opts.maxPoints)}${optRange('draft',tr('Densit\u00E0','Density'),'density',0.1,1,0.02,opts.density)}</div><div class="btns"><button class="btn primary" id="drConvert">${isDraw?'\u21BB '+tr('Aggiorna livello disegno','Update drawing layer'):'\u2192 '+tr('Converti in livello','Convert to layer')}</button><button class="btn" id="drAddCue" ${isDraw?'':'disabled'}>${tr('+ Aggiungi alla timeline','+ Add to timeline')}</button><button class="btn" id="drNew">${tr('Nuovo disegno','New drawing')}</button></div>${isDraw?`<div class="note ok small">${tr('Livello collegato','Linked layer')}: <b>${esc(layer.name)}</b> \u00B7 ${(layer.points||[]).length} ${tr('punti','points')}.</div>`:`<div class="note small">${tr('Poligono: clicca i vertici poi doppio clic o <b>Chiudi poligono</b>. <b>Modifica punti</b>: trascina i vertici.','Polygon: click vertices then double-click or <b>Close polygon</b>. <b>Edit points</b>: drag shape vertices.')}</div>`}${isDraw?transformFields(layer)+colorFields(layer)+slModeFields(layer):''}</div>`;
  },  bind(root) {
    const layer = state.selectedLayer();
    const isDraw = layer && layer.type === 'draw';
    const d = state.draw;
    if (isDraw && d.fromLayerId !== layer.id) {
      d.strokes = JSON.parse(JSON.stringify(layer.strokes || []));
      d.poly = []; d.current = null; d.editIdx = -1; d.fromLayerId = layer.id;
    }
    const cv = $('#drawCanvas', root);
    const toP = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: clamp(((e.clientX - r.left) / r.width) * 1000, 0, 1000), y: clamp(((e.clientY - r.top) / r.height) * 1000, 0, 1000) };
    };
    const closePoly = () => {
      if (d.poly.length >= 2) d.strokes.push({ type: 'polygon', points: d.poly.map((p) => ({ ...p })), color: d.color, width: d.width });
      d.poly = []; paintDraw();
    };
    let dragging = false;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = toP(e); const t = d.tool;
      if (t === 'edit') {
        let best = { d: 36, s: -1, v: -1 };
        d.strokes.forEach((s, si) => (s.points || []).forEach((q, vi) => {
          const dd = Math.hypot(q.x - p.x, q.y - p.y);
          if (dd < best.d) best = { d: dd, s: si, v: vi };
        }));
        if (best.s >= 0) { d.editIdx = best.s; d.selVert = best.v; dragging = true; try { cv.setPointerCapture(e.pointerId); } catch {} }
        paintDraw(); return;
      }
      if (t === 'polygon') { d.poly.push(p); paintDraw(); return; }
      if (t === 'text') {
        const text = (root.querySelector('#drText').value || '').trim() || tr('Testo','Text');
        d.strokes.push({ type: 'text', points: [p], color: d.color, width: d.width, text, fontSize: d.fontSize, font: FONTS[0].id, weight: 800 });
        paintDraw(); return;
      }
      dragging = true; try { cv.setPointerCapture(e.pointerId); } catch {}
      if (t === 'pencil') d.current = { type: 'path', points: [p], color: d.color, width: d.width };
      else d.current = { type: t, points: [p, p], color: d.color, width: d.width };
      paintDraw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const p = toP(e); const t = d.tool;
      if (t === 'edit') {
        const s = d.strokes[d.editIdx];
        if (s && s.points[d.selVert]) { s.points[d.selVert] = p; paintDraw(); }
        return;
      }
      const cur = d.current; if (!cur) return;
      if (t === 'pencil') {
        const last = cur.points[cur.points.length - 1];
        if (Math.hypot(last.x - p.x, last.y - p.y) >= 5) cur.points.push(p);
      } else if (t === 'rect') {
        const a = cur.points[0];
        cur.points = [a, { x: p.x, y: a.y }, p, { x: a.x, y: p.y }];
      } else cur.points[1] = p;
      paintDraw();
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (d.current && d.current.points && d.current.points.length) d.strokes.push(d.current);
      d.current = null; paintDraw();
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('dblclick', () => { if (d.tool === 'polygon') closePoly(); });

    $$('[data-tool]', root).forEach((b) => b.addEventListener('click', () => {
      d.tool = b.dataset.tool; d.poly = [];
      $$('[data-tool]', root).forEach((x) => x.classList.toggle('on', x === b));
      paintDraw();
    }));
    $('#drColor', root).addEventListener('input', (e) => { d.color = e.target.value; });
    $('#drWidth', root).addEventListener('input', (e) => { d.width = clamp(Number(e.target.value) || 8, 1, 60); });
    $('#drText', root).addEventListener('input', (e) => { d.text = e.target.value; });
    $('#drFontSize', root).addEventListener('input', (e) => { d.fontSize = clamp(Number(e.target.value) || 90, 24, 240); });
    $('#drClosePoly', root).addEventListener('click', closePoly);
    $('#drUndo', root).addEventListener('click', () => {
      if (d.poly.length) d.poly.pop(); else d.strokes.pop();
      d.editIdx = -1; paintDraw();
    });
    $('#drDelStroke', root).addEventListener('click', () => {
      if (d.editIdx >= 0) { d.strokes.splice(d.editIdx, 1); d.editIdx = -1; paintDraw(); } else toast(tr('Scegli lo strumento Modifica punti e seleziona un vertice.','Select Edit points tool and pick a vertex.'), '', 3000);
    });
    $('#drClear', root).addEventListener('click', () => { d.strokes = []; d.poly = []; d.editIdx = -1; paintDraw(); });

    // sampling options (draft semantics: data-dopt)
    if (isDraw) {
      bindLayerFields(root, layer, bindingOnChange(layer));
      // the range inputs carry data-dopt; connect them to the layer opts too
      $$('[data-dopt]', root).forEach((inp) => inp.addEventListener('input', () => {
        layer.opts[inp.dataset.dopt] = Number(inp.value);
        const valEl = root.querySelector(`[data-dval="${inp.dataset.dopt}"]`);
        if (valEl) valEl.textContent = (Math.round(Number(inp.value) * 100) / 100) + (valEl.dataset.unit || '');
      }));
    } else {
      d.opts = d.opts || { maxPoints: 200, density: 0.6 };
      bindDraftFields(root, d.opts);
    }

    $('#drNew', root).addEventListener('click', () => {
      d.strokes = []; d.poly = []; d.current = null; d.editIdx = -1; d.fromLayerId = null;
      state.selected = null; state.stageMode = 'layer'; renderPanel(); updateLayerList();
    });
    $('#drAddCue', root).addEventListener('click', () => {
      if (!isDraw) return;
      addLayerCue(layer.id, { animIn: 'progressive', duration: 4, fadeIn: 0.5, fadeOut: 0.6 });
      toast(tr('Disegno aggiunto alla timeline.','Drawing added to timeline.'), 'ok');
    });
    $('#drConvert', root).addEventListener('click', () => {
      if (!d.strokes.length) { toast(tr('Disegna qualcosa prima di convertire.','Draw something before converting.'), 'err'); return; }
      if (isDraw) {
        layer.strokes = JSON.parse(JSON.stringify(d.strokes));
        const r = sampleDrawing(layer.strokes, layer.opts);
        layer.points = r.points; layer.aspect = 1;
        updateLayerList();
        toast(tr(`Livello disegno aggiornato: ${layer.points.length} punti.`,`Drawing layer updated: ${layer.points.length} points.`), 'ok');
        renderPanel();
      } else {
        d.opts = d.opts || { maxPoints: 200, density: 0.6 };
        const created = baseLayer('draw', tr('Disegno ','Drawing ') + (state.project.layers.filter((l) => l.type === 'draw').length + 1));
        created.strokes = JSON.parse(JSON.stringify(d.strokes));
        created.opts = { ...d.opts, threshold: 30, rasterSide: 512 };
        created.useOriginalColors = false; setColor(created, d.color);
        const r = sampleDrawing(created.strokes, created.opts);
        created.points = r.points; created.aspect = 1; created.width = 11; created.position = { x: 0, y: 5, z: 0 };
        d.fromLayerId = created.id;
        addLayer(created);
        toast(tr(`Disegno convertito in livello: ${created.points.length} punti.`,`Drawing converted to layer: ${created.points.length} points.`), 'ok');
      }
    });
    paintDraw();
  },
};

// ---- ANIMATION STUDIO
const ANIM_IN = [['fade','Dissolvenza','Fade'],['progressive','Comparsa progressiva (lettera per lettera)','Progressive (letter by letter)'],['sparkle','Effetto scintillante','Sparkle'],['grow','Crescita','Grow']];
PANELS.animate = {
  html() {
    const layers = state.project.layers, a = state.anim;
    if (!layers.length) return `<h1>ANIMATION STUDIO</h1><div class="note">${tr('Crea prima un livello (testo, immagine o disegno).','Create a layer first (text, image or drawing).')}</div>`;
    const aId = layers.find((l) => l.id === state.selected) ? state.selected : layers[0].id;
    if (!layers.find((l) => l.id === a.pairId)) a.pairId = (layers.find((l) => l.id !== aId) || {}).id || '';
    const optsA = layers.map((l) => [l.id, l.name]), optsB = layers.filter((l) => l.id !== aId).map((l) => [l.id, l.name]);
    return `<h1>ANIMATION STUDIO <span class="badge gold">${tr('animazioni e trasformazioni','animations & morphs')}</span></h1><p class="lead">${tr("Fai comparire un livello, muoverlo, ruotarlo, ingrandirlo o trasformarlo in un'altra figura (morph).",'Animate layer entrance, movement, rotation, scale or morph into another shape.')}</p><div class="card"><h3>${tr('1 \u00B7 Livello di partenza','1 \u00B7 Starting layer')}</h3><div class="grid">${field(tr('Livello','Layer'),`<select id="anA">${optsA.map(([v,t])=>`<option value="${v}" ${v===aId?'selected':''}>${esc(t)}</option>`).join('')}</select>`)}${field(tr('Comparsa','Entrance'),`<select id="anIn">${ANIM_IN.map(([v,it,en])=>`<option value="${v}" ${v===a.animIn?'selected':''}>${esc(tr(it,en))}</option>`).join('')}</select>`)}${field(tr('Durata (s)','Duration (s)'),`<input type="number" id="anDur" min="0.5" max="60" step="0.25" value="${a.duration}">`)}${field(tr('Dissolvenza in ingresso (s)','Fade in (s)'),`<input type="number" id="anFin" min="0" max="10" step="0.1" value="${a.fadeIn}">`)}${field(tr('Dissolvenza in uscita (s)','Fade out (s)'),`<input type="number" id="anFout" min="0" max="10" step="0.1" value="${a.fadeOut}">`)}</div><h3>${tr('2 \u00B7 Movimento durante la comparsa','2 \u00B7 Motion during display')}</h3><div class="grid">${field(tr('Spostamento X (m)','Move X (m)'),`<input type="number" id="anDx" step="0.5" value="${a.dx}">`)}${field(tr('Spostamento Y (m)','Move Y (m)'),`<input type="number" id="anDy" step="0.5" value="${a.dy}">`)}${field(tr('Spostamento Z (m)','Move Z (m)'),`<input type="number" id="anDz" step="0.5" value="${a.dz}">`)}${field(tr('Rotazione finale (\u00B0)','End rotation (\u00B0)'),`<input type="number" id="anRot" step="5" value="${a.rotateTo}">`)}${field(tr('Scala finale (1 = uguale)','End scale (1 = same)'),`<input type="number" id="anScale" min="0.1" max="5" step="0.05" value="${a.scaleTo}">`)}</div><div class="btns"><button class="btn primary" id="anAddShow">${tr('+ Aggiungi comparsa alla timeline','+ Add animation to timeline')}</button></div></div><div class="card"><h3>${tr("3 \u00B7 Trasformazione (morph) in un'altra figura",'3 \u00B7 Morph into another shape')}</h3>${optsB.length?`<div class="grid">${field(tr('Trasforma in','Morph into'),`<select id="anB">${optsB.map(([v,t])=>`<option value="${v}" ${v===a.pairId?'selected':''}>${esc(t)}</option>`).join('')}</select>`)}${field(tr('Durata trasformazione (s)','Morph duration (s)'),`<input type="number" id="anMorphDur" min="0.5" max="30" step="0.25" value="${a.morphDur}">`)}</div><div class="btns"><button class="btn violet" id="anAddMorph">\u2192 ${tr('Aggiungi trasformazione alla timeline','Add morph to timeline')}</button></div><div class="note small">${tr('Il ricevitore LSL sposta i prim dalla figura A alla figura B.','The SL receiver smoothly moves constellation prims from shape A to shape B.')}</div>`:`<div class="note">${tr('Servono due livelli. Creane un altro da TEXT, IMAGE o DRAWING.','Two layers are required. Create another from TEXT, IMAGE or DRAWING.')}</div>`}</div>`;
  },
  bind(root) {
    const layers = state.project.layers; if (!layers.length) return;
    const a = state.anim, num = (id) => Number(root.querySelector(id).value) || 0;
    $('#anA', root).addEventListener('change', (e) => { state.selected = e.target.value; state.stageMode = 'layer'; updateLayerList(); renderPanel(); });
    $('#anIn', root).addEventListener('change', (e) => { a.animIn = e.target.value; });
    $('#anDur', root).addEventListener('input', (e) => { a.duration = Number(e.target.value) || 4; });
    $('#anFin', root).addEventListener('input', (e) => { a.fadeIn = Number(e.target.value) || 0; });
    $('#anFout', root).addEventListener('input', (e) => { a.fadeOut = Number(e.target.value) || 0; });
    ['anDx', 'anDy', 'anDz', 'anRot', 'anScale'].forEach((id) => $('#' + id, root).addEventListener('input', () => { a.dx = num('#anDx'); a.dy = num('#anDy'); a.dz = num('#anDz'); a.rotateTo = num('#anRot'); a.scaleTo = num('#anScale') || 1; }));
    $('#anAddShow', root).addEventListener('click', () => {
      const id = root.querySelector('#anA').value, layer = layers.find((l) => l.id === id);
      if (!layer || !(layer.points || []).length) { toast(tr('Il livello non ha punti luminosi.','Layer has no light points.'), 'err'); return; }
      addLayerCue(id, { animIn: a.animIn, duration: a.duration, fadeIn: a.fadeIn, fadeOut: a.fadeOut, move: { dx: a.dx, dy: a.dy, dz: a.dz }, rotateTo: a.rotateTo, scaleTo: a.scaleTo });
      toast(tr(`Comparsa aggiunta per "${layer.name}".`,`Animation added for "${layer.name}".`), 'ok'); updateTransport();
    });
    const addMorphBtn = $('#anAddMorph', root);
    if (addMorphBtn) {
      $('#anB', root).addEventListener('change', (e) => { a.pairId = e.target.value; });
      $('#anMorphDur', root).addEventListener('input', (e) => { a.morphDur = Number(e.target.value) || 2.5; });
      addMorphBtn.addEventListener('click', () => {
        const idA = root.querySelector('#anA').value, idB = root.querySelector('#anB').value, la = layers.find((l) => l.id === idA), lb = layers.find((l) => l.id === idB);
        if (!la || !lb) { toast(tr('Scegli due livelli.','Choose two layers.'), 'err'); return; }
        if (!(la.points || []).length || !(lb.points || []).length) { toast(tr('Entrambi i livelli devono avere punti luminosi.','Both layers need light points.'), 'err'); return; }
        addMorphCue(idA, idB, undefined, a.morphDur); toast(tr(`Trasformazione "${la.name}" \u2192 "${lb.name}" aggiunta.`,`Morph "${la.name}" \u2192 "${lb.name}" added.`), 'ok'); updateTransport();
      });
    }
  },
};// ---- COLORS
const PALETTE = ['#ffd65c', '#ff8a3d', '#ff5a8a', '#c86bff', '#59d8ff', '#4fe0a0', '#ffffff', '#ff4d4d'];
const THEMES = [
  ['Oro classico','Classic Gold',['#ffd65c', '#ffb347', '#fff1b8']],
  ['Neon cyber','Cyber Neon',['#59d8ff', '#ff5adf', '#7cffb2']],
  ['Amore','Romance',['#ff4d7d', '#ff9fb4', '#ffd65c']],
  ['Fuoco','Fire',['#ff4d2e', '#ff9a3d', '#ffd65c']],
  ['Ghiaccio','Ice',['#9fe8ff', '#ffffff', '#5b8cff']],
  ['Festa multicolore','Party Multicolor',['#ffd65c', '#ff5a8a', '#59d8ff', '#4fe0a0', '#c86bff']],
];
PANELS.colors = {
  html() {
    const layer = state.selectedLayer(), customLayers = state.project.layers.filter((l) => l.useOriginalColors === false || l.type === 'text');
    return `<h1>COLORS <span class="badge gold">${tr('colori e tavolozza','colors & palette')}</span></h1><p class="lead">${tr("Scegli i colori del livello selezionato, usa la tavolozza o applica un tema all'intero spettacolo.",'Pick layer colors, use the palette or apply a color theme to the entire show.')}</p><div class="card"><h3>${tr('Livello selezionato','Selected layer')}</h3>${layer?`<div class="grid">${field(tr('Colore','Color'),`<input type="color" data-lf="color" value="${esc(layer.color)}">`)}${field(tr('Colori','Colors'),`<label class="row fix" style="gap:6px"><input type="checkbox" data-lf="useOriginalColors" ${layer.useOriginalColors!==false?'checked':''}> ${tr('Colori originali di immagine / figura','Original image / shape colors')}</label>`)}</div><div class="swatches">${PALETTE.map((c)=>`<div class="swatch ${c===layer.color?'sel':''}" style="background:${c}" data-swatch="${c}" title="${c}"></div>`).join('')}</div><div class="note small" style="margin-top:10px">${tr('Livello','Layer')}: <b>${esc(layer.name)}</b>.</div>`:`<div class="note">${tr("Seleziona un livello dall'elenco a destra.",'Select a layer from the list on the right.')}</div>`}</div><div class="card"><h3>${tr('Temi colore per lo spettacolo','Show color themes')}</h3><div class="grid">${THEMES.map(([it,en,cols],idx)=>`<div class="project-card"><b>${esc(tr(it,en))}</b><div class="swatches">${cols.map((c)=>`<div class="swatch" style="background:${c};width:20px;height:20px"></div>`).join('')}</div><button class="btn sm" data-theme="${idx}">${tr('Applica tema','Apply theme')}</button></div>`).join('')}</div><div class="note small">${tr(`Il tema ricolora i livelli personalizzati (${customLayers.length}) e gli effetti (${state.project.timeline.filter((c)=>c.kind==='fx').length}).`,`Theme recolors custom-color layers (${customLayers.length}) and timeline fireworks (${state.project.timeline.filter((c)=>c.kind==='fx').length}).`)}</div></div>`;
  },
  bind(root) {
    const layer = state.selectedLayer();
    if (layer) {
      bindLayerFields(root, layer, bindingOnChange(layer));
      $$('[data-swatch]', root).forEach((s) => s.addEventListener('click', () => {
        setColor(layer, s.dataset.swatch);
        if (layer.type === 'text') { layer.opts.color = layer.color; layer.points = sampleText({ ...layer.opts, color: layer.color }).points; }
        renderPanel(); updateLayerList();
      }));
    }
    $$('[data-theme]', root).forEach((b) => b.addEventListener('click', () => {
      const [it, en, cols] = THEMES[Number(b.dataset.theme)]; const pick = (i) => cols[i % cols.length]; let li = 0, fi = 0;
      for (const l of state.project.layers) if (l.type === 'text' || l.useOriginalColors === false) { setColor(l, pick(li++)); if (l.type === 'text') { l.opts.color = l.color; l.points = sampleText({ ...l.opts, color: l.color }).points; } }
      for (const c of state.project.timeline) if (c.kind === 'fx') c.fx.color = pick(fi++);
      toast(tr(`Tema "${it}" applicato.`,`Theme "${en}" applied.`), 'ok'); renderPanel(); updateLayerList();
    }));
  },
};// ---- TIMELINE
function cueDur(c) {
  if (c.kind === 'fx') return Number(c.fx && c.fx.duration) || 1.4;
  if (c.kind === 'hide') return 0.25;
  return Math.max(0.25, Number(c.duration) || 0);
}
function timelineEnd() {
  let end = 0;
  for (const c of state.project.timeline) end = Math.max(end, (Number(c.start) || 0) + cueDur(c));
  return Math.ceil(end * 4) / 4;
}
function addLayerCue(layerId, o = {}) {
  const cue = {
    id: uid('cue_'), kind: 'layer', layerId, start: o.start ?? timelineEnd(), duration: o.duration ?? 4,
    fadeIn: o.fadeIn ?? 0.4, fadeOut: o.fadeOut ?? 0.4, animIn: o.animIn || 'fade',
    move: o.move || { dx: 0, dy: 0, dz: 0 }, rotateTo: o.rotateTo || 0, scaleTo: o.scaleTo || 1,
  };
  return pushCue(cue) ? cue : null;
}
function addFxCue(fx, start) {
  const cue = { id: uid('cue_'), kind: 'fx', start: start ?? timelineEnd(), fx: JSON.parse(JSON.stringify(fx)) };
  return pushCue(cue) ? cue : null;
}
function addMorphCue(layerId, layerId2, start, duration) {
  const cue = { id: uid('cue_'), kind: 'morph', layerId, layerId2, start: start ?? timelineEnd(), duration: duration ?? 2.5 };
  return pushCue(cue) ? cue : null;
}
function addHideCue(target = 'ALL', start) {
  const cue = { id: uid('cue_'), kind: 'hide', target, start: start ?? timelineEnd() };
  return pushCue(cue) ? cue : null;
}
function cueLabel(c) {
  const L = (id) => (state.project.layers.find((l) => l.id === id) || { name: '?' }).name;
  if (c.kind === 'fx') return 'FX ' + fxLabel(c.fx && c.fx.type, (EFFECT_MAP[c.fx && c.fx.type] || {}).label || (c.fx && c.fx.type));
  if (c.kind === 'morph') return L(c.layerId) + ' \u2192 ' + L(c.layerId2);
  if (c.kind === 'hide') return tr('Nascondi ','Hide ') + c.target;
  return L(c.layerId);
}
PANELS.timeline = {
  html() {
    const p = state.project, total = projectDuration(p), cues = p.timeline.slice().sort((a, b) => (Number(a.start) || 0) - (Number(b.start) || 0)), sched = p.schedule || {};
    const blocks = cues.map((c) => { const col = c.kind === 'fx' ? '#ffd65c' : c.kind === 'morph' ? '#a77bff' : c.kind === 'hide' ? '#ff6b6b' : '#59d8ff'; return `<div class="blk" style="left:${(((Number(c.start)||0)/total)*100).toFixed(2)}%;width:${Math.max(1.5,(cueDur(c)/total)*100).toFixed(2)}%;background:${col}" title="${esc(cueLabel(c))}">${esc((c.kind==='layer'?'':c.kind.toUpperCase()+' ')+cueLabel(c))}</div>`; }).join('');
    const rows = cues.map((c) => {
      const start = Number(c.start) || 0, durCell = c.kind === 'hide' ? '<span class="muted">\u2014</span>' : `<input class="num" type="number" min="0.25" step="0.25" value="${cueDur(c)}" data-cue="${c.id}" data-f="${c.kind==='fx'?'fx.duration':'duration'}">`;
      let extra = '';
      if (c.kind === 'layer') extra = `<input class="num" type="number" min="0" step="0.1" value="${c.fadeIn??0}" data-cue="${c.id}" data-f="fadeIn" title="Fade in"><input class="num" type="number" min="0" step="0.1" value="${c.fadeOut??0}" data-cue="${c.id}" data-f="fadeOut" title="Fade out"><select data-cue="${c.id}" data-f="animIn" style="width:auto">${ANIM_IN.map(([v,it,en])=>`<option value="${v}" ${v===c.animIn?'selected':''}>${esc(tr(it,en))}</option>`).join('')}</select>`;
      else if (c.kind === 'hide') extra = `<select data-cue="${c.id}" data-f="target" style="width:auto">${['ALL','SHAPE','IMG'].map((t)=>`<option value="${t}" ${t===c.target?'selected':''}>${t}</option>`).join('')}</select>`;
      else if (c.kind === 'morph') extra = `<span class="muted small">${tr('Trasformazione','Morph')}</span>`;
      else extra = `<span class="muted small">${esc(fxSlLabel(c.fx.type,(EFFECT_MAP[c.fx.type]||{}).sl||''))}</span>`;
      return `<tr><td><span class="kind ${c.kind}">${c.kind==='layer'?tr('LIVELLO','LAYER'):c.kind.toUpperCase()}</span></td><td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(cueLabel(c))}">${esc(cueLabel(c))}</td><td><input class="num" type="number" min="0" step="0.25" value="${start}" data-cue="${c.id}" data-f="start"></td><td>${durCell}</td><td colspan="3">${extra}</td><td style="white-space:nowrap"><button class="icon-btn" data-dup="${c.id}" title="${tr('Duplica','Duplicate')}">\u29C9</button><button class="icon-btn" data-del="${c.id}" title="${tr('Elimina','Delete')}">\u2715</button></td></tr>`;
    }).join('');
    return `<h1>TIMELINE <span class="badge gold">${tr('sequenze temporali','cue timeline')}</span></h1><p class="lead">${tr("Ordina effetti, figure, scritte e dissolvenze nel tempo. Clicca sulla barra per spostare l'anteprima.",'Arrange fireworks, shapes, text and fades over time. Click the bar to scrub the preview.')}</p><div class="tl-bar" id="tlBar">${blocks}<div class="ph" id="tlPlayhead" style="left:0%"></div></div><div class="row" style="margin-bottom:10px"><div class="btns fix"><button class="btn sm primary" id="tlAddSel">${tr('+ Livello selezionato','+ Selected layer')}</button><button class="btn sm cyan" id="tlAddFx">${tr('+ Esplosione finale','+ Finale burst')}</button><button class="btn sm danger" id="tlAddHide">${tr('+ Nascondi tutto','+ Hide all')}</button><button class="btn sm" id="tlPreview">\u25B6 ${tr('Anteprima','Preview')}</button></div><div class="muted small fix">${tr('Durata totale','Total duration')}: <b>${total} s</b> \u00B7 ${cues.length} ${tr('elementi','cues')}</div></div><div class="card tight" style="overflow-x:auto">${cues.length?`<table class="tl-table"><thead><tr><th>${tr('Tipo','Type')}</th><th>${tr('Elemento','Item')}</th><th>${tr('Inizio (s)','Start (s)')}</th><th>${tr('Durata (s)','Dur. (s)')}</th><th colspan="3">${tr('Dettagli','Details')}</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="note">${tr('La timeline \u00E8 vuota. Aggiungi un livello da TEXT/IMAGE/DRAWING o un effetto da FIREWORKS.','Timeline is empty. Add a layer from TEXT/IMAGE/DRAWING or an effect from FIREWORKS.')}</div>`}</div>${state.limits&&!state.limits.schedule?`<div class="card"><h3>${tr('Spettacolo automatico','Scheduled show')}</h3><div class="note warn">${tr('Non disponibile nella versione DEMO. Nella versione Premium puoi programmare ora di avvio e ripetizioni.','Not available in DEMO. Upgrade to Premium for automatic start time and repeats.')}</div></div>`:`<div class="card"><h3>${tr('Spettacolo automatico','Scheduled show')}</h3><div class="grid">${field(tr('Ora di avvio (vuoto = manuale)','Start time (empty = manual)'),`<input type="datetime-local" id="schStart" value="${esc(sched.startAt||'')}">`)}${field(tr('Ripetizioni dopo la prima','Repeats after first'),`<input type="number" id="schRepeat" min="0" max="100" step="1" value="${Number(sched.repeat)||0}">`)}</div></div>`}`;
  },
  bind(root) {
    const p = state.project, findCue = (id) => p.timeline.find((c) => c.id === id);
    $$('[data-cue]', root).forEach((inp) => inp.addEventListener('change', () => {
      const c = findCue(inp.dataset.cue); if (!c) return;
      const f = inp.dataset.f, nv = inp.type === 'number' || inp.type === 'range' ? Number(inp.value) : inp.value;
      if (inp.type === 'number' && !Number.isFinite(nv)) return;
      if (f === 'fx.duration') c.fx.duration = clamp(Number(nv), 0.25, 10);
      else if (f === 'start') c.start = Math.max(0, Math.round(Number(nv) / 0.25) * 0.25);
      else if (f === 'duration') c.duration = clamp(Number(nv), 0.25, 120);
      else c[f] = nv;
      updateTransport();
    }));
    $$('[data-del]', root).forEach((b) => b.addEventListener('click', () => { p.timeline = p.timeline.filter((c) => c.id !== b.dataset.del); renderPanel(); }));
    $$('[data-dup]', root).forEach((b) => b.addEventListener('click', () => { const c = findCue(b.dataset.dup); if (!c) return; const copy = JSON.parse(JSON.stringify(c)); copy.id = uid('cue_'); copy.start = timelineEnd(); if (!pushCue(copy)) return; renderPanel(); }));
    $('#tlAddSel', root).addEventListener('click', () => { const l = state.selectedLayer(); if (!l) { toast(tr("Seleziona un livello dall'elenco a destra.",'Select a layer on the right.'), 'err'); return; } if (!(l.points || []).length) { toast(tr('Il livello non ha punti luminosi.','Layer has no light points.'), 'err'); return; } addLayerCue(l.id, { animIn: l.type === 'text' ? 'progressive' : 'fade', duration: 4.5, fadeIn: 0.4, fadeOut: 0.6 }); renderPanel(); });
    $('#tlAddFx', root).addEventListener('click', () => { addFxCue({ type: 'burst', ...EFFECT_MAP.burst.defaults, count: 48, size: 0.55, color: '#ffd65c', position: { x: 0, y: 10, z: 0 } }); renderPanel(); });
    $('#tlAddHide', root).addEventListener('click', () => { addHideCue('ALL'); renderPanel(); });
    $('#tlPreview', root).addEventListener('click', () => { state.stageMode = 'story'; state.playing = true; state.previewTime = 0; updateTransport(); });
    const bar = $('#tlBar', root); bar.addEventListener('click', (e) => { const r = bar.getBoundingClientRect(); state.stageMode = 'story'; state.previewTime = clamp((e.clientX - r.left) / r.width, 0, 1) * projectDuration(p); updateTransport(); });
    const ss = $('#schStart', root), sr = $('#schRepeat', root);
    if (ss) ss.addEventListener('change', (e) => { p.schedule.startAt = e.target.value || ''; });
    if (sr) sr.addEventListener('input', (e) => { p.schedule.repeat = clamp(Number(e.target.value) || 0, 0, 100); });
  },
};// ---- PREVIEW
const showCtx = () => ({ state, projectDuration, fmtT, esc, clamp, saveProject, sendCurrentShow, stopShow, go, renderPanel, updateTransport, toast }); PANELS.show = { html(){ return showPanelHtml(showCtx()); }, bind(root){ bindShowPanel(root, showCtx()); } }; PANELS.preview = {
  html() {
    const st = state.status, ls = state.lastSend, total = projectDuration(state.project);
    const live = st.stream && st.stream.active ? `${tr('Trasmissione live in SL','Live streaming to SL')}: <b>${fmtT(st.stream.elapsed)} / ${fmtT(st.stream.duration)}</b> (${st.stream.sentCues}/${st.stream.totalCues} ${tr('comandi','cues')})` : (st.online ? tr('Ricevitore SL pronto.','SL Receiver ready.') : tr('Ricevitore SL offline: collegalo in INIZIA.','SL Receiver offline: connect it in HOME.'));
    return `<h1>${tr('ANTEPRIMA E TRASMISSIONE','PREVIEW & STREAM')} <span class="badge gold">${fmtT(total)}</span></h1><div class="card"><h3>${tr('1. Anteprima','1. Local Preview')} (${fmtT(total)} \u00B7 ${tr('solo locale, non parte in SL','local only, does not run in SL')})</h3><div class="sb-jump"><button class="btn sm" id="pvJ0">0:00</button><button class="btn sm" id="pvJm30">-30s</button><button class="btn primary" id="pvPlay">\u25B6 ${state.playing?tr('Pausa','Pause'):tr('Riproduci Anteprima','Play Preview')}</button><button class="btn sm" id="pvJp30">+30s</button><button class="btn sm" id="pvJmid">${tr('Met\u00E0','Mid')}</button><button class="btn sm" id="pvJfin">${tr('Finale','Finale')}</button><button class="btn" id="pvRestart">\u21BA ${tr('Da capo','Restart')}</button><button class="btn sm cyan" data-go="show">${tr('Modifica 15m','Edit 15m')}</button><label class="row fix small muted" style="gap:6px"><input type="checkbox" id="pvLoop" ${state.loop?'checked':''}> Loop</label></div></div><div class="card step-card"><h3>${tr('2. Trasmetti in Second Life','2. Stream to Second Life')}</h3><p class="small muted" id="slStreamLive">${live}</p><div class="btns" style="margin-bottom:8px"><button class="btn primary" id="pvSend">\u2726 ${tr('TRASMETTI IN SL','STREAM TO SL')}</button><button class="btn pink" id="pvStop">\u25A0 STOP IN SL</button><button class="btn sm" id="pvOnly">${tr('Solo prepara','Prepare only')}</button></div>${ls?(ls.ok?`<div class="note ok">${tr('Ultimo invio','Last send')}: <b>${ls.cues} ${tr('comandi','cues')}</b>, ${tr('durata','duration')} <b>${fmtT(ls.duration)}</b>.</div>`:`<div class="note err">${tr('Invio non riuscito','Send failed')}: ${esc(ls.error||'error')}</div>`):''}</div>`;
  },
  bind(root) {
    $$('[data-go]', root).forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
    const jump = (t) => { const tot = projectDuration(state.project); state.stageMode = 'story'; state.previewTime = clamp(t, 0, tot); state.playing = true; renderPanel(); };
    $('#pvJ0', root).addEventListener('click', () => jump(0)); $('#pvJm30', root).addEventListener('click', () => jump(state.previewTime - 30));
    $('#pvJp30', root).addEventListener('click', () => jump(state.previewTime + 30)); $('#pvJmid', root).addEventListener('click', () => jump(projectDuration(state.project) * 0.5));
    $('#pvJfin', root).addEventListener('click', () => jump(Math.max(0, projectDuration(state.project) - 60)));
    $('#pvPlay', root).addEventListener('click', () => { state.stageMode = 'story'; state.playing = !state.playing; renderPanel(); });
    $('#pvRestart', root).addEventListener('click', () => jump(0)); $('#pvLoop', root).addEventListener('change', (e) => { state.loop = e.target.checked; });
    $('#pvSend', root).addEventListener('click', () => sendCurrentShow({ play: true })); $('#pvOnly', root).addEventListener('click', () => sendCurrentShow({ play: false }));
    $('#pvStop', root).addEventListener('click', () => stopShow());
  },
};// ---- MY PROJECTS
PANELS.projects = {
  html() {
    const p = state.project, list = state.projects || [], total = BufferLen(p), loc = getLang() === 'en' ? 'en-US' : 'it-IT';
    return `<h1>MY PROJECTS <span class="badge gold">${tr('libreria personale','personal library')}</span></h1><p class="lead">${tr('Salva i tuoi spettacoli, riaprili, duplicali, esportali o importali in JSON.','Save, reopen, duplicate, export or import your shows in JSON.')}</p><div class="card"><div class="row"><div class="field" style="flex:2 1 220px"><span>${tr('Nome progetto','Project name')}</span><input type="text" id="prName" value="${esc(p.name)}"></div><div class="btns fix"><button class="btn primary" id="prSave">${p.id?tr('Salva modifiche','Save changes'):tr('Salva progetto','Save project')}</button><button class="btn" id="prSaveAs">${tr('Salva come nuovo','Save as new')}</button><button class="btn" id="prNew">${tr('Nuovo','New')}</button></div></div><div class="btns"><button class="btn sm" id="prExport">\u2B07 ${tr('Esporta JSON','Export JSON')}</button><label class="btn sm fix" style="cursor:pointer">\u2B06 ${tr('Importa JSON','Import JSON')}<input type="file" id="prImport" accept=".json,application/json" class="hidden"></label><span class="muted small">${p.layers.length} ${tr('livelli','layers')} \u00B7 ${p.timeline.length} ${tr('elementi','cues')} \u00B7 ~${total} KB</span></div></div><div class="card"><h3>${tr('Impostazioni ricevitore','Receiver settings')}</h3><div class="grid">${field(tr('Prim costellazione (max punti)','Constellation prims (max points)'),`<input type="number" id="prMaxPts" min="4" max="${maxPtsCap()}" step="1" value="${p.receiver.maxPoints}">`)}${field(tr('Canale (uguale in HUD e ricevitore)','Channel (same in HUD & receiver)'),`<input type="text" id="prChannel" value="${esc(state.channel)}">`)}${field(tr('Chiave condivisa','Shared key'),`<input type="text" id="prKey" value="${esc(state.key)}">`)}</div><div class="note small">${tr('Ogni prim mostra un punto luminoso (32 prim = figure chiare, 64 = pi\u00F9 dettaglio). Le immagini dettagliate usano la modalit\u00E0 texture su SCREEN.','Each prim displays one light point (32 prims = clear shapes, 64 = higher detail). Detailed images work best with Screen texture mode.')}</div></div><div class="card"><h3>${tr('Collega il ricevitore in Second Life','Connect Second Life receiver')}</h3><div class="row"><div class="field" style="flex:2 1 320px"><span>${tr('Stringa del ricevitore (dalla chat SL)','Receiver link string (from SL chat)')}</span><input type="text" id="prLink" value="${esc(state.remoteLink||'')}" placeholder="ROCKK1|http://.../cap/...|channel|key"></div><div class="btns fix"><button class="btn primary" id="prConnect">${tr('Collega','Connect')}</button></div></div><div class="note small" id="prLinkNote">${linkNote()}</div></div><h2>${tr('Libreria','Library')} <span class="badge">${list.length} ${tr('progetti','projects')}</span></h2><div class="grid">${list.length?list.map((it)=>`<div class="project-card"><b>${esc(it.name)}</b><span class="small muted">${new Date(it.updatedAt||it.createdAt||Date.now()).toLocaleString(loc)} \u00B7 ${(it.timeline||[]).length} ${tr('elementi','cues')} \u00B7 ${(it.layers||[]).length} ${tr('livelli','layers')}</span><div class="btns"><button class="btn sm primary" data-load="${it.id}">${tr('Apri','Open')}</button><button class="btn sm" data-dup-prj="${it.id}">${tr('Duplica','Duplicate')}</button><button class="btn sm danger" data-del-prj="${it.id}">${tr('Elimina','Delete')}</button></div></div>`).join(''):`<div class="note">${tr('Nessun progetto salvato. Premi <b>Salva progetto</b> sopra.','No saved projects yet. Click <b>Save project</b> above.')}</div>`}</div>`;
  },
  bind(root) {
    $('#prSave', root).addEventListener('click', () => saveProject(false)); $('#prSaveAs', root).addEventListener('click', () => saveProject(true));
    $('#prNew', root).addEventListener('click', () => newBlankProject()); $('#prExport', root).addEventListener('click', () => exportProject());
    $('#prImport', root).addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importProject(f); e.target.value = ''; });
    $('#prMaxPts', root).addEventListener('change', (e) => { state.project.receiver.maxPoints = clamp(Math.round(Number(e.target.value) || 32), 4, maxPtsCap()); e.target.value = state.project.receiver.maxPoints; });
    $('#prChannel', root).addEventListener('change', (e) => { state.channel = e.target.value.trim() || 'rockk-demo'; localStorage.setItem('rockk_channel', state.channel); syncTopbar(); pollStatus(); });
    $('#prKey', root).addEventListener('change', (e) => { state.key = e.target.value.trim() || 'rockk-demo-key'; localStorage.setItem('rockk_key', state.key); syncTopbar(); pollStatus(); });
    $('#prConnect', root).addEventListener('click', () => connectRemoteInput($('#prLink', root), $('#prLinkNote', root)));
    $$('[data-load]', root).forEach((b) => b.addEventListener('click', () => loadProject(b.dataset.load)));
    $$('[data-dup-prj]', root).forEach((b) => b.addEventListener('click', async () => {
      if (state.cloud) {
        const list = localReadProjects(), found = list.find((x) => x.id === b.dataset.dupPrj);
        if (!found) return;
        const maxP = state.limits ? state.limits.maxProjects : 200;
        if (list.length >= maxP) { toast(t('demo_layers', { n: maxP }).replace(/livelli|layers/g, tr('progetti', 'projects')), 'err'); return; }
        const cp = { ...JSON.parse(JSON.stringify(found)), id: uid('prj_'), name: (found.name + tr(' (copia)', ' (copy)')).slice(0, 80), createdAt: Date.now(), updatedAt: Date.now() };
        list.push(cp); localWriteProjects(list); toast(tr('Progetto duplicato.', 'Project duplicated.'), 'ok'); await refreshProjects(); renderPanel(); return;
      }
      const r = await api(`/api/projects/${b.dataset.dupPrj}/duplicate`, {}); if (r.ok) { toast(tr('Progetto duplicato.', 'Project duplicated.'), 'ok'); await refreshProjects(); renderPanel(); } else toast(r.error, 'err');
    }));
    $$('[data-del-prj]', root).forEach((b) => b.addEventListener('click', async () => {
      if (!confirm(tr('Eliminare questo progetto dalla libreria?', 'Delete this project from library?'))) return;
      if (state.cloud) { localWriteProjects(localReadProjects().filter((x) => x.id !== b.dataset.delPrj)); toast(tr('Progetto eliminato.', 'Project deleted.')); await refreshProjects(); renderPanel(); return; }
      const r = await apiDelete(`/api/projects/${b.dataset.delPrj}`); if (r.ok) { toast(tr('Progetto eliminato.', 'Project deleted.')); await refreshProjects(); renderPanel(); } else toast(r.error, 'err');
    }));
  },
};function BufferLen(p) { try { return Math.round(new Blob([JSON.stringify(p)]).size / 1024); } catch { return 0; } }

// ---------------------------------------------------------------- projects & sending
function localReadProjects() { try { return JSON.parse(localStorage.getItem('fits_projects_v1') || '[]'); } catch { return []; } }
function localWriteProjects(list) { localStorage.setItem('fits_projects_v1', JSON.stringify(list)); }
async function apiDelete(path) {
  try { const r = await fetch(path, { method: 'DELETE', headers: { 'X-Session': state.sessionId } }); const j = await r.json().catch(() => ({})); if (!r.ok) return { ...j, ok: false, error: j.error || t('http_err', { s: r.status }) }; return { ...j, ok: true }; }
  catch { return { ok: false, error: t('server_err') }; }
}
async function refreshProjects() {
  if (state.cloud) { state.projects = localReadProjects(); return; }
  const r = await api('/api/projects'); if (r.ok) state.projects = r.projects || [];
}
async function saveProject(asNew) {
  const ni = $('#prName'); if (ni && ni.value.trim()) state.project.name = ni.value.trim();
  if (!state.project.name) state.project.name = tr('Senza titolo', 'Untitled');
  const payload = JSON.parse(JSON.stringify(state.project)); if (asNew) payload.id = null;
  if (state.cloud) {
    const list = localReadProjects(), maxP = state.limits ? state.limits.maxProjects : 200;
    const idx = payload.id ? list.findIndex((x) => x.id === payload.id) : -1;
    if (idx >= 0) { payload.updatedAt = Date.now(); list[idx] = payload; }
    else { if (list.length >= maxP) { toast(tr(`Versione DEMO: max ${maxP} progetto salvato.`, `DEMO version: max ${maxP} saved project.`), 'err'); return; } payload.id = uid('prj_'); payload.createdAt = Date.now(); payload.updatedAt = Date.now(); list.push(payload); }
    localWriteProjects(list); state.project.id = payload.id; syncTopbar(); toast(tr('Progetto salvato nel browser.', 'Project saved in browser.'), 'ok'); await refreshProjects(); renderPanel(); return;
  }
  const r = await api('/api/projects', payload);
  if (!r.ok) { toast(r.error || tr('Salvataggio non riuscito.', 'Save failed.'), 'err'); return; }
  state.project.id = r.project.id; state.project.name = r.project.name; syncTopbar();
  toast(asNew ? tr('Nuovo progetto salvato nella libreria.', 'New project saved.') : tr('Progetto salvato nella libreria.', 'Project saved.'), 'ok');
  await refreshProjects(); renderPanel();
}
async function loadProject(id) {
  let raw = null;
  if (state.cloud) { raw = localReadProjects().find((x) => x.id === id); if (!raw) { toast(tr('Progetto non trovato.', 'Project not found.'), 'err'); return; } }
  else { const r = await api('/api/projects/' + id); if (!r.ok) { toast(r.error || tr('Progetto non trovato.', 'Project not found.'), 'err'); return; } raw = r.project; }
  const p = newProject(String(raw.name || 'Project').slice(0, 80));
  p.id = raw.id; p.description = raw.description || ''; p.layers = Array.isArray(raw.layers) ? raw.layers : []; p.timeline = Array.isArray(raw.timeline) ? raw.timeline : [];
  p.receiver = { maxPoints: clamp(Math.round(Number(raw.receiver && raw.receiver.maxPoints) || 32), 4, maxPtsCap()) };
  p.schedule = raw.schedule && typeof raw.schedule === 'object' ? { startAt: raw.schedule.startAt || '', repeat: Math.max(0, Number(raw.schedule.repeat) || 0) } : { startAt: '', repeat: 0 };
  for (const l of p.layers) { if (!l.position) l.position = { x: 0, y: 5, z: 0 }; if (!l.colorRgb || l.colorRgb[0] > 1 || l.colorRgb[1] > 1 || l.colorRgb[2] > 1) l.colorRgb = hexToRgb(l.color || DEFAULT_COLOR); }
  state.project = p; state.selected = p.layers[0] ? p.layers[0].id : null; state.previewTime = 0; state.playing = false; state.lastSend = null;
  state.draw = { strokes: [], current: null, poly: [], tool: 'pencil', color: DEFAULT_COLOR, width: 10, fontSize: 92, text: 'FIRE', editIdx: -1, fromLayerId: null, opts: { maxPoints: 200, density: 0.6 } };
  syncTopbar(); toast(tr(`Progetto "${p.name}" caricato.`, `Project "${p.name}" loaded.`), 'ok'); go('preview');
}function newBlankProject() {
  state.project = newProject(); state.selected = null; state.previewTime = 0; state.playing = false; state.lastSend = null; state._textDraft = null;
  state.draw = { strokes: [], current: null, poly: [], tool: 'pencil', color: DEFAULT_COLOR, width: 10, fontSize: 92, text: 'FIRE', editIdx: -1, fromLayerId: null, opts: { maxPoints: 200, density: 0.6 } };
  syncTopbar(); go('home'); toast(tr('Nuovo progetto vuoto.', 'New blank project.'));
}
function exportProject() {
  const data = JSON.stringify({ format: 'rockk-project-1', exportedAt: new Date().toISOString(), project: state.project }, null, 2);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  a.download = (state.project.name || 'fits-project').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.rockk.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast(tr('Progetto esportato in JSON.', 'Project exported as JSON.'), 'ok');
}
async function importProject(file) {
  try {
    const obj = JSON.parse(await file.text()), raw = obj.project && Array.isArray(obj.project.layers) ? obj.project : obj;
    if (!Array.isArray(raw.layers) || !Array.isArray(raw.timeline)) throw new Error(tr('file non valido: mancano layers o timeline', 'invalid file: missing layers or timeline'));
    const p = newProject(String(raw.name || tr('Progetto importato', 'Imported Project')).slice(0, 80));
    p.layers = raw.layers; p.timeline = raw.timeline;
    p.receiver = { maxPoints: clamp(Math.round(Number(raw.receiver && raw.receiver.maxPoints) || 32), 4, maxPtsCap()) };
    p.schedule = raw.schedule && typeof raw.schedule === 'object' ? { startAt: raw.schedule.startAt || '', repeat: Math.max(0, Number(raw.schedule.repeat) || 0) } : { startAt: '', repeat: 0 };
    for (const l of p.layers) { if (!l.position) l.position = { x: 0, y: 5, z: 0 }; l.colorRgb = hexToRgb(l.color || DEFAULT_COLOR); }
    state.project = p; state.selected = p.layers[0] ? p.layers[0].id : null; state.previewTime = 0; state.playing = false; state.lastSend = null; state.draw.fromLayerId = null;
    syncTopbar(); toast(tr(`Progetto importato: ${p.layers.length} livelli, ${p.timeline.length} elementi.`, `Project imported: ${p.layers.length} layers, ${p.timeline.length} cues.`), 'ok'); go('preview');
  } catch (e) { toast(tr('Importazione non riuscita: ', 'Import failed: ') + e.message, 'err', 5000); }
}async function sendCurrentShow({ play = true } = {}) {
  const p = state.project;
  if (!p.timeline.length) { toast(tr('La timeline \u00E8 vuota: aggiungi almeno un elemento.', 'Timeline is empty: add at least one cue.'), 'err'); return; }
  const sched = p.schedule || {}; let scheduleAt = null; const canSchedule = !state.limits || state.limits.schedule !== false;
  if (sched.startAt && !canSchedule) toast(t('demo_sched'), '', 4500);
  if (sched.startAt && canSchedule) { const tv = new Date(sched.startAt).getTime(); if (Number.isFinite(tv) && tv > Date.now() + 2000) scheduleAt = tv; }
  const prepareOnly = !play && !scheduleAt;
  const res = await api('/api/show', { channel: state.channel, key: state.key, project: p, scheduleAt, repeat: canSchedule ? (Number(sched.repeat) || 0) : 0, prepareOnly });
  state.lastSend = res;
  if (!res.ok) { toast(res.error || tr('Invio non riuscito.', 'Send failed.'), 'err', 6000); (res.warnings || []).slice(0, 2).forEach((w) => toast(w, '', 5500)); renderPanelSafe(); return; }
  if (scheduleAt) toast(tr(`Spettacolo programmato per ${new Date(scheduleAt).toLocaleString('it-IT')}.`, `Show scheduled for ${new Date(scheduleAt).toLocaleString('en-US')}.`), 'ok', 5000);
  else if (prepareOnly) toast(tr(`Spettacolo pronto (${res.cues} comandi). Premi PLAY da HUD o Web.`, `Show prepared (${res.cues} cues). Press PLAY from HUD or Web.`), 'ok', 5000);
  else if (res.streamed) { state.stageMode = 'story'; state.previewTime = 0; state.playing = true; toast(tr(`Trasmissione live in SL avviata (${res.cues} comandi, ${fmtT(res.duration)})!`, `Live SL stream started (${res.cues} cues, ${fmtT(res.duration)})!`), 'ok', 5000); }
  else toast(tr(`Spettacolo inviato a SL: ${res.cues} comandi, ${res.duration} s.`, `Show sent to SL: ${res.cues} cues, ${res.duration} s.`), 'ok', 4500);
  (res.warnings || []).slice(0, 2).forEach((w) => toast(w, '', 5500)); renderPanelSafe(); setTimeout(pollStatus, 900);
}
function playShow() { sendCurrentShow({ play: true }); }
async function stopShow() {
  state.playing = false; const res = await api('/api/command', { channel: state.channel, key: state.key, action: 'STOP' });
  if (res.ok) toast(tr('STOP inviato a Second Life.', 'STOP sent to Second Life.'), 'ok'); else toast(res.error || tr('STOP non riuscito.', 'STOP failed.'), 'err', 5000);
  setTimeout(pollStatus, 900); renderPanelSafe();
}
async function pollStatus() { if (!state.channel) return; const r = await api('/api/status?channel=' + encodeURIComponent(state.channel)); if (r.ok) { state.status = r; updateStatusPill(); } await refreshLink(); }
async function connectRemoteInput(inp, noteEl) {
  if (!inp) return; const link = inp.value.trim(); const r = await api('/api/remote', { link });
  if (r.ok) {
    state.remoteLink = r.link || '';
    if (r.channel) { state.channel = r.channel; localStorage.setItem('rockk_channel', state.channel); }
    if (r.key) { state.key = r.key; localStorage.setItem('rockk_key', state.key); }
    inp.value = state.remoteLink;
    toast(r.linked ? tr('Ricevitore in Second Life collegato!', 'Second Life receiver linked!') : tr('Collegamento rimosso.', 'Link removed.'), 'ok', 4000);
    if (noteEl) noteEl.innerHTML = linkNote(); syncTopbar(); pollStatus();
  } else toast(r.error || tr('Stringa non valida.', 'Invalid link string.'), 'err', 6000);
}
let hudRelinking = false;
async function autoLinkHud(showToast = false) {
  const ha = state.hudAuth;
  if (!ha || !ha.url || hudRelinking) return;
  hudRelinking = true;
  try {
    const r = await api('/api/remote', { link: ha.url, e: ha.e, g: ha.g });
    if (r.ok && r.linked) {
      state.remoteLink = r.link || ''; state.demo = !!r.demo; if (r.limits) state.limits = r.limits;
      refreshDemoBanner(); syncTopbar();
      if (showToast) toast(tr('Ricevitore SL collegato automaticamente!', 'SL Receiver connected automatically!'), 'ok', 4000);
      pollStatus();
    }
  } finally { hudRelinking = false; }
}
async function refreshLink() {
  try {
    const r = await fetch('/api/remote', { headers: { 'X-Session': state.sessionId } }); if (!r.ok) return; const j = await r.json();
    if (!j.linked && state.hudAuth && state.hudAuth.url) { await autoLinkHud(false); return; }
    const next = j.linked ? (j.link || '') : '';
    if (j.linked && j.channel) { state.channel = j.channel; localStorage.setItem('rockk_channel', state.channel); }
    if (j.linked && j.key) { state.key = j.key; localStorage.setItem('rockk_key', state.key); }
    if (next !== state.remoteLink) { state.remoteLink = next; const lk = $('#prLink'), ln = $('#prLinkNote'), hl = $('#homeLink'), hn = $('#homeLinkNote'); if (lk && document.activeElement !== lk) lk.value = next; if (ln) ln.innerHTML = linkNote(); if (hl && document.activeElement !== hl) hl.value = next; if (hn) hn.innerHTML = linkNote(); }
  } catch {}
}function updateStatusPill() {
  const pill = $('#statusPill'), txt = $('#statusText'); if (!pill) return; const s = state.status;
  pill.className = 'pill ' + (s.online ? (s.playing ? 'play on' : 'on') : 'off');
  txt.textContent = s.online ? (s.stream && s.stream.active ? `${t('live_sl')} ${fmtT(s.stream.elapsed)}/${fmtT(s.stream.duration)}` : (s.playing ? t('playing') : t('online'))) : t('offline');
  const slEl = $('#slStreamLive');
  if (slEl) slEl.innerHTML = s.stream && s.stream.active ? `${tr('Trasmissione live in SL', 'Live streaming to SL')}: <b>${fmtT(s.stream.elapsed)} / ${fmtT(s.stream.duration)}</b> (${s.stream.sentCues}/${s.stream.totalCues} ${tr('comandi', 'cues')})` : (s.online ? tr('Ricevitore SL pronto (nessuno spettacolo in onda).', 'SL Receiver ready (idle).') : tr('Ricevitore SL offline.', 'SL Receiver offline.'));
}
function linkString() { return state.remoteLink || ''; }
function linkNote() {
  if (!state.remoteLink) return tr('Apri Second Life, tocca il <b>ricevitore</b>: in chat compare la stringa <b>ROCKK1|...</b>. Incollala qui e premi <b>Collega</b>.', 'In Second Life, touch your <b>receiver</b> to get the <b>ROCKK1|...</b> string in chat. Paste it here and click <b>Connect</b>.');
  return tr('Ricevitore collegato! Premi <b>TRASMETTI IN SL</b> per avviare lo spettacolo.', 'Receiver linked! Click <b>STREAM TO SL</b> to start the show.');
}function syncTopbar(){ const pn=$("#projectName"),ch=$("#channel"),ky=$("#key"); if(pn) pn.value=state.project.name; if(ch) ch.value=state.channel; if(ky) ky.value=state.key; const lk=$("#prLink"),ln=$("#prLinkNote"),hl=$("#homeLink"),hn=$("#homeLinkNote"); if(lk&&document.activeElement!==lk) lk.value=state.remoteLink||""; if(ln) ln.innerHTML=linkNote(); if(hl&&document.activeElement!==hl) hl.value=state.remoteLink||""; if(hn) hn.innerHTML=linkNote(); } // ---------------------------------------------------------------- demo show
function loadDemoShow() {
  const p = newProject('FIRE IN THE SKY \u2013 Demo');
  const heart = makeShapeLayer('heart', tr('Cuore', 'Heart')); heart.width = 8; heart.position = { x: 0, y: 6, z: 0 }; heart.pointSize = 0.24; heart.useOriginalColors = true;
  const star = makeShapeLayer('star', tr('Stella', 'Star')); star.width = 8; star.position = { x: 0, y: 6, z: 0 }; star.pointSize = 0.24; star.useOriginalColors = true;
  for (const pt of star.points) { pt[2] = 255; pt[3] = 214; pt[4] = 92; }
  const text = makeTextLayer({ text: 'FIRE IN THE SKY', font: FONTS[0].id, weight: 900, spacing: 8, strokeWidth: 2, neon: true, color: '#ffd65c', maxPoints: 110, width: 17, position: { x: 0, y: 7, z: 0 }, pointSize: 0.2 }, tr('Scritta FIRE IN THE SKY', 'FIRE IN THE SKY Text'));
  const logo = makeTextLayer({ text: 'SL', font: FONTS[0].id, weight: 900, spacing: 10, strokeWidth: 6, neon: true, color: '#59d8ff', maxPoints: 80, width: 12, position: { x: 0, y: 7, z: 0 }, pointSize: 0.24 }, 'Logo');
  p.layers = [heart, star, text, logo];
  const fx = (type, start, extra = {}) => { p.timeline.push({ id: uid('cue_'), kind: 'fx', start, fx: { type, ...EFFECT_MAP[type].defaults, color: '#ffd65c', position: { x: 0, y: 9, z: 0 }, ...extra } }); };
  fx('burst', 0.25, { color: '#ffd65c', count: 40 });
  p.timeline.push({ id: uid('cue_'), kind: 'layer', layerId: heart.id, start: 1.0, duration: 4.0, fadeIn: 0.5, fadeOut: 0.6, animIn: 'grow', move: { dx: 0, dy: 0, dz: 0 }, rotateTo: 0, scaleTo: 1 });
  p.timeline.push({ id: uid('cue_'), kind: 'morph', layerId: heart.id, layerId2: star.id, start: 4.0, duration: 2.5 });
  p.timeline.push({ id: uid('cue_'), kind: 'layer', layerId: text.id, start: 6.75, duration: 4.5, fadeIn: 0.3, fadeOut: 0.6, animIn: 'progressive', move: { dx: 0, dy: 1, dz: 0 }, rotateTo: 0, scaleTo: 1 });
  p.timeline.push({ id: uid('cue_'), kind: 'morph', layerId: text.id, layerId2: logo.id, start: 10.5, duration: 2.5 });
  p.timeline.push({ id: uid('cue_'), kind: 'hide', target: 'ALL', start: 13.25 });
  fx('multicolor', 13.5, { count: 44 }); fx('sync', 15.0, { y: 9 }); fx('aerial', 16.5, { color: '#ff5a8a', count: 48, y: 11 });
  state.project = p; state.selected = heart.id; state.previewTime = 0; state.playing = false; state.lastSend = null; state.draw.fromLayerId = null;
  syncTopbar(); go('preview'); state.stageMode = 'story'; state.playing = true; state.previewTime = 0; renderPanel();
  toast(tr('Spettacolo demo caricato. Premi TRASMETTI IN SL per inviarlo.', 'Demo show loaded. Click STREAM TO SL to launch in-world.'), 'ok', 5000);
}
function duplicateSelectedLayer() {
  const l = state.selectedLayer(); if (!l) { toast(tr('Seleziona un livello.', 'Select a layer.'), 'err'); return; }
  const copy = JSON.parse(JSON.stringify(l)); copy.id = uid('ly_'); copy.name = (l.name + tr(' (copia)', ' (copy)')).slice(0, 50); copy.position.x += 1.5;
  state.project.layers.push(copy); selectLayer(copy.id); toast(tr('Livello duplicato.', 'Layer duplicated.'), 'ok');
}
function deleteSelectedLayer() {
  const l = state.selectedLayer(); if (!l) { toast(tr('Seleziona un livello.', 'Select a layer.'), 'err'); return; }
  state.project.layers = state.project.layers.filter((x) => x.id !== l.id);
  state.project.timeline = state.project.timeline.filter((c) => !(c.layerId === l.id && (c.kind === 'layer' || c.kind === 'hide')) && !(c.kind === 'morph' && (c.layerId === l.id || c.layerId2 === l.id)));
  state.selected = null; state.draw.fromLayerId = null; updateLayerList(); renderPanel();
  toast(tr('Livello eliminato (con i suoi elementi nella timeline).', 'Layer deleted (with its timeline cues).'));
}// ---------------------------------------------------------------- render loop
function drawStage() {
  stage.resize();
  stage.clear();
  stage.drawBackground();
  const now = performance.now() / 1000;
  if (state.stageMode === 'fx') {
    const dur = (Number(state.fxParams.duration) || 1.4) + 0.5;
    const clock = (now - state.fxClock) % dur;
    const parts = fxCueParticles({ id: 'fxprev', start: 0, fx: state.fxParams }, 3);
    stage.drawFxParticles(parts, clock);
    return;
  }
  if (state.stageMode === 'story') {
    stage.renderStory(state.project, state.previewTime);
    return;
  }
  const l = state.selectedLayer();
  if (l && l.visible !== false) stage.drawLayerStatic(l, { alpha: 1, t: now });
}

let lastTs=0, lastFxClk=0, lastFxT=999, storyZeroDone=false; function fireStoryAudio(a,b){ for(const c of state.project.timeline){ if(c.kind!=="fx") continue; const t=Number(c.start)||0; if((a===0&&t===0&&!storyZeroDone)||(t>a&&t<=b)) playFxAudio(c.fx&&c.fx.type); } if(a===0) storyZeroDone=true; } function tick(ts){ const dt=Math.min(0.1,(ts-lastTs)/1000||0); lastTs=ts; if(state.stageMode==="fx"){ const dFx=(Number(state.fxParams.duration)||1.4)+0.5, fxT=((performance.now()-state.fxClock)/1000)%dFx; if(state.fxClock!==lastFxClk||fxT<lastFxT){ lastFxClk=state.fxClock; playFxAudio(state.fxSelected); } lastFxT=fxT; } else { lastFxClk=0; } if(state.playing&&state.stageMode==="story"){ const dur=projectDuration(state.project), prev=state.previewTime; state.previewTime+=dt; fireStoryAudio(prev,Math.min(dur,state.previewTime)); if(state.previewTime>=dur){ state.previewTime=state.loop?0:dur; if(state.loop) storyZeroDone=false; } } else { storyZeroDone=false; } drawStage();
  const clk = $('#previewClock');
  if (clk) {
    let dur, t;
    if (state.stageMode === 'fx') {
      dur = Number(state.fxParams.duration) || 1.4;
      t = ((performance.now() - state.fxClock) / 1000) % (dur + 0.5);
    } else {
      dur = projectDuration(state.project);
      t = state.previewTime;
    }
    clk.textContent = `${fmtT(Math.min(t, dur))} / ${fmtT(dur)}`;
    const slider = $('#previewTime');
    if (slider && document.activeElement !== slider && state.stageMode !== 'fx') {
      slider.max = String(dur);
      slider.value = String(Math.min(dur, t));
    }
    const ph = $('#tlPlayhead');
    if (ph) ph.style.left = (clamp(t / dur, 0, 1) * 100).toFixed(2) + '%';
  }
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- init
function init() {
  applyStaticI18n();
  applyUiMode();
  const bm = $('#btnModeToggle');
  if (bm) bm.addEventListener('click', () => { localStorage.setItem('rockk_ui_mode', isSimpleMode() ? 'advanced' : 'simple'); applyUiMode(); renderNav(); go(state.section || 'home'); });
  renderNav();
  syncTopbar();
  const pn = $('#projectName'); pn.addEventListener('input', () => { state.project.name = pn.value; });
  $('#channel').addEventListener('change', (e) => { state.channel = e.target.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'rockk-demo'; e.target.value = state.channel; localStorage.setItem('rockk_channel', state.channel); state.status = { online: false, playing: false }; updateStatusPill(); pollStatus(); });
  $('#key').addEventListener('change', (e) => { state.key = e.target.value.trim() || 'rockk-demo-key'; e.target.value = state.key; localStorage.setItem('rockk_key', state.key); pollStatus(); });
  $$('#stageTabs button').forEach((b) => b.addEventListener('click', () => { state.stageMode = b.dataset.mode; updateTransport(); }));
  $('#btnPreviewPlay').addEventListener('click', () => { state.stageMode = 'story'; state.playing = !state.playing; updateTransport(); });
  $('#previewTime').addEventListener('input', (e) => { state.stageMode = 'story'; state.playing = false; state.previewTime = Number(e.target.value) || 0; });
  $('#btnNewLayer').addEventListener('click', () => { state.selected = null; state.stageMode = 'layer'; go('text'); });
  $('#btnDupLayer').addEventListener('click', duplicateSelectedLayer);
  $('#btnDelLayer').addEventListener('click', deleteSelectedLayer);
  window.addEventListener('resize', () => stage.resize());
  const sec = new URLSearchParams(location.search).get('sec');
  if (sec && PANELS[sec]) go(sec); else go('home');
  loadLicence().then(()=>autoLinkHud(true)); pollStatus(); setInterval(pollStatus, 2500);
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  const bat = $('#btnAudioToggle');
  const updA = () => { if (!bat) return; const on = isAudioEnabled(); bat.textContent = on ? '\uD83D\uDD0A' : '\uD83D\uDD07'; bat.title = on ? t('audio_on') : t('audio_off'); };
  if (bat) { updA(); bat.addEventListener('click', () => { setAudioEnabled(!isAudioEnabled()); updA(); if (isAudioEnabled()) unlockAudio(); }); }
  const moveOff = { x: 0, y: 0, z: 0 };
  const updMoveTxt = () => { const el = $('#moveOffset'); if (el) el.textContent = `X: ${moveOff.x}m \u00B7 ${tr('Alt', 'Y')}: ${moveOff.y}m \u00B7 ${tr('Prof', 'Z')}: ${moveOff.z}m`; };
  updMoveTxt();
  async function moveReceiver(dx, dy, dz, reset) {
    const r = await api('/api/command', { channel: state.channel, key: state.key, action: 'MOVE', dx, dy, dz });
    if (r.ok) { if (reset) { moveOff.x = 0; moveOff.y = 0; moveOff.z = 0; } else { moveOff.x += dx; moveOff.y += dy; moveOff.z += dz; } updMoveTxt(); toast(reset ? t('mv_reset_toast') : t('mv_moved_toast', { x: moveOff.x, y: moveOff.y, z: moveOff.z }), 'ok', 2200); }
    else toast(r.error || t('mv_err'), 'err', 4500);
  }
  $$('[data-mv]').forEach((b) => b.addEventListener('click', () => { const st = Number(($('#moveStep') || {}).value) || 5; const [vx, vy, vz] = b.dataset.mv.split(',').map(Number); moveReceiver(vx * st, vy * st, vz * st, false); }));
  const bmr = $('#btnMoveReset'); if (bmr) bmr.addEventListener('click', () => { if (!moveOff.x && !moveOff.y && !moveOff.z) { toast(t('mv_center_toast')); return; } moveReceiver(-moveOff.x, -moveOff.y, -moveOff.z, true); });
  const blt = $('#btnLangToggle');
  if (blt) blt.addEventListener('click', () => { setLang(getLang() === 'en' ? 'it' : 'en'); applyStaticI18n(); applyUiMode(); renderNav(); updateStatusPill(); refreshDemoBanner(); updA(); updMoveTxt(); renderPanel(); });
  requestAnimationFrame(tick);
}
init();