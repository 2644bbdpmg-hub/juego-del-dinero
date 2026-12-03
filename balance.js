/* ---------- Mi Balance ---------- */
function fv(p,r,n){const i=r/12;return i?p*((1+i)**(n*12)-1)/i:p*n*12}
const BKEY='jdd360-balance-v1';
const GASTOS=[['g1','Vivienda (renta o hipoteca, mantenimiento)'],['g2','Alimentación y despensa'],['g3','Transporte'],['g4','Colegiaturas y gastos de hijos'],['g5','Seguros y salud'],['g6','Pagos de deudas'],['g7','Servicios y otros fijos']];
const USOS=['Necesidad','Patrimonio (casa, educación)','Invertir','Aparentar'];
const BDEF={pct:10,rend:8,anos:20,debts:[{n:'',s:'',t:'',p:'',u:''}]};
let B;try{B=JSON.parse(localStorage.getItem(BKEY)||'null')}catch(e){B=null}
if(!B)B=JSON.parse(JSON.stringify(BDEF));
const bsave=()=>{try{localStorage.setItem(BKEY,JSON.stringify(B))}catch(e){}};
const n_=v=>+v||0;
$('gastos').innerHTML=GASTOS.map(([k,l])=>`<div class="grow"><label for="b-${k}">${l}</label><input type="number" inputmode="decimal" id="b-${k}" data-k="${k}" min="0" step="500"></div>`).join('');
function fillInputs(){document.querySelectorAll('#v-bal [data-k]').forEach(el=>{const v=B[el.dataset.k];if(el.type==='checkbox')el.checked=!!v;else el.value=v??''})}
function renderDebts(){
 if(!B.debts.length)B.debts.push({n:'',s:'',t:'',p:'',u:''});
 $('debts').innerHTML=B.debts.map((d,i)=>`<tr>
  <td><input type="text" aria-label="Nombre de la deuda ${i+1}" data-d="${i}" data-f="n" value="${esc(d.n)}" placeholder="Tarjeta, auto…"></td>
  <td><input type="number" inputmode="decimal" aria-label="Saldo" data-d="${i}" data-f="s" value="${esc(d.s)}" min="0"></td>
  <td><input type="number" inputmode="decimal" aria-label="Tasa anual" data-d="${i}" data-f="t" value="${esc(d.t)}" min="0" step="0.5"></td>
  <td><input type="number" inputmode="decimal" aria-label="Pago mensual" data-d="${i}" data-f="p" value="${esc(d.p)}" min="0"></td>
  <td><select aria-label="Para qué la uso" data-d="${i}" data-f="u"><option value="">Elige</option>${USOS.map(u=>`<option ${d.u===u?'selected':''}>${u}</option>`).join('')}</select></td>
  <td class="ord" id="ord${i}"></td>
  <td><button class="xbtn" data-del="${i}" aria-label="Quitar deuda ${i+1}">×</button></td></tr>`).join('');
}
function calc(){
 const gas=GASTOS.reduce((t,[k])=>t+n_(B[k]),0), liq=n_(B.liq), col=gas*6, mes=gas?liq/gas:0;
 $('o-gas').textContent=fmt(gas);$('o-col').textContent=fmt(col);
 $('o-mes').textContent=(Math.round(mes*10)/10).toLocaleString('es-MX');$('o-bar').style.width=Math.min(100,mes/6*100)+'%';
 $('o-fal').textContent=fmt(Math.max(0,col-liq));$('o-fal').className='num '+(col-liq>0?'down':'up');
 const ing=n_(B.ing),pct=n_(B.pct),mon=ing*pct/100;
 $('o-mon').textContent=fmt(mon);$('o-pctw').classList.toggle('hide',!(ing>0&&pct<10));
 const ds=B.debts.map((d,i)=>({i,s:n_(d.s),t:n_(d.t),p:n_(d.p)})).filter(d=>d.s>0);
 const dtot=ds.reduce((t,d)=>t+d.s,0),dpag=ds.reduce((t,d)=>t+d.p,0);
 B.debts.forEach((_,i)=>{const c=$('ord'+i);if(c)c.textContent=''});
 [...ds].sort((a,b)=>b.t-a.t).forEach((d,k)=>{const c=$('ord'+d.i);if(c)c.textContent=(k+1)+'º'});
 $('o-dtot').textContent=fmt(dtot);$('o-dpag').textContent=fmt(dpag);
 const dp=ing?dpag/ing*100:0;$('o-dpct').textContent=Math.round(dp)+'%';$('o-dpct').className='num '+(dp>30?'down':'');
 const au=n_(B.au);
 $('o-aud').textContent=fmt(au/2);$('o-aui').textContent=fmt(au/2);
 $('o-autxt').innerHTML=au&&mon?`Con esa mitad, tu inversión mensual pasa de <strong>${fmt(mon)}</strong> a <strong class="up">${fmt(mon+au/2)}</strong>.`:'';
 $('k-mes').textContent=`${(Math.round(mes*10)/10).toLocaleString('es-MX')} de 6`;$('k-mes').className='big num '+(mes>=6?'up':gas?'down':'');
 $('k-aho').textContent=fmt(mon);$('k-ahop').textContent=ing?`al mes · ${pct}% del ingreso`:'al mes';
 $('k-deu').textContent=fmt(dpag);$('k-deup').textContent=ing?`al mes · ${Math.round(dp)}% del ingreso`:'al mes';
}
/* ---------- la revelación ---------- */
const INF=4;
function plan(){const mon=n_(B.ing)*n_(B.pct)/100,au=n_(B.au),ap=mon+au/2,r=n_(B.rend)/100,n=Math.max(1,Math.min(45,n_(B.anos)||1)),F=fv(ap,r,n);
 return {mon,au,ap,r,n,F,put:ap*12*n,real:F/(1+INF/100)**n}}
