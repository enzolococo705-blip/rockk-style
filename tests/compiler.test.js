// ROCKK STYLE - compiler tests. Run: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('../server/lib/compiler');

function heart() {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    pts.push([Math.sin(t), Math.cos(t), 255, 70, 120]);
  }
  return pts;
}

function baseProject() {
  return {
    receiver: { maxPoints: 16 },
    layers: [
      { id: 'a', name: 'Cuore', type: 'shape', position: { x: 0, y: 5, z: 0 }, width: 8, depth: 0, rotation: 0, color: '#ff4d7d', colorRgb: [255, 77, 125], useOriginalColors: true, slMode: 'points', points: heart() },
      { id: 'b', name: 'Foto', type: 'image', position: { x: 0, y: 8, z: 2 }, width: 12, depth: 0, rotation: 0, color: '#ffd65c', colorRgb: [255, 214, 92], useOriginalColors: false, slMode: 'texture', textureUuid: '12345678-1234-1234-1234-123456789abc', points: heart() },
      { id: 'c', name: 'Senza UUID', type: 'image', position: { x: 0, y: 8, z: 0 }, width: 10, color: '#ffffff', colorRgb: [255, 255, 255], slMode: 'texture', textureUuid: '', points: heart() },
    ],
    timeline: [
      { id: '1', kind: 'fx', start: 0.25, fx: { type: 'burst', count: 30, color: '#ffd65c', position: { x: 0, y: 9, z: 0 }, duration: 1.2 } },
      { id: '2', kind: 'layer', layerId: 'a', start: 1.0, duration: 4, fadeIn: 0.5, fadeOut: 0.5 },
      { id: '3', kind: 'morph', layerId: 'a', layerId2: 'a', start: 5, duration: 2 },
      { id: '4', kind: 'layer', layerId: 'b', start: 7.5, duration: 3, fadeIn: 0.5, fadeOut: 0.5 },
      { id: '5', kind: 'hide', target: 'ALL', start: 10.75 },
      { id: '6', kind: 'fx', start: 11, fx: { type: 'multicolor', duration: 1 } },
      { id: '7', kind: 'fx', start: 11, fx: { type: 'cascade', duration: 1 } },
      { id: '8', kind: 'fx', start: 11, fx: { type: 'sync', duration: 1 } },
      { id: '9', kind: 'layer', layerId: 'c', start: 12, duration: 2 },
    ],
  };
}

test('compile produces protocol lines and END', () => {
  const r = c.compile(baseProject());
  const lines = r.text.trim().split('\n');
  assert.equal(lines[lines.length - 1], 'END');
  assert.ok(lines.some((l) => l.startsWith('F 0.25 BURST ')));
  assert.ok(lines.some((l) => l.startsWith('S 1 4 0 5 0 8 0 255 77 125 1 ')));
  assert.ok(lines.some((l) => l.startsWith('M 5 2 0 5 0 8 255 77 125 255 77 125 1 1 ')));
  assert.ok(lines.some((l) => l.startsWith('I 7.5 3 0 8 2 12 0 255 214 92 0.5 0.5 12345678-1234-1234-1234-123456789abc')));
  assert.ok(lines.includes('H 10.75 ALL'));
  assert.equal(r.duration, 14);
});

test('expanded effects: multicolor=3, cascade=4, sync=3 bursts', () => {
  const p = baseProject();
  p.timeline = [
    { id: '1', kind: 'fx', start: 0, fx: { type: 'multicolor', duration: 1 } },
    { id: '2', kind: 'fx', start: 2, fx: { type: 'cascade', duration: 1 } },
    { id: '3', kind: 'fx', start: 4, fx: { type: 'sync', duration: 1 } },
  ];
  const r = c.compile(p);
  const fx = r.text.trim().split('\n').filter((l) => l.startsWith('F '));
  assert.equal(fx.length, 3 + 4 + 3);
  assert.equal(r.warnings.length, 0);
});

test('points are capped to receiver.maxPoints and warnings report it', () => {
  const r = c.compile(baseProject());
  const s = r.text.split('\n').find((l) => l.startsWith('S '));
  const hex = s.split(' ').pop();
  assert.equal(hex.length, 16 * 10);
  assert.match(hex, /^[0-9A-F]+$/);
  assert.ok(r.warnings.some((w) => w.includes('ridotti a 16')));
});

test('texture layer without UUID falls back to points with warning', () => {
  const r = c.compile(baseProject());
  assert.ok(r.warnings.some((w) => w.includes('UUID')));
  assert.ok(r.text.includes('S 12 2 '));
});

test('decode points round-trip position and color', () => {
  const pts = [[0, 0, 255, 0, 128], [1, -1, 10, 20, 30]];
  const hex = c.encodePointsExact(pts, [255, 255, 255], true);
  assert.equal(hex.length, 20);
  const v = (at) => parseInt(hex.substr(at, 2), 16);
  const dx = (v(0) / 254) * 2 - 1;
  const dy = (v(2) / 254) * 2 - 1;
  assert.ok(Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01);
  const x1 = (v(10) / 254) * 2 - 1;
  const y1 = (v(12) / 254) * 2 - 1;
  assert.ok(Math.abs(x1 - 1) < 0.01 && Math.abs(y1 + 1) < 0.01);
  assert.ok(v(4) >= 254 && v(8) >= 127 && v(8) <= 129);
});

test('oversized show is reported', () => {
  const p = { receiver: { maxPoints: 64 }, layers: [], timeline: [] };
  const pts = Array.from({ length: 64 }, (_, i) => [Math.sin(i), Math.cos(i), 10, 20, 30]);
  p.layers.push({ id: 'x', name: 'X', type: 'draw', position: { x: 0, y: 5, z: 0 }, width: 10, color: '#ffffff', colorRgb: [255, 255, 255], slMode: 'points', points: pts });
  for (let i = 0; i < 45; i++) p.timeline.push({ id: 'c' + i, kind: 'layer', layerId: 'x', start: i, duration: 1 });
  const r = c.compile(p);
  assert.ok(r.bytes > c.MAX_SHOW_BYTES);
  assert.ok(r.warnings.some((w) => w.includes('troppo grande')));
});

test('empty timeline compiles to END only', () => {
  const r = c.compile({ layers: [], timeline: [] });
  assert.equal(r.cues, 0);
  assert.equal(r.text, 'END\n');
});
