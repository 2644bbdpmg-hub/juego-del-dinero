import {ready,configured,db,esc,pct,EMOJIS,KEEP,GET,doc,getDoc,setDoc,updateDoc,onSnapshot,collection,serverTimestamp} from './common.js';
import {ASSETS,PRESETS,YEARS,netOf,fmt} from './engine.js';
const $=id=>document.getElementById(id),pl=$('pl');
let me=null,code=null,room=null,mine=null,res=null,count=0,unsub=[],draft=null,emoji=EMOJIS[Math.floor(Math.random()*EMOJIS.length)],dirty=false;

async function boot(){
 if(!configured){pl.innerHTML='<div class="panel wait"><h2>El juego aún no está listo</h2><p class="muted">Mientras tanto puedes llenar tu Mi Balance.</p></div>';return}
 try{me=await ready()}catch(e){pl.innerHTML='<div class="panel wait"><h2>Sin conexión</h2><p class="muted">Revisa tu internet y recarga la página.</p></div>';return}
 const q=new URLSearchParams(location.search).get('sala'),saved=GET('jdd-sala');
 const c=(q||saved||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
 if(c){const p=await getDoc(doc(db,'rooms',c,'players',me.uid));if(p.exists()){listen(c);return}}
 joinForm(c);
}
function joinForm(c,err){
 pl.innerHTML=`<div class="panel"><h1>¡Entra al juego!</h1><p class="muted">Vas a administrar $1,000,000 ficticio durante 8 años. Gana quien termine con más patrimonio real.</p>
 <div class="field"><label for="j-code">Código de sala</label><input type="text" id="j-code" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(c||'')}" placeholder="ABCD" style="text-transform:uppercase;letter-spacing:4px;font-weight:700"></div>
 <div class="field"><label for="j-name">Tu apodo</label><input type="text" id="j-name" maxlength="18" autocomplete="nickname" placeholder="Como quieres aparecer en pantalla"></div>
 <p class="small muted" style="margin:6px 0">Elige tu emoji</p><div class="emo" id="emo">${EMOJIS.map(e=>`<button type="button" aria-pressed="${e===emoji}" data-e="${e}">${e}</button>`).join('')}</div>
 ${err?`<p class="small" style="color:var(--down)">${esc(err)}</p>`:''}
 <div class="controls"><button class="btn pri bigbtn" id="j-go">Entrar</button></div></div>`;
 $('emo').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;emoji=b.dataset.e;$('emo').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
 $('j-go').onclick=async()=>{
  const cc=$('j-code').value.toUpperCase().replace(/[^A-Z]/g,''),nm=$('j-name').value.trim().slice(0,18);
  if(cc.length!==4)return joinForm(cc,'El código de sala tiene 4 letras.');
  if(!nm)return joinForm(cc,'Escribe tu apodo.');
  $('j-go').disabled=true;
  try{const r=await getDoc(doc(db,'rooms',cc));if(!r.exists())return joinForm(cc,'No encontramos esa sala. Revisa el código en la pantalla.');
   await setDoc(doc(db,'rooms',cc,'players',me.uid),{name:nm,emoji,joinedAt:Date.now(),dec:{}});listen(cc)}
  catch(e){joinForm(cc,'No se pudo entrar. Intenta de nuevo.')}
 };
}
function listen(c){
 code=c;KEEP('jdd-sala',c);unsub.forEach(f=>f());
 unsub=[onSnapshot(doc(db,'rooms',c),s=>{const prev=room&&room.phase+room.yi;room=s.data();if(room&&prev!==room.phase+room.yi){draft=null;dirty=false}render()}),
  onSnapshot(doc(db,'rooms',c,'players',me.uid),s=>{mine=s.data();render()}),
  onSnapshot(doc(db,'rooms',c,'results',me.uid),s=>{res=s.exists()?s.data():null;render()}),
  onSnapshot(collection(db,'rooms',c,'players'),q=>{count=q.size;if(room&&room.phase==='lobby')render()})];
}
const head=()=>`<div class="me"><span class="e">${esc(mine.emoji)}</span><div><strong>${esc(mine.name)}</strong><div class="small muted">Sala ${esc(code)}</div></div>${res&&room.phase!=='lobby'?`<span style="margin-left:auto;text-align:right"><span class="small muted">Patrimonio real</span><br><strong class="num">${fmt(netOf(res)/room.inf)}</strong></span>`:''}</div>`;
function render(){
 if(!room||!mine)return;
 if(dirty&&room.phase==='decide')return; // no borrar lo que está moviendo
 const y=YEARS[room.yi];
 if(room.phase==='lobby'){pl.innerHTML=`<div class="panel">${head()}</div><div class="panel wait"><div class="e">${esc(mine.emoji)}</div><h2>¡Ya estás dentro!</h2><p class="muted">Somos ${count} en la sala. Espera a que el facilitador inicie el juego.</p></div>`;return}
 if(room.phase==='final'){finalView();return}
 if(res&&res.out){pl.innerHTML=`<div class="panel">${head()}</div><div class="panel wait"><div class="e">💀</div><h2>Te quedaste fuera del juego</h2><p class="muted">Tu patrimonio se agotó. Sigue el juego en la pantalla: la lección también es para ti.</p></div>`;return}
 if(room.phase==='decide')decideView(y);else revealView(y);
}
function constraints(){return {dead:!!room.compDead,blocked:!!(res&&res.blocked>0)}}
function decideView(y){
 const c=constraints(),sent=mine.dec&&mine.dec[room.yi];
 if(!draft){const base=sent?sent:{alloc:(res&&res.alloc)||PRESETS['Balanceado'],lev:sent?sent.lev:0};draft={alloc:{...base.alloc},lev:+base.lev||0};fix()}
 pl.innerHTML=`<div class="panel">${head()}</div>
 <div class="newsbox"><span class="tag">Año ${room.yi+1} de ${YEARS.length} · Noticia</span><div class="news">${esc(y.news)}</div></div>
 <div class="panel"><h3>¿Dónde pones tu dinero este año?</h3>
  <div class="presets" style="margin-top:10px">${Object.keys(PRESETS).map(p=>`<button class="chip" data-p="${p}">${p}</button>`).join('')}</div>
  ${ASSETS.map(a=>{const dis=(a.k==='comp'&&c.dead)||(a.k==='acc'&&c.blocked);return `<div class="srow${dis?' dis':''}"><span class="dot" style="background:${a.c}"></span><label for="s-${a.k}">${a.n}<br><span class="small muted">${dis?(a.k==='comp'?'Ya no existe':'Bloqueado 2 años por la llamada de margen'):a.s}</span><input type="range" id="s-${a.k}" data-k="${a.k}" min="0" max="100" step="5" value="${draft.alloc[a.k]||0}" ${dis?'disabled':''}></label><span class="pv" id="v-${a.k}">${draft.alloc[a.k]||0}%</span></div>`}).join('')}
  <div class="sumbar"><span id="sum"></span><label class="small">Apalancamiento <select id="lev" style="width:auto;min-height:38px" ${c.blocked?'disabled':''}>${[0,25,50].map(v=>`<option value="${v}" ${draft.lev===v?'selected':''}>${v}%</option>`).join('')}</select></label></div>
  <div class="controls"><button class="btn pri bigbtn" id="send">${sent?'Actualizar decisión':'Enviar decisión'}</button></div>
  <p class="sent" id="sentmsg">${sent?'✓ Decisión enviada. Puedes cambiarla hasta que se revele el año.':''}</p>
 </div>`;
 sumUI();
 pl.querySelectorAll('input[type=range]').forEach(r=>r.oninput=()=>{dirty=true;draft.alloc[r.dataset.k]=+r.value;$('v-'+r.dataset.k).textContent=r.value+'%';sumUI();$('sentmsg').textContent=''});
 pl.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{dirty=true;draft.alloc={...PRESETS[b.dataset.p]};fix();ASSETS.forEach(a=>{$('s-'+a.k).value=draft.alloc[a.k];$('v-'+a.k).textContent=draft.alloc[a.k]+'%'});sumUI();$('sentmsg').textContent=''});
 $('lev').onchange=e=>{dirty=true;draft.lev=+e.target.value;$('sentmsg').textContent=''};
 $('send').onclick=async()=>{const s=total();if(s!==100){$('sentmsg').textContent='';return}
  $('send').disabled=true;
  try{await updateDoc(doc(db,'rooms',code,'players',me.uid),{['dec.'+room.yi]:{alloc:draft.alloc,lev:draft.lev,at:Date.now()}});dirty=false;$('sentmsg').textContent='✓ Decisión enviada. Puedes cambiarla hasta que se revele el año.';$('send').textContent='Actualizar decisión'}
  catch(e){$('sentmsg').textContent='No se pudo enviar. Revisa tu conexión e intenta otra vez.'}
  $('send').disabled=false};
}
function fix(){const c=constraints();if(c.dead){draft.alloc.cetes=(draft.alloc.cetes||0)+(draft.alloc.comp||0);draft.alloc.comp=0}if(c.blocked){draft.alloc.cetes=(draft.alloc.cetes||0)+(draft.alloc.acc||0);draft.alloc.acc=0;draft.lev=0}}
const total=()=>ASSETS.reduce((s,a)=>s+(+draft.alloc[a.k]||0),0);
function sumUI(){const s=total(),el=$('sum');el.textContent=`Total: ${s}%`+(s===100?' ✓':s<100?` · te falta ${100-s}%`:` · te pasaste ${s-100}%`);el.style.color=s===100?'var(--up)':'var(--down)';$('send').disabled=s!==100}
function revealView(y){
 if(!res||res.yi!==room.yi){pl.innerHTML=`<div class="panel">${head()}</div><div class="panel wait"><div class="e">⏳</div><h2>Revelando el año ${room.yi+1}…</h2></div>`;return}
 const real=netOf(res)/room.inf;
 pl.innerHTML=`<div class="panel">${head()}</div>
 <div class="panel" style="text-align:center"><span class="tag">${esc(y.lesson)}</span><h2 style="margin-top:8px">${esc(y.t)}</h2>
  <p class="small muted" style="margin:10px 0 4px">Tu patrimonio real</p><div class="res-big">${fmt(real)}</div>
  <p class="${res.d>=0?'up':'down'}" style="font-weight:700;margin:6px 0">${pct(res.d)} este año</p>
  <span class="rankpill">Lugar ${res.rank} de ${res.of}</span></div>
 ${(res.ev||[]).map(e=>`<div class="ev ${e.type}">${esc(e.txt)}</div>`).join('')||'<div class="ev good">Año sin sobresaltos para ti.</div>'}
 <div class="panel"><h3>Lo que pasó en el mercado</h3><div class="ret">${ASSETS.map(a=>`<div class="rrow"><span><span class="dot" style="display:inline-block;background:${a.c};margin-right:8px"></span>${a.n}</span><span class="v ${y.r[a.k]>0?'up':y.r[a.k]<0?'down':''}">${pct(y.r[a.k])}</span></div>`).join('')}<div class="rrow"><span class="muted">Inflación</span><span class="v down">${pct(y.inf)}</span></div></div><p class="small muted">${esc(y.story)}</p></div>`;
}
function finalView(){
 const real=res?netOf(res)/room.inf:0,f=(res&&res.flags)||{},o=[];
 if(res&&res.out)o.push('Saliste del juego');if(f.comp)o.push('Perdiste con el negocio familiar');if(f.margin)o.push('Te obligaron a vender por deuda');if(f.forced)o.push('Vendiste con castigo por falta de colchón');if(f.panic)o.push('Te saliste de la bolsa en el pánico');
 const medal=res&&res.rank===1?'🥇':res&&res.rank===2?'🥈':res&&res.rank===3?'🥉':mine.emoji;
 pl.innerHTML=`<div class="panel">${head()}</div>
 <div class="panel wait"><div class="e">${esc(medal)}</div><h2>${res?`Terminaste en el lugar ${res.rank} de ${res.of}`:'Fin del juego'}</h2>
  <div class="res-big" style="margin:10px 0">${fmt(real)}</div><p class="muted">de patrimonio real después de 8 años</p>
  <p>${esc(o.length?o.join(' · '):'Te mantuviste en el juego sin ventas forzadas. 👏')}</p></div>
 <div class="panel" style="text-align:center"><h3>Ahora, tu vida real</h3><p class="muted">Llena tu Mi Balance: se queda solo en tu celular.</p><button class="btn pri bigbtn" id="gobal">Ir a Mi Balance</button></div>`;
 $('gobal').onclick=()=>$('t-bal').click();
}
boot();
