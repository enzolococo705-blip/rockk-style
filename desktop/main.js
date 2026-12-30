// FIRE IN THE SKY - programma desktop (Electron)
'use strict';
const { app, BrowserWindow, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const PORT = 8080;
let win = null;
let server = null;
function readEdition() {
  const cands = [
    path.join(__dirname, 'edition.json'),
    process.resourcesPath ? path.join(process.resourcesPath, 'edition.json') : '',
  ].filter(Boolean);
  for (const fp of cands) {
    try {
      if (fs.existsSync(fp)) {
        const j = JSON.parse(fs.readFileSync(fp, 'utf8'));
        return {
          demo: j.demo === true,
          title: String(j.title || (j.demo ? 'FIRE IN THE SKY DEMO' : 'FIRE IN THE SKY PREMIUM')),
        };
      }
    } catch {}
  }
  const demo = process.env.ROCKK_DEMO === '1' || process.argv.includes('--demo');
  return { demo, title: demo ? 'FIRE IN THE SKY DEMO' : 'FIRE IN THE SKY PREMIUM' };
}
const EDITION = readEdition();
app.setName(EDITION.title);
function startBackend() {
  process.env.PORT = String(PORT);
  process.env.HOST = '127.0.0.1';
  process.env.ROCKK_DEMO = EDITION.demo ? '1' : '0';
  if (!process.env.ROCKK_DATA) {
    process.env.ROCKK_DATA = path.join(app.getPath('userData'), 'data');
  }
  const serverFile = app.isPackaged
    ? path.join(process.resourcesPath, 'server', 'server.js')
    : path.join(__dirname, '..', 'server', 'server.js');
  const mod = require(serverFile);
  server = mod.server;
  return new Promise((resolve, reject) => {
    const onErr = (err) => reject(err);
    server.once('error', onErr);
    server.listen(PORT, '127.0.0.1', () => {
      server.removeListener('error', onErr);
      resolve();
    });
  });
}async function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: EDITION.title,
    backgroundColor: '#0b1020',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true },
  });
  win.webContents.on('page-title-updated', (e) => {
    e.preventDefault();
    win.setTitle(EDITION.title);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  try {
    await startBackend();
    await win.loadURL(`http://127.0.0.1:${PORT}/`);
    win.setTitle(EDITION.title);
  } catch (err) {
    const msg = encodeURIComponent(String((err && err.message) || err));
    await win.loadURL('data:text/html,<h1 style="font-family:sans-serif;color:#fff;background:#0b1020">' + encodeURIComponent(EDITION.title) + ': errore avvio backend (' + msg + ')</h1>');
  }
}
if (process.env.ROCKK_SELFTEST === '1') {
  app.whenReady().then(async () => {
    await startBackend();
    console.log('BACKEND OK | ' + EDITION.title + ' | DEMO=' + EDITION.demo);
    if (server) server.close();
    app.quit();
  });
} else {
  app.whenReady().then(createWindow);
}
app.on('window-all-closed', () => { app.quit(); });
app.on('before-quit', () => { if (server) { try { server.close(); } catch {} } });