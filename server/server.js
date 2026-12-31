// ROCKK STYLE - FIREWORKS ART CREATOR - backend
// Zero dependencies. Run: node server/server.js
// Env: PORT (default 8080), HOST (default 127.0.0.1), ROCKK_DATA (data folder)
// Demo version: node server/server.js --demo   (or ROCKK_DEMO=1)
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { JsonStore } = require('./lib/store');
const compiler = require('./lib/compiler');
const limits = require('./lib/limits');
const DEMO = limits.isDemo();
const LIMITS = limits.getLimits(DEMO);
const DEMO_TEXT = 'Versione DEMO: passa alla versione completa per togliere questo limite.';

const ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');
const IS_CLOUD = !!(process.env.RENDER || process.env.ROCKK_CLOUD === '1');
const SIGN_SECRET = String(process.env.ROCKK_SIGN_SECRET || '').trim();
const DATA_DIR = process.env.ROCKK_DATA || path.join(ROOT, 'data');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || (IS_CLOUD ? '0.0.0.0' : '127.0.0.1');
const CHUNK_SIZE = 3000;
const ONLINE_WINDOW_MS = 12000;
const projects = new JsonStore(path.join(DATA_DIR, 'projects.json'), { projects: [] });
const channels = new Map();
const sessions = new Map();
const REMOTE_CHUNK = 1000;
const REMOTE_GAP_MS = 1100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function cleanSid(v) {
  const s = String(v || '').trim().replace(/[^a-z0-9_-]/gi, '').slice(0, 48);
  return s || 'local';
}
function reqSid(req, url, body) {
  return cleanSid(url.searchParams.get('s') || req.headers['x-session'] || (body && body.session));
}
function getSession(sid) {
  let s = sessions.get(sid);
  if (!s) {
    if (sessions.size > 250) {
      const cut = Date.now() - 6 * 3600 * 1000;
      for (const [k, v] of sessions) if (k !== 'local' && v.lastActive < cut && !v.remoteStream.active) sessions.delete(k);
    }
    s = {
      id: sid, demo: SIGN_SECRET ? true : DEMO,
      remote: { url: '', channel: '', key: '', link: '', reachable: false, playing: false, lastCheck: 0 },
      remotePush: Promise.resolve(),
      remoteStream: { timers: [], active: false, startedAt: 0, duration: 0, totalCues: 0, sentCues: 0 },
      remoteCheckInFlight: null, lastActive: Date.now(),
    };
    sessions.set(sid, s);
  }
  s.lastActive = Date.now();
  return s;
}
function verifyEdition(urlStr, ed, sig) {
  if (!SIGN_SECRET) return null;
  if (ed === 'p' && urlStr && sig) {
    const exp = crypto.createHash('sha256').update(`${urlStr}|p|${SIGN_SECRET}`, 'utf8').digest('hex').slice(0, 12);
    if (String(sig).toLowerCase() === exp) return false;
  }
  return true;
}
function sessionLimits(sess) { return limits.getLimits(sess ? sess.demo : DEMO); }
function stopRemoteStream(sess) {
  for (const t of sess.remoteStream.timers) clearTimeout(t);
  sess.remoteStream.timers = []; sess.remoteStream.active = false; sess.remote.playing = false;
}
function packLines(lines, maxB = 1800) {
  const out = []; let cur = '';
  for (const ln of lines) { const add = cur ? '\n' + ln : ln; if (cur && Buffer.byteLength(cur + add) > maxB) { out.push(cur); cur = ln; } else cur += add; }
  if (cur) out.push(cur); return out;
}
function splitLongShape(ln) {
  if (!ln.startsWith('S ')) return [ln];
  const p = ln.split(' '); if (p.length < 13 || p[12].length <= 1400) return [ln];
  const out = []; let h = p[12];
  while (h.length > 1400) { out.push('S+ ' + h.slice(0, 1400)); h = h.slice(1400); }
  out.push(p.slice(0, 12).join(' ') + ' ' + h); return out;
}
function startRemoteStream(sess, text, duration) {
  stopRemoteStream(sess);
  const groups = new Map(); let total = 0;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const ln = raw.trim(); if (!ln || ln === 'END') continue;
    const b = Math.round(Math.max(0, Number(ln.split(' ')[1]) || 0) / 1.0) * 1000;
    if (!groups.has(b)) groups.set(b, []);
    for (const sub of splitLongShape(ln)) groups.get(b).push(sub);
    total++;
  }
  const buckets = Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  sess.remoteStream = { timers: [], active: true, startedAt: Date.now(), duration, totalCues: total, sentCues: 0 };
  sess.remote.playing = true;
  let seq = remotePost(sess, 'STOP').catch(() => {});
  for (const [ms, lines] of buckets) {
    const chunks = packLines(lines, 1800);
    const tm = setTimeout(() => {
      if (!sess.remoteStream.active || !sess.remote.url) return;
      for (let ci = 0; ci < chunks.length; ci++) {
        const pl = 'EXEC ' + chunks[ci];
        seq = seq.catch(() => {}).then(async () => {
          if (!sess.remoteStream.active || !sess.remote.url) return;
          if (ci > 0) await sleep(200);
          await remotePost(sess, pl).catch(async () => { if (!sess.remoteStream.active || !sess.remote.url) return; await sleep(280); await remotePost(sess, pl).catch(() => {}); });
        });
      }
      sess.remoteStream.sentCues += lines.length;
    }, ms + 120);
    sess.remoteStream.timers.push(tm);
  }
  const endTm = setTimeout(() => { if (!sess.remoteStream.active) return; stopRemoteStream(sess); if (sess.remote.url) remotePost(sess, 'STOP').catch(() => {}); }, Math.max(2000, Math.round((duration + 8) * 1000)));
  sess.remoteStream.timers.push(endTm);
  return { streamed: true, buckets: buckets.length, totalCues: total };
}
async function remotePost(sess, body, timeoutMs = 8000) {
  let r;
  try { r = await fetch(sess.remote.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, signal: AbortSignal.timeout(timeoutMs) }); }
  catch { sess.remote.reachable = false; sess.remote.playing = false; throw Object.assign(new Error('SL receiver unreachable. Touch the receiver or re-open Dashboard from HUD.'), { status: 502 }); }
  if (!r.ok) { sess.remote.reachable = false; sess.remote.playing = false; throw Object.assign(new Error('SL receiver HTTP ' + r.status), { status: 502 }); }
  sess.remote.reachable = true; sess.remote.lastCheck = Date.now(); return r.text();
}
async function remoteCheck(url, timeoutMs = 4500) {
  let r;
  try { r = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(timeoutMs) }); }
  catch { throw Object.assign(new Error('SL receiver unreachable. Check that gener 1 is rezzed in SL.'), { status: 502 }); }
  const txt = (await r.text().catch(() => '')).trim();
  if (!r.ok || !/^ROCKK\|/.test(txt)) throw Object.assign(new Error('Invalid SL receiver response (' + r.status + ')'), { status: 502 });
  return { playing: txt.includes('playing') };
}
function parseRemoteLink(linkRaw) {
  let link = String(linkRaw || '').trim(); const rIdx = link.indexOf('ROCKK1|');
  if (rIdx >= 0) link = link.slice(rIdx).replace(/["'\s]+$/g, '');
  else if (/^https?:\/\//i.test(link)) link = 'ROCKK1|' + link.split(/\s+/)[0] + '|rockk-demo|rockk-demo-key';
  if (!link) return { ok: true, url: '', channel: '', key: '' };
  if (!/^ROCKK1\|/.test(link)) return { ok: false, error: 'Stringa non valida: deve iniziare con ROCKK1|' };
  const parts = link.split('|').map((s) => s.trim()), url = (parts[1] || '').replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(url)) return { ok: false, error: 'Indirizzo nella stringa non valido.' };
  if (/^https?:\/\/(127\.|localhost|\[::1\])/i.test(url) && process.env.ROCKK_ALLOW_LOCAL !== '1') return { ok: false, error: 'La stringa contiene 127.0.0.1.' };
  return { ok: true, url, channel: cleanChannel(parts[2]) || 'rockk-demo', key: cleanKey(parts[3]) || 'rockk-demo-key' };
}
function splitChunks(text, maxLen) {
  const chunks = []; let cur = ''; const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] + (i < lines.length - 1 ? '\n' : ''); if (!line) continue;
    if (Buffer.byteLength(cur + line, 'utf8') <= maxLen) cur += line;
    else { if (cur) { chunks.push(cur); cur = ''; } if (Buffer.byteLength(line, 'utf8') <= maxLen) cur = line; else { const buf = Buffer.from(line, 'utf8'); for (let off = 0; off < buf.length; off += maxLen) chunks.push(buf.subarray(off, off + maxLen).toString('utf8')); } }
  }
  if (cur) chunks.push(cur); return chunks.length ? chunks : [text];
}
function queueShow(sess, id, text) {
  const run = sess.remotePush.catch(() => {}).then(async () => {
    const parts = splitChunks(text, REMOTE_CHUNK);
    for (let i = 0; i < parts.length; i++) { await remotePost(sess, 'SHOW ' + id + ' ' + (i + 1) + ' ' + parts.length + ' ' + parts[i]); if (i < parts.length - 1) await sleep(REMOTE_GAP_MS); }
    await sleep(250);
  });
  sess.remotePush = run; return run;
}const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  res.writeHead(status, { 'Content-Length': buf.length, 'Cache-Control': 'no-store', ...headers });
  res.end(buf);
}
function json(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8' });
}
function readBody(req, limit = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function newId(prefix = '') {
  return prefix + crypto.randomBytes(6).toString('hex');
}

function cleanChannel(v) {
  return String(v || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
}
function cleanKey(v) {
  return String(v || '').trim().slice(0, 80);
}

// Returns the channel state when channel + key are valid, else null.
function authChannel(channelRaw, keyRaw, create = false) {
  const channel = cleanChannel(channelRaw);
  const key = cleanKey(keyRaw);
  if (!channel || !key) return null;
  let ch = channels.get(channel);
  if (!ch) {
    if (!create) return null;
    ch = { key, lastSeen: 0, receiverState: 'idle', pending: null, show: null, lastShowId: null, schedule: null };
    channels.set(channel, ch);
    return ch;
  }
  if (ch.key !== key) return null;
  return ch;
}

function channelStatus(channel) {
  const ch = channels.get(channel);
  if (!ch) return { online: false, playing: false, showId: null, duration: 0, receiverState: 'idle' };
  const online = Date.now() - ch.lastSeen < ONLINE_WINDOW_MS;
  return {
    online,
    playing: online && ch.receiverState === 'playing',
    showId: ch.lastShowId,
    duration: ch.show ? ch.show.duration : 0,
    lastSeen: ch.lastSeen || null,
    receiverState: online ? ch.receiverState : 'offline',
    scheduledAt: ch.schedule ? ch.schedule.at : null,
  };
}

// Stores a compiled show for a channel and marks it pending for the receiver.
function armShow(ch, project, allowOversize = false) {
  const result = compiler.compile(project);
  if (!allowOversize && result.bytes > result.maxBytes) {
    return { ok: false, error: 'Spettacolo troppo grande per il ricevitore.', warnings: result.warnings, bytes: result.bytes, maxBytes: result.maxBytes };
  }
  if (result.cues < 1) {
    return { ok: false, error: 'La timeline e vuota: aggiungi almeno un cue.', warnings: result.warnings };
  }
  const show = {
    id: newId('show_'),
    text: result.text,
    bytes: result.bytes,
    duration: result.duration,
    cues: result.cues,
    createdAt: Date.now(),
  };
  ch.show = show;
  ch.pending = { type: 'play', showId: show.id };
  return { ok: true, showId: show.id, bytes: result.bytes, duration: result.duration, cues: result.cues, warnings: result.warnings, preview: result.text.split('\n').slice(0, 6) };
}

function normalizeProject(body, existingId, lim = LIMITS) {
  const p = body && typeof body === 'object' ? body : {};
  const name = String(p.name || 'Senza titolo').slice(0, 80);
  const layers = Array.isArray(p.layers) ? p.layers.slice(0, lim.maxLayers) : [];
  const timeline = Array.isArray(p.timeline) ? p.timeline.slice(0, lim.maxCues) : [];
  const receiver = { maxPoints: Math.min(lim.maxMaxPoints, Math.max(1, Math.round(Number(p.receiver && p.receiver.maxPoints) || 32))) };
  return {
    id: existingId || (typeof p.id === 'string' && /^[a-z0-9_-]{1,40}$/i.test(p.id) ? p.id : newId('prj_')),
    name, description: String(p.description || '').slice(0, 400), layers, timeline, receiver,
    schedule: p.schedule && typeof p.schedule === 'object' ? { startAt: p.schedule.startAt || null, repeat: Math.max(0, Math.min(100, Math.round(Number(p.schedule.repeat) || 0))) } : { startAt: null, repeat: 0 },
  };
}
async function handleApi(req, res, url) {
  const p = url.pathname, method = req.method;
  const sess = getSession(reqSid(req, url));
  if (p === '/api/health' && method === 'GET') {
    const u = url.searchParams.get('u');
    const edP = url.searchParams.get('e'); if (SIGN_SECRET && (u || edP === 'd')) { const vd = verifyEdition(u, edP, url.searchParams.get('g')); if (vd !== null) sess.demo = vd; }
    const lim = sessionLimits(sess);
    return json(res, 200, {
      ok: true, name: 'FIRE IN THE SKY', version: '1.0.0', maxShowBytes: compiler.MAX_SHOW_BYTES, time: Date.now(),
      cloud: IS_CLOUD, demo: sess.demo,
      limits: { maxProjects: lim.maxProjects, maxLayers: lim.maxLayers, maxCues: lim.maxCues, maxMaxPoints: lim.maxMaxPoints, maxDuration: lim.maxDuration, schedule: lim.schedule, textureWatermark: lim.textureWatermark },
    });
  }
  if (p === '/api/projects' && method === 'GET') {
    const db = await projects.read(); return json(res, 200, { projects: db.projects.map((x) => ({ ...x, layers: undefined })) });
  }
  if (p === '/api/projects' && method === 'POST') {
    const body = await readBody(req); const db = await projects.read(); const list = db.projects;
    const lim = sessionLimits(sess); const idx = body.id ? list.findIndex((x) => x.id === body.id) : -1;
    if (idx >= 0) {
      const next = normalizeProject(body, list[idx].id, lim); next.createdAt = list[idx].createdAt || Date.now(); next.updatedAt = Date.now(); list[idx] = next;
      await projects.write(() => {}); return json(res, 200, { project: next, list: list.map((x) => ({ ...x, layers: undefined })) });
    }
    if (list.length >= lim.maxProjects) return json(res, 400, { error: sess.demo ? `Versione DEMO: puoi salvare ${lim.maxProjects} solo progetto. ${DEMO_TEXT}` : `Libreria piena (${lim.maxProjects} progetti).` });
    const next = normalizeProject(body, null, lim); next.createdAt = Date.now(); next.updatedAt = Date.now();
    await projects.write((db2) => { db2.projects.push(next); }); return json(res, 201, { project: next });
  }
  let m = /^\/api\/projects\/([a-z0-9_-]+)$/i.exec(p);
  if (m && method === 'GET') { const db = await projects.read(); const found = db.projects.find((x) => x.id === m[1]); if (!found) return json(res, 404, { error: 'Progetto non trovato.' }); return json(res, 200, { project: found }); }
  if (m && method === 'DELETE') { const db = await projects.read(); const before = db.projects.length; await projects.write((db2) => { db2.projects = db2.projects.filter((x) => x.id !== m[1]); }); if (before === db.projects.length) return json(res, 404, { error: 'Progetto non trovato.' }); return json(res, 200, { ok: true }); }
  m = /^\/api\/projects\/([a-z0-9_-]+)\/duplicate$/i.exec(p);
  if (m && method === 'POST') {
    const db = await projects.read(); const found = db.projects.find((x) => x.id === m[1]); if (!found) return json(res, 404, { error: 'Progetto non trovato.' });
    const lim = sessionLimits(sess);
    if (db.projects.length >= lim.maxProjects) return json(res, 400, { error: sess.demo ? `Versione DEMO: puoi salvare ${lim.maxProjects} solo progetto. ${DEMO_TEXT}` : `Libreria piena (${lim.maxProjects} progetti).` });
    const copy = { ...structuredClone(found), id: newId('prj_'), name: (found.name + ' (copia)').slice(0, 80), createdAt: Date.now(), updatedAt: Date.now() };
    await projects.write((db2) => { db2.projects.push(copy); }); return json(res, 201, { project: copy });
  }  // ---------- Web -> in-world ----------
  const chKey = (raw) => (sess.id === 'local' ? cleanChannel(raw) : (sess.id + ':' + cleanChannel(raw)));
  if (p === '/api/show' && method === 'POST') {
    const body = await readBody(req); const s2 = getSession(reqSid(req, url, body)); const lim = sessionLimits(s2);
    const ch = authChannel(s2.id === 'local' ? body.channel : (s2.id + ':' + cleanChannel(body.channel)), body.key, true);
    if (!ch) return json(res, 400, { error: 'Canale o chiave non validi.' });
    const rp = body.project || {}, rawLayers = Array.isArray(rp.layers) ? rp.layers.length : 0, rawCues = Array.isArray(rp.timeline) ? rp.timeline.length : 0;
    const rawScheduleAt = Number(body.scheduleAt) || 0, rawRepeat = Math.max(0, Math.round(Number(body.repeat) || 0));
    if (s2.demo) {
      if (rawLayers > lim.maxLayers) return json(res, 400, { error: `Versione DEMO: massimo ${lim.maxLayers} livelli (${rawLayers}). ${DEMO_TEXT}`, demoLimit: 'layers' });
      if (rawCues > lim.maxCues) return json(res, 400, { error: `Versione DEMO: massimo ${lim.maxCues} elementi timeline (${rawCues}). ${DEMO_TEXT}`, demoLimit: 'cues' });
      if (!lim.schedule && (rawScheduleAt > Date.now() + 1000 || rawRepeat > 0)) return json(res, 400, { error: `Versione DEMO: gli spettacoli programmati non sono disponibili. ${DEMO_TEXT}`, demoLimit: 'schedule' });
    }
    const project = normalizeProject(body.project, body.project && body.project.id, lim);
    const armed = armShow(ch, project, !!s2.remote.url);
    if (!armed.ok) return json(res, 400, armed);
    if (s2.demo && lim.maxDuration && armed.duration > lim.maxDuration) { ch.pending = null; ch.schedule = null; ch.show = null; return json(res, 400, { error: `Versione DEMO: durata massima ${lim.maxDuration}s (${Math.ceil(armed.duration)}s). ${DEMO_TEXT}`, demoLimit: 'duration' }); }
    if (s2.remote.url) {
      if (rawScheduleAt > Date.now() + 1000 || rawRepeat > 0) return json(res, 400, { error: 'Gli spettacoli programmati non sono disponibili con il collegamento diretto.' });
      const warns = (armed.warnings || []).filter((w) => !w.startsWith('Spettacolo troppo grande'));
      if (!body.prepareOnly) { const info = startRemoteStream(s2, ch.show.text, ch.show.duration); return json(res, 200, { ...armed, warnings: warns, prepared: false, remote: true, streamed: true, buckets: info.buckets }); }
      return json(res, 200, { ...armed, warnings: warns, prepared: true, remote: true, streamed: true });
    }
    const scheduleAt = Number(body.scheduleAt) || 0, repeat = Math.max(0, Math.min(100, Math.round(Number(body.repeat) || 0)));
    if (scheduleAt > Date.now() + 1000) { ch.pending = null; ch.schedule = { at: scheduleAt, repeat, gapMs: Math.max(2000, (armed.duration + 2) * 1000), showId: armed.showId }; }
    else if (body.prepareOnly) { ch.pending = null; ch.schedule = null; } else ch.schedule = null;
    return json(res, 200, { ...armed, prepared: !!body.prepareOnly, scheduledAt: scheduleAt > Date.now() ? scheduleAt : null });
  }
  if (p === '/api/command' && method === 'POST') {
    const body = await readBody(req); const s2 = getSession(reqSid(req, url, body));
    const ch = authChannel(s2.id === 'local' ? body.channel : (s2.id + ':' + cleanChannel(body.channel)), body.key, true);
    if (!ch) return json(res, 400, { error: 'Canale o chiave non validi.' });
    const action = String(body.action || '').toUpperCase();
    if (s2.remote.url) {
      if (action === 'STOP' || action === 'CLEAR') { stopRemoteStream(s2); await remotePost(s2, action); s2.remote.playing = false; if (action === 'CLEAR') ch.show = null; return json(res, 200, { ok: true, action, remote: true }); }
      if (action === 'PLAY') { if (!ch.show) return json(res, 400, { error: 'Nessuno spettacolo pronto.' }); const info = startRemoteStream(s2, ch.show.text, ch.show.duration); return json(res, 200, { ok: true, action: 'PLAY', showId: ch.show.id, duration: ch.show.duration, remote: true, streamed: true, buckets: info.buckets }); }
      if (action === 'FX') { const fx = body.fx && typeof body.fx === 'object' ? body.fx : {}; const line = compiler.fxLine(0.25, fx) + '\nEND\n'; const show = { id: newId('fx_'), text: line, bytes: Buffer.byteLength(line), duration: Number(fx.duration) || 1.2, cues: 1, createdAt: Date.now() }; ch.show = show; await queueShow(s2, show.id, show.text); await remotePost(s2, 'PLAY'); s2.remote.playing = true; return json(res, 200, { ok: true, action: 'FX', line: line.trim(), showId: show.id, remote: true }); }
      if (action === 'MOVE') { const dx = Math.max(-50, Math.min(50, Number(body.dx) || 0)), dy = Math.max(-50, Math.min(50, Number(body.dy) || 0)), dz = Math.max(-50, Math.min(50, Number(body.dz) || 0)); await remotePost(s2, 'MOVE ' + dx + ' ' + dy + ' ' + dz); return json(res, 200, { ok: true, action: 'MOVE', dx, dy, dz, remote: true }); }
      return json(res, 400, { error: 'Azione non supportata: ' + action });
    }
    if (action === 'STOP') { ch.pending = { type: 'stop' }; ch.schedule = null; ch.receiverState = 'idle'; return json(res, 200, { ok: true, action: 'STOP' }); }
    if (action === 'PLAY') { if (!ch.show) return json(res, 400, { error: 'Nessuno spettacolo pronto.' }); ch.pending = { type: 'play', showId: ch.show.id }; return json(res, 200, { ok: true, action: 'PLAY', showId: ch.show.id, duration: ch.show.duration }); }
    if (action === 'FX') { const fx = body.fx && typeof body.fx === 'object' ? body.fx : {}; const line = compiler.fxLine(0.25, fx) + '\nEND\n'; const show = { id: newId('fx_'), text: line, bytes: Buffer.byteLength(line), duration: Number(fx.duration) || 1.2, cues: 1, createdAt: Date.now() }; ch.show = show; ch.pending = { type: 'play', showId: show.id }; return json(res, 200, { ok: true, action: 'FX', line: line.trim(), showId: show.id }); }
    if (action === 'MOVE') return json(res, 400, { error: 'Collega prima il ricevitore in Second Life.' });
    if (action === 'CLEAR') { ch.pending = { type: 'stop' }; ch.schedule = null; ch.show = null; return json(res, 200, { ok: true, action: 'CLEAR' }); }
    return json(res, 400, { error: 'Azione non supportata: ' + action });
  }
  if (p === '/api/remote' && method === 'GET') {
    return json(res, 200, { linked: !!sess.remote.url, link: sess.remote.link, channel: sess.remote.channel, key: sess.remote.key, demo: sess.demo });
  }
  if (p === '/api/remote' && method === 'POST') {
    const body = await readBody(req); const s2 = getSession(reqSid(req, url, body));
    const parsed = parseRemoteLink(body.link); if (!parsed.ok) return json(res, 400, { error: parsed.error });
    if (!parsed.url) { stopRemoteStream(s2); s2.remote = { url: '', channel: '', key: '', link: '', reachable: false, playing: false, lastCheck: 0 }; return json(res, 200, { ok: true, linked: false, link: '', channel: '', key: '', demo: s2.demo, limits: sessionLimits(s2) }); }
    const status = await remoteCheck(parsed.url);
    const vd = verifyEdition(parsed.url, body.e, body.g); if (vd !== null) s2.demo = vd;
    s2.remote = { url: parsed.url, channel: parsed.channel, key: parsed.key, link: 'ROCKK1|' + parsed.url + '|' + parsed.channel + '|' + parsed.key, reachable: true, playing: status.playing, lastCheck: Date.now() };
    const ch = authChannel(s2.id === 'local' ? s2.remote.channel : (s2.id + ':' + s2.remote.channel), s2.remote.key, true);
    if (ch) ch.lastSeen = Date.now();
    return json(res, 200, { ok: true, linked: true, link: s2.remote.link, channel: s2.remote.channel, key: s2.remote.key, demo: s2.demo, limits: sessionLimits(s2) });
  }
  if (p === '/api/link' && method === 'GET') {
    const channel = cleanChannel(url.searchParams.get('channel')) || 'rockk-demo', key = cleanKey(url.searchParams.get('key')) || 'rockk-demo-key';
    let base = String(process.env.ROCKK_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    if (!base) { const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http'; base = proto + '://' + (req.headers.host || '127.0.0.1:8080'); }
    return send(res, 200, `ROCKK1|${base}|${channel}|${key}|${base}/`, { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  if (p === '/api/status' && method === 'GET') {
    const channel = cleanChannel(url.searchParams.get('channel'));
    const st = channelStatus(sess.id === 'local' ? channel : chKey(channel));
    if (sess.remote.url) {
      if (!sess.remoteStream.active && Date.now() - sess.remote.lastCheck > 4000) {
        if (!sess.remoteCheckInFlight) {
          sess.remoteCheckInFlight = remoteCheck(sess.remote.url, 3500)
            .then((s) => { sess.remote.reachable = true; sess.remote.playing = s.playing; sess.remote.lastCheck = Date.now(); })
            .catch(() => { sess.remote.reachable = false; sess.remote.playing = false; sess.remote.lastCheck = Date.now(); })
            .finally(() => { sess.remoteCheckInFlight = null; });
        }
        await sess.remoteCheckInFlight;
      }
      st.online = sess.remote.reachable; st.playing = sess.remote.reachable && (sess.remote.playing || sess.remoteStream.active);
      st.receiverState = sess.remote.reachable ? (sess.remote.playing ? 'playing' : 'idle') : 'offline';
    }
    const stream = sess.remoteStream.active ? { active: true, elapsed: Math.min(Math.round(sess.remoteStream.duration), Math.max(0, Math.round((Date.now() - sess.remoteStream.startedAt) / 1000))), duration: Math.round(sess.remoteStream.duration), sentCues: sess.remoteStream.sentCues, totalCues: sess.remoteStream.totalCues } : null;
    return json(res, 200, { channel, remote: !!sess.remote.url, ...st, stream });
  }  // ---------- In-world (LSL receiver) ----------
  if (p === '/api/sl/poll' && method === 'GET') {
    const ch = authChannel(url.searchParams.get('channel'), url.searchParams.get('key'));
    if (!ch) return send(res, 403, 'DENIED', { 'Content-Type': 'text/plain' });
    ch.lastSeen = Date.now();
    const st = String(url.searchParams.get('st') || '');
    if (st === '1' || st === '0') ch.receiverState = st === '1' ? 'playing' : 'idle';
    if (!ch.pending && ch.schedule && Date.now() >= ch.schedule.at) {
      if (ch.show && ch.show.id === ch.schedule.showId) {
        ch.pending = { type: 'play', showId: ch.schedule.showId };
        if (ch.schedule.repeat > 0) {
          ch.schedule.at = Date.now() + ch.schedule.gapMs;
          ch.schedule.repeat -= 1;
        } else {
          ch.schedule = null;
        }
      } else {
        ch.schedule = null;
      }
    }
    const pending = ch.pending;
    ch.pending = null;
    if (pending && pending.type === 'stop') return send(res, 200, 'STOP', { 'Content-Type': 'text/plain' });
    if (pending && pending.type === 'play' && ch.show && ch.show.id === pending.showId) {
      ch.lastShowId = ch.show.id;
      return send(res, 200, `SHOW ${ch.show.id} ${ch.show.bytes}`, { 'Content-Type': 'text/plain' });
    }
    return send(res, 200, 'NONE', { 'Content-Type': 'text/plain' });
  }
  if (p === '/api/sl/show' && method === 'GET') {
    const ch = authChannel(url.searchParams.get('channel'), url.searchParams.get('key'));
    if (!ch) return send(res, 403, 'DENIED', { 'Content-Type': 'text/plain' });
    ch.lastSeen = Date.now();
    const id = url.searchParams.get('id');
    const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    if (!ch.show || ch.show.id !== id) return send(res, 404, 'EXPIRED', { 'Content-Type': 'text/plain' });
    const buf = Buffer.from(ch.show.text, 'utf8');
    return send(res, 200, buf.subarray(offset, offset + CHUNK_SIZE), { 'Content-Type': 'text/plain' });
  }

  return json(res, 404, { error: 'Endpoint non trovato.' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(WEB_DIR, rel));
  if (!file.startsWith(WEB_DIR)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    send(res, 200, data, { 'Content-Type': type });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else serveStatic(req, res, url);
  } catch (err) {
    const status = err.status || 500;
    if (url.pathname.startsWith('/api/')) json(res, status, { error: err.message || 'Errore interno' });
    else send(res, status, 'Errore');
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`FIRE IN THE SKY backend su http://${HOST}:${PORT}`);
    console.log(`Dati: ${DATA_DIR}`);
    console.log(DEMO ? 'Modalita: DEMO (limiti attivi)' : 'Modalita: completa');
  });
}

module.exports = { server, channels };