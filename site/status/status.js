(function(){
var $=function(i){return document.getElementById(i)};
function ago(d){var s=(Date.now()-new Date(d))/1000;if(s<90)return'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';return Math.round(s/86400)+' d ago'}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function loadStatus(){fetch('status.json?'+Date.now()).then(function(r){return r.json()}).then(function(s){
 $('sum').textContent=s.summary;$('msn').textContent=s.milestone.name;
 var st=s.milestone.steps,d=st.filter(function(x){return x.s==='done'}).length,p=Math.round(d/st.length*100);
 $('pct').textContent=p;$('fill').style.width=p+'%';
 $('steps').innerHTML=st.map(function(x){return'<li class="'+x.s+'">'+esc(x.t)+'</li>'}).join('');
 $('prog').innerHTML=s.inProgress.map(function(x){return'<li>'+esc(x.t)+(x.d?'<small>'+esc(x.d)+'</small>':'')+'</li>'}).join('');
 $('next').innerHTML=s.next.map(function(x){return'<li>'+esc(x)+'</li>'}).join('');
 if($('rules'))$('rules').innerHTML=(s.rules||[]).map(function(x){return'<li>'+esc(x)+'</li>'}).join('');
 $('upd').textContent='Updated '+ago(s.updated);
 var H=(s.history||[]).slice().sort(function(a,b){return new Date(b.at)-new Date(a.at)});
 $('hist').innerHTML=H.map(function(x){var d=new Date(x.at);return'<li><time>'+d.toLocaleDateString([], {month:'short',day:'numeric'})+', '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'</time><span>'+esc(x.t)+'</span></li>'}).join('');
 if(s.now){$('nowt').textContent=s.now.t;$('nows').textContent='since '+ago(s.now.since)}
}).catch(function(){$('sum').textContent='Status data is unavailable right now.'});
}
function loadFeed(){fetch('https://api.github.com/repos/voxelapp/voxel/commits?per_page=12').then(function(r){return r.json()}).then(function(c){
 $('feed').innerHTML=c.map(function(x){return'<li><time>'+ago(x.commit.author.date)+'</time><a href="'+x.html_url+'">'+esc(x.commit.message.split('\n')[0])+'</a></li>'}).join('')}).catch(function(){$('feed').innerHTML='<li class="dim">Commit log unavailable right now.</li>'});
fetch('https://api.github.com/repos/voxelapp/voxel/releases/latest').then(function(r){return r.json()}).then(function(r){if(r.tag_name)$('rel').innerHTML='Latest release <a href="'+r.html_url+'" style="text-decoration:underline">'+esc(r.tag_name)+'</a>'}).catch(function(){});
}
loadStatus();loadFeed();setInterval(loadStatus,30000);setInterval(loadFeed,180000);

var ck=$('ck');function tk(){var d=new Date();ck.textContent=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}tk();setInterval(tk,15000);
var fv=$('fv');if(fv){var rows=[[0,1,5,6],[1,2,4,5],[2,3,4],[3]],tone=[.55,.7,.85,1],rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
rows.forEach(function(cs,r){for(var c=0;c<7;c++){var i=document.createElement('i');if(cs.indexOf(c)<0)i.className='e';else{i.style.setProperty('--o',tone[r]);i.style.transitionDelay=rm?'0s':((r*.14)+(Math.abs(c-3)*.03))+'s';if(r===3)i.className='b'}fv.appendChild(i)}});
new IntersectionObserver(function(es,o){if(es[0].isIntersecting){fv.classList.add('on');o.disconnect()}},{threshold:.4}).observe(fv)}
})();