function drawFut(){
 const P=plan(),s=$('csvg');if(!s.clientWidth)return;const W=s.clientWidth,H=s.clientHeight,p={l:W<520?44:66,r:8,t:10,b:26};
 const n=P.n,bw=(W-p.l-p.r)/n,max=nice((P.F||1)/4)*4,Y=v=>H-p.b-(H-p.t-p.b)*v/max;let o='';
 for(let k=0;k<=4;k++){const v=max*k/4;o+=`<line x1="${p.l}" x2="${W-p.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1e3d75"/><text x="${p.l-8}" y="${Y(v)+4}" fill="#9fb6d9" font-size="12" text-anchor="end">${tk(v)}</text>`}
 for(let i=1;i<=n;i++){const tot=fv(P.ap,P.r,i),put=P.ap*12*i,x=p.l+bw*(i-1)+bw*.15,w=bw*.7,d=i*60;
  o+=`<g class="gb" style="animation-delay:${d}ms"><rect x="${x}" y="${Y(put)}" width="${w}" height="${H-p.b-Y(put)}" fill="#38bdf8"/><rect x="${x}" y="${Y(tot)}" width="${w}" height="${Math.max(0,Y(put)-Y(tot))}" fill="#4ade80"/></g>`;
  if(i===1||i===n||(n<=20?i%5===0:i%10===0))o+=`<text x="${x+w/2}" y="${H-7}" fill="#9fb6d9" font-size="12" text-anchor="middle">${W<520?i:'Año '+i}</text>`}
 s.innerHTML=o;
}
let revT=[];
function reveal(){
 const P=plan();revT.forEach(clearTimeout);revT=[];
 $('future').classList.remove('hide');document.body.style.overflow='hidden';$('f-close').focus();
 ['f-real','f-chart'].forEach(()=>{});$('f-real').classList.remove('on');document.querySelector('.fchart').classList.remove('on');
 if(!P.ap){$('f-lead').textContent='Primero captura tu ingreso y tu porcentaje de ahorro en el paso 2.';$('f-num').textContent='$0';$('f-real').textContent='';$('f-note').textContent='';return}
 const who=(B.fir||'').trim();
 $('f-lead').textContent=(who?who+', s':'S')+`i cumples lo que prometes, dentro de ${P.n} años así te verás:`;
 $('f-real').innerHTML=`Equivale a <strong>${fmt(P.real)}</strong> de hoy, descontando una inflación de ${INF}% anual.`;
 $('f-note').textContent=`Inviertes ${fmt(P.ap)} al mes (${fmt(P.mon)} de tu ahorro automático${P.au?' + '+fmt(P.au/2)+' de la mitad de tu aumento':''}) al ${n_(B.rend)}% anual. Aportas ${fmt(P.put)} y el tiempo genera ${fmt(P.F-P.put)}. Proyección ilustrativa, no garantizada.`;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,dur=reduce?0:2600,t0=performance.now();
 const step=t=>{const k=dur?Math.min(1,(t-t0)/dur):1,e=1-Math.pow(1-k,4);$('f-num').textContent=fmt(P.F*e);
  if(k<1)requestAnimationFrame(step);else{revT.push(setTimeout(()=>$('f-real').classList.add('on'),200));revT.push(setTimeout(()=>{document.querySelector('.fchart').classList.add('on');drawFut()},700))}};
 requestAnimationFrame(step);
}
function closeFut(){$('future').classList.add('hide');document.body.style.overflow=''}
$('b-rev').onclick=reveal;$('f-close').onclick=closeFut;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('future').classList.contains('hide'))closeFut()});
/* ---------- PDF ---------- */
let DL=null;
function loadPdfLib(){return window.jspdf?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)})}
function logoPng(){const img=$('logoimg')||document.querySelector('.logo img');if(!img||!img.naturalWidth)return null;const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);return {d:c.toDataURL('image/png'),w:c.width,h:c.height}}
async function makePdf(msgEl){try{await buildPdf(msgEl)}catch(e){console.error(e);msgEl.textContent='No se pudo generar el PDF. Intenta de nuevo.'}}
async function buildPdf(msgEl){
 msgEl.textContent='Preparando tu PDF…';
 try{await loadPdfLib()}catch(e){msgEl.textContent='No se pudo cargar el generador de PDF. Revisa tu conexión.';return}
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'letter'}),W=612,M=48;let y=M;
 const P=plan(),gas=GASTOS.reduce((t,[k])=>t+n_(B[k]),0),ds=B.debts.filter(d=>n_(d.s)>0);
 const navy=[10,26,58],sky=[3,121,181],grey=[90,104,128],green=[22,140,70];
 const need=h=>{if(y+h>742){doc.addPage();y=M}};
 const lg=logoPng(),lw=110,lh=lg?lw*lg.h/lg.w:0;if(lg)doc.addImage(lg.d,'PNG',W-M-lw,y-6,lw,lh);
 doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(...navy);doc.text('Mi Balance',M,y+18);
 doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(...grey);doc.text('Mi Playbook Financiero · Taller de inversiones',M,y+36);
 doc.text((B.fir?B.fir+' · ':'')+new Date().toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'}),M,y+52);y+=Math.max(70,lh+10);
 const H2=t=>{need(40);y+=14;doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(...sky);doc.text(t,M,y);y+=6;doc.setDrawColor(214,226,240);doc.line(M,y,W-M,y);y+=14};
 const row=(l,v)=>{doc.setFontSize(10.5);doc.setFont('helvetica','bold');const lines=doc.splitTextToSize(String(v||'—'),230);doc.setFont('helvetica','normal');const ll=doc.splitTextToSize(l,270);const k=Math.max(lines.length,ll.length);need(14*k+2);doc.setTextColor(...grey);doc.text(ll,M,y);doc.setTextColor(...navy);doc.setFont('helvetica','bold');doc.text(lines,W-M,y,{align:'right'});y+=14*k+2};
 H2('1. El Escudo: mi colchón de libertad');GASTOS.forEach(([k,l])=>{if(n_(B[k]))row(l,fmt(n_(B[k])))});
 row('Total de gastos fijos',fmt(gas));row('Mi colchón de libertad (total × 6)',fmt(gas*6));row('Ahorro líquido que ya tengo',fmt(n_(B.liq)));
 row('Meses que cubro hoy',gas?(n_(B.liq)/gas).toFixed(1):'0');row('Me faltan',fmt(Math.max(0,gas*6-n_(B.liq))));row('Lo quiero completo para',B.fcol);
 H2('2. La Base: ahorro automático');row('Ingreso neto mensual',fmt(n_(B.ing)));row('Porcentaje que aparto',n_(B.pct)+'%');row('Monto mensual automático',fmt(P.mon));row('Día en que se aparta',B.dia);row('Cuenta o instrumento',B.cta);row('Transferencia programada',B.prog?'Sí':'Pendiente');
 H2('3. El Blindaje: mis deudas');if(ds.length){[...ds].sort((a,b)=>n_(b.t)-n_(a.t)).forEach((d,k)=>row(`${k+1}º  ${d.n||'Deuda'} (${n_(d.t)}% anual${d.u?', '+d.u.toLowerCase():''})`,`${fmt(n_(d.s))} · pago ${fmt(n_(d.p))}`))}else row('Deudas','Sin deudas capturadas');
 row('No invierto con dinero prestado',B.regla);
 H2('4. El Motor: largo plazo');row('Horizonte',n_(B.anos)+' años');row('Rendimiento supuesto',n_(B.rend)+'% anual');row('Parte a largo plazo',B.lp?B.lp+'%':'');row('Caída que tolero sin vender',B.caida?B.caida+'%':'');row('Asesor y comisiones',B.ase);row('Mi regla si el mercado cae 30%',B.r30);
 H2('5. La regla de la mitad');row('Mi aumento mensual',fmt(n_(B.au)));row('Mitad que invierto',fmt(n_(B.au)/2));row('Gasto para aparentar que elimino',B.apa);
 H2('6. La Meta: mi "suficiente"');row('Quiero que mi dinero me dé tiempo para',B.m1);row('Para vivir con esa libertad necesitaría',B.m2);row('Aunque me prometan una gran ganancia, no invertiré en',B.m3);
 H2('7. Mi compromiso de 30 días');row('Acción',B.acc);row('Fecha límite',B.fec);row('Quién me lo va a preguntar',B.qui);
 need(190);y+=18;doc.setFillColor(...navy);doc.roundedRect(M,y,W-2*M,170,10,10,'F');
 doc.setTextColor(125,211,252);doc.setFont('helvetica','normal');doc.setFontSize(12);doc.text(`Si cumples lo que prometes, dentro de ${P.n} años así te verás:`,W/2,y+30,{align:'center'});
 doc.setTextColor(74,222,128);doc.setFont('helvetica','bold');doc.setFontSize(40);doc.text(fmt(P.F),W/2,y+80,{align:'center'});
 doc.setTextColor(234,243,255);doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(`Equivale a ${fmt(P.real)} de hoy (inflación supuesta de ${INF}% anual).`,W/2,y+106,{align:'center'});
 doc.setFontSize(9.5);doc.setTextColor(159,182,217);doc.text(doc.splitTextToSize(`Inviertes ${fmt(P.ap)} al mes al ${n_(B.rend)}% anual: aportas ${fmt(P.put)} y el tiempo genera ${fmt(P.F-P.put)}. Proyección ilustrativa, no garantizada; no es una recomendación de inversión.`,W-2*M-40),W/2,y+130,{align:'center'});
 y+=190;need(30);doc.setFontSize(9);doc.setTextColor(...grey);doc.text('Firma: '+(B.fir||'______________________'),M,y+10);
 const blob=doc.output('blob');
 try{await DL.save({filename:'Mi-Balance'+(B.fir?'-'+B.fir.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9]+/g,'-'):'')+'.pdf',data:blob});msgEl.textContent='PDF listo. Ábrelo para imprimirlo o guardarlo.'}
 catch(e){msgEl.textContent=e&&e.code==='declined'?'Descarga cancelada.':e&&e.code==='host_unavailable'?'Esta app no puede guardar archivos aquí; ábrela en un navegador o computadora.':'No se pudo descargar el PDF.'}
}
$('b-pdf').onclick=()=>makePdf($('b-msg'));$('f-pdf').onclick=()=>makePdf($('f-msg'));
DL={save:async({filename,data})=>{const u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return {status:'saved'}}};$('b-pdf').classList.remove('hide');$('f-pdf').classList.remove('hide');
$('v-bal').addEventListener('input',e=>{const el=e.target;
 if(el.dataset.k){B[el.dataset.k]=el.type==='checkbox'?el.checked:el.value}
 else if(el.dataset.d!=null){B.debts[+el.dataset.d][el.dataset.f]=el.value}
 else return; bsave();calc();});
