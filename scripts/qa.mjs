import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path'
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../dist');const mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'}
http.createServer((q,r)=>{let u=q.url.split('?')[0];let p=path.join(root,u==='/'?'index.html':u);fs.readFile(p,(e,d)=>{if(e){fs.readFile(path.join(root,'index.html'),(e2,d2)=>{r.writeHead(200,{'content-type':'text/html'});r.end(d2)});return}r.writeHead(200,{'content-type':mt[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(4196)
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const w=ms=>new Promise(r=>setTimeout(r,ms))
const PAGES=['Home','Notes','Tasks','Planner','Calendar','Files','Focus','Cards','Goals','Tests']
const audit=()=>{
 const out=[];const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b2,a]=m.map(Number);if(a===0)return null;const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b2)}
 const bgOf=e=>{while(e){const c=getComputedStyle(e).backgroundColor;const m=c.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>.5))return c;e=e.parentElement}return 'rgb(13,14,16)'}
 const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'}
 const tag=e=>(e.tagName.toLowerCase()+'.'+String(e.className).split(' ').slice(0,2).join('.')+' "'+(e.textContent||'').trim().slice(0,28)+'"')
 const seen=new Set()
 for(const e of document.querySelectorAll('.main *,.side *')){
  if(!vis(e))continue;const cs=getComputedStyle(e)
  const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1)
  if(!hasText)continue
  if(e.scrollWidth>e.clientWidth+1&&(cs.overflow==='hidden'||cs.overflowX==='hidden')&&cs.textOverflow!=='ellipsis'&&!cs.webkitLineClamp||false){const k='clip'+tag(e);if(!seen.has(k)){seen.add(k);out.push('CLIP no-ellipsis '+tag(e))}}
  const fg=lum(cs.color),bg=lum(bgOf(e));if(fg!=null&&bg!=null&&!e.closest('kbd')){const hi=Math.max(fg,bg),lo=Math.min(fg,bg);const cr=(hi+.05)/(lo+.05);if(cr<4.4&&+cs.opacity>.5){const k='lc'+tag(e);if(!seen.has(k)){seen.add(k);out.push('LOWCONTRAST '+cr.toFixed(1)+' '+tag(e))}}}
  const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&!e.closest('.hmx,.fs-hm,.scroll-x')){const k='off'+tag(e);if(!seen.has(k)){seen.add(k);out.push('OFFSCREEN '+tag(e))}}
 }
 if(document.documentElement.scrollWidth>innerWidth+1)out.push('PAGE h-overflow '+document.documentElement.scrollWidth)
 return out.slice(0,25)}
for(const [n,vw,vh,theme] of [['d',1351,850,'dark'],['l',1351,850,'light'],['m',390,844,'dark']]){
 const p=await (await b.createBrowserContext()).newPage();await p.setViewport({width:vw,height:vh,deviceScaleFactor:1});p.on('pageerror',e=>console.log('E',e.message.slice(0,150)))
 await p.evaluateOnNewDocument(t=>{localStorage.setItem('voxel.welcome','1');localStorage.setItem('voxel.tour','1');localStorage.setItem('slate-theme',t)},theme)
 await p.goto('http://localhost:4196/');await w(1500)
 await p.evaluate(async()=>{const now=Date.now(),D=86400000,H=3600000,id=()=>crypto.randomUUID()
  const db=await new Promise((res,rej)=>{const r=indexedDB.open('palace');r.onsuccess=()=>res(r.result);r.onerror=rej})
  const put=(s,rows)=>new Promise((res,rej)=>{const t=db.transaction(s,'readwrite');rows.forEach(x=>t.objectStore(s).put(x));t.oncomplete=res;t.onerror=rej})
  const day=(k,h)=>{const d=new Date(now+k*D);d.setHours(h,0,0,0);return d.getTime()}
  const W=[['Work','#4F6BFF'],['Home','#2FA37C'],['Side project','#E08A2E']].map(([name,color],i)=>({id:'w'+i,name,color,seed:i*777,sort:i+1,createdAt:now,updatedAt:now,deletedAt:null}))
  const long='A very long title that should wrap or truncate properly instead of being cut in the middle of a word somewhere'
  const it=(w,type,title,o={})=>({id:id(),wingId:w,type,title,body:'# '+title+'\n\nSome text here.\n',data:{},tags:['a'],status:'open',pinned:false,dueAt:null,parentId:null,createdAt:now-5*D,updatedAt:now,deletedAt:null,...o})
  const items=[];for(let i=0;i<14;i++){items.push(it('w'+(i%3),'note',i%4===0?long:'Note '+i));items.push(it('w'+(i%3),'task',i%5===0?long:'Task '+i,{dueAt:day(i%9-2,12),status:i%6===0?'done':'open'}))}
  await put('wings',W);await put('items',items)
  await put('cals',[{id:'c0',name:'Calendar',color:'#4F6BFF',updatedAt:now,deletedAt:null}])
  const ev=[];for(let k=-2;k<20;k++)for(let j=0;j<(k%3)+1;j++)ev.push({id:id(),title:k%2?long:'Mock test '+k,start:day(k,8+j),end:day(k,9+j),allDay:j===0&&k%4===0,calId:'c0',updatedAt:now});await put('events',ev)
  const tm=[];for(let d=0;d<60;d++)tm.push({id:'s'+d,itemId:null,wingId:'w'+(d%3),label:'Revision',start:day(-d,9),end:day(-d,9)+H*(1+d%3),updatedAt:now});await put('time',tm)})
 await p.reload({waitUntil:'networkidle0'});await w(1200)
 for(const pg of PAGES){
  await p.evaluate(pg=>{const el=[...document.querySelectorAll('.nav button,nav button,.mnav button')].find(x=>x.textContent.trim().startsWith(pg));if(el)el.click();else{const m=[...document.querySelectorAll('.mnav button')].find(x=>x.textContent.includes('More'));m?.click()}},pg);await w(900)
  const res=await p.evaluate(audit);await p.screenshot({path:`/tmp/qa_${n}_${pg}.png`})
  if(res.length)process.exitCode=1;console.log(`[${n}] ${pg}: ${res.length?'\n  '+res.join('\n  '):'ok'}`)
 }
}
process.exit(process.exitCode||0)
