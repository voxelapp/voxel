import puppeteer from 'puppeteer-core'; import { execSync } from 'child_process'
const wait = ms => new Promise(r => setTimeout(r, ms))
const os = n => { try { execSync(`powershell -NoProfile -File ci/shot.ps1 ${n}`) } catch { console.log('osshot fail', n) } }
let b; for (let i = 0; i < 40 && !b; i++) { try { b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null }) } catch { await wait(2000) } }
if (!b) { console.log('NO CDP'); process.exit(1) }
const p = (await b.pages()).find(x => !x.url().startsWith('devtools')) ?? (await b.pages())[0]
const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)))
const URL = 'https://voxel-sync.cdn-sync.workers.dev'
await p.evaluate(() => { localStorage.setItem('voxel.welcome', '1'); localStorage.setItem('voxel.tour', '1'); localStorage.setItem('voxel.features', JSON.stringify({ goals: true, tests: true, cards: true, focus: true })); localStorage.removeItem('voxel.room') })
await p.reload({ waitUntil: 'networkidle0' }); await wait(2000)
await p.evaluate(() => [...document.querySelectorAll('.nav button')].find(x => x.textContent.startsWith('Focus')).click()); await wait(800)
await p.type('input[aria-label=Nickname]', 'WinSam')
await p.evaluate(() => [...document.querySelectorAll('.tg-btn')].find(x => x.textContent.includes('Create')).click()); await wait(1500)
const code = await p.$eval('.tg-code-b b', e => e.textContent); console.log('room', code)
const hb = (status, el) => fetch(`${URL}/v1/room/${code}/hb`, { method: 'POST', body: JSON.stringify({ id: 'ciclientb01', nick: 'Alex', status, el, today: 120000, week: 240000, streak: 3 }) }).then(r => r.json())
await hb('idle', 0); await wait(9000)
const rows = () => p.$$eval('.tg-row', r => r.map(x => x.querySelector('.tg-n').textContent + ' | ' + x.querySelector('.tg-t').textContent))
console.log('exe sees', JSON.stringify(await rows())); os('10_room_idle')
await p.evaluate(() => document.querySelector('.pomo-go').click()); await wait(1500)
let seen = null; for (let i = 0; i < 4 && !seen; i++) { await wait(5000); const r = await hb('idle', 0); seen = r.members.find(m => m.nick === 'WinSam' && m.status === 'studying') }
console.log('other client sees exe studying:', JSON.stringify(seen)); os('11_room_studying')
await fetch(`${URL}/v1/room/${code}/leave`, { method: 'POST', body: JSON.stringify({ id: 'ciclientb01' }) })
await p.evaluate(() => [...document.querySelectorAll('.iconbtn')].find(x => x.getAttribute('aria-label') === 'Leave room')?.click())
console.log('errors', JSON.stringify(errs)); console.log(seen ? 'ROOMS OK' : 'ROOMS FAIL'); process.exit(seen ? 0 : 1)