$('v-bal').addEventListener('change',e=>{const el=e.target;if(el.dataset.d!=null&&el.tagName==='SELECT'){B.debts[+el.dataset.d].u=el.value;bsave()}});
$('debts').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;B.debts.splice(+b.dataset.del,1);bsave();renderDebts();calc()});
$('b-adddebt').onclick=()=>{B.debts.push({n:'',s:'',t:'',p:'',u:''});bsave();renderDebts();calc()};
$('b-clear').onclick=()=>confirmBox('¿Borrar tu balance?','Se borra todo lo que capturaste en este navegador.',()=>{B=JSON.parse(JSON.stringify(BDEF));bsave();fillInputs();renderDebts();calc();$('b-msg').textContent='Balance borrado.'});
$('b-ex').onclick=()=>confirmBox('¿Llenar con un ejemplo?','Se reemplaza lo que hayas capturado por cifras ficticias de ejemplo.',()=>{
 B={g1:15000,g2:8000,g3:3000,g4:2000,g5:1000,g6:8500,g7:1500,liq:80000,ing:50000,pct:10,dia:'Día 15 y 30',cta:'Cuenta de inversión',prog:false,
  debts:[{n:'Tarjeta de crédito',s:30000,t:45,p:3000,u:'Aparentar'},{n:'Auto',s:150000,t:13,p:5500,u:'Necesidad'}],regla:'Sí',anos:20,rend:8,lp:60,caida:20,ase:'',r30:'No vendo; sigo aportando.',
  au:10000,apa:'',m1:'',m2:'',m3:'',acc:'',fec:'',qui:'',fir:''};bsave();fillInputs();renderDebts();calc();$('b-msg').textContent='Ejemplo con cifras ficticias.'});
