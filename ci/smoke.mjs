import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { execSync } from 'child_process'
const wait = ms => new Promise(r => setTimeout(r, ms))
const os = n => { try { execSync(`powershell -NoProfile -File ci/shot.ps1 ${n}`) } catch (e) { console.log('osshot fail', n) } }
let b
for (let i = 0; i < 40 && !b; i++) { try { b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null }) } catch { await wait(2000) } }
if (!b) { os('00_no_cdp'); try { console.log(execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name like \'%webview%\'\\" | Select -First 3 CommandLine | Format-List"').toString().slice(0, 1500)) } catch (e) { console.log('ps fail') } process.exit(1) }
const pages = await b.pages(); console.log('pages', pages.map(p => p.url()))
const p = pages.find(x => !x.url().startsWith('devtools')) ?? pages[0]
const errs = []; p.on('pageerror', e => errs.push(String(e.stack||e).slice(0,600)))
console.log('ua', await p.evaluate(() => navigator.userAgent), 'dpr', await p.evaluate(() => devicePixelRatio))
await p.evaluate(() => { localStorage.setItem('voxel.welcome', '1'); localStorage.setItem('voxel.tour', '1') })
const b64 = fs.readFileSync('ci/latex.pdf').toString('base64')
await p.evaluate(b64 => new Promise(res => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const blob = new Blob([bin], { type: 'application/pdf' }); const rq = indexedDB.open('palace'); rq.onsuccess = () => { const db = rq.result; const tx = db.transaction(['files'], 'readwrite'); const n = Date.now(); const add = (id, name, path, mime = 'inode/directory', bl = new Blob([]), size = 0) => tx.objectStore('files').put({ id, itemId: null, name, mime, size, blob: bl, createdAt: n, updatedAt: n, deletedAt: null, path }); add('d1', 'Mathematics', ''); add('f1', '04. Determinants.pdf', 'Mathematics', 'application/pdf', blob, bin.length); add('f2', 'Clean copy.pdf', 'Mathematics', 'application/pdf', blob, bin.length); tx.oncomplete = () => res() } }), b64)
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
const measure=async(tag)=>{
 await p.waitForSelector('.tlayer span',{timeout:8000});await new Promise(r=>setTimeout(r,600))
 const spans=await p.$$eval('.rd .pdf-page:first-child .tlayer span',els=>els.map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}))
 const f=spans[0],l=spans[spans.length-1]
 await p.mouse.move(f[0]+1,(f[1]+f[3])/2);await p.mouse.down();await p.mouse.move(l[2]-1,(l[1]+l[3])/2,{steps:20});await p.mouse.up();await new Promise(r=>setTimeout(r,500))
 const res=await p.evaluate(()=>{const pg=document.querySelector('.rd .pdf-page');const cv=pg.querySelector('canvas');const pr=pg.getBoundingClientRect();const k=cv.width/pr.width;const ctx=cv.getContext('2d');
  const rects=[...pg.querySelectorAll('.phl rect')].map(r=>r.getBoundingClientRect());
  return rects.map(r=>{const hh=r.bottom-r.top;const y0=Math.round((r.top-pr.top+hh*.3)*k),y1=Math.round((r.bottom-pr.top-hh*.25)*k);const x0=Math.round((r.left-pr.left)*k),x1=Math.round((r.right-pr.left)*k);
   const w=cv.width;const d=ctx.getImageData(0,Math.max(0,y0),w,Math.max(1,y1-y0)).data;let bg=null;let right=-1,left=1e9;
   const lum=i=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;bg=lum(0);
   for(let y=0;y<(y1-y0);y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.abs(lum(i)-bg)>60){if(x>right)right=x;if(x<left)left=x}}
   return {boxL:+((r.left-pr.left)).toFixed(1),boxR:+((r.right-pr.left)).toFixed(1),inkL:+(left/k).toFixed(1),inkR:+(right/k).toFixed(1),d:+(((r.right-pr.left)-right/k)).toFixed(1)}})})
 console.log(tag,'lines',res.length,JSON.stringify(res.map(r=>r.d)))
 await p.screenshot({path:'shots/hl_'+tag+'.png'})
 await p.evaluate(()=>{})
}

