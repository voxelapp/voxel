const { app, BrowserWindow, Menu, shell } = require('electron')
const path = require('path')
if (!app.requestSingleInstanceLock()) app.quit()
let win
function create() {
  win = new BrowserWindow({ width: 1360, height: 860, minWidth: 980, minHeight: 640, backgroundColor: '#191919', title: require('../brand.json').name, show: false,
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
      for (const [v, n] of [['Calendar', '2_calendar'], ['Focus', '3_focus'], ['Tasks', '4_tasks'], ['Notes', '5_notes']]) {
        await js(`[...document.querySelectorAll('.nav button')].find(e=>e.textContent.includes('${v}')).click()`); await w(1200); await shot(n)
      }
      await js(`document.querySelector('.brand').click()`); await w(800); await shot('6_about')
      app.quit()
    })
  }
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}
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
