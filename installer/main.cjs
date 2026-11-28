const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')
const https = require('https')
const { spawn } = require('child_process')

let win
const REPO = 'voxelapp/voxel'

function create() {
  win = new BrowserWindow({
    width: 560, height: 360, resizable: false, frame: false, backgroundColor: '#0a0a0a',
    show: false, title: 'Voxel Installer', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: false },
  })
  win.setMenuBarVisibility(false)
  win.loadFile(path.join(__dirname, 'index.html'))
  win.once('ready-to-show', () => win.show())
  if (process.env.VOXEL_AUTOINSTALL) win.webContents.once('did-finish-load', () => setTimeout(() => { log('autoinstall click'); win.webContents.executeJavaScript("document.getElementById('go').click()").catch((e) => log('click err ' + e)) }, 1500))
}

function getJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'voxel-installer', Accept: 'application/vnd.github+json' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return resolve(getJSON(res.headers.location))
      let d = ''
      res.on('data', (c) => (d += c))
      res.on('end', () => (res.statusCode === 200 ? resolve(JSON.parse(d)) : reject(new Error('HTTP ' + res.statusCode))))
    }).on('error', reject)
  })
}

function download(url, dest, onProgress) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'voxel-installer' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return resolve(download(res.headers.location, dest, onProgress))
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode))
      const total = Number(res.headers['content-length'] || 0)
      let got = 0
      const out = fs.createWriteStream(dest)
      res.on('data', (c) => { got += c.length; onProgress(got, total) })
      res.pipe(out)
      out.on('finish', () => out.close(() => resolve()))
      out.on('error', reject)
      res.on('error', reject)
    }).on('error', reject)
  })
}

const LOG = path.join(os.tmpdir(), 'voxel-installer.log')
const log = (m) => { try { fs.appendFileSync(LOG, new Date().toISOString() + ' ' + m + '\n') } catch {} }
const send = (ch, ...a) => (ch === 'state' && log(JSON.stringify(a[0])), null) ||  win && !win.isDestroyed() && win.webContents.send(ch, ...a)

ipcMain.handle('install', async () => {
  try {
    send('state', { phase: 'find' })
    const rels = await getJSON(`https://api.github.com/repos/${REPO}/releases?per_page=10`)
    const rel = rels.find((r) => !r.draft && r.assets.some((a) => /^Voxel-Setup-.*\.exe$/.test(a.name)))
    if (!rel) throw new Error('No release found')
    const asset = rel.assets.find((a) => /^Voxel-Setup-.*\.exe$/.test(a.name))
    const dest = path.join(os.tmpdir(), asset.name)
    send('state', { phase: 'download', version: rel.tag_name, pct: 0 })
    let last = 0
    await download(asset.browser_download_url, dest, (got, total) => {
      const pct = total ? got / total : 0
      if (pct - last > 0.004 || pct === 1) { last = pct; send('state', { phase: 'download', pct, mb: got / 1048576, total: total / 1048576 }) }
    })
    send('state', { phase: 'install' })
    await new Promise((resolve, reject) => {
      const p = spawn(dest, ['/S'], { stdio: 'ignore' })
      p.on('error', reject)
      p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Setup exited with code ' + code))))
    })
    fs.rm(dest, () => {})
    send('state', { phase: 'done' })
    return { ok: true }
  } catch (e) {
    send('state', { phase: 'error', message: String(e.message || e) })
    return { ok: false }
  }
})

ipcMain.handle('launch', () => {
  const exe = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Voxel', 'Voxel.exe')
  try {
    spawn(exe, [], { detached: true, stdio: 'ignore' }).unref()
  } catch {}
  setTimeout(() => app.quit(), 300)
})
ipcMain.handle('close', () => app.quit())
ipcMain.handle('open', (_e, u) => { if (/^https:\/\/github\.com\//.test(u)) shell.openExternal(u) })

app.whenReady().then(create)
app.on('window-all-closed', () => app.quit())
