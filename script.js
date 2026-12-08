const ARTISTS=[
{n:'The Weeknd',g:'R&B',h:285,bpm:100,hits:['Blinding Lights','Save Your Tears','Starboy']},
{n:'Dua Lipa',g:'Поп',h:320,bpm:103,hits:['Levitating','Don’t Start Now','New Rules']},
{n:'Billie Eilish',g:'Альт-поп',h:190,bpm:135,hits:['bad guy','Lovely','Ocean Eyes']},
{n:'Drake',g:'Хип-хоп',h:265,bpm:77,hits:['God’s Plan','One Dance','Hotline Bling','Passionfruit','In My Feelings','Hold On, We’re Going Home']},
{n:'Taylor Swift',g:'Поп',h:300,bpm:96,hits:['Shake It Off','Anti-Hero','Blank Space']},
{n:'Bad Bunny',g:'Латино',h:330,bpm:98,hits:['Tití Me Preguntó','Dákiti','Me Porto Bonito']},
{n:'Travis Scott',g:'Хип-хоп',h:275,bpm:155,hits:['SICKO MODE','goosebumps','Highest in the Room']},
{n:'Kendrick Lamar',g:'Хип-хоп',h:175,bpm:82,hits:['HUMBLE.','Not Like Us','Money Trees']},
{n:'Oxxxymiron',g:'Русский рэп',h:255,bpm:88,hits:['Город под подошвой','Переплетено','Где нас нет']},
{n:'Скриптонит',g:'Русский рэп',h:295,bpm:96,hits:['Это любовь','Танцуй сама','Притон']},
{n:'Miyagi & Эндшпиль',g:'Русский рэп',h:200,bpm:100,hits:['Минор','Санавабич','Люби меня']},
{n:'Баста',g:'Русский рэп',h:310,bpm:92,hits:['Моя игра','Вселенная','Сансара']}];
const TRACKS=[];ARTISTS.forEach((a,ai)=>a.hits.forEach((t,ti)=>TRACKS.push({t,ai,ti,dur:170+((ai*37+ti*53)%70)})));
const CHART=[[0,0],[1,0],[2,0],[3,0],[4,1],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[0,1],[1,1]].map(([a,i])=>TRACKS.findIndex(x=>x.ai===a&&x.ti===i));
const $=s=>document.querySelector(s);
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function rnd(seed){let s=seed*9301+49297;return()=>(s=(s*9301+49297)%233280)/233280}
function cover(ai,ti){const a=ARTISTS[ai],r=rnd(ai*7+ti*13+3),h=(a.h+ti*22)%360;
let o=`<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><rect width="100" height="100" fill="hsl(${h} 60% 5%)"/>`;
for(let i=0;i<6;i++){const x=r()*100,y=r()*100,rad=10+r()*38;o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="hsl(${(h+i*18)%360} 95% ${35+r()*25}%)" opacity="${(.25+r()*.5).toFixed(2)}"/>`}
o+=`<circle cx="${50+(r()-.5)*30}" cy="${50+(r()-.5)*30}" r="${14+ti*4}" fill="none" stroke="hsl(${h} 90% 75%)" stroke-width="1.5"/>`;
return o+'</svg>'}
const PLAY='<path d="M7 4l13 8-13 8z"/>',PAUSE='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';

/* Artists grid */
let genre='Все';
const genres=['Все',...new Set(ARTISTS.map(a=>a.g))];
function renderChips(){$('#chips').innerHTML=genres.map(g=>`<button class="chip" aria-pressed="${g===genre}" data-g="${g}">${g}</button>`).join('')}
function renderGrid(){$('#grid').innerHTML=ARTISTS.map((a,i)=>({a,i})).filter(({a})=>genre==='Все'||a.g===genre).map(({a,i})=>`
<button class="card" data-a="${i}" aria-label="Слушать ${a.n}"><div class="art">${cover(i,0)}<span class="pl"><svg viewBox="0 0 24 24">${PLAY}</svg></span></div>
<div><b>${a.n}</b><small>${a.g}</small></div><div class="tracks">${a.hits.join(' · ')}</div></button>`).join('');syncCards()}
function syncCards(){document.querySelectorAll('.card').forEach(c=>{const mine=cur>=0&&TRACKS[cur].ai==c.dataset.a,on=mine&&playing,n=ARTISTS[c.dataset.a].n;c.classList.toggle('on',mine);c.setAttribute('aria-pressed',on);c.setAttribute('aria-label',(on?'Пауза: ':'Слушать ')+n);c.querySelector('.pl svg').innerHTML=on?PAUSE:PLAY})}
$('#chips').onclick=e=>{const g=e.target.closest('[data-g]');if(!g)return;genre=g.dataset.g;renderChips();renderGrid()};
$('#grid').onclick=e=>{const c=e.target.closest('[data-a]');if(!c)return;if(cur>=0&&TRACKS[cur].ai==c.dataset.a){$('#pp').click();return}play(TRACKS.findIndex(t=>t.ai==c.dataset.a&&t.ti===0))};

/* Chart list */
function renderList(){$('#list').innerHTML=CHART.map((id,k)=>{const t=TRACKS[id],a=ARTISTS[t.ai];
return `<button class="tr${id===cur?' on':''}" data-id="${id}"><span class="n"><u>${k+1}</u><s class="bars" style="text-decoration:none"><i></i><i></i><i></i></s></span><span class="cv">${cover(t.ai,t.ti)}</span><span><b>${t.t}</b><span class="a">${a.n}</span></span><span class="g">${a.g}</span><span class="t">${fmt(t.dur)}</span>${likeBtn(id)}${addBtn(id)}</button>`}).join('')}
$('#list').onclick=e=>{const ad=e.target.closest('[data-add]');if(ad){toggle(+ad.dataset.add);return}const b=e.target.closest('[data-id]');if(b)play(+b.dataset.id)};

/* Player with synthesized beat */
let cur=-1,playing=false,ctx,master,timer,step=0,nextT=0,elapsed=0,lastTick=0;
const SCALE=[0,3,5,7,10,12];
function init(){if(ctx)return;ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=$('#vol').value/100*.5;master.connect(ctx.destination)}
function env(g,t,v,d){g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d)}
function hit(type,t,note,wave,len){
const g=ctx.createGain();g.connect(master);
if(type==='k'){const o=ctx.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);o.connect(g);env(g,t,1,.25);o.start(t);o.stop(t+.3)}
else if(type==='h'){const b=ctx.createBuffer(1,2205,44100),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ctx.createBufferSource();s.buffer=b;const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=7000;s.connect(f);f.connect(g);env(g,t,.25,.05);s.start(t)}
else if(type==='s'){const b=ctx.createBuffer(1,6615,44100),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ctx.createBufferSource();s.buffer=b;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;s.connect(f);f.connect(g);env(g,t,.5,.14);s.start(t)}
else if(type==='p'){const o=ctx.createOscillator();o.type=wave;o.frequency.value=note;o.connect(g);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.05,t+.2);g.gain.exponentialRampToValueAtTime(.001,t+len);o.start(t);o.stop(t+len)}
else{const o=ctx.createOscillator();o.type=wave;o.frequency.value=note;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=type==='b'?500:1800;o.connect(f);f.connect(g);env(g,t,wave==='sine'?(type==='b'?.7:.2):wave==='triangle'?(type==='b'?.5:.16):(type==='b'?.28:.07),.22);o.start(t);o.stop(t+.25)}}
/* Своя музыка у каждого артиста: ритм, тембры, лад и гармония (порядок как в ARTISTS).
   k кик, s снейр, h хэт, b бас: шаги из 16; bw/lw волны; sc лад; pr аккорды по тактам; r тональность; pad подклад */
const ST=[
{k:[0,4,8,12],s:[4,12],h:[2,6,10,14],b:[0,2,4,6,8,10,12,14],l:[0,3,6,10],bw:'sawtooth',lw:'square',sc:[0,2,3,5,7,8,10],pr:[0,-4,3,-2],r:5,pad:1},
{k:[0,4,8,12],s:[4,12],h:[2,6,10,14],b:[2,6,7,10,14,15],l:[0,2,7,8,11],bw:'square',lw:'triangle',sc:[0,2,3,5,7,9,10],pr:[0,5,-2,3],r:11},
{k:[0,10],s:[8],h:[4,12],b:[0,3,6,10,13],l:[14],bw:'sine',lw:'sine',sc:[0,1,3,5,7,8,10],pr:[0,0,1,-2],r:7},
{k:[0,7,10],s:[4,12],h:[0,2,4,6,8,10,12,14],b:[0,7,10],l:[2,9,13],bw:'sine',lw:'triangle',sc:[0,3,5,7,10],pr:[0,-2,-4,-2],r:1,pad:1},
{k:[0,8,10],s:[4,12],h:[0,2,4,6,8,10,12,14],b:[0,4,8,12],l:[0,2,4,6,8,10,12,14],bw:'triangle',lw:'triangle',sc:[0,2,4,5,7,9,11],pr:[0,7,9,5],r:0,pad:1},
{k:[0,4,8,12],s:[3,6,11,14],h:[2,6,10,14],b:[0,3,8,11],l:[0,3,6,8,12],bw:'sine',lw:'square',sc:[0,2,3,5,7,8,11],pr:[0,5,7,0],r:9},
{k:[0,6,10],s:[8],h:[0,1,2,3,4,6,8,9,10,11,12,13,14,15],b:[0,6,10,14],l:[0,5,12],bw:'sine',lw:'sawtooth',sc:[0,1,3,5,6,8,10],pr:[0,0,-2,1],r:3},
{k:[0,3,8,11],s:[4,12],h:[0,2,3,6,8,10,11,14],b:[0,3,8,11,14],l:[6,7,15],bw:'square',lw:'sawtooth',sc:[0,3,5,6,7,10],pr:[0,0,5,3],r:6},
{k:[0,2,10],s:[4,12],h:[0,4,6,8,12,14],b:[0,2,10],l:[0,4,6,12],bw:'sawtooth',lw:'sawtooth',sc:[0,2,3,5,7,8,11],pr:[0,-4,-5,-7],r:4},
{k:[0,9],s:[4,12],h:[0,3,4,7,8,11,12,15],b:[0,5,9,13],l:[3,7,11],bw:'triangle',lw:'sine',sc:[0,2,3,5,7,9,10],pr:[0,3,5,-2],r:8,pad:1},
{k:[0,6,8],s:[4,12],h:[2,6,10,14],b:[0,3,6,8,11],l:[0,3,4,8,11,14],bw:'sine',lw:'triangle',sc:[0,3,5,7,10],pr:[0,-5,-2,3],r:10,pad:1},
{k:[0,8,11],s:[4,12],h:[0,2,4,6,8,10,12,14],b:[0,8,11],l:[0,2,6,10,12],bw:'triangle',lw:'square',sc:[0,2,3,5,7,8,10],pr:[0,-4,-9,-2],r:2,pad:1}];
function melody(t){const r=rnd(t.ai*31+t.ti*17+5),n=ST[t.ai].sc.length;return Array.from({length:32},()=>Math.floor(r()*n))}
const semi=(f,n)=>f*Math.pow(2,n/12);
function sched(){const tr=TRACKS[cur],a=ARTISTS[tr.ai],m=ST[tr.ai],mel=melody(tr),sp=60/a.bpm/4,root=semi(55,m.r+[0,2,-3,5,-1,3][tr.ti%6]);
while(nextT<ctx.currentTime+.15){const s=step%16,bar=Math.floor(step/16),ch=m.pr[bar%4],base=semi(root,ch);
if(m.k.includes(s))hit('k',nextT);
if(m.s.includes(s))hit('s',nextT);
if(m.h.includes(s))hit('h',nextT);
if(m.b.includes(s))hit('b',nextT,base,m.bw);
if(m.l.includes(s))hit('l',nextT,semi(base*4,m.sc[mel[(step+tr.ti*3)%32]]),m.lw);
if(m.pad&&s===0)[0,m.sc.includes(4)?4:3,7].forEach(n=>hit('p',nextT,semi(base*2,n),'triangle',sp*15));
nextT+=sp;step++}}
const STATIONS=[
{n:'Vibroom Mix',d:'Все артисты вперемешку',h:275,f:()=>true},
{n:'Хип-хоп',d:'Drake, Travis Scott, Kendrick Lamar',h:300,f:t=>ARTISTS[t.ai].g==='Хип-хоп'},
{n:'Поп',d:'Dua Lipa, Taylor Swift, Billie Eilish',h:325,f:t=>/Поп/.test(ARTISTS[t.ai].g)},
{n:'Ночной драйв',d:'Медленные и тёмные биты',h:255,f:t=>ARTISTS[t.ai].bpm<=100},
{n:'Русский рэп',d:'Oxxxymiron, Скриптонит, Miyagi, Баста',h:195,f:t=>ARTISTS[t.ai].g==='Русский рэп'},
{n:'Энергия',d:'Быстрые треки для движения',h:165,f:t=>ARTISTS[t.ai].bpm>=130},
{n:'R&B и Latin',d:'The Weeknd, Bad Bunny',h:285,f:t=>/R&B|Латино/.test(ARTISTS[t.ai].g)}];
let station=null;
function pick(){const pool=TRACKS.map((t,i)=>i).filter(i=>station.f(TRACKS[i])&&i!==cur);return pool[Math.floor(Math.random()*pool.length)]}
function renderStations(){$('#stations').innerHTML=STATIONS.map((s,i)=>`<button class="st${station===s?' on':''}" data-s="${i}" style="--h:${s.h}"><span class="live"><i></i>${station===s&&playing?'В эфире':'Радио'}</span><span><b>${s.n}</b><p>${s.d}</p></span></button>`).join('')}
$('#stations').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=STATIONS[+b.dataset.s];if(station===s&&playing){ctx.suspend();setPlaying(false);return}station=s;play(pick(),true)};
let queued=false,qArr=null;
function play(i,keep,q){if(!keep)station=null;queued=!!q;qArr=Array.isArray(q)?q:null;hist(i);init();if(ctx.state==='suspended')ctx.resume();cur=i;elapsed=0;step=0;nextT=ctx.currentTime+.05;lastTick=performance.now();setPlaying(true);meta()}
function setPlaying(v){playing=v;document.body.classList.toggle('playing',v);clearInterval(timer);if(v){timer=setInterval(tick,40)}
$('#ppI').innerHTML=v?PAUSE:PLAY;$('#pp').setAttribute('aria-label',v?'Пауза':'Играть');
document.querySelectorAll('.tr').forEach(r=>r.classList.toggle('on',+r.dataset.id===cur));renderStations();syncCards()}
function tick(){const n=performance.now();elapsed+=(n-lastTick)/1000;lastTick=n;sched();const d=TRACKS[cur].dur;
if(elapsed>=d){go(1);return}ui(d)}
function ui(d){const p=elapsed/d*1000;$('#seek').value=p;$('#seek').style.setProperty('--p',p/10+'%');$('#cur').textContent=fmt(elapsed)}
function meta(){const t=TRACKS[cur],a=ARTISTS[t.ai];$('#nT').textContent=t.t;$('#nA').textContent=(station?station.n+' · ':queued?(qArr?'Для вас · ':'Плейлист · '):'')+a.n;$('#bar').classList.toggle('radio',!!station);$('#seek').disabled=!!station;$('#prev').style.visibility=station?'hidden':'';$('#nCv').innerHTML=cover(t.ai,t.ti);$('#dur').textContent=fmt(t.dur);ui(t.dur);const q=encodeURIComponent(a.n+' '+t.t);
updAddCur();updLikeCur();$('#nL').href='https://music.youtube.com/search?q='+q;$('#orig').innerHTML=`<a href="https://music.youtube.com/search?q=${q}" target="_blank" rel="noopener">Оригинал: YouTube Music</a><a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Spotify</a><a href="https://music.yandex.ru/search?text=${q}" target="_blank" rel="noopener">Яндекс Музыка</a>`}
function go(d){if(station)return play(pick(),true);if(queued){const q=qArr||plIds();if(q.length){const k=q.indexOf(cur);return play(q[(k+d+q.length)%q.length],true,true)}}const k=CHART.indexOf(cur),base=k<0?0:k;play(CHART[(base+d+CHART.length)%CHART.length])}
$('#pp').onclick=()=>{if(cur<0)return play(CHART[0]);init();if(playing){ctx.suspend();setPlaying(false)}else{ctx.resume();lastTick=performance.now();nextT=Math.max(nextT,ctx.currentTime);setPlaying(true)}};
$('#next').onclick=()=>go(1);$('#prev').onclick=()=>go(-1);
$('#startBtn').onclick=$('#heroPlay').onclick=()=>{station=STATIONS[0];play(pick(),true)};
$('#seek').oninput=e=>{if(cur<0)return;elapsed=TRACKS[cur].dur*e.target.value/1000;ui(TRACKS[cur].dur)};
$('#vol').oninput=e=>{e.target.style.setProperty('--p',e.target.value+'%');if(master)master.gain.value=e.target.value/100*.5};
$('#vol').style.setProperty('--p','60%');

/* Hero equalizer */
const cv=$('#eq'),g2=cv.getContext('2d');let W,H,bars=64,ph=[];
for(let i=0;i<bars;i++)ph.push(Math.random()*6.28);
function size(){const d=devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g2.setTransform(d,0,0,d,0,0)}
function draw(t){g2.clearRect(0,0,W,H);const w=W/bars,pulse=playing?1:.35;
for(let i=0;i<bars;i++){const v=(Math.sin(t/420+ph[i])*.5+.5)*(Math.sin(i/6+t/900)*.3+.7)*pulse,h=6+v*(H-8);
g2.fillStyle=i%8===0?'#00f0ff':'#b44cff';g2.globalAlpha=.35+v*.65;g2.fillRect(i*w+2,H-h,w-4,h)}
requestAnimationFrame(draw)}
size();addEventListener('resize',size);requestAnimationFrame(draw);

/* Alive: marquee, pointer glow, card tilt, scroll reveal, demo feed */
const names=ARTISTS.map(a=>a.n);
$('#mt').innerHTML=[...names,...names].map(n=>`<span>${n}</span><i></i>`).join('');
const hero=$('.hero');
hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--mx',(e.clientX-r.left)+'px');hero.style.setProperty('--my',(e.clientY-r.top)+'px')});
const gridEl=$('#grid');
gridEl.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const c=e.target.closest('.card');if(!c)return;const r=c.getBoundingClientRect();
c.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');c.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
gridEl.addEventListener('pointerout',e=>{const c=e.target.closest('.card');if(c){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}});
document.querySelectorAll('.sec .head,.stations,.list,.about,.feed,#grid').forEach(el=>el.classList.add('rv'));
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.05});document.querySelectorAll('.rv').forEach(el=>io.observe(el))}else document.querySelectorAll('.rv').forEach(el=>el.classList.add('in'));
const CITIES=['Алматы','Астана','Москва','Минск','Ташкент','Бишкек','Санкт-Петербург','Баку'];
const feed=$('#feed');let feedN=0;
function addFeed(initial){const id=Math.floor(Math.random()*TRACKS.length),t=TRACKS[id],a=ARTISTS[t.ai],city=CITIES[Math.floor(Math.random()*CITIES.length)];
const b=document.createElement('button');b.className='fi';b.dataset.id=id;if(initial)b.style.animation='none';
b.innerHTML=`<span class="cv">${cover(t.ai,t.ti)}</span><span class="tx"><b>${t.t}</b> · ${a.n}<br><small style="color:var(--muted)">${city}</small></span>${initial?`<time>${initial} мин</time>`:'<span class="dot"></span>'}`;
feed.prepend(b);while(feed.children.length>5){feed.lastChild.remove()}
const prev=feed.children[1];if(prev&&!initial){const d=prev.querySelector('.dot');if(d)d.outerHTML='<time>только что</time>'}}
[4,3,2,1].forEach(m=>addFeed(m));addFeed(0);
feed.onclick=e=>{const b=e.target.closest('[data-id]');if(b)play(+b.dataset.id)};
setInterval(()=>{if(!document.hidden)addFeed(0)},3800);
/* Playlist: saved in this browser only */
const key=t=>ARTISTS[t.ai].n+'|'+t.t;
let PL=[],plName='Мой плейлист';
try{PL=JSON.parse(localStorage.getItem('vibroom.playlist')||'[]');if(!Array.isArray(PL))PL=[];plName=localStorage.getItem('vibroom.plname')||plName}catch(e){PL=[]}
function save(){try{localStorage.setItem('vibroom.playlist',JSON.stringify(PL));localStorage.setItem('vibroom.plname',plName)}catch(e){}}
function plIds(){return PL.map(k=>TRACKS.findIndex(t=>key(t)===k)).filter(i=>i>=0)}
function inPL(id){return PL.includes(key(TRACKS[id]))}
function addBtn(id){const o=inPL(id);return `<span class="add${o?' ok':''}" role="button" tabindex="0" data-add="${id}" aria-label="${o?'Убрать из плейлиста':'Добавить в плейлист'}" title="${o?'Убрать из плейлиста':'Добавить в плейлист'}">${o?'✓':'+'}</span>`}
let tt;function toast(msg,label,fn){const el=$('#toast'),b=$('#toastBtn');$('#toastTx').textContent=msg;b.hidden=!label;if(label){b.textContent=label;b.onclick=()=>{fn();el.classList.remove('show')}}
el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),label?5000:2200)}
function toggle(id){const k=key(TRACKS[id]),i=PL.indexOf(k);if(i>=0){PL.splice(i,1);toast('Убрано из плейлиста')}else{PL.push(k);toast('Добавлено в плейлист')}save();renderAll()}
function updAddCur(){const b=$('#addCur'),o=cur>=0&&inPL(cur);b.textContent=o?'✓':'+';b.classList.toggle('ok',o);b.setAttribute('aria-label',o?'Убрать из плейлиста':'Добавить в плейлист');b.title=b.getAttribute('aria-label')}
function renderPlaylist(){const ids=plIds(),box=$('#plList');
$('#plCount').textContent=ids.length?ids.length+' '+(ids.length%10===1&&ids.length!==11?'трек':ids.length%10>1&&ids.length%10<5&&(ids.length<10||ids.length>20)?'трека':'треков')+' · название можно изменить':'Нажмите на название, чтобы переименовать';
['#plPlay','#plShuffle','#plClear'].forEach(s=>$(s).disabled=!ids.length);
if(!ids.length){box.innerHTML=`<div class="plempty">Пока пусто. Нажимайте + рядом с треком в списке или в плеере.<br><button class="btn" data-seed="1">Добавить 5 хитов</button></div>`;box.style.borderTop='0';return}
box.style.borderTop='';
box.innerHTML=ids.map((id,k)=>{const t=TRACKS[id],a=ARTISTS[t.ai];return `<button class="tr${id===cur?' on':''}" data-id="${id}"><span class="n"><u>${k+1}</u><s class="bars" style="text-decoration:none"><i></i><i></i><i></i></s></span><span class="cv">${cover(t.ai,t.ti)}</span><span><b>${t.t}</b><span class="a">${a.n}</span></span><span class="g">${a.g}</span><span class="t">${fmt(t.dur)}</span>${likeBtn(id)}<span class="add ok rm" role="button" tabindex="0" data-add="${id}" aria-label="Убрать из плейлиста" title="Убрать из плейлиста">×</span></button>`}).join('')}
function renderAll(){renderList();renderPlaylist();drawRecs();renderLikes();updAddCur();updLikeCur()}
$('#plList').onclick=e=>{if(e.target.closest('[data-seed]')){CHART.slice(0,5).forEach(id=>{const k=key(TRACKS[id]);if(!PL.includes(k))PL.push(k)});save();renderAll();return}
const ad=e.target.closest('[data-add]');if(ad){toggle(+ad.dataset.add);return}const b=e.target.closest('[data-id]');if(b){station=null;play(+b.dataset.id,true,true)}};
$('#plPlay').onclick=()=>{const q=plIds();if(q.length){station=null;play(q[0],true,true)}};
$('#plShuffle').onclick=()=>{for(let i=PL.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[PL[i],PL[j]]=[PL[j],PL[i]]}save();renderPlaylist();toast('Плейлист перемешан')};
$('#plClear').onclick=()=>{const bak=PL.slice();PL=[];save();renderAll();toast('Плейлист очищен','Вернуть',()=>{PL=bak;save();renderAll()})};
$('#addCur').onclick=()=>{if(cur>=0)toggle(cur);else toast('Сначала включите трек')};
$('#plName').value=plName;
$('#plName').oninput=e=>{plName=e.target.value.trim()||'Мой плейлист';save()};
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('add')){e.preventDefault();e.stopPropagation();e.target.click()}},true);
/* For you: recommendations from this browser's listening history */
let HIST={a:{},g:{},n:0},REC=[],recWarm=false;
try{const h=JSON.parse(localStorage.getItem('vibroom.hist')||'null');if(h&&h.a&&h.g)HIST=h}catch(e){}
function hist(i){const t=TRACKS[i];if(!t)return;const a=ARTISTS[t.ai];HIST.a[a.n]=(HIST.a[a.n]||0)+1;HIST.g[a.g]=(HIST.g[a.g]||0)+1;HIST.n=(HIST.n||0)+1;try{localStorage.setItem('vibroom.hist',JSON.stringify(HIST))}catch(e){}}
function refreshRecs(){const plA={};plIds().forEach(id=>{const n=ARTISTS[TRACKS[id].ai].n;plA[n]=(plA[n]||0)+1});
recWarm=(HIST.n||0)>0||PL.length>0;
const sc=TRACKS.map((t,id)=>{const a=ARTISTS[t.ai];return{id,s:3*(HIST.a[a.n]||0)+1.5*(HIST.g[a.g]||0)+4*(plA[a.n]||0)+(inPL(id)?-100:0)+(id===cur?-50:0)+Math.random()*(recWarm?2:10)}}).sort((x,y)=>y.s-x.s);
const per={};REC=[];for(const x of sc){const ai=TRACKS[x.id].ai;if((per[ai]||0)>=2)continue;per[ai]=(per[ai]||0)+1;REC.push(x.id);if(REC.length>=8)break}
$('#fyNote').textContent=recWarm?'Подборка на основе ваших прослушиваний и плейлиста':'Стартовая подборка. Послушайте несколько треков, и она подстроится под вас';
drawRecs()}
function why(id){const t=TRACKS[id],a=ARTISTS[t.ai];if(HIST.a[a.n])return 'Вы слушали '+a.n;if(plIds().some(i=>TRACKS[i].ai===t.ai))return 'Есть в плейлисте';if(HIST.g[a.g])return 'Вы любите: '+a.g;return recWarm?'Новое для вас':'Популярное'}
function drawRecs(){$('#fyList').innerHTML=REC.map((id,k)=>{const t=TRACKS[id],a=ARTISTS[t.ai];return `<button class="tr${id===cur?' on':''}" data-id="${id}"><span class="n"><u>${k+1}</u><s class="bars" style="text-decoration:none"><i></i><i></i><i></i></s></span><span class="cv">${cover(t.ai,t.ti)}</span><span><b>${t.t}</b><span class="a">${a.n}</span></span><span class="g">${why(id)}</span><span class="t">${fmt(t.dur)}</span>${likeBtn(id)}${addBtn(id)}</button>`}).join('')}
$('#fyList').onclick=e=>{const ad=e.target.closest('[data-add]');if(ad){toggle(+ad.dataset.add);return}const b=e.target.closest('[data-id]');if(b){station=null;play(+b.dataset.id,true,REC.slice())}};
$('#fyPlay').onclick=()=>{if(REC.length){station=null;play(REC[0],true,REC.slice())}};
$('#fyRefresh').onclick=()=>{refreshRecs();toast('Подборка обновлена')};
$('#fyReset').onclick=()=>{HIST={a:{},g:{},n:0};try{localStorage.removeItem('vibroom.hist')}catch(e){}refreshRecs();toast('История прослушиваний сброшена')};
/* Likes ("Мне нравится") and page routing */
let LIKES=[];
try{LIKES=JSON.parse(localStorage.getItem('vibroom.likes')||'[]');if(!Array.isArray(LIKES))LIKES=[]}catch(e){LIKES=[]}
function saveLikes(){try{localStorage.setItem('vibroom.likes',JSON.stringify(LIKES))}catch(e){}}
function likeIds(){return LIKES.map(k=>TRACKS.findIndex(t=>key(t)===k)).filter(i=>i>=0)}
function isLiked(id){return LIKES.includes(key(TRACKS[id]))}
function likeBtn(id){const o=isLiked(id),l=o?'Убрать из «Мне нравится»':'Добавить в «Мне нравится»';return `<span class="add like${o?' ok':''}" role="button" tabindex="0" data-like="${id}" aria-label="${l}" title="${l}">${o?'♥':'♡'}</span>`}
function toggleLike(id){const k=key(TRACKS[id]),i=LIKES.indexOf(k);if(i>=0){LIKES.splice(i,1);toast('Убрано из «Мне нравится»')}else{LIKES.push(k);toast('Добавлено в «Мне нравится»')}saveLikes();renderAll()}
function updLikeCur(){const b=$('#likeCur'),o=cur>=0&&isLiked(cur);b.textContent=o?'♥':'♡';b.classList.toggle('ok',o);b.setAttribute('aria-label',o?'Убрать из «Мне нравится»':'Добавить в «Мне нравится»');b.title=b.getAttribute('aria-label')}
function nT(n){const m=n%10,c=n%100;return n+' '+(m===1&&c!==11?'трек':m>1&&m<5&&(c<10||c>20)?'трека':'треков')}
function renderLikes(){const ids=likeIds(),box=$('#lkList');
$('#lkCount').textContent=ids.length?nT(ids.length):'Здесь будут треки, которые вы отметили сердечком';
['#lkPlay','#lkClear'].forEach(s=>$(s).disabled=!ids.length);
if(!ids.length){box.innerHTML='<div class="plempty">Пока ничего нет. Нажмите ♡ рядом с любым треком или в плеере.</div>';box.style.borderTop='0';return}
box.style.borderTop='';
box.innerHTML=ids.map((id,k)=>{const t=TRACKS[id],a=ARTISTS[t.ai];return `<button class="tr${id===cur?' on':''}" data-id="${id}"><span class="n"><u>${k+1}</u><s class="bars" style="text-decoration:none"><i></i><i></i><i></i></s></span><span class="cv">${cover(t.ai,t.ti)}</span><span><b>${t.t}</b><span class="a">${a.n}</span></span><span class="g">${a.g}</span><span class="t">${fmt(t.dur)}</span>${likeBtn(id)}${addBtn(id)}</button>`}).join('')}
$('#lkList').onclick=e=>{const ad=e.target.closest('[data-add]');if(ad){toggle(+ad.dataset.add);return}const b=e.target.closest('[data-id]');if(b){station=null;play(+b.dataset.id,true,likeIds())}};
$('#lkPlay').onclick=()=>{const q=likeIds();if(q.length){station=null;play(q[0],true,q)}};
$('#lkClear').onclick=()=>{const bak=LIKES.slice();LIKES=[];saveLikes();renderAll();toast('Список очищен','Вернуть',()=>{LIKES=bak;saveLikes();renderAll()})};
$('#likeCur').onclick=()=>{if(cur>=0)toggleLike(cur);else toast('Сначала включите трек')};
document.addEventListener('click',e=>{const l=e.target.closest('[data-like]');if(l){e.stopPropagation();e.preventDefault();toggleLike(+l.dataset.like);return}
const g=e.target.closest('[data-go]');if(g){e.preventDefault();const el=document.getElementById(g.dataset.go);if(el)el.scrollIntoView({behavior:'smooth'})}},true);
const PAGES=['home','browse','library'];let lastPage='';
function route(){const h=location.hash.slice(1),p=PAGES.includes(h)?h:'home';
document.querySelectorAll('[data-page]').forEach(el=>el.classList.toggle('pg-off',el.dataset.page!==p));
document.querySelectorAll('nav a').forEach(a=>{if(a.getAttribute('href')==='#'+p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
if(p==='home')size();
if(lastPage&&lastPage!==p)window.scrollTo(0,0);lastPage=p}
addEventListener('hashchange',route);route();
renderChips();renderGrid();renderList();renderStations();renderPlaylist();renderLikes();updAddCur();updLikeCur();refreshRecs();
addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|BUTTON/.test(e.target.tagName)){e.preventDefault();$('#pp').click()}});