const cdp=await p.createCDPSession()
for(const [dpr,tag] of [[1,'dpr100'],[1.25,'dpr125'],[1.5,'dpr150']]){await cdp.send('Emulation.setDeviceMetricsOverride',{width:1024,height:1400,deviceScaleFactor:dpr,mobile:false});await wait(1200);try{await measure(tag)}catch(e){console.log('measure fail',tag,String(e).slice(0,100))}}
await cdp.send('Emulation.clearDeviceMetricsOverride');await wait(800)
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
await key('Escape'); await wait(800); await key('F11'); await wait(1200); os('09_f11'); console.log('f11 class', await p.evaluate(() => document.querySelector('.rd')?.className ?? 'none'))
await key('Escape'); await wait(800)
// navigation while the reader is open must close it
await p.evaluate(() => { if (!document.querySelector('.rd')) document.querySelector('.pdf-expand,[aria-label="Open in full screen reader"]')?.click() })
await key('k','Control');await wait(400);await p.keyboard.type('determ');await wait(400);await p.keyboard.press('Enter');await wait(1500)
console.log('reader open before logo', !!(await p.$('.rd')))
await p.click('.tbbrand');await wait(1200);console.log('after logo click reader:', !!(await p.$('.rd')),'view html has settings:',(await p.evaluate(()=>document.body.innerText)).includes('Appearance'));os('10_logo_click')
// back / forward history
await p.evaluate(()=>{}); await key('Escape'); await wait(500)
const pg=async()=>(await p.evaluate(()=>document.querySelector('.main')?.innerText.replace(/\s+/g,' ').slice(0,18)))
await key('2','Control');await wait(700);await key('3','Control');await wait(700);await key('6','Control');await wait(900)
const a0=await pg();await p.click('.navbtns button[aria-label="Back"]');await wait(900);const a1=await pg()
await key('ArrowLeft','Alt');await wait(900);const a2=await pg();await key('ArrowRight','Alt');await wait(900);const a3=await pg()
await p.click('.navbtns button[aria-label="Forward"]');await wait(900);const a4=await pg();os('11_navbtns')
console.log('NAV', JSON.stringify([a0,a1,a2,a3,a4]),'back disabled',await p.evaluate(()=>document.querySelector('.navbtns button[aria-label="Back"]').disabled))
// Clear data: add two tasks, clear them with the typed confirmation
try {
  await key('1','Control');await wait(900)
  for (const t of ['alpha task','beta task']) { await p.type('input[placeholder^="Add a task"]', t); await p.keyboard.press('Enter'); await wait(500) }
  await p.click('.tbbrand');await wait(900)
  await p.evaluate(()=>[...document.querySelectorAll('button,div')].find(e=>e.textContent.trim()==='Data'&&e.children.length<3)?.click());await wait(800)
  await p.evaluate(()=>{const r=[...document.querySelectorAll('.row,.sx-row')].find(e=>e.textContent.startsWith('Tasks'));r?.querySelector('input')?.click()});await wait(400)
  await p.evaluate(()=>[...document.querySelectorAll('.btn')].find(e=>e.textContent==='Clear data')?.scrollIntoView());await wait(300);os('12_clear_ticked')
  await p.evaluate(()=>[...document.querySelectorAll('.btn')].find(e=>e.textContent==='Clear data')?.click());await wait(600)
  await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent==='Cancel')?.click());await wait(500)
  await p.keyboard.type('CLEAR');await wait(300);os('13_clear_confirm');await p.keyboard.press('Enter');await wait(900);os('14_clear_done')
  console.log('clear result', await p.evaluate(()=>document.body.innerText.match(/Removed[^\n]*/)?.[0]))
} catch (e) { console.log('clear step failed', String(e).slice(0,200)) }
// v0.3.35 checks: one General space, and PDF zoom by ctrl+wheel (touchpad pinch) and by two-finger touch
try {
  const sp = await p.evaluate(() => [...document.querySelectorAll('.spaces button')].map(e => e.textContent.trim()))
  console.log('spaces', JSON.stringify(sp), 'general count', sp.filter(x => x === 'General').length)
  await key('Escape'); await wait(500); await key('k','Control'); await wait(400); await p.keyboard.type('clean copy'); await wait(600); await p.keyboard.press('Enter'); await wait(2500)
  const zl = () => p.evaluate(() => [...document.querySelectorAll('button')].map(e => e.textContent.trim()).find(t => /^\d+%$/.test(t)))
  console.log('zoom start', await zl()); os('15a_clean_100')
  const c = await p.evaluate(() => { const r = document.querySelector('.pdf-scroll').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
  await p.evaluate(({ x, y }) => { const e = document.querySelector('.pdf-scroll'); for (let i = 0; i < 4; i++) e.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -100, clientX: x, clientY: y, bubbles: true, cancelable: true })) }, c)
  await wait(2200); console.log('zoom after ctrl+wheel', await zl()); os('15_wheel_zoom')
  const cs = await p.createCDPSession()
  const tp = (type, pts) => cs.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i })) })
  await tp('touchStart', [[c.x - 40, c.y], [c.x + 40, c.y]])
  for (let i = 1; i <= 10; i++) { await tp('touchMove', [[c.x - 40 - i * 8, c.y], [c.x + 40 + i * 8, c.y]]); await wait(30) }
  await tp('touchEnd', []); await wait(2200); console.log('zoom after touch pinch', await zl()); os('16_touch_zoom')
} catch (e) { console.log('zoom step failed', String(e).slice(0, 200)) }
console.log('errors', errs.slice(0, 5)); await b.disconnect()
