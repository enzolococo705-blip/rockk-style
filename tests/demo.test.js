// ROCKK STYLE - demo version tests (real limits enforced by the backend)
// Run: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = 19080 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'rockk-demo-test-'));
let child;

function startServer() {
  return new Promise((resolve, reject) => {
    child = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js'), '--demo'], {
      env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ROCKK_DATA: DATA },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (d) => { if (String(d).includes('backend')) resolve(); });
    child.stderr.on('data', (d) => process.stderr.write(d));
    child.on('exit', (c) => { if (c) reject(new Error('server exit ' + c)); });
    setTimeout(() => resolve(), 1500);
  });
}

async function post(p, body) {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
async function getJson(p) {
  const r = await fetch(BASE + p);
  return { status: r.status, body: await r.json() };
}
async function getText(p) {
  const r = await fetch(BASE + p);
  return { status: r.status, text: await r.text() };
}

const CH = 'demo-ch';
const KEY = 'demo-key';

function layerWithPoints(id, n = 30) {
  const pts = Array.from({ length: n }, (_, i) => [Math.sin(i), Math.cos(i), 255, 214, 92]);
  return { id, name: 'Figura ' + id, type: 'shape', position: { x: 0, y: 6, z: 0 }, width: 8, depth: 0, rotation: 0, color: '#ffd65c', colorRgb: [255, 214, 92], useOriginalColors: true, slMode: 'points', points: pts };
}

function project(cues) {
  return {
    name: 'Demo limiti',
    receiver: { maxPoints: 64 },
    layers: [layerWithPoints('ly1'), layerWithPoints('ly2')],
    timeline: Array.from({ length: cues }, (_, i) => ({ id: 'c' + i, kind: 'hide', start: i, target: 'ALL' })),
  };
}

test('health reports demo mode and limits', async () => {
  await startServer();
  const h = await getJson('/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.body.demo, true);
  assert.equal(h.body.limits.maxProjects, 1);
  assert.equal(h.body.limits.maxLayers, 6);
  assert.equal(h.body.limits.maxCues, 10);
  assert.equal(h.body.limits.maxMaxPoints, 16);
  assert.equal(h.body.limits.maxDuration, 60);
  assert.equal(h.body.limits.schedule, false);
  assert.equal(h.body.limits.textureWatermark, true);
});

test('demo rejects too many timeline cues and layers', async () => {
  const tooMany = await post('/api/show', { channel: CH, key: KEY, project: project(11) });
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.body.demoLimit, 'cues');
  assert.match(tooMany.body.error, /DEMO/);

  const p = project(1);
  p.layers = Array.from({ length: 7 }, (_, i) => layerWithPoints('ly' + i));
  const tooManyLayers = await post('/api/show', { channel: CH, key: KEY, project: p });
  assert.equal(tooManyLayers.status, 400);
  assert.equal(tooManyLayers.body.demoLimit, 'layers');
});

test('demo rejects scheduled shows', async () => {
  const r = await post('/api/show', { channel: CH, key: KEY, project: project(1), scheduleAt: Date.now() + 60000, repeat: 0 });
  assert.equal(r.status, 400);
  assert.equal(r.body.demoLimit, 'schedule');
  const r2 = await post('/api/show', { channel: CH, key: KEY, project: project(1), repeat: 2 });
  assert.equal(r2.status, 400);
  assert.equal(r2.body.demoLimit, 'schedule');
});

test('demo saves only one project', async () => {
  const p1 = project(1);
  const a = await post('/api/projects', p1);
  assert.equal(a.status, 201);
  const b = await post('/api/projects', { ...p1, id: null, name: 'Secondo' });
  assert.equal(b.status, 400);
  assert.match(b.body.error, /DEMO/);
  // Updating the saved project still works.
  const upd = await post('/api/projects', { ...a.body.project, name: 'Aggiornato' });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.project.name, 'Aggiornato');
  // Duplicate is blocked too.
  const dup = await post(`/api/projects/${a.body.project.id}/duplicate`, {});
  assert.equal(dup.status, 400);
});

test('demo show plays with points capped to 16', async () => {
  const p = project(2);
  p.timeline = [
    { id: 'c0', kind: 'layer', layerId: 'ly1', start: 0, duration: 2, fadeIn: 0.4, fadeOut: 0.4, animIn: 'fade' },
    { id: 'c1', kind: 'layer', layerId: 'ly2', start: 2, duration: 2, fadeIn: 0.4, fadeOut: 0.4, animIn: 'fade' },
  ];
  const s = await post('/api/show', { channel: CH, key: KEY, project: p });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  const poll = await getText(`/api/sl/poll?channel=${CH}&key=${KEY}`);
  assert.equal(poll.text, `SHOW ${s.body.showId} ${s.body.bytes}`);
  const show = await getText(`/api/sl/show?channel=${CH}&key=${KEY}&id=${s.body.showId}&offset=0`);
  assert.equal(show.status, 200);
  const lines = show.text.trim().split('\n');
  assert.equal(lines[lines.length - 1], 'END');
  const sLines = lines.filter((l) => l.startsWith('S '));
  assert.equal(sLines.length, 2);
  for (const line of sLines) {
    const hex = line.split(' ').pop();
    assert.match(hex, /^[0-9A-F]+$/);
    assert.equal(hex.length / 10, 16);
  }
  // STOP works as usual.
  const stop = await post('/api/command', { channel: CH, key: KEY, action: 'STOP' });
  assert.equal(stop.status, 200);
  const poll2 = await getText(`/api/sl/poll?channel=${CH}&key=${KEY}`);
  assert.equal(poll2.text, 'STOP');
});

test.after(() => { if (child) child.kill(); });
