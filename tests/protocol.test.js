// ROCKK STYLE - backend + protocol tests (web <-> backend <-> in-world receiver)
// Run: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = 18080 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'rockk-test-'));
let child;

function startServer() {
  return new Promise((resolve, reject) => {
    child = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], {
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
async function getText(p) {
  const r = await fetch(BASE + p);
  return { status: r.status, text: await r.text() };
}
async function getJson(p) {
  const r = await fetch(BASE + p);
  return { status: r.status, body: await r.json() };
}

const CH = 'test-ch';
const KEY = 'secret-key';

function demoProject() {
  const pts = Array.from({ length: 20 }, (_, i) => [Math.sin(i), Math.cos(i), 255, 214, 92]);
  return {
    name: 'Demo test',
    receiver: { maxPoints: 16 },
    layers: [{ id: 'ly1', name: 'Stella', type: 'shape', position: { x: 0, y: 6, z: 0 }, width: 8, depth: 0, rotation: 0, color: '#ffd65c', colorRgb: [255, 214, 92], useOriginalColors: true, slMode: 'points', points: pts }],
    timeline: [
      { id: 'c1', kind: 'fx', start: 0, fx: { type: 'burst', count: 20, color: '#ffd65c', position: { x: 0, y: 9, z: 0 }, duration: 1.2 } },
      { id: 'c2', kind: 'layer', layerId: 'ly1', start: 1, duration: 3, fadeIn: 0.4, fadeOut: 0.4, animIn: 'fade' },
    ],
  };
}

// Simulates the LSL receiver: polls, fetches chunks, parses commands.
async function simulateReceiver(channel, key, { polls = 1 } = {}) {
  let last = 'NONE';
  let show = null;
  for (let i = 0; i < polls; i++) {
    const r = await getText(`/api/sl/poll?channel=${channel}&key=${key}&st=0`);
    last = r.text;
  }
  if (last.startsWith('SHOW ')) {
    const [, id, bytes] = last.split(' ');
    let text = '';
    while (Buffer.byteLength(text) < Number(bytes)) {
      const off = Buffer.byteLength(text);
      const r = await getText(`/api/sl/show?channel=${channel}&key=${key}&id=${id}&offset=${off}`);
      assert.equal(r.status, 200);
      if (!r.text) break;
      text += r.text;
    }
    show = { id, text, bytes: Number(bytes) };
  }
  return { poll: last, show };
}

test.before(async () => { await startServer(); });
test.after(() => { if (child) child.kill(); try { fs.rmSync(DATA, { recursive: true, force: true }); } catch {} });

test('health endpoint', async () => {
  const r = await getJson('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.ok(r.body.maxShowBytes > 0);
});

test('web sends show -> receiver polls SHOW, fetches full protocol in chunks', async () => {
  const s = await post('/api/show', { channel: CH, key: KEY, project: demoProject() });
  assert.equal(s.status, 200);
  assert.equal(s.body.ok, true);
  assert.equal(s.body.cues, 2);
  const sim = await simulateReceiver(CH, KEY);
  assert.ok(sim.poll.startsWith('SHOW show_'));
  assert.ok(sim.show, 'show must be received');
  assert.equal(sim.show.bytes, s.body.bytes);
  const lines = sim.show.text.trim().split('\n');
  assert.equal(lines[lines.length - 1], 'END');
  assert.ok(lines[0].startsWith('F 0 BURST '));
  assert.ok(lines[1].startsWith('S 1 3 '));
  // status now online
  const st = await getJson(`/api/status?channel=${CH}`);
  assert.equal(st.body.online, true);
  // next poll: nothing more
  const again = await getText(`/api/sl/poll?channel=${CH}&key=${KEY}&st=0`);
  assert.equal(again.text, 'NONE');
});

test('wrong key is rejected for poll and show', async () => {
  const p = await getText(`/api/sl/poll?channel=${CH}&key=wrong&st=0`);
  assert.equal(p.status, 403);
  const sh = await post('/api/show', { channel: CH, key: 'wrong', project: demoProject() });
  assert.equal(sh.status, 400);
});

test('STOP command reaches receiver; PLAY re-arms last show', async () => {
  const stop = await post('/api/command', { channel: CH, key: KEY, action: 'STOP' });
  assert.equal(stop.status, 200);
  const simStop = await simulateReceiver(CH, KEY);
  assert.equal(simStop.poll, 'STOP');

  const play = await post('/api/command', { channel: CH, key: KEY, action: 'PLAY' });
  assert.equal(play.status, 200);
  const simPlay = await simulateReceiver(CH, KEY);
  assert.ok(simPlay.poll.startsWith('SHOW '));
  assert.ok(simPlay.show.text.includes('S 1 3 '));
});

test('FX quick launch creates a one-command show', async () => {
  const fx = await post('/api/command', { channel: CH, key: KEY, action: 'FX', fx: { type: 'ring', count: 30, color: '#59d8ff', position: { x: 1, y: 8, z: 0 }, duration: 1.5 } });
  assert.equal(fx.status, 200);
  const sim = await simulateReceiver(CH, KEY);
  assert.ok(sim.poll.startsWith('SHOW fx_'));
  assert.ok(sim.show.text.startsWith('F 0.25 RING 1 8 0 89 216 255 '));
  assert.equal(sim.show.text.trim().split('\n').pop(), 'END');
});

test('prepareOnly stores the show without arming playback; PLAY then works', async () => {
  const ch2 = 'prep-ch';
  const s = await post('/api/show', { channel: ch2, key: 'k', project: demoProject(), prepareOnly: true });
  assert.equal(s.status, 200);
  const none = await getText(`/api/sl/poll?channel=${ch2}&key=k&st=0`);
  assert.equal(none.text, 'NONE');
  const play = await post('/api/command', { channel: ch2, key: 'k', action: 'PLAY' });
  assert.equal(play.status, 200);
  const sim = await simulateReceiver(ch2, 'k');
  assert.ok(sim.poll.startsWith('SHOW show_'));
});

test('scheduled show arms only after its start time', async () => {
  const ch3 = 'sched-ch';
  const startAt = Date.now() + 1200;
  const s = await post('/api/show', { channel: ch3, key: 'k', project: demoProject(), scheduleAt: startAt, repeat: 1 });
  assert.equal(s.status, 200);
  assert.ok(s.body.scheduledAt);
  const early = await getText(`/api/sl/poll?channel=${ch3}&key=k&st=0`);
  assert.equal(early.text, 'NONE');
  await new Promise((r) => setTimeout(r, 1400));
  const due = await getText(`/api/sl/poll?channel=${ch3}&key=k&st=0`);
  assert.ok(due.text.startsWith('SHOW '), 'expected SHOW after start time, got ' + due.text);
});

test('empty timeline is refused', async () => {
  const r = await post('/api/show', { channel: 'empty-ch', key: 'k', project: { name: 'x', layers: [], timeline: [] } });
  assert.equal(r.status, 400);
  assert.ok(r.body.error);
});

test('projects: save, list, load, duplicate, delete', async () => {
  const saved = await post('/api/projects', demoProject());
  assert.equal(saved.status, 201);
  const id = saved.body.project.id;
  assert.ok(id);
  const list = await getJson('/api/projects');
  assert.ok(list.body.projects.some((p) => p.id === id));
  assert.equal(list.body.projects[0].layers, undefined, 'list must not include heavy layers');
  const one = await getJson('/api/projects/' + id);
  assert.equal(one.body.project.layers.length, 1);
  const dup = await post(`/api/projects/${id}/duplicate`, {});
  assert.equal(dup.status, 201);
  assert.notEqual(dup.body.project.id, id);
  const upd = await post('/api/projects', { ...one.body.project, name: 'Rinominato' });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.project.name, 'Rinominato');
  const del = await fetch(BASE + '/api/projects/' + id, { method: 'DELETE' });
  assert.equal(del.status, 200);
  const del2 = await fetch(BASE + '/api/projects/' + id, { method: 'DELETE' });
  assert.equal(del2.status, 404);
});

test('static web app is served', async () => {
  const idx = await getText('/');
  assert.equal(idx.status, 200);
  assert.ok(idx.text.includes('FIRE IN THE SKY'));
  const js = await getText('/js/app.js');
  assert.equal(js.status, 200);
  const trav = await getText('/..%2f..%2fserver%2fserver.js');
  assert.ok(trav.status === 403 || trav.status === 404);
});
