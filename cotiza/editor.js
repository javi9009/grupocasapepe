/* EL EDITOR DEL COTIZADOR DE MARCA BLANCA, dentro del portal del operador.
   Javi, 29-nov-2026: «genérales un editor de su cotizador como el nuestro en
   su página de Capital Bus». Lo monta operador.html en la pestaña «Mi
   cotizador» y usa su misma sesión (hdr()). Las políticas de la base dejan
   tocar sólo lo suyo; el equipo de casa puede entrar a ayudar.

   Cinco apartados:
     Compartir      la liga que mandan a sus clientes
     Cotizaciones   lo que les han pedido, con sus líneas
     Catálogo       temáticas, atracciones y extras (con o sin lugar)
     Vehículos      sus unidades y el tarifario por horas
     Rutas · Marca  circuitos de la guía durante el traslado, logo, color, WhatsApp */
(function(){
  'use strict';
  var O=null, CZ=null, D={prod:[],veh:[],tar:[],rutas:[],cot:[]}, TAB='compartir';
  function $(i){ return document.getElementById(i); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function $$(n){ return n==null||n===''?'—':'$'+Number(n).toLocaleString('es-MX',{maximumFractionDigits:2}); }
  function aviso(t,err){ try{ if(O.toast) return O.toast(t,err); }catch(_){ } alert(t); }
  async function get(p){ var r=await fetch(O.SB+'/rest/v1/'+p,{headers:O.hdr()}); return r.ok?r.json():[]; }
  async function pide(metodo,p,cuerpo,extra){
    var h=Object.assign({},O.hdr(),{Prefer:'return=representation'},extra||{});
    var r=await fetch(O.SB+'/rest/v1/'+p,{method:metodo,headers:h,body:cuerpo?JSON.stringify(cuerpo):undefined});
    if(!r.ok){ var t=''; try{ t=(await r.json()).message||''; }catch(_){ } throw new Error(t||('error '+r.status)); }
    try{ return await r.json(); }catch(_){ return null; }
  }
  var BASE='https://grupocasapepe.netlify.app';
  function liga(){ return BASE+'/cotiza/?c='+encodeURIComponent(CZ.slug); }
  /* La de Bitly, si ya se creó (Javi, 29-nov-2026): no deja ver nuestro dominio. */
  function corta(){ return CZ.liga_corta || (BASE+'/'+(CZ.slug==='capitalbus'?'capitalbus':'cotiza/?c='+CZ.slug)); }

  async function carga(){
    var cz=await get('corp_cotizadores?operador_id=eq.'+O.operadorId+'&select=*');
    CZ=cz&&cz[0];
    if(!CZ) return;
    var r=await Promise.all([
      get('corp_cot_productos?cotizador_slug=eq.'+encodeURIComponent(CZ.slug)+'&select=*&order=tipo,orden'),
      get('corp_transportes?operador_id=eq.'+O.operadorId+'&select=*&order=orden'),
      get('corp_rutas?operador_id=eq.'+O.operadorId+'&select=*&order=orden'),
      get('corp_cotizaciones?cotizador_slug=eq.'+encodeURIComponent(CZ.slug)+'&select=*&order=created_at.desc&limit=200')
    ]);
    D.prod=r[0]||[]; D.veh=r[1]||[]; D.rutas=r[2]||[]; D.cot=r[3]||[];
    var ids=D.veh.map(function(v){ return v.id; });
    D.tar=ids.length?await get('corp_transporte_tarifas?transporte_id=in.('+ids.join(',')+')&select=*&order=horas'):[];
  }

  function pinta(){
    var host=$(O.host); if(!host) return;
    if(!CZ){ host.innerHTML='<div class="card"><b>Todavía no tienes cotizador.</b><div class="mini">Escríbenos y te lo activamos: '+
      'un portal con tu marca para que tus clientes coticen solos.</div></div>'; return; }
    var T=[['compartir','Compartir'],['cot','Cotizaciones ('+D.cot.length+')'],['prod','Catálogo'],['veh','Vehículos y tarifas'],['rutas','Rutas'],['marca','Tu marca']];
    var h='<div class="chips" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">'+T.map(function(t){
      return '<button type="button" class="btn '+(TAB===t[0]?'':'fantasma ')+'sm" data-ctab="'+t[0]+'">'+esc(t[1])+'</button>'; }).join('')+'</div>';
    h+=({compartir:vCompartir,cot:vCot,prod:vProd,veh:vVeh,rutas:vRutas,marca:vMarca})[TAB]();
    host.innerHTML=h; ata();
  }

  function vCompartir(){
    return '<div class="card"><h3 style="margin:0 0 6px">Tu liga para clientes</h3>'+
      '<div class="mini">Mándala por WhatsApp o ponla en tu web: el cliente arma su evento, ve el precio con tu tarifario y te llega la cotización con tu folio ('+esc(CZ.folio_prefijo)+'-…).</div>'+
      '<div class="fgrid" style="margin-top:12px"><div class="fld"><label>Liga corta</label><input readonly value="'+esc(corta())+'" id="ceCorta"></div>'+
      '<div class="fld"><label>Liga completa</label><input readonly value="'+esc(liga())+'"></div></div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sm" data-copia="1">Copiar liga</button>'+
      '<a class="btn fantasma sm" target="_blank" rel="noopener" href="'+esc(liga())+'">Abrir mi cotizador</a></div></div>';
  }
  function vCot(){
    if(!D.cot.length) return '<div class="card mini">Todavía no te ha llegado ninguna cotización. Comparte tu liga.</div>';
    return D.cot.map(function(c){
      return '<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">'+
        '<div><b>'+esc(c.folio)+'</b> · '+esc(c.empresa)+'<div class="mini">'+esc(c.contacto||'')+' · '+esc(c.email)+' · '+esc((c.lada||'')+' '+(c.telefono||''))+'</div>'+
        '<div class="mini">'+esc(c.fecha1||'sin fecha')+(c.recogida_hora?' · '+String(c.recogida_hora).slice(0,5):'')+(c.regreso_hora?' a '+String(c.regreso_hora).slice(0,5):'')+
        ' · '+c.personas+' personas'+(c.tipo_evento?' · '+esc(c.tipo_evento):'')+(c.recorrido_ruta?' · ruta '+esc(c.recorrido_ruta):'')+'</div>'+
        (c.comentarios?'<div class="mini">«'+esc(c.comentarios)+'»</div>':'')+'</div>'+
        '<div style="text-align:right"><b>'+$$(c.total)+'</b><div class="mini">con IVA</div>'+
        '<button class="btn fantasma sm" data-lin="'+c.id+'" style="margin-top:6px">Ver líneas</button></div></div>'+
        '<div id="lin-'+c.id+'"></div></div>';
    }).join('');
  }
  var TIPOS=[['tematica','A bordo (temática / tour)'],['atraccion','Visita o show'],['vip','Extra VIP']];
  function vProd(){
    var h='<div class="mini" style="margin-bottom:10px">Sin precio, el cliente lo ve «por cotizar» y no suma. Marca «sin lugar» cuando el tour es la ruta: no hay a dónde llegar.</div>'+
      '<button class="btn sm" data-pnuevo="1" style="margin-bottom:12px">＋ Nuevo producto</button>';
    TIPOS.forEach(function(t){
      var de=D.prod.filter(function(p){ return p.tipo===t[0] || (t[0]==='tematica'&&p.tipo==='tour') || (t[0]==='vip'&&p.tipo==='extra'); });
      h+='<h3 style="margin:14px 0 8px">'+esc(t[1])+'</h3>'+(de.length?de.map(fichaProd).join(''):'<div class="mini">Nada todavía.</div>');
    });
    return h;
  }
  function fichaProd(p){
    var i=p.id;
    function c(k,et,tipo,extra){ return '<div class="fld"><label>'+et+'</label><input data-pf="'+i+'" data-k="'+k+'" type="'+(tipo||'text')+'" value="'+esc(p[k]==null?'':p[k])+'"'+(extra||'')+'></div>'; }
    return '<div class="card"'+(p.activo?'':' style="opacity:.6"')+'>'+
      '<div style="display:flex;gap:12px;align-items:flex-start">'+
      (p.foto_url?'<img src="'+esc(p.foto_url)+'" style="width:88px;height:66px;object-fit:cover;border-radius:8px;flex:none" alt="">':'')+
      '<div style="flex:1"><div class="fgrid">'+c('nombre','Nombre')+c('frase','Frase corta')+
      '<div class="fld"><label>Tipo</label><select data-pf="'+i+'" data-k="tipo">'+TIPOS.map(function(t){
        return '<option value="'+t[0]+'"'+((p.tipo===t[0]||(t[0]==='tematica'&&p.tipo==='tour')||(t[0]==='vip'&&p.tipo==='extra'))?' selected':'')+'>'+t[1]+'</option>'; }).join('')+'</select></div>'+
      c('precio','Precio sin IVA','number',' min="0" step="0.01" placeholder="Por cotizar"')+
      '<div class="fld"><label>Se cobra</label><select data-pf="'+i+'" data-k="precio_modo">'+
        [['persona','por persona'],['grupo','por grupo'],['hora','por horas']].map(function(m){
          return '<option value="'+m[0]+'"'+(p.precio_modo===m[0]?' selected':'')+'>'+m[1]+'</option>'; }).join('')+'</select></div>'+
      c('horas_incluidas','Horas incluidas','number',' min="0" step="0.5"')+c('precio_hora_extra','Hora extra','number',' min="0" step="0.01"')+
      c('capacidad','Capacidad','number',' min="0"')+c('lugar','Dónde se da')+c('foto_url','Foto (URL)')+c('orden','Orden','number')+
      '</div><div class="fld" style="margin-top:10px"><label>Descripción</label><textarea data-pf="'+i+'" data-k="descripcion" rows="2">'+esc(p.descripcion||'')+'</textarea></div>'+
      '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:10px">'+
        '<label class="mini"><input type="checkbox" data-pf="'+i+'" data-k="sin_lugar"'+(p.sin_lugar?' checked':'')+'> Sin lugar fijo: el tour es la ruta</label>'+
        '<label class="mini"><input type="checkbox" data-pf="'+i+'" data-k="activo"'+(p.activo?' checked':'')+'> Se ofrece</label>'+
        '<label class="mini"><input type="checkbox" data-pf="'+i+'" data-k="pide_idioma"'+(p.pide_idioma?' checked':'')+'> Pide idioma</label>'+
        '<label class="mini"><input type="checkbox" data-pf="'+i+'" data-k="pide_archivo"'+(p.pide_archivo?' checked':'')+'> Pide archivo (diseño)</label>'+
        '<button class="btn sm" data-pguarda="'+i+'">Guardar</button></div></div></div></div>';
  }
  function vVeh(){
    var h='<div class="mini" style="margin-bottom:10px">El precio sale de esta tabla: por horas, de lunes a jueves y de viernes a domingo y festivos. Pasada la última fila se suma la hora extra. «Por cotizar» quita el precio y lo confirmas tú.</div>';
    D.veh.forEach(function(v){
      var tt=D.tar.filter(function(t){ return t.transporte_id===v.id; }), hs={};
      tt.forEach(function(t){ hs[t.horas]=hs[t.horas]||{}; hs[t.horas][t.dia_tipo]=t.precio; });
      var horas=Object.keys(hs).map(Number).sort(function(a,b){return a-b;}); if(!horas.length) horas=[2,3,4,5,6,7,8,9,10,11,12];
      function c(k,et,tipo){ return '<div class="fld"><label>'+et+'</label><input data-vf="'+v.id+'" data-k="'+k+'" type="'+(tipo||'text')+'" value="'+esc(v[k]==null?'':v[k])+'"></div>'; }
      h+='<div class="card"><div class="fgrid">'+c('nombre','Nombre')+c('frase','Frase')+c('capacidad','Lugares','number')+c('capacidad_texto','Cómo se dice (p. ej. 78 y 73 asientos)')+
        c('unidades','Unidades','number')+c('precio_hora_extra','Hora extra lun-jue','number')+c('precio_hora_extra_finde','Hora extra vie-dom','number')+'</div>'+
        '<div class="fld" style="margin-top:10px"><label>Notas para el cliente</label><input data-vf="'+v.id+'" data-k="notas" value="'+esc(v.notas||'')+'"></div>'+
        '<label class="mini" style="display:block;margin-top:8px"><input type="checkbox" data-vf="'+v.id+'" data-k="por_cotizar"'+(v.por_cotizar?' checked':'')+'> Por cotizar (sin precio en pantalla)</label>'+
        '<label class="mini" style="display:block"><input type="checkbox" data-vf="'+v.id+'" data-k="activo"'+(v.activo?' checked':'')+'> Se ofrece</label>'+
        '<table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13.5px"><tr><th style="text-align:left">Horas</th><th>Lun a jue</th><th>Vie a dom y festivos</th></tr>'+
        horas.map(function(k,ix){ return '<tr><td>'+(ix===0?'Hasta '+k+' h':k+' h')+'</td>'+
          '<td><input type="number" min="0" step="1" data-tar="'+v.id+'|semana|'+k+'" value="'+(hs[k]&&hs[k].semana!=null?hs[k].semana:'')+'" style="width:100%;padding:6px;border:1.5px solid var(--linea);border-radius:7px"></td>'+
          '<td><input type="number" min="0" step="1" data-tar="'+v.id+'|finde|'+k+'" value="'+(hs[k]&&hs[k].finde!=null?hs[k].finde:'')+'" style="width:100%;padding:6px;border:1.5px solid var(--linea);border-radius:7px"></td></tr>'; }).join('')+
        '</table><div style="margin-top:10px"><button class="btn sm" data-vguarda="'+v.id+'">Guardar vehículo y tarifas</button></div></div>';
    });
    return h;
  }
  function vRutas(){
    return '<div class="mini" style="margin-bottom:10px">Los circuitos que el cliente elige para la guía durante el traslado. Una parada por línea.</div>'+
      (CZ.mapa_url?'<img src="'+esc(CZ.mapa_url)+'" style="width:100%;max-width:640px;border-radius:10px;margin-bottom:12px" alt="Mapa">':'')+
      D.rutas.map(function(r){
        return '<div class="card"><div class="fgrid"><div class="fld"><label>Nombre</label><input data-rf="'+r.id+'" data-k="nombre" value="'+esc(r.nombre)+'"></div>'+
          '<div class="fld"><label>Color</label><input type="color" data-rf="'+r.id+'" data-k="color" value="'+esc(r.color||'#999999')+'"></div></div>'+
          '<div class="fld" style="margin-top:10px"><label>Paradas</label><textarea rows="4" data-rf="'+r.id+'" data-k="paradas">'+esc((r.paradas||[]).join('\n'))+'</textarea></div>'+
          '<label class="mini"><input type="checkbox" data-rf="'+r.id+'" data-k="activo"'+(r.activo?' checked':'')+'> Se ofrece</label> '+
          '<button class="btn sm" data-rguarda="'+r.id+'">Guardar</button></div>'; }).join('')+
      '<button class="btn fantasma sm" data-rnueva="1">＋ Nueva ruta</button>';
  }
  function vMarca(){
    function c(k,et,tipo){ return '<div class="fld"><label>'+et+'</label><input data-mk="'+k+'" type="'+(tipo||'text')+'" value="'+esc(CZ[k]==null?'':CZ[k])+'"></div>'; }
    return '<div class="card"><div class="fgrid">'+c('nombre','Nombre')+c('tagline','Título')+c('color','Color','color')+c('whatsapp','WhatsApp')+
      c('email_avisos','Correo donde te llegan las cotizaciones','email')+c('logo_url','Logo claro (URL)')+c('logo_oscuro_url','Logo oscuro (URL)')+
      c('portada_url','Foto de portada (URL)')+c('mapa_url','Mapa de rutas (URL)')+'</div>'+
      '<div class="fld" style="margin-top:10px"><label>Texto de bienvenida</label><textarea data-mk="intro" rows="3">'+esc(CZ.intro||'')+'</textarea></div>'+
      '<div class="fld" style="margin-top:10px"><label>Tipos de evento (uno por línea)</label><textarea data-mk="tipos_evento" rows="4">'+esc((CZ.tipos_evento||[]).join('\n'))+'</textarea></div>'+
      '<label class="mini" style="display:block;margin-top:8px"><input type="checkbox" data-mk="complementos"'+(CZ.complementos?' checked':'')+'> Sumar nuestras experiencias en la ciudad a «Visitas y shows»</label>'+
      '<div style="margin-top:12px"><button class="btn sm" data-mguarda="1">Guardar</button></div></div>';
  }

  function lee(sel, id, attr){
    var o={};
    Array.prototype.forEach.call(document.querySelectorAll('['+attr+'="'+id+'"]'),function(el){
      var k=el.getAttribute('data-k'); if(!k) return;
      if(el.type==='checkbox') o[k]=el.checked;
      else if(el.type==='number') o[k]=el.value===''?null:Number(el.value);
      else o[k]=el.value.trim()===''?null:el.value.trim();
    });
    return o;
  }
  function ata(){
    function on(sel,fn){ Array.prototype.forEach.call(document.querySelectorAll('#'+O.host+' '+sel),function(b){ b.onclick=function(){ fn(b); }; }); }
    on('[data-ctab]',function(b){ TAB=b.getAttribute('data-ctab'); pinta(); });
    on('[data-copia]',function(){ var v=$('ceCorta').value; try{ navigator.clipboard.writeText(v); aviso('Liga copiada'); }catch(_){ $('ceCorta').select(); } });
    on('[data-lin]',async function(b){ var id=b.getAttribute('data-lin'), box=$('lin-'+id);
      if(box.innerHTML){ box.innerHTML=''; return; }
      var L=await get('corp_cotizacion_lineas?cotizacion_id=eq.'+id+'&select=nombre,cantidad,modo,importe,adjunto_url&order=orden');
      box.innerHTML='<table style="width:100%;font-size:13.5px;margin-top:10px">'+L.map(function(l){
        return '<tr><td>'+esc(l.nombre)+(l.adjunto_url?' · <a href="'+esc(l.adjunto_url)+'" target="_blank" rel="noopener">ver archivo</a>':'')+'</td><td style="text-align:right">'+(l.importe==null?'Por cotizar':$$(l.importe))+'</td></tr>'; }).join('')+'</table>'; });
    on('[data-pnuevo]',async function(){
      try{ var r=await pide('POST','corp_cot_productos',{cotizador_slug:CZ.slug,tipo:'tematica',nombre:'Nuevo producto',activo:false,orden:999});
        D.prod.push(r[0]); aviso('Creado: complétalo y márcalo «se ofrece»'); pinta(); }catch(e){ aviso('No se pudo crear: '+e.message,true); } });
    on('[data-pguarda]',async function(b){ var id=b.getAttribute('data-pguarda'), o=lee('',id,'data-pf'); o.updated_at=new Date().toISOString();
      try{ var r=await pide('PATCH','corp_cot_productos?id=eq.'+id,o); D.prod=D.prod.map(function(p){ return p.id===id?r[0]:p; }); aviso('Guardado'); pinta(); }
      catch(e){ aviso('No se pudo guardar: '+e.message,true); } });
    on('[data-vguarda]',async function(b){ var id=b.getAttribute('data-vguarda'), o=lee('',id,'data-vf');
      var filas=[];
      Array.prototype.forEach.call(document.querySelectorAll('[data-tar^="'+id+'|"]'),function(el){
        if(el.value==='') return; var p=el.getAttribute('data-tar').split('|');
        filas.push({transporte_id:id, dia_tipo:p[1], horas:Number(p[2]), precio:Number(el.value)}); });
      try{
        var r=await pide('PATCH','corp_transportes?id=eq.'+id,o);
        if(filas.length) await pide('POST','corp_transporte_tarifas?on_conflict=transporte_id,dia_tipo,horas',filas,{Prefer:'resolution=merge-duplicates,return=representation'});
        D.veh=D.veh.map(function(v){ return v.id===id?r[0]:v; });
        await carga(); aviso('Vehículo y tarifas guardados'); pinta();
      }catch(e){ aviso('No se pudo guardar: '+e.message,true); } });
    on('[data-rguarda]',async function(b){ var id=b.getAttribute('data-rguarda'), o=lee('',id,'data-rf');
      o.paradas=String(o.paradas||'').split(/\n+/).map(function(x){return x.trim();}).filter(Boolean);
      try{ await pide('PATCH','corp_rutas?id=eq.'+id,o); await carga(); aviso('Ruta guardada'); pinta(); }catch(e){ aviso('No se pudo guardar: '+e.message,true); } });
    on('[data-rnueva]',async function(){ try{ await pide('POST','corp_rutas',{operador_id:O.operadorId,nombre:'Nueva ruta',paradas:[],activo:false,orden:999}); await carga(); pinta(); }
      catch(e){ aviso('No se pudo crear: '+e.message,true); } });
    on('[data-mguarda]',async function(){
      var o={}; Array.prototype.forEach.call(document.querySelectorAll('[data-mk]'),function(el){
        var k=el.getAttribute('data-mk'); o[k]= el.type==='checkbox' ? el.checked : (el.value.trim()===''?null:el.value.trim()); });
      o.tipos_evento=String(o.tipos_evento||'').split(/\n+/).map(function(x){return x.trim();}).filter(Boolean);
      o.updated_at=new Date().toISOString();
      try{ var r=await pide('PATCH','corp_cotizadores?slug=eq.'+encodeURIComponent(CZ.slug),o); CZ=r[0]||CZ; aviso('Guardado'); pinta(); }
      catch(e){ aviso('No se pudo guardar: '+e.message,true); } });
  }

  async function monta(host, opts){
    O=Object.assign({host:host},opts||{});
    var el=$(host); if(el) el.innerHTML='<div class="mini">Cargando tu cotizador…</div>';
    try{ await carga(); }catch(e){ if(el) el.innerHTML='<div class="card">No se pudo cargar: '+esc(e.message)+'</div>'; return; }
    pinta();
  }
  async function existe(opts){
    try{ var r=await fetch(opts.SB+'/rest/v1/corp_cotizadores?operador_id=eq.'+opts.operadorId+'&select=slug',{headers:opts.hdr()});
      var j=r.ok?await r.json():[]; return !!(j&&j.length); }catch(_){ return false; }
  }
  window.CotEditor={monta:monta, existe:existe};
})();
