// Darkroom desktop app: serves the web app from a private app:// origin so
// fetch(), WebAssembly and the AI model files work exactly as on the website.
const { app, BrowserWindow, protocol, net, shell, dialog, Menu } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.wasm': 'application/wasm', '.txt': 'text/plain', '.png': 'image/png', '.css': 'text/css'
};

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#161719',
    title: 'Darkroom',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: false,
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  // Links open in the normal browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadURL('app://local/index.html');
  setupUpdates(win);
}

// Updates come from this app's GitHub Releases. Darkroom checks a few seconds
// after it opens, asks before downloading, and restarts to install.
function setupUpdates(win) {
  let manual = false;
  const check = (byUser) => {
    manual = byUser;
    if (!app.isPackaged) {
      if (byUser) dialog.showMessageBox(win, { type: 'info', message: 'Updates work in the installed app only.' });
      return;
    }
    autoUpdater.checkForUpdates().catch(() => {});
  };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [
      { label: 'Check for updates…', click: () => check(true) },
      { label: `Version ${app.getVersion()}`, enabled: false }
    ] }
  ]));

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', async (info) => {
    const r = await dialog.showMessageBox(win, {
      type: 'info', title: 'Update available', buttons: ['Download and install', 'Later'], defaultId: 0, cancelId: 1,
      message: `Darkroom ${info.version} is available`,
      detail: `You have version ${app.getVersion()}. It downloads in the background while you keep editing; Darkroom then restarts to finish.`
    });
    if (r.response === 0) autoUpdater.downloadUpdate().catch(() => {});
  });
  autoUpdater.on('update-not-available', () => {
    if (manual) dialog.showMessageBox(win, { type: 'info', message: 'Darkroom is up to date', detail: `Version ${app.getVersion()}` });
    manual = false;
  });
  autoUpdater.on('download-progress', (p) => {
    win.setProgressBar(p.percent / 100);
    win.setTitle(`Darkroom — downloading update ${Math.round(p.percent)}%`);
  });
  autoUpdater.on('update-downloaded', async (info) => {
    win.setProgressBar(-1);
    win.setTitle('Darkroom');
    const r = await dialog.showMessageBox(win, {
      type: 'info', title: 'Update ready', buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1,
      message: `Darkroom ${info.version} is ready to install`,
      detail: 'Export anything you are working on first. If you choose Later, it installs the next time you close Darkroom.'
    });
    if (r.response === 0) setImmediate(() => autoUpdater.quitAndInstall(true, true));
  });
  autoUpdater.on('error', (e) => {
    win.setProgressBar(-1);
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: 'Could not check for updates', detail: String((e && e.message) || e) });
    manual = false;
  });

  setTimeout(() => check(false), 4000);
}

app.whenReady().then(() => {
  const root = path.join(__dirname, 'web');
  protocol.handle('app', async (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(root, p));
    if (!file.startsWith(root)) return new Response('Not found', { status: 404 });
    try {
      const res = await net.fetch(pathToFileURL(file).toString());
      const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      return new Response(res.body, { status: res.status, headers: { 'content-type': type } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
