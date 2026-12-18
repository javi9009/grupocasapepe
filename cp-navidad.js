/* ============================================================
   LA POSADA NO SE PIDE, SE CANTA — la temporada de Navidad
   Javi, 18-dic-2026: «crea un diseño de temporada de Navidad para la
   app de los huéspedes como hicimos para el Día de Muertos… ten mucho
   cuidado en no mover nada de la app, sólo trabaja un detalle en el
   header y añade el carrusel».

   Se cuelga con una línea, igual que cp-muertos.js:
     <script src="/cp-navidad.js" defer></script>

   QUÉ HACE, Y NADA MÁS:
   1. Debajo de la cabecera cuelga una guirnalda (diseñada en Canva) y,
      bajo ella, el carrusel de la colección «navidad» de
      v_sinc_coleccion, filtrado por la ciudad de la casa.
   2. No toca la cabecera por dentro, ni su color, ni su texto, ni su
      alto. No mueve ningún bloque de la página: sólo inserta el suyo
      justo detrás de la cabecera.

   LA FECHA MANDA, EN HORA DE CDMX: del 12 de diciembre al 6 de enero
   (Reyes incluido). Fuera de esa ventana no pinta nada ni descarga
   nada. Para probarlo cualquier día: ?navidad=1. Para apagarlo: ?navidad=0.
   Si la colección viene vacía o la red falla, no se pinta nada.
   ============================================================ */