$('b-copy').onclick=async()=>{
 const gas=GASTOS.reduce((t,[k])=>t+n_(B[k]),0),mon=n_(B.ing)*n_(B.pct)/100;
 const txt=['MI BALANCE · Mi Playbook Financiero',
 `1. Colchón: gastos fijos ${fmt(gas)} al mes; meta ${fmt(gas*6)}; tengo ${fmt(n_(B.liq))}${B.fcol?'; completo para '+B.fcol:''}.`,
 `2. Ahorro automático: ${n_(B.pct)}% = ${fmt(mon)} al mes${B.dia?' ('+B.dia+')':''}${B.cta?' en '+B.cta:''}${B.prog?' · programado':''}.`,
 `3. Deudas: ${B.debts.filter(d=>n_(d.s)>0).map(d=>`${d.n||'deuda'} ${fmt(n_(d.s))} al ${n_(d.t)}%`).join('; ')||'sin deudas capturadas'}. No invierto con dinero prestado: ${B.regla||'—'}.`,
 `4. Largo plazo: ${n_(B.anos)} años al ${n_(B.rend)}% → ${fmt(fv(mon,n_(B.rend)/100,Math.max(1,n_(B.anos))))}. Regla ante caída de 30%: ${B.r30||'—'}.`,
 `5. Regla de la mitad: invierto ${fmt(n_(B.au)/2)} de mi aumento. Gasto para aparentar que elimino: ${B.apa||'—'}.`,
 `6. Quiero que mi dinero me dé tiempo para: ${B.m1||'—'}. Necesitaría: ${B.m2||'—'}. No invertiré en: ${B.m3||'—'}.`,
 `7. Compromiso: ${B.acc||'—'}${B.fec?' antes del '+B.fec:''}${B.qui?'; me lo pregunta '+B.qui:''}.`].join('\n');
 try{await navigator.clipboard.writeText(txt);$('b-msg').textContent='Plan copiado. Pégalo en tus notas o en un correo para ti.'}
 catch(e){$('b-msg').textContent='Tu navegador no dejó copiar; selecciona y copia manualmente.'}
};
fillInputs();renderDebts();
const ro2=new ResizeObserver(()=>{if(!$('future').classList.contains('hide')&&document.querySelector('.fchart').classList.contains('on'))drawFut()});ro2.observe($('csvg').parentNode);
