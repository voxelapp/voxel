import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { execSync } from 'child_process'
const wait = ms => new Promise(r => setTimeout(r, ms))
const os = n => { try { execSync(`powershell -NoProfile -File ci/shot.ps1 ${n}`) } catch (e) { console.log('osshot fail', n) } }
let b
for (let i = 0; i < 40 && !b; i++) { try { b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null }) } catch { await wait(2000) } }
if (!b) { os('00_no_cdp'); try { console.log(execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name like \'%webview%\'\\" | Select -First 3 CommandLine | Format-List"').toString().slice(0, 1500)) } catch (e) { console.log('ps fail') } process.exit(1) }
const pages = await b.pages(); console.log('pages', pages.map(p => p.url()))
const p = pages.find(x => !x.url().startsWith('devtools')) ?? pages[0]
const errs = []; p.on('pageerror', e => errs.push(String(e)))
console.log('ua', await p.evaluate(() => navigator.userAgent), 'dpr', await p.evaluate(() => devicePixelRatio))
await p.evaluate(() => { localStorage.setItem('voxel.welcome', '1'); localStorage.setItem('voxel.tour', '1') })
const b64 = fs.readFileSync('ci/sample.pdf').toString('base64')
await p.evaluate(b64 => new Promise(res => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const blob = new Blob([bin], { type: 'application/pdf' }); const rq = indexedDB.open('palace'); rq.onsuccess = () => { const db = rq.result; const tx = db.transaction(['files'], 'readwrite'); const n = Date.now(); const add = (id, name, path, mime = 'inode/directory', bl = new Blob([]), size = 0) => tx.objectStore('files').put({ id, itemId: null, name, mime, size, blob: bl, createdAt: n, updatedAt: n, deletedAt: null, path }); add('d1', 'Mathematics', ''); add('f1', '04. Determinants.pdf', 'Mathematics', 'application/pdf', blob, bin.length); tx.oncomplete = () => res() } }), b64)
await p.reload({ waitUntil: 'networkidle0' }); await wait(2000); os('01_start')
const key = async (k, m) => { if (m) await p.keyboard.down(m); await p.keyboard.press(k); if (m) await p.keyboard.up(m) }
await key('k', 'Control'); await wait(500); await p.keyboard.type('determ'); await wait(500); os('02_search')
const li = await p.$('.cmd li:not(.cg)'); const bb = await li.boundingBox(); await p.mouse.click(bb.x + 40, bb.y + 8); await wait(2500)
console.log('reader open after search click:', !!(await p.$('.rd'))); os('03_reader')
// highlight text
console.log('tlayers',await p.evaluate(()=>[...document.querySelectorAll('.tlayer')].map(t=>t.childElementCount)),'diag',await p.evaluate(()=>localStorage.getItem('voxel-diag')));await p.click('[aria-label="Highlight text"]'); await wait(300)
await p.waitForSelector('.tlayer span',{timeout:20000}).catch(()=>console.log('no text layer'));await wait(1000);const t = await p.$('.tlayer span'); if (!t) { console.log('NO SPANS', await p.evaluate(()=>localStorage.getItem('voxel-diag'))); os('04_nospans') } const tb = t ? await t.boundingBox() : { x: 300, y: 300, height: 20 }; console.log('first span', JSON.stringify(tb))
await p.mouse.move(tb.x + 2, tb.y + tb.height / 2); await p.mouse.down(); await p.mouse.move(tb.x + 400, tb.y + 90, { steps: 12 }); await p.mouse.up(); await wait(800)
console.log('highlight rects', await p.evaluate(() => document.querySelectorAll('.phl rect').length)); os('04_highlight')
await p.screenshot({ path: 'shots/04b_highlight_page.png' })
// geometry: compare span boxes with highlight rects
console.log('geom', JSON.stringify(await p.evaluate(() => { const pg = document.querySelector('.pdf-page').getBoundingClientRect(); const rs = [...document.querySelectorAll('.phl rect')].map(r => { const b = r.getBoundingClientRect(); return [Math.round(b.left - pg.left), Math.round(b.top - pg.top), Math.round(b.width), Math.round(b.height)] }); const sp = [...document.querySelectorAll('.tlayer span')].slice(0, 4).map(s => { const b = s.getBoundingClientRect(); return [Math.round(b.left - pg.left), Math.round(b.top - pg.top), Math.round(b.width), Math.round(b.height), getComputedStyle(s).fontFamily.slice(0, 30)] }); return { rs, sp } })))
// fullscreen via button, then real OS mouse
await p.evaluate(() => { window.__mv = []; addEventListener('pointermove', e => window.__mv.push([e.clientX, e.clientY, e.pointerType])) })
await p.click('[aria-label="Full screen"]'); await wait(1500); os('05_fullscreen')
for (const [x, y] of [[300, 300], [600, 420], [150, 200], [700, 3], [500, 500]]) { try { console.log(execSync(`powershell -NoProfile -File ci/move.ps1 ${x} ${y}`).toString().trim()) } catch (e) { console.log('move fail') } await wait(500); os('05m_' + x) }
console.log('REAL OS mouse events seen by page:', JSON.stringify(await p.evaluate(() => window.__mv.slice(-12))))
console.log('titlebar display in fs:', await p.evaluate(() => getComputedStyle(document.querySelector('.titlebar')).display));console.log('hdr state after os moves', await p.evaluate(() => document.querySelector('.rd')?.className))
console.log('fs class', await p.evaluate(() => document.querySelector('.rd')?.className))
await p.mouse.move(500, 400); await wait(500); os('06_fs_move'); await p.mouse.move(500, 2); await wait(600); os('07_fs_top')
await p.keyboard.press('Escape'); await wait(1200); os('08_after_esc')
console.log('after esc', await p.evaluate(() => document.querySelector('.rd')?.className ?? 'closed'))
await key('F11'); await wait(1200); os('09_f11'); console.log('f11 class', await p.evaluate(() => document.querySelector('.rd')?.className ?? 'none'))
// navigation while the reader is open must close it
await p.evaluate(() => { if (!document.querySelector('.rd')) document.querySelector('.pdf-expand,[aria-label="Open in full screen reader"]')?.click() })
await key('k','Control');await wait(400);await p.keyboard.type('determ');await wait(400);await p.keyboard.press('Enter');await wait(1500)
console.log('reader open before logo', !!(await p.$('.rd')))
await p.click('.tbbrand');await wait(1200);console.log('after logo click reader:', !!(await p.$('.rd')),'view html has settings:',(await p.evaluate(()=>document.body.innerText)).includes('Appearance'));os('10_logo_click')
console.log('errors', errs.slice(0, 5)); await b.disconnect()