(function(){
  'use strict';
  var DESDE = '12-12', HASTA = '01-06';

  function hoyCDMX(){
    try{ return new Date().toLocaleDateString('en-CA',{timeZone:'America/Mexico_City'}); }
    catch(_){ return new Date().toISOString().slice(0,10); }
  }
  /* La ventana cruza el año, así que aquí SÍ es un O (al revés que Muertos). */
  function esTemporada(){ var md = hoyCDMX().slice(5); return md >= DESDE || md <= HASTA; }
  function forzado(){ try{ return new URLSearchParams(location.search).get('navidad'); }catch(_){ return null; } }

  var f = forzado();
  if(f === '0') return;
  if(f !== '1' && !esTemporada()) return;

  var SB  = 'https://rehophywchakfapivsbh.supabase.co';
  var KEY = 'sb_publishable_BUSblqsDsVEokJr6yK8GIg_N34bGVWO';
  var GUIRNALDA = '/img/navidad/guirnalda.webp';
  var COL = null;

  /* ---------- estilos: todos con prefijo nv-, nada global ---------- */
  var css =
  '.nv-vitrina{position:relative;background:#1D6B4A;color:#FDF6EA;margin:0 0 14px;padding:0 0 22px;'+
    'box-shadow:0 14px 34px -28px rgba(13,58,38,.95);overflow:hidden}'+
  '.nv-vitrina::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;'+
    'background-image:radial-gradient(rgba(255,255,255,.55) 1px,transparent 1.6px),radial-gradient(rgba(255,255,255,.35) 1px,transparent 1.4px);'+
    'background-size:46px 46px,29px 29px;background-position:0 0,13px 19px}'+
  '.nv-guirnalda{position:relative;z-index:1;display:block;height:clamp(58px,17vw,92px);margin:-4px 0 0;'+
    'background:url("'+GUIRNALDA+'") center top/auto 100% repeat-x;pointer-events:none}'+
  '.nv-cab{position:relative;z-index:1;text-align:center;padding:2px 16px 12px}'+
  '.nv-cab b{display:block;font-family:Oswald,Inter,sans-serif;font-weight:700;text-transform:uppercase;'+
    'letter-spacing:.04em;font-size:clamp(16px,4.6vw,21px);line-height:1.15}'+
  '.nv-cab small{display:block;margin-top:3px;font-family:"Lobster Two",cursive;font-size:15px;color:#F6D58A}'+
  '.nv-riel{position:relative;z-index:1;display:flex;gap:11px;overflow-x:auto;padding:2px 16px 5px;'+
    'scroll-snap-type:x mandatory;scroll-padding-left:16px;-webkit-overflow-scrolling:touch;scrollbar-width:none}'+
  '.nv-riel::-webkit-scrollbar{display:none}'+
  '.nv-tarj{flex:0 0 clamp(165px,54vw,210px);scroll-snap-align:start;background:#fff;border-radius:13px;'+
    'overflow:hidden;text-decoration:none;color:#1E1A16;display:flex;flex-direction:column;'+
    'box-shadow:0 1px 1px rgba(30,26,22,.06),0 10px 22px -16px rgba(0,0,0,.85)}'+
  '.nv-tfoto{display:block;aspect-ratio:4/3;background:#C2272D center/cover no-repeat}'+
  '.nv-tcuerpo{display:flex;flex-direction:column;gap:5px;flex:1;padding:10px 11px 12px}'+
  '.nv-tcuando{font-family:Oswald,Inter,sans-serif;font-weight:600;font-size:10.5px;letter-spacing:.09em;'+
    'text-transform:uppercase;color:#C2272D}'+
  '.nv-tarj h4{font-family:Oswald,Inter,sans-serif;font-weight:600;font-size:13.5px;text-transform:uppercase;'+
    'letter-spacing:.02em;margin:0;line-height:1.2}'+
  '.nv-tpie{margin-top:auto;padding-top:8px;font-family:Oswald,Inter,sans-serif;font-weight:600;font-size:12.5px}'+
  '.nv-fin{flex:0 0 clamp(128px,38vw,160px);align-items:center;justify-content:center;text-align:center;'+
    'padding:18px 14px;background:#C2272D;color:#FDF6EA;font-family:Oswald,Inter,sans-serif;font-weight:600;'+
    'font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;line-height:1.3}'+
  '@media(min-width:620px){.nv-tarj{flex:0 0 224px}.nv-fin{flex:0 0 160px}}'+
  '@media (prefers-reduced-motion:no-preference){.nv-tarj{transition:transform .16s ease}.nv-tarj:hover{transform:translateY(-2px)}}';
  /* LA CABECERA Y EL FONDO, DEL MISMO VERDE. Javi, 18-dic-2026: «pon el de
     welcome to casa pepe de header negro del mismo color verde y fondo que el
     especial de navidad para que tenga continuidad, y si puedes pon toda la app
     de ese fondo». Sólo cambia el color: ni alto, ni texto, ni posición. Las
     tarjetas blancas se quedan blancas; lo que estaba escrito en tinta directo
     sobre el fondo pasa a crema para que se siga leyendo. */
  document.documentElement.setAttribute('data-navidad', '1');
  css += 'html[data-navidad] header.top,html[data-navidad] .apsh-top{background:#1D6B4A}'+
         'html[data-navidad] body{background:#1D6B4A}'+
         'html[data-navidad] .seclab,html[data-navidad] .sv-lab{color:#FDF6EA}'+
         'html[data-navidad] .secdice,html[data-navidad] .sv-dice{color:rgba(253,246,234,.8)}'+
         'html[data-navidad] .t10{color:#FDF6EA}';
  var st = document.createElement('style'); st.id = 'nvEstilo'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* ---------- utilidades (las mismas reglas que Muertos) ---------- */
  function ingles(){ return (document.documentElement.getAttribute('lang') || '').slice(0,2).toLowerCase() === 'en'; }
  function esc(t){ return (t==null?'':String(t)).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var MESES = { es:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
                en:['January','February','March','April','May','June','July','August','September','October','November','December'] };
  function dia(f){ if(!f) return ''; var p = String(f).split('-');
    return ingles() ? MESES.en[+p[1]-1]+' '+(+p[2]) : (+p[2])+' de '+MESES.es[+p[1]-1]; }
  function ciudadDeAqui(){
    var v = '';
    try{ var p = new URLSearchParams(location.search);
      v = p.get('ciudad') || p.get('sede') || localStorage.getItem('apepe_sede_elegida') || localStorage.getItem('apepe_sede') || '';
    }catch(_){}
    return /pue|chol|atlix|tlax/.test(String(v).toLowerCase()) ? 'Puebla' : 'CDMX';
  }
  function corto(n){ return String(n||'').replace(/^\s*free\s+walking\s+tour\s*[·:\-–—]?\s*/i,'FWT ').replace(/\s{2,}/g,' ').trim(); }
  function precioTxt(v){
    if(v==null || v==='') return null;
    return Number(v)===0 ? (ingles()?'Free entry':'Entrada libre') : '$'+Math.round(Number(v)).toLocaleString('es-MX');
  }
  /* Lo que ya pasó no se ofrece: primero lo que viene, de lo más próximo a lo
     más lejano. Lo que no tiene fecha abierta tampoco: no se puede comprar. */
  function ordenada(){
    var L = (COL||[]).filter(function(x){ return !!x.proxima; });
    L.sort(function(a,b){ return a.proxima < b.proxima ? -1 : a.proxima > b.proxima ? 1 : (a.orden||0)-(b.orden||0); });
    return L;
  }
  function ligaApp(){ return '/apepe/experiencias.html' + (location.search || ''); }

  function tarjeta(x){
    var pr = precioTxt(x.precio);
    return '<a class="nv-tarj" href="'+esc(x.liga || ligaApp())+'">'+
      '<span class="nv-tfoto"'+(x.foto?' style="background-image:url(&quot;'+esc(x.foto)+'&quot;)"':'')+'></span>'+
      '<span class="nv-tcuerpo">'+
        '<span class="nv-tcuando">'+esc(dia(x.proxima))+'</span>'+
        '<h4>'+esc(corto(x.nombre))+'</h4>'+
        '<span class="nv-tpie">'+(pr?esc(pr):(ingles()?'See details':'Ver la ficha'))+'</span>'+
      '</span></a>';
  }

  function cabecera(){ return document.querySelector('header.top') || document.querySelector('header') || document.querySelector('.top'); }

  function pinta(){
    var s = document.getElementById('nvVitrina'); if(!s) return;
    var L = ordenada();
    if(!L.length){ s.parentNode && s.parentNode.removeChild(s); return; }
    var en = ingles(), lema = (COL[0] && COL[0].lema) || 'LA POSADA NO SE PIDE, SE CANTA';
    s.innerHTML =
      '<span class="nv-guirnalda" aria-hidden="true"></span>'+
      '<div class="nv-cab"><b>'+esc(lema)+'</b>'+
        '<small>'+(en?'What the city lights up in December':'Lo que la ciudad enciende en diciembre')+'</small></div>'+
      '<div class="nv-riel">'+ L.slice(0,10).map(tarjeta).join('') +
        '<a class="nv-tarj nv-fin" href="'+esc(ligaApp())+'"><span>'+(en?'See all experiences':'Ver todas las experiencias')+'</span></a>'+
      '</div>';
  }

  function arranca(){
    if(document.getElementById('nvVitrina')) return;
    var cab = cabecera(); if(!cab || !cab.parentNode) return;
    var s = document.createElement('section');
    s.id = 'nvVitrina'; s.className = 'nv-vitrina';
    s.setAttribute('aria-label', 'Navidad');
    cab.parentNode.insertBefore(s, cab.nextSibling);
    fetch(SB+'/rest/v1/v_sinc_coleccion?select=*&coleccion=eq.navidad&order=orden.asc',
          {headers:{apikey:KEY, Authorization:'Bearer '+KEY}})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(L){
        var ciu = ciudadDeAqui();
        COL = (L||[]).filter(function(x){ return x.ciudad === ciu; });
        try{
          if(ingles() && COL.length && window.sincI18n && sincI18n.aplica && sincI18n.idioma && sincI18n.idioma() !== 'es')
            return sincI18n.aplica('op_experiencias', COL, {clave:'id'});
        }catch(_){}
      })
      .catch(function(){ COL = []; })
      .then(pinta);
    if(window.MutationObserver){
      new MutationObserver(function(){ if(COL) pinta(); })
        .observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca);
  else arranca();
})();
