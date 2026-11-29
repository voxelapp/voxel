import puppeteer from 'puppeteer-core'
import fs from 'fs'
const out = []
try {
  const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9333', defaultViewport: null })
  const pages = await b.pages(); out.push('pages ' + JSON.stringify(pages.map(p => p.url())))
  const p = pages[0]
  p.on('console', m => out.push('console.' + m.type() + ' ' + m.text().slice(0, 400)))
  p.on('pageerror', e => out.push('pageerror ' + String(e.stack || e).slice(0, 800)))
  p.on('requestfailed', r => out.push('reqfailed ' + r.url() + ' ' + (r.failure()?.errorText || '')))
  p.on('response', r => { if (r.status() >= 400) out.push('http ' + r.status() + ' ' + r.url()) })
  await p.reload({ waitUntil: 'load' }).catch(e => out.push('reload fail ' + e))
  await new Promise(r => setTimeout(r, 6000))
  out.push('ua ' + await p.evaluate(() => navigator.userAgent))
  out.push('root html len ' + await p.evaluate(() => document.getElementById('root')?.innerHTML.length))
  out.push('body ' + await p.evaluate(() => document.body.innerText.slice(0, 200)))
  out.push('scripts ' + await p.evaluate(() => [...document.scripts].map(s => s.src).join(',')))
  await b.disconnect()
} catch (e) { out.push('cdp fail ' + e) }
fs.writeFileSync('emu-out/cdp.txt', out.join('\n'))
console.log(out.join('\n'))
