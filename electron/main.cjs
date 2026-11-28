const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron')
const fs = require('fs'), path = require('path')
if (!app.requestSingleInstanceLock()) app.quit()
let win
function create() {
  win = new BrowserWindow({ width: 1360, height: 860, minWidth: 980, minHeight: 640, backgroundColor: '#191919', icon: path.join(__dirname, '..', 'dist', 'icon.ico'), title: require('../brand.json').name, show: false,
    autoHideMenuBar: true, titleBarStyle: 'hidden', titleBarOverlay: { color: '#191919', symbolColor: '#b4b4b4', height: 36 }, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true, preload: path.join(__dirname, 'preload.cjs') } })
  Menu.setApplicationMenu(null)
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url) } })
  if (process.env.VOXEL_SHOTS) {
    win.setAlwaysOnTop(true, 'screen-saver'); const fs = require('fs'); const dir = process.env.VOXEL_SHOTS; fs.mkdirSync(dir, { recursive: true })
    win.webContents.once('did-finish-load', async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)); const js = c => win.webContents.executeJavaScript(c)
      const shot = async n => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(dir, n + '.png'), img.toPNG()) }
      await w(6000); win.focus(); await shot('1_home')
      for (const [v, n] of [['Calendar', '2_calendar'], ['Focus', '3_focus'], ['Tasks', '4_tasks'], ['Notes', '5_notes'], ['Syllabus', '7_syllabus'], ['Tests', '8_tests']]) {
        await js(`[...document.querySelectorAll('.nav button')].find(e=>e.textContent.includes('${v}')).click()`); await w(1200); await shot(n)
      }
      await js(`document.querySelector('.brand').click()`); await w(800); await shot('6_about')
      try { const pdf = await htmlToPdf('<h1>PDF check</h1><p>Rendered by the packaged app.</p><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>'); fs.writeFileSync(path.join(dir, 'sample.pdf'), pdf); fs.writeFileSync(path.join(dir, 'pdf.txt'), 'bytes ' + pdf.length + ' magic ' + pdf.slice(0, 5).toString()) } catch (e) { fs.writeFileSync(path.join(dir, 'pdf.txt'), 'FAIL ' + e.message) }
      app.quit()
    })
  }
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}
app.setAppUserModelId('app.voxel.desktop')
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
require('./drive-auth.cjs').register()
app.whenReady().then(() => {
  create()
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater')
      autoUpdater.autoDownload = true
      autoUpdater.autoInstallOnAppQuit = true
      autoUpdater.on('error', () => {})
      autoUpdater.checkForUpdatesAndNotify().catch(() => {})
      setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 3600 * 1000)
    } catch {}
  }
})
app.on('window-all-closed', () => app.quit())

async function htmlToPdf(html) {
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } })
  try { await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(String(html))); return await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true }) } finally { w.destroy() }
}
// Export notes to PDF: render the supplied HTML in a hidden window, print it, ask where to save.
ipcMain.handle('pdf:save', async (e, html, name) => {
  const parent = BrowserWindow.fromWebContents(e.sender)
  const out = await dialog.showSaveDialog(parent, { defaultPath: path.join(app.getPath('documents'), String(name || 'Notes.pdf')), filters: [{ name: 'PDF', extensions: ['pdf'] }] })
  if (out.canceled || !out.filePath) return { ok: false, error: 'cancelled' }
  try {
    const pdf = await htmlToPdf(html)
    fs.writeFileSync(out.filePath, pdf); return { ok: true, path: out.filePath }
  } catch (err) { return { ok: false, error: String(err.message || err) } } finally {}
})
