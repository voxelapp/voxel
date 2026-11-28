// Google sign-in for the app (desktop loopback flow with PKCE). Tokens are encrypted with the
// OS keychain (safeStorage) and never reach the renderer except short-lived access tokens.
const { app, shell, safeStorage, ipcMain } = require('electron')
const http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path')
const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const file = () => path.join(app.getPath('userData'), 'drive-token.bin')
const cfgFile = () => path.join(app.getPath('userData'), 'google-oauth.json')
const b64 = b => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
function config() {
  if (process.env.SLATE_GOOGLE_CLIENT_ID) return { clientId: process.env.SLATE_GOOGLE_CLIENT_ID, clientSecret: process.env.SLATE_GOOGLE_CLIENT_SECRET || '' }
  try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) } catch { return null }
}
const load = () => { try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(file()))) } catch { return null } }
const save = t => fs.writeFileSync(file(), safeStorage.encryptString(JSON.stringify(t)))
async function tokenCall(body) {
  const c = config()
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, ...(c.clientSecret ? { client_secret: c.clientSecret } : {}), ...body }) })
  const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.error || 'token error'); return j
}
async function connect() {
  const c = config(); if (!c) throw new Error('not-configured')
  const verifier = b64(crypto.randomBytes(32)), challenge = b64(crypto.createHash('sha256').update(verifier).digest()), state = b64(crypto.randomBytes(12))
  const code = await new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname !== '/cb') { res.end(); return }
      res.setHeader('Content-Type', 'text/html'); res.end('<body style="font:15px system-ui;background:#17181c;color:#eee;display:grid;place-items:center;height:100vh">Voxel is connected. You can close this tab.</body>')
      srv.close(); u.searchParams.get('state') === state && u.searchParams.get('code') ? resolve([u.searchParams.get('code'), srv._port]) : reject(new Error('cancelled'))
    })
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port; srv._port = port
      shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: c.clientId, redirect_uri: `http://127.0.0.1:${port}/cb`, response_type: 'code', scope: SCOPE, code_challenge: challenge, code_challenge_method: 'S256', state, access_type: 'offline', prompt: 'consent' }))
    })
    setTimeout(() => { srv.close(); reject(new Error('timeout')) }, 180000)
  })
  const j = await tokenCall({ grant_type: 'authorization_code', code: code[0], code_verifier: verifier, redirect_uri: `http://127.0.0.1:${code[1]}/cb` })
  save({ refresh: j.refresh_token, access: j.access_token, exp: Date.now() + j.expires_in * 1000 - 60000 })
}
async function token() {
  const t = load(); if (!t) throw new Error('not-connected')
  if (Date.now() < t.exp) return t.access
  const j = await tokenCall({ grant_type: 'refresh_token', refresh_token: t.refresh })
  save({ ...t, access: j.access_token, exp: Date.now() + j.expires_in * 1000 - 60000 }); return j.access_token
}
function register() {
  ipcMain.handle('drive:status', () => ({ configured: !!config(), connected: !!load() }))
  ipcMain.handle('drive:connect', async () => { try { await connect(); return { ok: true } } catch (e) { return { ok: false, error: String(e.message) } } })
  ipcMain.handle('drive:token', () => token())
  ipcMain.handle('drive:disconnect', () => { try { fs.unlinkSync(file()) } catch {} return true })
}
module.exports = { register }
