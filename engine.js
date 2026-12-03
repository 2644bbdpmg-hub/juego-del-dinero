const ASSETS=[
 {k:'liq',n:'Colchón de liquidez',s:'Cuenta a la vista',c:'#7dd3fc'},
 {k:'cetes',n:'CETES',s:'Deuda gubernamental',c:'#38bdf8'},
 {k:'fondo',n:'Fondo diversificado',s:'Mezcla deuda + acciones',c:'#34d399'},
 {k:'acc',n:'Acciones',s:'Bolsa, alta volatilidad',c:'#a3e635'},
 {k:'comp',n:'El negocio familiar',s:'"Rendimiento garantizado"',c:'#fb923c'}
];
const PRESETS={
 'Conservador':{liq:20,cetes:60,fondo:20,acc:0,comp:0},
 'Balanceado':{liq:10,cetes:25,fondo:30,acc:35,comp:0},
 'Agresivo':{liq:10,cetes:5,fondo:15,acc:70,comp:0},
 'Especulador':{liq:0,cetes:0,fondo:10,acc:40,comp:50}
};
const YEARS=[
 {t:'Arranque tranquilo',news:'La economía crece. El negocio familiar presume un "rendimiento garantizado" del 4% mensual.',
  r:{liq:2,cetes:7,fondo:11,acc:18,comp:45},inf:4.5,imp:0,
  story:'Todo sube. El negocio familiar paga puntual y ya le cuentan maravillas en la reunión familiar.',lesson:'Riqueza vs. apariencia'},
 {t:'La fiebre del negocio familiar',news:'El dueño del negocio familiar estrenó camioneta y busca "nuevos socios". Las acciones siguen subiendo.',
  r:{liq:2,cetes:7,fondo:13,acc:22,comp:50},inf:4,imp:0,
  story:'Quien no entró al negocio familiar siente que se está quedando atrás. ¿Cuánto es suficiente?',lesson:'Cuidado con el "suficiente"'},
 {t:'El imprevisto',news:'Año estable… o eso parece.',
  r:{liq:2,cetes:7.5,fondo:8,acc:12,comp:20},inf:4.5,imp:12,impTxt:'Emergencia familiar: cada equipo paga el 12% de su capital inicial.',
  story:'Quien tenía colchón pagó sin tocar sus inversiones. Quien no, tuvo que vender con prisa y con descuento.',lesson:'Margen de error'},
 {t:'El desplome',news:'Tensión en los mercados internacionales. Los expertos dicen que "es pasajero".',
  r:{liq:2,cetes:8,fondo:-14,acc:-32,comp:0},inf:6,imp:0,
  story:'Las acciones caen 32%. El banco llama a quien invirtió con dinero prestado: venta forzada en el peor momento. El negocio familiar pide "paciencia".',lesson:'Salida forzada (apalancamiento)'},
 {t:'El pánico',news:'Analistas: "lo peor está por venir". La empresa anuncia reestructura y revisa bonos. El negocio familiar no contesta.',
  r:{liq:2,cetes:8,fondo:-3,acc:-10,comp:-100},inf:5,imp:15,kill:true,impTxt:'Sin bono y un gasto inesperado: cada equipo paga el 15% de su capital inicial, justo con la bolsa en el piso.',
  story:'El negocio familiar desapareció con el dinero. Quien no tenía colchón tuvo que vender acciones en el peor momento.',lesson:'Volatilidad: peaje, no multa'},
 {t:'El rebote',news:'Nadie confía en la bolsa. Los noticieros siguen pesimistas.',
  r:{liq:2,cetes:7,fondo:22,acc:45,comp:0},inf:4,imp:0,
  story:'La bolsa sube 45% cuando nadie lo esperaba. Solo lo cobra quien siguió dentro.',lesson:'Mantente en el juego'},
 {t:'El ascenso',news:'Llega un ascenso. ¿Sube tu nivel de vida o sube tu inversión?',
  r:{liq:2,cetes:6.5,fondo:12,acc:20,comp:0},inf:4,imp:0,
  story:'La bolsa sigue recuperándose. Quien sigue dentro, sin deudas y con colchón, compra su tiempo.',lesson:'Comprar tu tiempo'},
 {t:'La cosecha',news:'Mercados en máximos históricos. Ahora todos quieren entrar.',
  r:{liq:2,cetes:6,fondo:11,acc:18,comp:0},inf:3.8,imp:0,
  story:'El interés compuesto premia a quien aguantó todo el camino.',lesson:'El poder del tiempo'}
];
const DEBT_RATE=12, HAIRCUT=15, MARGIN_TRIGGER=-20, BLOCK_YEARS=2;

