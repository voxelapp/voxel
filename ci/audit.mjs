import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { execSync } from 'child_process'
const wait = ms => new Promise(r => setTimeout(r, ms))
const os = n => { try { execSync(`powershell -NoProfile -File ci/shot.ps1 ${n}`) } catch (e) { console.log('osshot fail', n) } }
let b
for (let i = 0; i < 40 && !b; i++) { try { b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null }) } catch { await wait(2000) } }
if (!b) { os('00_no_cdp'); process.exit(1) }
const pages = await b.pages(); const p = pages.find(x => !x.url().startsWith('devtools')) ?? pages[0]
const errs = []; p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)))
const findings = []; const note = (k, v) => { console.log(k, JSON.stringify(v)); findings.push([k, v]) }
await p.evaluate(() => { localStorage.setItem('voxel.welcome', '1'); localStorage.setItem('voxel.tour', '1') })
const b64 = fs.readFileSync('ci/latex.pdf').toString('base64')
await p.evaluate(b64 => new Promise(res => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const blob = new Blob([bin], { type: 'application/pdf' }); const rq = indexedDB.open('palace'); rq.onsuccess = () => { const db = rq.result; const tx = db.transaction(['files'], 'readwrite'); const n = Date.now(); tx.objectStore('files').put({ id: 'f1', itemId: null, name: 'Sample.pdf', mime: 'application/pdf', size: bin.length, blob, createdAt: n, updatedAt: n, deletedAt: null, path: '' }); tx.oncomplete = () => res() } }), b64)
await p.reload({ waitUntil: 'networkidle0' }); await wait(2500)
note('window', await p.evaluate(() => ({ w: innerWidth, h: innerHeight, hasTb: document.documentElement.classList.contains('has-tb'), titlebar: !!document.querySelector('.titlebar') })))
const vis = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return 'absent'; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { display: cs.display, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], onTop: !!top && (e === top || e.contains(top)) } }, sel)
const nav = v => p.evaluate(v => { [...document.querySelectorAll('.side a,.side button')].find(x => x.textContent.trim().startsWith(v))?.click() }, v)
note('home nav/toggle', { navbtns: await vis('.navbtns'), sbtoggle: await vis('.sbtoggle') }); os('01_home')
let i = 2
for (const v of ['Notes', 'Tasks', 'Planner', 'Calendar', 'Files', 'Focus', 'Cards', 'Goals', 'Tests', 'Settings']) { await nav(v); await wait(1200); os(String(i++).padStart(2, '0') + '_' + v) }
await nav('Files'); await wait(1200)
await p.evaluate(() => { [...document.querySelectorAll('.row')].find(x => /Sample\.pdf/.test(x.textContent))?.click() }); await wait(1000)
await p.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.getAttribute('title') === 'Open in full screen reader')?.click() }); await wait(3000)
note('reader open', { rd: !!(await p.$('.rd')), fs: !!(await p.$('.rd.fs')) })
note('reader nav/toggle', { navbtns: await vis('.navbtns'), sbtoggle: await vis('.sbtoggle'), titlebar: await vis('.titlebar') }); os('20_reader')
await p.keyboard.press('Escape'); await wait(800)
await p.keyboard.down('Control'); await p.keyboard.press('k'); await p.keyboard.up('Control'); await wait(600); os('21_palette'); await p.keyboard.press('Escape')
await p.keyboard.down('Control'); await p.keyboard.press('b'); await p.keyboard.up('Control'); await wait(800); os('22_sidebar_toggled')
note('after ctrl+b', { sbtoggle: await vis('.sbtoggle'), navbtns: await vis('.navbtns') })
note('pageerrors', errs)
fs.writeFileSync('shots/findings.json', JSON.stringify(findings, null, 1))
await b.disconnect()
