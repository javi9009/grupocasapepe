/* EL PRECIO DE UN VEHÍCULO, EN PANTALLA. Javi, 29-nov-2026: «toma ese
   tarifario como bbdd y ofrece el precio según las horas base y la hora
   extra». Es la misma cuenta que hace corp_transporte_precio en el servidor
   -que es la que vale al enviar-; aquí sólo se enseña mientras se arma.

   - Con tabla (Capital Bus): la fila de horas que cubre lo pedido. La primera
     es «traslado o recorrido menor a 2 h». Pasada la última, la última más
     sus horas extra. Viernes, sábado, domingo y festivos usan la tabla de
     fin de semana y su hora extra.
   - Sin tabla: base + hora extra, como siempre.
   - Por cotizar: sin precio, no suma.

   Lo usan sinc/empresas.html y el cotizador de marca blanca (/cotiza/). */
(function(){
  'use strict';
  var FEST={};
  function diaTipo(fecha){
    if(!fecha) return 'semana';
    var p=String(fecha).slice(0,10).split('-');
    var d=new Date(+p[0],+p[1]-1,+p[2]).getDay();   // 0 domingo … 6 sábado
    if(d===5||d===6||d===0) return 'finde';
    return FEST[String(fecha).slice(0,10)] ? 'finde' : 'semana';
  }
  /* tabla: filas {transporte_id, dia_tipo, horas, precio} */
  function precio(v, horas, fecha, tabla){
    var dt=diaTipo(fecha);
    if(v.por_cotizar) return {precio:null, horas:null, dia:dt, porCotizar:true};
    var h=Math.max(1, Math.ceil(Number(horas||v.horas_incluidas||1)));
    var filas=(tabla||[]).filter(function(t){ return t.transporte_id===v.id && t.dia_tipo===dt; })
      .sort(function(a,b){ return a.horas-b.horas; });
    if(filas.length){
      var ult=filas[filas.length-1];
      if(h>ult.horas){
        var ex = dt==='finde' ? Number(v.precio_hora_extra_finde||v.precio_hora_extra||0) : Number(v.precio_hora_extra||0);
        return {precio:Number(ult.precio)+(h-ult.horas)*ex, horas:h, dia:dt, tabla:true};
      }
      var f=filas.filter(function(t){ return t.horas>=h; })[0];
      return {precio:Number(f.precio), horas:Math.max(f.horas,h), dia:dt, tabla:true};
    }
    var inc=Number(v.horas_incluidas||1); h=Math.max(h,inc);
    return {precio:Number(v.precio_base)+Math.max(0,h-inc)*Number(v.precio_hora_extra||0), horas:h, dia:dt};
  }
  async function carga(SB, KEY){
    var hd={apikey:KEY, Authorization:'Bearer '+KEY, 'Content-Type':'application/json'};
    var res=await Promise.all([
      fetch(SB+'/rest/v1/corp_transporte_tarifas?select=transporte_id,dia_tipo,horas,precio&order=horas',{headers:hd})
        .then(function(r){ return r.ok?r.json():[]; }).catch(function(){ return []; }),
      fetch(SB+'/rest/v1/rpc/corp_festivos',{method:'POST',headers:hd,body:'{}'})
        .then(function(r){ return r.ok?r.json():[]; }).catch(function(){ return []; })
    ]);
    FEST={}; (res[1]||[]).forEach(function(f){ FEST[String(f).slice(0,10)]=1; });
    return res[0]||[];
  }
  window.CPTarifa={precio:precio, diaTipo:diaTipo, carga:carga};
})();