function netOf(t){return ASSETS.reduce((s,a)=>s+t.h[a.k],0)-t.debt}

// Decision: rebalance net worth to allocation, take leverage into acciones
function applyDecision(t){
  if(t.out)return;
  const locked=t.h.comp, liquid=netOf(t)-locked; // el compadre no devuelve el dinero
  ASSETS.forEach(a=>{ if(a.k!=='comp') t.h[a.k]=liquid*(t.alloc[a.k]||0)/100 });
  t.h.comp=locked+liquid*(t.alloc.comp||0)/100;
  t.debt=liquid*(t.lev||0)/100; t.h.acc+=t.debt;
}
// sell to raise cash amount; returns {raised, forced}
function raise(t,amount,log){
  let need=amount, forced=0;
  for(const k of ['liq','cetes']){const x=Math.min(t.h[k],need);t.h[k]-=x;need-=x}
  for(const k of ['fondo','acc']){ if(need<=0)break;
    const gross=Math.min(t.h[k],need/(1-HAIRCUT/100)); t.h[k]-=gross; const got=gross*(1-HAIRCUT/100); need-=got; forced+=gross;}
  return {short:Math.max(0,need),forced};
}
function resolveYear(t,y,initial,yi){
  const ev=[]; if(t.out)return ev;
  const before=netOf(t);
  const lost=y.kill?t.h.comp:0;
  ASSETS.forEach(a=>t.h[a.k]*=1+(y.r[a.k]/100));
  if(lost>0)ev.push({type:'bad',txt:'El negocio familiar desapareció con '+fmt(lost)+' de tu dinero.'});
  if(t.debt>0)t.debt*=1+DEBT_RATE/100;
  if(t.debt>0 && y.r.acc<=MARGIN_TRIGGER){
    const d=t.debt; // margin call: sell acciones (then others) to repay
    let need=d; const g=Math.min(t.h.acc,need/(1-HAIRCUT/100)); t.h.acc-=g; need-=g*(1-HAIRCUT/100);
    if(need>0){const r=raise(t,need);need=r.short}
    t.debt=0; t.blocked=BLOCK_YEARS;
    ev.push({type:'bad',txt:'Llamada de margen: el banco te obligó a vender acciones en el piso para pagar '+fmt(d)+'. Sin acceso a bolsa ni crédito por 2 años.'});
    if(need>0){t.out=true}
  }
  if(y.imp&&!t.out){
    const amt=initial*y.imp/100; const cash=t.h.liq+t.h.cetes;
    const r=raise(t,amt);
    if(r.short>0){t.out=true;ev.push({type:'bad',txt:'No alcanzó para pagar el imprevisto de '+fmt(amt)+'. Fuera del juego.'})}
    else if(r.forced>0)ev.push({type:'bad',txt:'Imprevisto de '+fmt(amt)+': sin colchón suficiente, vendiste '+fmt(r.forced)+' de inversiones con 15% de castigo.'});
    else ev.push({type:'good',txt:'Imprevisto de '+fmt(amt)+' pagado con tu colchón. Tus inversiones siguieron trabajando.'});
  }
  const net=netOf(t);
  if(net<=0&&!t.out){t.out=true}
  if(t.out){ASSETS.forEach(a=>t.h[a.k]=0);t.debt=0;ev.push({type:'bad',txt:'Patrimonio agotado: saliste del juego.'})}
  return ev;
}
function fmt(n){return '$'+Math.round(n).toLocaleString('es-MX')}
export {ASSETS,PRESETS,YEARS,applyDecision,resolveYear,netOf,fmt};
