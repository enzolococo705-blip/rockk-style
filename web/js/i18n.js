const URL_LANG = new URLSearchParams(location.search).get('lang');
let curLang = (URL_LANG === 'en' || URL_LANG === 'it')
  ? URL_LANG
  : (localStorage.getItem('rockk_lang') || ((navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en'));
export function getLang() { return curLang; }
export function isEn() { return curLang === 'en'; }
export function setLang(l) {
  curLang = l === 'en' ? 'en' : 'it';
  localStorage.setItem('rockk_lang', curLang);
  document.documentElement.lang = curLang;
}
document.documentElement.lang = curLang;
const FX_EN = {
  burst: ['Classic Burst', 'LSL Particles'],
  multicolor: ['Multicolor Burst', '3 LSL bursts'],
  cascade: ['Cascade Burst', '4 LSL bursts'],
  starRain: ['Star Rain', 'LSL Particles'],
  fountain: ['Light Fountain', 'LSL Particles'],
  comet: ['Comet', 'LSL Particles'],
  spiral: ['Spiral', 'LSL Particles'],
  ring: ['Ring', 'LSL Particles'],
  wave: ['Light Wave', 'LSL Particles'],
  trails: ['Color Trails', 'LSL Particles'],
  sparkles: ['Sparkles', 'LSL Particles'],
  aerial: ['Aerial Burst', 'LSL Particles'],
  sync: ['Synchronized Bursts', '3 LSL bursts'],
};
export function fxLabel(id, fb) { return isEn() && FX_EN[id] ? FX_EN[id][0] : fb; }
export function fxSlLabel(id, fb) { return isEn() && FX_EN[id] ? FX_EN[id][1] : fb; }
const D = {
  it: {
    brand_sub: 'CREA FUOCHI E SPETTACOLI',
    project_ph: 'Nome progetto',
    lbl_channel: 'Canale',
    lbl_key: 'Chiave',
    key_ph: 'chiave',
    offline: 'ricevitore offline',
    online: 'ricevitore online',
    playing: 'IN RIPRODUZIONE',
    live_sl: 'IN ONDA SL',
    btn_adv: '\u2699 Avanzate',
    btn_simple: '\u2728 Vista Semplice',
    tab_layer: 'Livello',
    tab_story: 'Spettacolo',
    btn_prev: '\u25B6 Anteprima',
    move_title: 'Direzione Fuochi',
    mv_fwd: '\u2191 Avanti',
    mv_up: '\u25B2 Alto',
    mv_back: '\u2193 Indietro',
    mv_left: '\u25C0 Sinistra',
    mv_down: '\u25BC Basso',
    mv_right: '\u25B6 Destra',
    mv_reset: '\u2302 Centro',
    layers_title: 'Elementi dello spettacolo',
    btn_new_layer: '+ Nuovo livello',
    btn_dup: 'Duplica',
    btn_del: 'Elimina',
    stage_hint: 'Scegli un livello o aggiungine uno dagli strumenti.',
    no_layers: 'Nessun livello. Crea un testo, un\'immagine o un disegno.',
    nav_steps: 'PASSAGGI',
    nav_create: 'CREA',
    nav_show: 'SPETTACOLO',
    audio_on: 'Suoni anteprima attivi',
    audio_off: 'Suoni anteprima disattivati',
    mv_center_toast: 'Già al centro.',
    mv_reset_toast: 'Ricevitore riportato al centro.',
    mv_moved_toast: 'Fuochi spostati ({x}, {y}, {z} m).',
    mv_err: 'Errore spostamento.',
    demo_banner: '<b>VERSIONE DEMO</b> \u00B7 max {layers} livelli \u00B7 max {dur}s durata \u00B7 max {cues} elementi timeline \u00B7 max {pts} punti per figura \u00B7 {prj} progetto salvato \u00B7 nessuno spettacolo programmato \u00B7 texture esportate con scritta DEMO. Passa alla versione completa per togliere i limiti.',
    demo_cues: 'Versione DEMO: massimo {n} elementi nella timeline. Passa alla versione completa per togliere il limite.',
    demo_layers: 'Versione DEMO: massimo {n} livelli. Passa alla versione completa per togliere il limite.',
    demo_sched: 'Versione DEMO: gli spettacoli programmati non sono disponibili. Lo spettacolo parte subito.',
    server_err: 'Server non raggiungibile.',
    http_err: 'Errore HTTP {s}',
  },  en: {
    brand_sub: 'FIREWORKS ART CREATOR',
    project_ph: 'Project name',
    lbl_channel: 'Channel',
    lbl_key: 'Key',
    key_ph: 'key',
    offline: 'receiver offline',
    online: 'receiver online',
    playing: 'PLAYING',
    live_sl: 'LIVE IN SL',
    btn_adv: '\u2699 Advanced',
    btn_simple: '\u2728 Simple View',
    tab_layer: 'Layer',
    tab_story: 'Show',
    btn_prev: '\u25B6 Preview',
    move_title: 'Fireworks Position',
    mv_fwd: '\u2191 Forward',
    mv_up: '\u25B2 Up',
    mv_back: '\u2193 Back',
    mv_left: '\u25C0 Left',
    mv_down: '\u25BC Down',
    mv_right: '\u25B6 Right',
    mv_reset: '\u2302 Center',
    layers_title: 'Show Elements',
    btn_new_layer: '+ New Layer',
    btn_dup: 'Duplicate',
    btn_del: 'Delete',
    stage_hint: 'Select a layer or create one using the tools.',
    no_layers: 'No layers yet. Create text, an image or a drawing.',
    nav_steps: 'STEPS',
    nav_create: 'CREATE',
    nav_show: 'SHOW',
    audio_on: 'Preview sounds enabled',
    audio_off: 'Preview sounds muted',
    mv_center_toast: 'Already centered.',
    mv_reset_toast: 'Receiver reset to center.',
    mv_moved_toast: 'Fireworks moved ({x}, {y}, {z} m).',
    mv_err: 'Move error.',
    demo_banner: '<b>DEMO VERSION</b> \u00B7 max {layers} layers \u00B7 max {dur}s duration \u00B7 max {cues} timeline cues \u00B7 max {pts} points per shape \u00B7 {prj} saved project \u00B7 no scheduled shows \u00B7 exported textures include DEMO watermark. Upgrade to Premium to unlock all limits.',
    demo_cues: 'DEMO version: maximum {n} timeline cues. Upgrade to Premium to remove this limit.',
    demo_layers: 'DEMO version: maximum {n} layers. Upgrade to Premium to remove this limit.',
    demo_sched: 'DEMO version: scheduled shows are disabled. Starting show immediately.',
    server_err: 'Server unreachable.',
    http_err: 'HTTP Error {s}',
  },
};
export function t(key, vars) {
  let s = (D[curLang] && D[curLang][key]) || D.it[key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', String(v));
  return s;
}
export function tr(it, en) { return curLang === 'en' ? en : it; }
export function applyStaticI18n() {
  document.title = 'FIRE IN THE SKY \u2013 Fireworks Art Creator';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  const bl = document.getElementById('btnLangToggle');
  if (bl) bl.textContent = curLang === 'en' ? '\uD83C\uDF10 EN' : '\uD83C\uDF10 IT';
}