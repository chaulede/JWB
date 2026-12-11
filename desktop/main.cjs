const { app, BrowserWindow, net, protocol, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const origin = 'jwb://whiteboard';
const startUrl = origin + '/index.html';
const root = path.join(__dirname, 'web');

protocol.registerSchemesAsPrivileged([
  { scheme: 'jwb', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

function isLocal(url) {
  return url.startsWith(origin + '/');
}

function createWindow(whiteboardSession, show = true) {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    show,
    webPreferences: {
      session: whiteboardSession,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.webContents.on('will-navigate', (event, url) => {
    if (!isLocal(url)) event.preventDefault();
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    // JWB uses empty windows to render printable notes.
    if (url === 'about:blank') return { action: 'allow' };
    if (url.startsWith('https://') || url.startsWith('mailto:')) {
      shell.openExternal(url).catch(console.error);
    }
    return { action: 'deny' };
  });

  return window;
}

async function runSmokeTest(window) {
  // Exercise the remembered-login path in the test's in-memory session.
  await window.webContents.executeJavaScript("localStorage.setItem('teacher_whiteboard_auth', 'true')");
  await window.loadURL(startUrl);
  const result = await window.webContents.executeJavaScript(`
    Promise.all([
      fetch('./A1A2.json').then(response => response.ok),
      fetch('./jwb-document-export.js').then(response => response.ok)
    ]).then(([vocabulary, exportScript]) => {
      localStorage.setItem('jwb-smoke-test', 'session-only');
      const zikaButton = document.querySelector('#btnOpenZika');
      const zikaModal = document.querySelector('#zikaModal');
      const zikaFrame = document.querySelector('#zikaFrame');
      zikaButton?.click();
      const zikaOpened = zikaModal?.classList.contains('flex') && !zikaModal.classList.contains('hidden');
      window.closeZikaModal?.();
      const zikaClosed = zikaModal?.classList.contains('hidden');
      return vocabulary && exportScript && Boolean(document.querySelector('#authOverlay'))
        && localStorage.getItem('jwb-smoke-test') === 'session-only'
        && zikaOpened && zikaClosed && zikaFrame?.src === 'https://chaulede.github.io/ZIKA/';
    })
  `);
  if (!result) throw new Error('Whiteboard assets, session storage, or ZIKA integration check failed');
}

app.whenReady().then(async () => {
  // A partition without persist: keeps cookies, localStorage and IndexedDB in memory.
  const whiteboardSession = session.fromPartition('jwb-ephemeral', { cache: false });
  if (whiteboardSession.isPersistent()) throw new Error('JWB storage must be in memory');

  whiteboardSession.protocol.handle('jwb', request => {
    const url = new URL(request.url);
    if (url.host !== 'whiteboard') return new Response(null, { status: 404 });
    let relative;
    try {
      relative = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
    } catch {
      return new Response(null, { status: 400 });
    }
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || relative.includes('\0')) {
      return new Response(null, { status: 403 });
    }
    return net.fetch(pathToFileURL(file).href);
  });

  whiteboardSession.setPermissionCheckHandler((_contents, permission, requestingOrigin, details) =>
    requestingOrigin === origin
      && (permission === 'clipboard-sanitized-write' || (permission === 'media' && details.mediaType === 'audio'))
  );
  whiteboardSession.setPermissionRequestHandler((_contents, permission, callback, details) =>
    callback(isLocal(details.requestingUrl || '') && (permission === 'clipboard-sanitized-write'
      || (permission === 'media' && details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio')))
  );

  const smokeTest = process.argv.includes('--jwb-smoke-test');
  const window = createWindow(whiteboardSession, !smokeTest);
  await window.loadURL(startUrl);
  if (smokeTest) {
    await runSmokeTest(window);
    app.exit(0);
    return;
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(whiteboardSession).loadURL(startUrl).catch(console.error);
    }
  });
}).catch(error => {
  console.error(error);
  app.exit(1);
});

app.on('window-all-closed', () => app.quit());
