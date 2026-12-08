(function(){
/* ═══ Motor de la recompra · fuente única ══════════════════════════════════
   Lo usan /m/plan-recompra.html (el modelo completo) y /m/socios-gobierno.html
   (la opción S2 de cada socio). Si cambias un número, cámbialo AQUÍ.
   ════════════════════════════════════════════════════════════════════════ */
/* ── Los datos ────────────────────────────────────────────────────────────────
   Utilidad distribuible del modulador, ya con la remodelación: al EBITDA del
   operador se le suman Sincrético y Puebla, se le resta el corporativo, y sobre
   ese CONSOLIDADO se descuentan la reserva del 15% y el impuesto del 14% neto
   del crédito fiscal. El FLC es esa utilidad menos la deuda comprometida.
   Sincrético entra con el EBITDA de su modelo financiero (escenario base) al
   51% que le toca a HBR — versión del modelo del 25-sep-2026 (gerente general
   desde el mes 13; tours por hotel bajando de 3.46 a 2.03 hasta los 100 hoteles). */
var U={2027:2310813,2028:6852099,2029:8516809,2030:8802970,2031:9610322,
       2032:10491921,2033:11467470,2034:12547727,2035:13744716,2036:15071884};
var ANIOS=Object.keys(U).map(Number).sort(function(a,b){return a-b;});
/* EBITDA CONSOLIDADO del grupo (operador + Sincrético + Puebla − corporativo),
   antes de la reserva de caja y del impuesto. Es la base con la que se valora
   una participación: el mercado paga un múltiplo de EBITDA, no de dividendo. */
var EB={2027:2718604,2028:8061293,2029:10019775,2030:12274542,2031:13535665,
        2032:14777354,2033:16151367,2034:17672854,2035:19358755,2036:21228005};
var MULT_EB=5.5;

/* Cuadro post-refundación: 348,600 acciones.
   La Serie D SÍ cobra dividendo. El supuesto: vestea el 75% de su tope de 69,720
   acciones —52,290— y las otras 17,430 se cancelan. Eso mueve los dos
   denominadores a la vez: la base que cobra sube y el total diluido baja.
   El remanente sin suscribir (73,913 Serie B en Tesorería) no cobra, pero sí participaría en una venta. */
var SERIE_D=69720, VEST=0.75;
var SERIE_D_VIVA=SERIE_D*VEST;                 // 52,290 que cobran y valen
/* 7-dic-2026 · EL ACTA MANDA: cuadro del punto 14 del acta de la Asamblea de
   Refundación (6-oct-2026). 204,967 acciones suscritas con voto; precio de la
   ronda $21.65 (4,527,500 / 209,160). */
var PPS=4527500/209160;                        // $21.6461 ≈ $21.65 del acta
var BASE=204967+SERIE_D_VIVA;                  // 257,257 con derechos económicos
var ACC={jj:72184, pitao:39446, ae:17342, lj:23099, pontigu:17897, aldo:14416,
         starseeker:8907, manzanilla:8655, struchture:3021};

/* Lo aportado dentro de cada vehículo. El Pontigu se reconoce en acta por
   $7,518,290.26 —lo que de verdad pusieron sus socios— y Javier Puente absorbe
   los $140,000 de diferencia contra lo que HBR le reconoce al vehículo. */
/* 6-nov-2026 · el capital de Jorge Manzanilla sale de los dos vehículos: se le
   paga con acciones de HBR en la asamblea, no con flujo. El Pontigu baja de
   $7,518,290 a $7,018,290 y Struchture de $4,245,000 a $3,745,000 —su posición
   en Struchture era de $500,000 en efectivo, no los $450,000 que tenía la base. */
/* 7-dic-2026 · Estanislao Masiá (AE Future) también pasa a tenencia directa en
   la asamblea: sus $240,000 salen de El Pontigu, que baja a $6,778,290. */
var PON_TODO=6778290, STR_TODO=4145000;

/* Quién sale. El capital es el EXHIBIDO por cada persona; las acciones solo
   determinan el % de dividendo mientras cobra. Daniel Guiot está en los dos
   vehículos: son dos posiciones con dos capitales, pero UNA sola persona, y
   cobra UNA sola porción del bote repartida entre sus dos saldos.
   Jorge Manzanilla salía en los dos y ya no sale: su capital se queda dentro
   de cada vehículo (Javi, 6-nov-2026), y además entra a la refundación con
   $170,000 nuevos. */
var SALEN=[
 {k:'Starseeker, S.L.U.', n:'Joaquín Canals', v:'Starseeker', cap:3384307, acc:8907,  tot:3384307},
 {k:'Aldo Gelover Escamilla', n:'Aldo Gelover Escamilla', v:'directo',    cap:5579666, acc:14416, tot:5579666},
 {k:'PON-ANGEL', n:'Ángel Álvarez Cadavieco', v:'El Pontigu', cap:500000,  acc:17897, tot:PON_TODO},
 {k:'PON-CASADO', n:'Pedro Miguel Casado', v:'El Pontigu', cap:500000,  acc:17897, tot:PON_TODO},
 {k:'PON-NABORI', n:'Nabori Medina Berrios', v:'El Pontigu', cap:500000,  acc:17897, tot:PON_TODO},
 {k:'PON-GUIOT', n:'Daniel Guiot Vial', v:'El Pontigu', cap:500000,  acc:17897, tot:PON_TODO},
 {k:'PON-ROBLEDO', n:'Marcos Robledo Gómez', v:'El Pontigu', cap:320000,  acc:17897, tot:PON_TODO},
 {k:'PON-AVELINO', n:'Avelino Fernández García', v:'El Pontigu', cap:209924,  acc:17897, tot:PON_TODO},
 {k:'PON-CALVE', n:'Esther Calvé Mortes', v:'El Pontigu', cap:200000,  acc:17897, tot:PON_TODO},
 {k:'PON-SANDRA', n:'Sandra Luz Sierra Arellano', v:'El Pontigu', cap:200000,  acc:17897, tot:PON_TODO},
 {k:'PON-MONICA', n:'Mónica Franco Mendoza', v:'El Pontigu', cap:100000,  acc:17897, tot:PON_TODO},
 {k:'STR-PPGA', n:'Pedro Pablo González Aguirregomezcorta', v:'Struchture',cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-CLAUSELL', n:'Alejandra Clausell Narro', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-GUIOT', n:'Daniel Guiot Vial', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-JFV', n:'Jaime Fernández-Villaverde Narvaiza', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-VERGARA', n:'Carlos Ramón Vergara', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-TONI', n:'Antonio Aguirregomezcorta', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-BOSCH', n:'María del Mar Bosch Vega', v:'Struchture', cap:500000,  acc:3021,  tot:STR_TODO},
 {k:'STR-JPSANTO', n:'Juan Pablo Santoveña Domenech', v:'Struchture', cap:250000,  acc:3021,  tot:STR_TODO},
 {k:'STR-FSANTO', n:'Francisco Santoveña Domenech', v:'Struchture', cap:250000,  acc:3021,  tot:STR_TODO}
];
/* Quién se queda y cobra dividendo. 7-dic-2026 · Pacto de Socios 2026, cláusula 9.3:
   la recompra la pagan los SOCIOS COMPRADORES (ref:1) —Juan José Cué, Luis Javier
   Cué, Jorge Manzanilla y Javier Puente (por sí y por El Pontigu y Struchture)—.
   PITAO y AE Future (ref:0) cobran su dividendo íntegro: ni pagan la recompra ni
   reciben las acciones de los que salen. */
var QUEDAN=[
 {n:'Juan José Cué de la Fuente',  acc:72184, frac:1, ref:1, cap:1562500},
 {n:'PITAO · Jordi Sastre',        acc:39446, frac:1, ref:0, cap:6551557},
 {n:'AE Future · Estanislao Masiá',acc:17342, frac:1, ref:0, cap:3555693},
 {n:'Luis Javier Cué de la Fuente',acc:23099, frac:1, ref:1, cap:500000},
 /* lo que queda dentro de cada vehículo tras salir los suyos */
 {n:'El Pontigu (Javier, Borchi, Óscar)', acc:17897, frac:3748366/PON_TODO, ref:1, cap:3748366},
 {n:'Struchture (Cejudo y Javier)',                acc:3021,  frac:145000/STR_TODO,  ref:1, cap:145000},
 /* Manzanilla cobra dividendo por sus propias acciones: 895 de El Pontigu +
    365 de Struchture + 7,395 suscritas en la refundación (8,655 en el acta). Es Socio Comprador
    conforme al Pacto (9.3). */
 {n:'Jorge Manzanilla (directo)',                  acc:8655,  frac:1, ref:1, cap:1160100},
 {n:'Serie D · vesting de Javier Puente',          acc:SERIE_D_VIVA, frac:1, ref:1, cap:1509167}
];

/* Valuación de referencia a 2030, la misma que usa el panel de gobierno. Sirve
   para valorar lo que conserva el socio que NO vende: su participación sigue
   viva y eso no aparece en el dividendo. */
var VALFUT=60000000;
/* El dividendo se reparte solo entre las 209,578 acciones con derechos económicos,
   pero el VALOR de la participación va sobre las 348,600 TOTALMENTE DILUIDAS: en
   una venta participan también la Serie D y el remanente sin suscribir. Por eso el
   residual se calcula con otro denominador que el dividendo. */
var TOTDIL=348600-SERIE_D*(1-VEST);            // 331,170 tras cancelar lo que no vestea
/* Un peso de 2034 no vale lo que uno de 2027. Todo lo que sigue se mide también
   a valor presente: el que sale cobra antes, y eso vale. */
var DESC=3.5;   /* inflación · lo que se deprecia el dinero, no costo de oportunidad */
var money=function(v){ return '$'+Math.round(v).toLocaleString('es-MX'); };
var mC=function(v){ var a=Math.abs(v);
  return a>=1e6 ? '$'+(v/1e6).toFixed(2)+' M' : a>=1e3 ? '$'+Math.round(v/1e3)+' k' : money(v); };
var pc=function(v,d){ return (v*100).toFixed(d==null?2:d)+'%'; };

/* El motor. Cada año: el bote se divide entre los socios que todavía tienen
   saldo, cada uno le suma su % de dividendo, y el pago se topa al saldo que le
   falta. Lo que sobra va a dividendo; los refundadores absorben la recompra. */
function corrida(cfg){ return corridaCon(SALEN, QUEDAN, cfg); }
/* El mismo motor, pero sobre listas cualesquiera: así se puede simular qué
   pasaría si un socio que hoy se queda decidiera salir. */
function corridaCon(SALEN, QUEDAN, cfg){
  cfg=cfg||{};
  var BOTE=cfg.BOTE!=null?cfg.BOTE:0.25,
      PNv =cfg.PNv !=null?cfg.PNv :25.15,   /* $11,150,000 sobre $44,340,466 (acta, punto 7) */
      DEUDA=cfg.DEUDA!=null?cfg.DEUDA:750000;
  var dil=1-PNv/100;
  var est=SALEN.map(function(s){
    return {pct:(s.acc/BASE)*dil*(s.cap/s.tot), saldo:s.cap, cobra:0, liq:null}; });
  var qest=QUEDAN.map(function(q){ return {pct:(q.acc/BASE)*dil*q.frac, div:0}; });
  var refP=QUEDAN.reduce(function(t,q,i){ return t + (q.ref?qest[i].pct:0); },0);
  var filas=ANIOS.map(function(a){
    var flc=U[a]-DEUDA;
    var act=est.map(function(e,i){ return i; }).filter(function(i){ return est[i].saldo>1; });
    /* UNA PERSONA ES UNA PERSONA. El bote se divide entre PERSONAS, no entre
       posiciones ni entre vehículos. Guiot y Manzanilla están en El Pontigu y en
       Struchture: son dos posiciones con dos capitales, pero una sola persona, así
       que cobran UNA porción del bote, repartida entre sus dos saldos a prorrata
       de lo que les falta. Si una de sus dos posiciones queda liquidada, la otra
       se queda con la porción entera. */
    var saldo0={}; act.forEach(function(i){ saldo0[i]=est[i].saldo; });
    var grupos={}, orden=[];
    act.forEach(function(i){ var nm=SALEN[i].n;
      if(!grupos[nm]){ grupos[nm]=[]; orden.push(nm); } grupos[nm].push(i); });
    var sumAll=act.reduce(function(t,i){return t+saldo0[i];},0);
    var f={anio:a, flc:flc, n:orden.length, pos:act.length, bote:BOTE,
           boteFila:{}, pago:{}, tasa:{}, saldo:{}, div:{}};
    var usado=0;
    function aplica(i,p){
      if(!(p>0)) p=0;
      est[i].saldo-=p; est[i].cobra+=p; usado+=p;
      if(est[i].saldo<1 && est[i].liq===null) est[i].liq=a;
      f.pago[i]=(f.pago[i]||0)+p; f.saldo[i]=est[i].saldo;
    }
    orden.forEach(function(nm){
      var hs=grupos[nm], sum0=hs.reduce(function(t,j){ return t+saldo0[j]; },0), sobra=0;
      hs.forEach(function(i){
        var parte=hs.length>1 ? (sum0>0?saldo0[i]/sum0:1/hs.length) : 1;
        var bi=(sumAll>0?BOTE*(saldo0[i]/sumAll):0);
        f.boteFila[i]=bi; f.tasa[i]=bi+est[i].pct;
        var quiere=Math.max(0, f.tasa[i]*flc);
        var p=Math.min(quiere, est[i].saldo);
        sobra+=quiere-p; aplica(i,p);
      });
      /* Lo que le sobra a una posición ya liquidada se va a la otra de la MISMA
         persona antes de volver a la bolsa: su porción es suya entera. */
      if(sobra>0.5) hs.forEach(function(i){
        if(sobra<=0 || est[i].saldo<=1) return;
        var p=Math.min(sobra, est[i].saldo); sobra-=p; aplica(i,p);
      });
    });
    f.remod=(PNv/100)*flc;
    var noRef=0;
    QUEDAN.forEach(function(q,i){ if(q.ref) return;
      var d=qest[i].pct*flc; f.div[i]=d; qest[i].div+=d; noRef+=d; });
    f.bolsa=flc-usado-f.remod-noRef;
    QUEDAN.forEach(function(q,i){ if(!q.ref) return;
      var d=refP>0 ? f.bolsa*(qest[i].pct/refP) : 0; f.div[i]=d; qest[i].div+=d; });
    f.usado=usado; f.noRef=noRef;
    return f;
  });
  return {filas:filas, est:est, qest:qest};
}

function socioFn(clave, vehiculo, cfg){
  var idx=-1;
  for(var i=0;i<SALEN.length;i++){
    if(SALEN[i].k!==clave && SALEN[i].n!==clave) continue;
    if(vehiculo && SALEN[i].v!==vehiculo) continue;
    idx=i; break;
  }
  if(idx<0) return null;
  var R=corridaCon(SALEN,QUEDAN,cfg), e=R.est[idx], filas=[];
  R.filas.forEach(function(f){
    if(f.pago[idx]==null) return;
    filas.push({anio:f.anio, flc:f.flc, n:f.n,
                bote:(f.boteFila&&f.boteFila[idx]!=null)?f.boteFila[idx]:f.bote,
                botePersona:f.bote, tasa:f.tasa[idx],
                pago:f.pago[idx], saldo:f.saldo[idx]});
  });
  return {i:idx, socio:SALEN[idx], cobra:e.cobra, liq:e.liq, filas:filas};
}
function simularFn(h, cfg){
  if(!h || !h.cap) return null;
  var nuevo={k:'__sim', n:h.n, v:h.v||'hipótesis', cap:h.cap, acc:h.acc, tot:h.tot||h.cap};
  var S2=SALEN.concat([nuevo]);
  var Q2=QUEDAN.map(function(q){ return {n:q.n, acc:q.acc, frac:q.frac, ref:q.ref, cap:q.cap}; });
  if(h.quita) Q2=Q2.filter(function(q){ return q.n!==h.quita; });
  else if(h.dentroDe) Q2.forEach(function(q){
    if(q.n===h.dentroDe) q.frac=Math.max(0, q.frac - h.cap/(h.tot||h.cap)); });
  var idx=S2.length-1, R=corridaCon(S2,Q2,cfg), e=R.est[idx], filas=[];
  R.filas.forEach(function(f){
    if(f.pago[idx]==null) return;
    filas.push({anio:f.anio, flc:f.flc, n:f.n,
                bote:(f.boteFila&&f.boteFila[idx]!=null)?f.boteFila[idx]:f.bote,
                botePersona:f.bote, tasa:f.tasa[idx],
                pago:f.pago[idx], saldo:f.saldo[idx]});
  });
  return {i:idx, socio:nuevo, cobra:e.cobra, liq:e.liq, filas:filas, hipotetico:true, h:h};
}

/* ── Las tres puertas ───────────────────────────────────────────────────────
   REFUNDAR  · exhibe su compromiso, conserva todas sus acciones y sigue siendo
               refundador: cobra su parte de la bolsa que queda tras pagar la
               recompra. Invierte lo exhibido MÁS la suscripción.
   DILUIRSE  · se queda pero no suscribe: sus acciones son solo las vigentes y
               deja de ser refundador, así que cobra prorrata intacta —ni paga
               la recompra ni participa del sobrante. Invierte solo lo exhibido.
   SALIRSE   · recompra al 100% del capital exhibido, sin prima ni dividendo.
   Los múltiplos son NOMINALES: no descuentan la depreciación del dinero. */
function comparativaFn(h, cfg){
  if(!h || !(h.quita||h.dentroDe||h.enSalen)) return null;
  /* Tres situaciones distintas:
     · quita      — socio directo de HBR que hoy se queda (está en QUEDAN)
     · dentroDe   — socio de un vehículo; la suscripción la decide el vehículo
     · enSalen    — socio que YA pidió la salida (Joaquín, Aldo y los F&F):
                    su puerta real es salirse, y quedarse o refundar son el
                    escenario. El plan del resto no se toca. */
  var clave=h.quita||h.dentroDe, iq=-1;
  if(clave) QUEDAN.forEach(function(q,i){ if(q.n===clave) iq=i; });
  if(!h.enSalen && iq<0) return null;
  /* Socio DENTRO de un vehículo: no decide la suscripción —la decide el
     vehículo— así que sus puertas son dos: quedarse con lo que tiene o salirse.
     Su dividendo es la parte del vehículo que le toca por capital aportado. */
  var dentro=!!h.dentroDe, sale=!!h.enSalen, troz=dentro?(h.cap/(QUEDAN[iq].cap||h.cap)):1;
  var suelto=dentro||sale;   // no es refundador: cobra prorrata intacta

  var base=corridaCon(SALEN,QUEDAN,cfg);
  var Qd=QUEDAN.map(function(q){ return {n:q.n, acc:q.acc, frac:q.frac, ref:q.ref, cap:q.cap}; });
  if(!suelto){ Qd[iq].acc=h.acc; Qd[iq].ref=0; }
  var dil=suelto?base:corridaCon(SALEN,Qd,cfg);
  /* Quien ya pidió la salida tiene su corrida real en la lista; el resto se
     simula añadiéndolo a los que salen. */
  var sal=sale?socioFn(h.enSalen,null,cfg):simularFn(h,cfg), pag={};
  if(sal) sal.filas.forEach(function(r){ pag[r.anio]=r.pago; });

  var invRef=(h.cap||0)+(h.susc||0), invDil=h.cap||0;
  /* Cuántas acciones hay en la sociedad en cada momento: las de después de la
     remodelación, menos las que se van cancelando conforme cada socio que sale
     queda liquidado. Quien se queda no solo cobra dividendo: su trozo del
     pastel crece cada vez que se recompra a alguien. */
  var PN=(cfg&&cfg.PNv!=null)?cfg.PNv:25.15;
  var TOTPOST=TOTDIL/(1-PN/100);
  var accSale=SALEN.map(function(x){ return x.acc*(x.cap/x.tot); });
  /* 7-dic-2026 · Pacto 9.7: las acciones de los que salen NO se cancelan; se
     transmiten a los Socios Compradores a prorrata de su tenencia. El total de
     acciones no baja: crecen solo las de los compradores. */
  function fueraEn(anio){
    var fuera=0;
    base.est.forEach(function(e,i){ if(e.liq && e.liq<=anio) fuera+=accSale[i]; });
    return fuera;
  }
  var accComp=QUEDAN.reduce(function(t,q){ return t+(q.ref?q.acc*q.frac:0); },0);
  function totalEn(anio){ return TOTPOST; }
  /* El múltiplo de EBITDA con el que se valora una participación es un supuesto,
     así que viaja en cfg: el portal usa 5.5 y el deck de la asamblea 5.4. */
  var ME=(cfg&&cfg.multEb!=null)?cfg.multEb:MULT_EB;
  function valorAcc(acc, anio, comprador){
    var a=(comprador && accComp>0) ? acc*(1+fueraEn(anio)/accComp) : acc;
    return (a/totalEn(anio))*ME*(EB[anio]||0);
  }
  function acum(n, get){ var t=0; for(var i=0;i<n && i<ANIOS.length;i++) t+=get(i)||0; return t; }
  var accU=100000/PPS;   /* lo que compra una aportación de referencia */
  var HOR=(cfg&&cfg.anios)||[4,6,8];
  return HOR.map(function(n){
    var divU=0;
    var flc=acum(n,function(i){ return base.filas[i].flc; });
    var r=acum(n,function(i){ return base.filas[i].div[iq]; })*troz;
    var d=acum(n,function(i){ return dil.filas[i].div[iq]; })*troz;
    var x=acum(n,function(i){ return pag[ANIOS[i]]; });
    var hasta=ANIOS[Math.min(n,ANIOS.length)-1];
    /* Dentro de un vehículo, las acciones que le tocan a la persona son las del
       vehículo por la parte de capital que puso. Usar las del vehículo entero
       multiplicaría su participación por diez. */
    var accDil=dentro ? (h.acc||0)*(h.cap/(h.tot||h.cap)) : (h.acc||0);
    /* Refundar para un socio de vehículo: aportar por la ronda lo justo para
       volver a las acciones que tendría con su % de 2022. Suscribe al precio
       del acta y entra como accionista sin más: cobra prorrata, no es
       refundador —el pacto define quién lo es— y su parte vale su trozo del
       EBITDA. Si ya está por encima de su objetivo, no hay nada que aportar. */
    /* Todos tienen puerta de refundar. Si su % de 2022 ya lo tienen cubierto no
       hay nada que reponer, así que la fila se calcula con una aportación de
       referencia de $100,000 —capital nuevo— para que la opción exista igual. */
    var accRef=suelto ? Math.max(accDil, h.accObj||0) : (h.accTot||0);
    var refRef=false;
    if(suelto && accRef<=accDil+0.5){ accRef=accDil+accU; refRef=true; }
    var suscD =suelto ? Math.max(0, accRef-accDil)*PPS : (h.susc||0);
    var divRefD=0, divDilD=0;
    if(suelto) for(var j=0;j<n && j<ANIOS.length;j++){
      var pro=(1-PN/100)*base.filas[j].flc/BASE;
      divRefD += accRef*pro; divDilD += accDil*pro;
    }
    var esComp=!suelto && iq>=0 && !!QUEDAN[iq].ref;   /* solo los Socios Compradores reciben las acciones */
    var vRef=valorAcc(accRef, hasta, esComp), vDil=valorAcc(accDil, hasta);
    /* Lo que rinde cada peso nuevo que se aporte a la ronda, al precio del acta.
       Entra como acción sin más: cobra prorrata y vale su parte del EBITDA. */
    for(var j=0;j<n && j<ANIOS.length;j++){
      var f=base.filas[j];
      divU += (accU/BASE)*(1-PN/100)*f.flc;
    }
    function caja(cobra, inv, valor){
      return {cobra:cobra, inv:inv, anio:cobra/n, valor:valor,
              mult:inv?cobra/inv:0, total:cobra+valor, multTot:inv?(cobra+valor)/inv:0};
    }
    return {anios:n, hasta:hasta, flc:flc, flcAnio:flc/n, dentro:dentro, suelto:suelto,
      unidad:{monto:100000, acc:accU, div:divU, valor:valorAcc(accU,hasta),
              total:divU+valorAcc(accU,hasta), mult:(divU+valorAcc(accU,hasta))/100000},
      ebitda:EB[hasta]||0, multEb:ME, accTotal:totalEn(hasta),
      ref:suelto ? caja(divRefD, (h.cap||0)+suscD, vRef) : caja(r, invRef, vRef),
      susc:suelto?suscD:(h.susc||0), accRef:accRef, accDil:accDil, sale:sale, refRef:refRef,
      dil:suelto ? caja(divDilD, invDil, vDil) : caja(d, invDil, vDil),
      sal:caja(x, invDil, 0)};
  });
}

/* Lo que se ve desde fuera. Todo lo demás queda encerrado aquí dentro para no
   pisar los globales de los módulos que cargan este archivo. */
window.RECOMPRA={
  SALEN:SALEN, QUEDAN:QUEDAN, U:U, ANIOS:ANIOS, BASE:BASE, TOTDIL:TOTDIL,
  /* Cuántas PERSONAS distintas salen: Daniel Guiot está en los dos vehículos,
     así que hay 20 posiciones pero 19 personas, y el bote se divide entre
     personas. */
  PERSONAS:(function(){ var v={},n=0; SALEN.forEach(function(s){ if(!v[s.n]){v[s.n]=1;n++;} }); return n; })(),
  VALFUT:VALFUT, DESC:DESC, SERIE_D:SERIE_D, SERIE_D_VIVA:SERIE_D_VIVA, VEST:VEST,
  PON_TODO:PON_TODO, STR_TODO:STR_TODO, ACC:ACC,
  money:money, mC:mC, pc:pc, corrida:corrida, REFTOT:348600, REFPPS:PPS,
  EB:EB, MULT_EB:MULT_EB,
  /* ── Escenario: ¿y si saliera un socio que hoy se queda? ─────────────────
     Lo que recupera es lo EXHIBIDO, no lo comprometido: si no suscribe, esa
     parte ni se le devuelve ni le cuenta para el dividendo. Por eso cada
     hipótesis lleva sus acciones y su capital ya netos de la suscripción
     pendiente. Es una estimación para ese socio: el plan del resto no se toca. */
  HIPOTESIS:{
    'PITAO, S.A.P.I. de C.V.':        {n:'PITAO · Jordi Sastre',        cap:6034057, acc:15539, tot:6034057, quita:'PITAO · Jordi Sastre',         susc:517500,  accSusc:23907, accTot:39446},
    'AE Future, S.A. de C.V.':        {n:'AE Future · Estanislao Masiá',cap:3368193, acc:8680,  tot:3368193, quita:'AE Future · Estanislao Masiá', susc:187500,  accSusc:8662, accTot:17342},
    'Juan José Cué de la Fuente':     {n:'Juan José Cué de la Fuente',  cap:1150000, acc:53127, tot:1150000, quita:'Juan José Cué de la Fuente',    susc:412500,  accSusc:19057, accTot:72184},
    'Luis Javier Cué de la Fuente':   {n:'Luis Javier Cué de la Fuente',cap:500000,  acc:23099, tot:500000,  quita:'Luis Javier Cué de la Fuente',  susc:0,       accSusc:0, accTot:23099},
    /* Los dos que ya pidieron la salida. Su puerta real es salirse; refundar y
       quedarse son el escenario. accObj = las acciones con las que volverían a
       su % de 2022: Starseeker las trae del acta (7.05% = 24,576); Aldo sale de
       la nota de su propio compromiso, 11.63% del capital suscrito. */
    'Starseeker, S.L.U.':             {n:'Starseeker · Joaquín Canals', cap:3384307, acc:8907,  enSalen:'Starseeker, S.L.U.',
                                       accObj:24576, objTxt:'7.05% de la sociedad, como en 2022'},
    'Aldo Gelover Escamilla':         {n:'Aldo Gelover Escamilla',      cap:5579666, acc:14416, enSalen:'Aldo Gelover Escamilla',
                                       accObj:Math.round(0.1163*278880), objTxt:'11.63% del capital suscrito, como dice su compromiso'}
  },
  /* h = {n,cap,acc,tot} + quita (sale entero de QUEDAN) o dentroDe (baja la
     fracción que le queda al vehículo). Devuelve lo mismo que socio(). */
  simular:simularFn,
  /* Las tres puertas de un socio de HBR, medidas a 4, 6 y 8 años. */
  comparativa:comparativaFn,
  __simular:function(h, cfg){
    if(!h || !h.cap) return null;
    var nuevo={k:'__sim', n:h.n, v:h.v||'hipótesis', cap:h.cap, acc:h.acc, tot:h.tot||h.cap};
    var S2=SALEN.concat([nuevo]);
    var Q2=QUEDAN.map(function(q){ return {n:q.n, acc:q.acc, frac:q.frac, ref:q.ref, cap:q.cap}; });
    if(h.quita) Q2=Q2.filter(function(q){ return q.n!==h.quita; });
    else if(h.dentroDe) Q2.forEach(function(q){
      if(q.n===h.dentroDe) q.frac=Math.max(0, q.frac - h.cap/(h.tot||h.cap)); });
    var idx=S2.length-1, R=corridaCon(S2,Q2,cfg), e=R.est[idx], filas=[];
    R.filas.forEach(function(f){
      if(f.pago[idx]==null) return;
      filas.push({anio:f.anio, flc:f.flc, n:f.n, bote:f.bote, tasa:f.tasa[idx],
                  pago:f.pago[idx], saldo:f.saldo[idx]});
    });
    return {i:idx, socio:nuevo, cobra:e.cobra, liq:e.liq, filas:filas, hipotetico:true, h:h};
  },
  /* La corrida de un socio concreto, por nombre. Devuelve null si no sale. */
  socio:socioFn,
  __socio:function(clave, vehiculo, cfg){
    var idx=-1;
    for(var i=0;i<SALEN.length;i++){
      if(SALEN[i].k!==clave && SALEN[i].n!==clave) continue;
      if(vehiculo && SALEN[i].v!==vehiculo) continue;
      idx=i; break;
    }
    if(idx<0) return null;
    var R=corrida(cfg), e=R.est[idx], filas=[];
    R.filas.forEach(function(f){
      if(f.pago[idx]==null) return;
      filas.push({anio:f.anio, flc:f.flc, n:f.n, bote:f.bote, tasa:f.tasa[idx],
                  pago:f.pago[idx], saldo:f.saldo[idx]});
    });
    return {i:idx, socio:SALEN[idx], cobra:e.cobra, liq:e.liq, filas:filas};
  }
};
})();
