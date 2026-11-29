['contextmenu','copy','cut','dragstart','selectstart'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;e.preventDefault()}));
fetch('https://api.github.com/repos/voxelapp/voxel/releases/latest').then(r=>r.ok?r.json():null).then(j=>{
 if(!j)return;const a=j.assets||[];const pick=re=>(a.find(x=>re.test(x.name))||{}).browser_download_url;
 const win=pick(/setup\.exe$/),apk=pick(/\.apk$/),mac=pick(/\.dmg$/);
 document.querySelectorAll('[data-dl=mac]').forEach(e=>{if(mac)e.href=mac});
 document.querySelectorAll('[data-dl=win]').forEach(e=>{if(win)e.href=win});
 document.querySelectorAll('[data-dl=apk]').forEach(e=>{if(apk)e.href=apk});
 const mb=n=>{const x=a.find(y=>y.name===n);return x?(x.size/1048576).toFixed(1)+' MB':''};
 const w=a.find(x=>/setup\.exe$/.test(x.name));const v=(j.tag_name||'').replace(/^v/,'');
 const set=(k,re,label)=>{const x=a.find(y=>re.test(y.name));if(!x)return;document.querySelectorAll('[data-dl='+k+'] small').forEach(e=>e.textContent=label+' · '+(x.size/1048576).toFixed(1)+' MB')};
 set('win',/setup\.exe$/,'Version '+v);set('mac',/\.dmg$/,'Version '+v+' · universal');set('apk',/\.apk$/,'Version '+v);
}).catch(()=>{});
