import { tr } from './i18n.js';
import { EFFECT_MAP } from './fx.js';
const uid = (p = 'c_') => p + Math.random().toString(36).slice(2, 9);
const qTime = (t) => Math.max(0, Math.round((Number(t) || 0) * 4) / 4);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export function fmtClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
export const SCENE_BLOCKS = [
  { id: 'opening', label: 'Apertura Scenografica', labelEn: 'Grand Opening', defaultDur: 45, types: ['fountain', 'comet', 'burst', 'ring', 'aerial'] },
  { id: 'varied', label: 'Fuochi Variati', labelEn: 'Varied Fireworks', defaultDur: 90, types: ['burst', 'multicolor', 'cascade', 'ring', 'spiral', 'aerial', 'wave', 'trails', 'sync'] },
  { id: 'fountains', label: 'Fontane, Comete & Pioggia', labelEn: 'Fountains, Comets & Rain', defaultDur: 60, types: ['fountain', 'starRain', 'sparkles', 'comet', 'trails'] },
  { id: 'choreo', label: 'Anelli, Spirali & Onde', labelEn: 'Rings, Spirals & Waves', defaultDur: 60, types: ['ring', 'spiral', 'wave', 'multicolor', 'sync'] },
  { id: 'finale', label: tr('Gran Finale Continuo','Continuous Grand Finale'), labelEn: 'Continuous Grand Finale', defaultDur: 60, types: ['multicolor', 'cascade', 'sync', 'aerial', 'burst'] },
];
const THEMES = {
  varied: ['#ffd65c', '#ff5a8a', '#59d8ff', '#a77bff', '#58f0b8', '#ff8c42', '#ffffff'],
  gold: ['#ffd65c', '#ffe89c', '#ffffff', '#59d8ff', '#c9a8ff'],
  party: ['#ff4d79', '#ffd65c', '#4de8ff', '#8cff66', '#c06bff', '#ff8c42'],
};
function mkRng(seed) {
  let a = (seed >>> 0) || 12345;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function timelineEnd(tl) {
  let end = 0;
  for (const c of tl || []) {
    const d = c.kind === 'fx' ? Number(c.fx && c.fx.duration) || 1.4 : Number(c.duration) || 0;
    end = Math.max(end, (Number(c.start) || 0) + d);
  }
  return qTime(end);
}
export function buildSceneCues({ blockId = 'varied', start = 0, duration = 60, rhythm = 'dynamic', theme = 'varied', sceneId = uid('sc_'), title = '', seed = Date.now() } = {}) {
  const blk = SCENE_BLOCKS.find((b) => b.id === blockId) || SCENE_BLOCKS[1];
  const scTitle = title || tr(blk.label, blk.labelEn);
  const pal = THEMES[theme] || THEMES.varied;
  const rnd = mkRng(seed);
  const stepBase = rhythm === 'calm' ? 2.75 : rhythm === 'intense' ? 1.35 : 2.0;
  const step = blockId === 'finale' ? Math.min(stepBase, rhythm === 'intense' ? 0.75 : 1.1) : stepBase;
  const cues = [];
  const targetEnd = qTime(start + Math.max(4, duration));
  let t = qTime(start);
  let i = 0;
  while (t < targetEnd - 0.5) {
    const type = blk.types[(i + Math.floor(rnd() * blk.types.length)) % blk.types.length];
    const def = (EFFECT_MAP[type] || EFFECT_MAP.burst).defaults;
    const fxDur = Math.min(Number(def.duration) || 1.6, Math.max(0.75, targetEnd - t));
    const ground = type === 'fountain' || type === 'sparkles';
    const x = Math.round((rnd() * 20 - 10) * 2) / 2;
    const y = ground ? 0.5 : Math.round((7 + rnd() * 5.5) * 2) / 2;
    const z = Math.round((rnd() * 6 - 3) * 2) / 2;
    const color = pal[(i + Math.floor(rnd() * pal.length)) % pal.length];
    cues.push({ id: uid(), kind: 'fx', start: qTime(t), sceneId, sceneTitle: scTitle, fx: { type, ...def, duration: fxDur, count: blockId === 'finale' ? Math.min(56, (def.count || 36) + 10) : def.count, color, position: { x, y, z } } });
    if (blockId === 'finale' && targetEnd - t <= 20 && i % 2 === 0) {
      const col2 = pal[(i + 3) % pal.length];
      cues.push({ id: uid(), kind: 'fx', start: qTime(t), sceneId, sceneTitle: scTitle, fx: { type: 'burst', ...EFFECT_MAP.burst.defaults, duration: fxDur, count: 44, color: col2, position: { x: x > 0 ? -8 : 8, y: 9.5, z: 0 } } });
    }
    t = qTime(t + step);
    i++;
  }
  return cues;
}
export function appendSceneBlock(project, { blockId = 'varied', duration = 60, rhythm = 'dynamic', theme = 'varied', layerId = '', maxCues = 4800 } = {}) {
  const start = timelineEnd(project.timeline);
  const sceneId = uid('sc_');
  let added = [];
  if (blockId === 'layer') {
    const layer = (project.layers || []).find((l) => l.id === layerId);
    if (!layer || !(layer.points || []).length) return { ok: false, error: tr('Seleziona prima un livello con punti luminosi.','Select a layer with light points first.') };
    const dur = clamp(Number(duration) || 10, 4, 60);
    const title = tr('Scena: ','Scene: ') + (layer.name || tr('Figura','Shape'));
    added.push({ id: uid(), kind: 'layer', layerId: layer.id, start, duration: dur, fadeIn: 0.6, fadeOut: 0.8, animIn: layer.type === 'text' ? 'progressive' : 'grow', move: { dx: 0, dy: 0.5, dz: 0 }, rotateTo: 0, scaleTo: 1, sceneId, sceneTitle: title });
    for (let dt = 0; dt < dur - 1.5; dt += 3.0) {
      const pal = THEMES[theme] || THEMES.varied;
      added.push({ id: uid(), kind: 'fx', start: qTime(start + dt), sceneId, sceneTitle: title, fx: { type: 'sparkles', ...EFFECT_MAP.sparkles.defaults, duration: 2.0, color: pal[Math.floor(dt) % pal.length], position: { x: (dt % 6 === 0 ? -9 : 9), y: 1, z: 0 } } });
    }
  } else {
    added = buildSceneCues({ blockId, start, duration, rhythm, theme, sceneId, seed: Date.now() + project.timeline.length });
  }
  if (project.timeline.length + added.length > maxCues) return { ok: false, error: tr('Limite massimo cue raggiunto (' + maxCues + ').','Max cues limit reached (' + maxCues + ').') };
  project.timeline.push(...added);
  return { ok: true, added: added.length, end: timelineEnd(project.timeline) };
}
export function buildContinuousShow(project, { minutes = 15, rhythm = 'dynamic', theme = 'varied', includeLayers = true, maxCues = 4800 } = {}) {
  const totalSec = clamp(Math.round((Number(minutes) || 15) * 60), 30, 1800);
  const finaleDur = totalSec <= 180 ? 30 : 60;
  const openDur = totalSec <= 180 ? 30 : 60;
  const validLayers = includeLayers ? (project.layers || []).filter((l) => (l.points || []).length > 0) : [];
  const cues = [];
  let cursor = 0;
  const addBlk = (blockId, dur, title, seedOff) => {
    if (dur < 4) return;
    const sc = buildSceneCues({ blockId, start: cursor, duration: dur, rhythm, theme, sceneId: uid('sc_'), title, seed: 9100 + seedOff });
    cues.push(...sc);
    cursor = qTime(cursor + dur);
  };
  addBlk('opening', Math.min(openDur, totalSec - finaleDur), tr('1. Apertura Scenografica','1. Grand Opening'), 1);
  const midTarget = Math.max(0, totalSec - finaleDur - cursor);
  const seq = ['varied', 'choreo', 'fountains', 'varied', 'choreo'];
  let idx = 0, lIdx = 0;
  const midEnd = qTime(cursor + midTarget);
  while (cursor < midEnd - 2) {
    const rem = qTime(midEnd - cursor);
    if (validLayers.length && idx > 0 && idx % 2 === 1 && rem >= 12) {
      const layer = validLayers[lIdx % validLayers.length];
      const lDur = Math.min(10, rem);
      const scId = uid('sc_');
      const title = tr('Scena: ','Scene: ') + (layer.name || tr('Figura','Shape'));
      cues.push({ id: uid(), kind: 'layer', layerId: layer.id, start: cursor, duration: lDur, fadeIn: 0.6, fadeOut: 0.8, animIn: layer.type === 'text' ? 'progressive' : 'grow', move: { dx: 0, dy: 0.5, dz: 0 }, rotateTo: 0, scaleTo: 1, sceneId: scId, sceneTitle: title });
      const pal = THEMES[theme] || THEMES.varied;
      cues.push({ id: uid(), kind: 'fx', start: cursor, sceneId: scId, sceneTitle: title, fx: { type: 'fountain', ...EFFECT_MAP.fountain.defaults, duration: Math.min(3, lDur), color: pal[lIdx % pal.length], position: { x: -8, y: 0.5, z: 0 } } });
      cues.push({ id: uid(), kind: 'fx', start: qTime(cursor + 2.5), sceneId: scId, sceneTitle: title, fx: { type: 'fountain', ...EFFECT_MAP.fountain.defaults, duration: Math.min(3, lDur), color: pal[(lIdx + 2) % pal.length], position: { x: 8, y: 0.5, z: 0 } } });
      cursor = qTime(cursor + lDur);
      lIdx++;
    } else {
      const bId = seq[idx % seq.length];
      const blk = SCENE_BLOCKS.find((b) => b.id === bId) || SCENE_BLOCKS[1];
      const chunk = rem <= 95 ? rem : Math.min(90, rem);
      addBlk(bId, chunk, tr(blk.label, blk.labelEn), idx + 10);
    }
    idx++;
  }
  const fRem = Math.max(15, qTime(totalSec - cursor));
  addBlk('finale', fRem, tr('Gran Finale Continuo','Continuous Grand Finale'), 999);
  if (cues.length > maxCues) return { ok: false, error: tr('Troppi comandi per il limite attuale (' + cues.length + ' > ' + maxCues + '). Riduci il ritmo.','Too many cues for current limit (' + cues.length + ' > ' + maxCues + '). Lower rhythm.') };
  project.timeline = cues;
  return { ok: true, cues: cues.length, duration: timelineEnd(cues) };
}
export function groupScenes(timeline) {
  const groups = [];
  let cur = null;
  (timeline || []).forEach((c, idx) => {
    const scId = c.sceneId || ('raw_' + idx);
    const title = c.sceneTitle || (c.kind === 'layer' ? tr('Livello','Layer') : c.kind === 'morph' ? 'Morphing' : c.kind === 'hide' ? tr('Nascondi','Hide') : tr('Fuoco singolo','Single Firework'));
    const st = Number(c.start) || 0;
    const d = c.kind === 'fx' ? Number(c.fx && c.fx.duration) || 1.4 : Number(c.duration) || 0;
    const en = st + d;
    if (cur && cur.sceneId === scId) {
      cur.items.push(c);
      cur.start = Math.min(cur.start, st);
      cur.end = Math.max(cur.end, en);
    } else {
      cur = { sceneId: scId, title, start: st, end: en, items: [c] };
      groups.push(cur);
    }
  });
  for (const g of groups) g.duration = qTime(Math.max(0.25, g.end - g.start));
  return groups;
}
function repackGroups(groups) {
  const out = [];
  let cursor = 0;
  for (const g of groups) {
    const base = g.start;
    let maxEnd = 0;
    for (const c of g.items) {
      const copy = { ...c, start: qTime(cursor + ((Number(c.start) || 0) - base)) };
      const d = copy.kind === 'fx' ? Number(copy.fx && copy.fx.duration) || 1.4 : Number(copy.duration) || 0;
      maxEnd = Math.max(maxEnd, copy.start + d);
      out.push(copy);
    }
    cursor = qTime(maxEnd);
  }
  return out;
}
export function moveScene(project, sceneId, dir) {
  const gs = groupScenes(project.timeline);
  const idx = gs.findIndex((g) => g.sceneId === sceneId);
  const next = idx + dir;
  if (idx < 0 || next < 0 || next >= gs.length) return false;
  const tmp = gs[idx]; gs[idx] = gs[next]; gs[next] = tmp;
  project.timeline = repackGroups(gs);
  return true;
}
export function deleteScene(project, sceneId) {
  const gs = groupScenes(project.timeline).filter((g) => g.sceneId !== sceneId);
  project.timeline = repackGroups(gs);
}
export function duplicateScene(project, sceneId, maxCues = 4800) {
  const gs = groupScenes(project.timeline);
  const g = gs.find((x) => x.sceneId === sceneId);
  if (!g) return { ok: false };
  if (project.timeline.length + g.items.length > maxCues) return { ok: false, error: tr('Limite cue raggiunto.','Cue limit reached.') };
  const newId = uid('sc_');
  const end = timelineEnd(project.timeline);
  const copies = g.items.map((c) => ({ ...JSON.parse(JSON.stringify(c)), id: uid(), sceneId: newId, start: qTime(end + ((Number(c.start) || 0) - g.start)) }));
  project.timeline.push(...copies);
  return { ok: true };
}
export function compactTimeline(project) {
  project.timeline = repackGroups(groupScenes(project.timeline));
}


export function showPanelHtml(ctx){
  const { state, projectDuration, fmtT, esc } = ctx;
  const p=state.project, c=state.showCfg, st=state.status, total=projectDuration(p), gs=groupScenes(p.timeline), layers=(p.layers||[]).filter((l)=>(l.points||[]).length>0);
  const bars=gs.map((g)=>`<div class="blk" style="left:${((g.start/total)*100).toFixed(2)}%;width:${Math.max(1.5,(g.duration/total)*100).toFixed(2)}%;background:${(g.title.startsWith("Scena:")||g.title.startsWith("Scene:"))?"#59d8ff":g.title.includes("Finale")?"#ff5a8a":"#ffd65c"}" title="${esc(g.title)} (${fmtT(g.start)} - ${fmtT(g.end)})">${esc(g.title)}</div>`).join("");
  const rows=gs.map((g,i)=>`<div class="sb-scene"><span class="sb-time">${fmtT(g.start)} - ${fmtT(g.end)}</span><div class="sb-info"><b>${i+1}. ${esc(g.title)}</b><span>${g.items.length} ${tr("sequenze","cues")} \u00B7 ${Math.round(g.duration)} s</span></div><div class="btns fix"><button class="btn sm cyan" data-jump="${g.start}">\u25B6 ${tr("Prova da qui","Test from here")}</button><button class="icon-btn" data-up="${g.sceneId}" title="${tr("Sposta su","Move up")}">\u2191</button><button class="icon-btn" data-dn="${g.sceneId}" title="${tr("Sposta giu","Move down")}">\u2193</button><button class="icon-btn" data-dup="${g.sceneId}" title="${tr("Duplica","Duplicate")}">\u29C9</button><button class="icon-btn" data-del="${g.sceneId}" title="${tr("Elimina","Delete")}">\u2715</button></div></div>`).join("");
  const live=st.stream&&st.stream.active?`${tr("Trasmissione live in SL","Live streaming to SL")}: <b>${fmtT(st.stream.elapsed)} / ${fmtT(st.stream.duration)}</b> (${st.stream.sentCues}/${st.stream.totalCues} ${tr("comandi","cues")})`:(st.online?tr("Ricevitore SL pronto.","SL Receiver ready."):tr("Ricevitore SL offline: collegalo in INIZIA prima di trasmettere.","SL Receiver offline: connect it in HOME first."));
  return `<h1>${tr("SPETTACOLO 15 MINUTI","15-MINUTE SHOW")} <span class="badge gold">${fmtT(total)}</span></h1><p class="lead">${tr("Monta uno spettacolo continuo senza interruzioni, guardalo in anteprima sul PC e trasmettilo in Second Life solo se ti piace.","Build a continuous non-stop show, preview it here, and stream it to Second Life whenever you like.")}</p><div class="card step-card"><h3>${tr("1. Generatore rapido (1 click)","1. Quick Generator (1-Click)")}</h3><div class="sb-grid"><label class="field"><span>${tr("Durata","Duration")}</span><select id="sbMin">${[3,5,10,15,20,30].map((m)=>`<option value="${m}" ${Number(c.minutes)===m?"selected":""}>${m} ${tr("minuti","minutes")}</option>`).join("")}</select></label><label class="field"><span>${tr("Ritmo fuochi","Fireworks Rhythm")}</span><select id="sbRhy"><option value="calm" ${c.rhythm==="calm"?"selected":""}>${tr("Rilassato","Calm")}</option><option value="dynamic" ${c.rhythm==="dynamic"?"selected":""}>${tr("Dinamico (consigliato)","Dynamic (recommended)")}</option><option value="intense" ${c.rhythm==="intense"?"selected":""}>${tr("Intenso / Festa","Intense / Party")}</option></select></label><label class="field"><span>${tr("Colori","Colors")}</span><select id="sbThm"><option value="varied" ${c.theme==="varied"?"selected":""}>${tr("Gran Spettacolo Variato","Grand Varied Show")}</option><option value="gold" ${c.theme==="gold"?"selected":""}>${tr("Oro & Neon Elegante","Gold & Neon Elegant")}</option><option value="party" ${c.theme==="party"?"selected":""}>${tr("Multicolore Festa","Party Multicolor")}</option></select></label></div><div class="row" style="margin-top:10px"><label class="row fix small"><input type="checkbox" id="sbLay" ${c.includeLayers?"checked":""}> ${tr("Includi Scritte / Immagini / Disegni","Include Text / Images / Drawings")} (${layers.length})</label><button class="btn primary" id="sbGen">\u2605 ${tr("Genera Spettacolo Continuo","Generate Continuous Show")}</button></div></div><div class="card"><h3>${tr("2. Aggiungi blocco in coda (0 pause)","2. Append Scene Block (0 pauses)")}</h3><div class="sb-grid"><label class="field"><span>${tr("Tipo blocco","Block type")}</span><select id="sbBlk">${SCENE_BLOCKS.map((b)=>`<option value="${b.id}" ${c.blockId===b.id?"selected":""}>${esc(tr(b.label,b.labelEn))}</option>`).join("")}<option value="layer" ${c.blockId==="layer"?"selected":""}>${tr("Mia Scritta / Immagine / Disegno","My Text / Image / Drawing")}</option></select></label>${c.blockId==="layer"?`<label class="field"><span>${tr("Scegli livello","Choose layer")}</span><select id="sbLaySel">${layers.length?layers.map((l)=>`<option value="${l.id}" ${(c.layerId||layers[0].id)===l.id?"selected":""}>${esc(l.name)}</option>`).join(""):`<option value="">${tr("Nessun livello creato","No layers created")}</option>`}</select></label>`:""}<label class="field"><span>${tr("Durata blocco (s)","Block duration (s)")}</span><input type="number" id="sbDur" min="5" max="300" step="5" value="${Number(c.blockDur)||60}"></label></div><div class="btns" style="margin-top:10px"><button class="btn cyan" id="sbAdd">${tr("+ Aggiungi blocco","+ Add Block")}</button><button class="btn sm" id="sbComp">\u21BA ${tr("Elimina pause","Remove gaps")}</button><button class="btn sm danger" id="sbClr">${tr("Svuota tutto","Clear all")}</button></div></div><div class="card"><h3>${tr("3. Anteprima sul PC","3. Preview")} (${gs.length} ${tr("scene","scenes")} \u00B7 ${p.timeline.length} ${tr("fuochi","fireworks")} \u00B7 ${fmtT(total)})</h3><div class="tl-bar" id="sbBar">${bars}<div class="ph" id="tlPlayhead" style="left:0%"></div></div><div class="sb-jump"><button class="btn sm" id="sbJ0">0:00</button><button class="btn sm" id="sbJm30">-30s</button><button class="btn sm primary" id="sbPlay">${state.playing?"\u23F8 "+tr("Pausa","Pause"):"\u25B6 "+tr("Anteprima","Preview")}</button><button class="btn sm" id="sbJp30">+30s</button><button class="btn sm" id="sbJmid">${tr("Metà","Mid")}</button><button class="btn sm" id="sbJfin">${tr("Finale","Finale")}</button><button class="btn sm" data-go="preview">${tr("Anteprima grande","Full preview")}</button></div><div style="margin-top:12px;max-height:280px;overflow-y:auto">${rows||`<div class="note">${tr("Nessuna scena ancora: premi <b>Genera Spettacolo Continuo</b> sopra.","No scenes yet: click <b>Generate Continuous Show</b> above.")}</div>`}</div></div><div class="card step-card"><h3>${tr("4. Se ti piace, trasmetti in Second Life","4. Stream to Second Life")}</h3><p class="small muted" id="slStreamLive">${live}</p><div class="btns"><button class="btn primary" id="sbSend">\u2726 ${tr("TRASMETTI SPETTACOLO IN SL","STREAM SHOW TO SL")}</button><button class="btn pink" id="sbStop">\u25A0 STOP IN SL</button><button class="btn" id="sbSave">${tr("Salva progetto","Save project")}</button></div></div>`;
}
export function bindShowPanel(root, ctx){
  const { state, projectDuration, fmtT, clamp, saveProject, sendCurrentShow, stopShow, go, renderPanel, updateTransport, toast } = ctx;
  const q=(s)=>root.querySelector(s), qa=(s)=>Array.from(root.querySelectorAll(s));
  const p=state.project, c=state.showCfg, maxC=state.limits?state.limits.maxCues:4800;
  qa("[data-go]").forEach((b)=>b.addEventListener("click",()=>go(b.dataset.go)));
  q("#sbMin").addEventListener("change",(e)=>{ c.minutes=Number(e.target.value)||15; });
  q("#sbRhy").addEventListener("change",(e)=>{ c.rhythm=e.target.value; });
  q("#sbThm").addEventListener("change",(e)=>{ c.theme=e.target.value; });
  q("#sbLay").addEventListener("change",(e)=>{ c.includeLayers=e.target.checked; });
  q("#sbBlk").addEventListener("change",(e)=>{ c.blockId=e.target.value; const blk=SCENE_BLOCKS.find((x)=>x.id===c.blockId); c.blockDur=blk?blk.defaultDur:12; renderPanel(); });
  const ls=q("#sbLaySel"); if(ls) ls.addEventListener("change",(e)=>{ c.layerId=e.target.value; });
  q("#sbDur").addEventListener("input",(e)=>{ c.blockDur=clamp(Number(e.target.value)||60,5,300); });
  q("#sbGen").addEventListener("click",()=>{ const r=buildContinuousShow(p,{minutes:c.minutes,rhythm:c.rhythm,theme:c.theme,includeLayers:c.includeLayers,maxCues:maxC}); if(!r.ok){ toast(r.error,"err",5000); return; } state.stageMode="story"; state.previewTime=0; state.playing=true; state.loop=false; toast(tr(`Spettacolo continuo generato (${fmtT(r.duration)}, ${r.cues} sequenze).`,`Continuous show generated (${fmtT(r.duration)}, ${r.cues} cues).`),"ok",4500); renderPanel(); });
  q("#sbAdd").addEventListener("click",()=>{ const layers=(p.layers||[]).filter((l)=>(l.points||[]).length>0); const lid=c.layerId||(layers[0]?layers[0].id:""); const r=appendSceneBlock(p,{blockId:c.blockId,duration:c.blockDur,rhythm:c.rhythm,theme:c.theme,layerId:lid,maxCues:maxC}); if(!r.ok){ toast(r.error,"err",4500); return; } state.stageMode="story"; renderPanel(); toast(tr(`Blocco aggiunto (totale ${fmtT(r.end)}).`,`Block added (total ${fmtT(r.end)}).`),"ok",2800); });
  q("#sbComp").addEventListener("click",()=>{ compactTimeline(p); renderPanel(); toast(tr("Pause eliminate.","Gaps removed."),"ok"); });
  q("#sbClr").addEventListener("click",()=>{ p.timeline=[]; state.playing=false; state.previewTime=0; renderPanel(); });
  q("#sbBar").addEventListener("click",(e)=>{ const r=e.currentTarget.getBoundingClientRect(), tot=projectDuration(p); state.stageMode="story"; state.previewTime=clamp((e.clientX-r.left)/r.width,0,1)*tot; updateTransport(); });
  const jump=(t)=>{ const tot=projectDuration(p); state.stageMode="story"; state.previewTime=clamp(t,0,tot); state.playing=true; renderPanel(); };
  q("#sbJ0").addEventListener("click",()=>jump(0));
  q("#sbJm30").addEventListener("click",()=>jump(state.previewTime-30));
  q("#sbJp30").addEventListener("click",()=>jump(state.previewTime+30));
  q("#sbJmid").addEventListener("click",()=>jump(projectDuration(p)*0.5));
  q("#sbJfin").addEventListener("click",()=>jump(Math.max(0,projectDuration(p)-60)));
  q("#sbPlay").addEventListener("click",()=>{ state.stageMode="story"; state.playing=!state.playing; renderPanel(); });
  qa("[data-jump]").forEach((b)=>b.addEventListener("click",()=>jump(Number(b.dataset.jump)||0)));
  qa("[data-up]").forEach((b)=>b.addEventListener("click",()=>{ moveScene(p,b.dataset.up,-1); renderPanel(); }));
  qa("[data-dn]").forEach((b)=>b.addEventListener("click",()=>{ moveScene(p,b.dataset.dn,1); renderPanel(); }));
  qa("[data-dup]").forEach((b)=>b.addEventListener("click",()=>{ const r=duplicateScene(p,b.dataset.dup,maxC); if(!r.ok&&r.error) toast(r.error,"err"); renderPanel(); }));
  qa("[data-del]").forEach((b)=>b.addEventListener("click",()=>{ deleteScene(p,b.dataset.del); renderPanel(); }));
  q("#sbSend").addEventListener("click",()=>sendCurrentShow({play:true}));
  q("#sbStop").addEventListener("click",()=>stopShow());
  q("#sbSave").addEventListener("click",()=>saveProject(false));
}