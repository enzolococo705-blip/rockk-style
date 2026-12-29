// ROCKK STYLE - FIREWORKS ART CREATOR - programma desktop (Electron)
// Avvia il backend locale e mostra il Creator in una finestra sua.
// Il collegamento a Second Life usa la stringa del ricevitore (http-in):
// nessun tunnel, nessun server esterno.
'use strict';

const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');

const PORT = 8080;
let win = null;
let server = null;

function startBackend() {
  process.env.PORT = String(PORT);
  process.env.HOST = '127.0.0.1';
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
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'ROCKK STYLE - FIREWORKS ART CREATOR',
    backgroundColor: '#0b1020',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  try {
    await startBackend();
    await win.loadURL(`http://127.0.0.1:${PORT}/`);
  } catch (err) {
    await win.loadURL('data:text/html,<h1 style="font-family:sans-serif;color:#fff;background:#0b1020">ROCKK STYLE: errore avvio backend (' + encodeURIComponent(String(err && err.message || err)) + ')</h1>');
    return;
  }
}

if (process.env.ROCKK_SELFTEST === '1') {
  // Test automatico senza finestra: avvia il backend, poi esce.
  app.whenReady().then(async () => {
    await startBackend();
    console.log('BACKEND OK');
    if (server) server.close();
    app.quit();
  });
} else {
  app.whenReady().then(createWindow);
}

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  if (server) { try { server.close(); } catch {} }
});
