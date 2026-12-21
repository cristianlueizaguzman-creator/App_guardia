// app.js - parte 1: configuración y utilidades
const CONFIG = { RADIO_M: 3, INTENTOS: 3, VENTANA_MIN: 30, AVISO_MIN: 5, INICIO_H: 8, TURNO_H: 12, RONDAS: 6, PRIMERA_H: 1, CADA_H: 2, URL_NUBE: '' };
const RUTA_EJEMPLO = { id: 'PER', nombre: 'Perímetro', puntos: [
  { nombre: 'Portón principal', lat: null, lon: null },
  { nombre: 'Bodega', lat: null, lon: null },
  { nombre: 'Estacionamiento', lat: null, lon: null },
  { nombre: 'Muro norte', lat: null, lon: null },
  { nombre: 'Sala de máquinas', lat: null, lon: null },
  { nombre: 'Portón trasero', lat: null, lon: null }
] };
const $ = id => document.getElementById(id);
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const RUTA = leer('ruta', RUTA_EJEMPLO);
Object.assign(CONFIG, RUTA.config || {});
const normal = t => String(t).trim().toLowerCase().normalize('NFD').replace(new RegExp('[' + String.fromCharCode(768) + '-' + String.fromCharCode(879) + ']', 'g'), '');
const hhmm = ms => new Date(ms).toTimeString().slice(0, 5);
function aviso(t) { $('aviso').textContent = t || ''; }

const abrirBD = () => new Promise((ok, mal) => {
  const  r = indexedDB . abierto ( 'rondas' , 1 ) ;
  r . onupgradeneeded = ( ) => r . result . createObjectStore ( 'cola' , {  keyPath : 'id'  } ) ;
  r.onsuccess = ( ) = > ok ( r.result ) ;​​​
  r.onerror = ( ) = > mal ( r.error ) ;​​​
} ) ;
 función  asíncrona bd ( modo , fn )  {
  const  db = await  abrirBD ( ) ;
  devolver  nueva  Promesa ( ( ok , mal ) => {
    const  t = db . transaction ( 'cola' , modo ) ;
    const  q = fn ( t . objectStore ( 'cola' ) ) ;
    t.oncomplete = ( ) = > ok ( q && q.result ) ;​​​
    t.onerror = ( ) = > mal ( t.error ) ;​​​
  } ) ;
}
 registrador de funciones  asíncronas ( tipo , datos ) { 
  const  reg = Object . assign ( {  id : Date . now ( ) + '-' + Math . random ( ) . toString ( 36 ) . slice ( 2 , 8 ) , tipo , hora : new  Date ( ) . toISOString ( ) , ruta : RUTA . id  } , datos ) ;
  esperar  bd ( 'readwrite' , s => s . put ( reg ) ) ;
  sincronizar ( ) ;
}
let  subiendo = falso ;
 función  asíncrona sincronizar ( )  {
  si  ( subiendo )  regresar ;
  const  pend = ( await  bd ( 'readonly' , s => s . getAll ( ) ) ) || [ ] ;
  $ ( 'título' ) . title = 'Pendientes de subir: ' + pend . longitud ;
  if  ( ! CONFIG . URL_NUBE || ! navigator . onLine )  return ;
  subiendo = verdadero ;
  try  {
    para  ( const  r  de  pend . sort ( ( a , b ) => a . hora < b . hora ? - 1 : 1 ) )  {
      const  res = await  fetch ( CONFIG . URL_NUBE , {  method : 'POST' , headers : {  'Content-Type' : 'application/json'  } , body : JSON . stringify ( r )  } ) ;
      si  ( ! res . ok )  break ;
      await  bd ( 'readwrite' , s => s . delete ( r . id ) ) ;
    }
  }  catch  ( e )  { }
  subiendo = falso ;
}
ventana.addEventListener ( ' online ' , sincronizar ) ;
setInterval ( sincronizar , 30000 ) ;

const  posicion = ( ) => new  Promise ( ok => {
  if  ( ! navigator . geolocation )  return  ok ( null ) ;
  navegador . geolocalización . obtenerPosiciónActual (
    p => ok ( {  lat : p . coords . latitude , lon : p . coords . longitude , prec : Math . round ( p . coords . accuracy )  } ) ,
    ( ) => ok ( null ) , {  enableHighAccuracy : true , timeout : 10000 , maximumAge : 2000  } ) ;
} ) ;
función  metros ( a , b )  {
  const  R = 6371000 , r = x => x * Math . PI / 180 ;
  const  h = Math.sin ( r ( b.lat - a.lat ) / 2 ) ** 2 + Math.cos ( r ( a.lat ) ) * Math.cos ( r ( b.lat ) ) * Math.sin ( r ( b.lon - a.lon ) / 2 ) ** 2 ;​​​​​​​​​​​​​​​​​​​​
  devolver  2 * R * Math.asin ( Math.sqrt ( h ) ) ;​​​​
}
 función  asíncrona foto ( archivo )  {
  const  img = await  createImageBitmap ( archivo ) ;
  const  k = Math.min ( 1 , 800 / Math.max ( img.width , img.height ) ) ;​​​​​​​​
  const  c = document.createElement ( ' canvas ' ) ;
  c.ancho = img.ancho * k ; c.alto = img.alto * k ;​​​​​​​​
  c . getContext ( '2d' ) . drawImage ( img , 0 , 0 , c . width , c . height ) ;
  return  c . toDataURL ( 'image/jpeg' , 0.6 ) ;
}
dejar  audio ;
document.addEventListener ( ' pointerdown ' , ( ) = > { audio = audio || new AudioContext ( ) ; } , { once : true } ) ;    
función  alarma ( texto )  {
  aviso ( texto ) ;  if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]);
  if (audio) { const o = audio.createOscillator(); o.connect(audio.destination); o.frequency.value = 880; o.start(); o.stop(audio.currentTime + 1); }
}
  // app.js - parte 2: turno, ingreso, rondas y salida
let  E = leer ( 'estado' , {  turno : null , rondas : [ ] , actual : null  } ) ;
const  guardarE = ( ) => guardar ( 'estado' , E ) ;
let  avisoIngreso = false ;

funcion  inicioProgramado ( )  {
  const  c = [ - 1 , 0 ] . map ( d => {  const  x = new  Date ( ) ; x . setDate ( x . getDate ( ) + d ) ; x . setHours ( CONFIG . INICIO_H , 0 , 0 , 0 ) ; return  x . getTime ( ) ; } ) ;
  return  Math.abs ( Date.now ( ) - c [ 0 ] ) < Math.abs ( Date.now ( ) - c [ 1 ] ) ? c [ 0 ] : c [ 1 ] ;​​​​​​​​
}
función  mostrar ( n )  {
  [ 'p1' , 'p2' , 'p3' ] . forEach ( ( p , i ) => {  $ ( p ) . hidden = i !== n - 1 ; } ) ;
  $ ( 'título' ) . textContent = [ 'Ingreso al turno' , 'Rondas del turno' , 'Punto de control' ] [ n - 1 ] ;
}
función  armarRondas ( base )  {
  const  dia = new  Date ( base ) . toISOString ( ) . slice ( 0 , 10 ) . replace ( /-/g , '' ) ;
  return  Array . from ( {  length : CONFIG . RONDAS  } , ( _ , i ) => ( {
    n : i + 1 , id : RUTA . id + '-' + dia + '-R' + ( i + 1 ) ,
    hora : base + ( CONFIG . PRIMERA_H + i * CONFIG . CADA_H ) * 3600000 ,
    inicio : null , fin : null , incompleta : false , avisada : false , atrasoAvisado : false , puntos : [ ]
  } ) ) ;
}
función  estadoRonda ( r )  {
  const  ahora = Date.now ( ) ;​​
  si  ( r . fin )  devuelve  r . incompleta ? 'incompleta' : 'aprobada' ;
  if  ( ahora > r . hora + CONFIG . CADA_H * 3600000 )  return  'incompleta' ;
  if  ( ! r . inicio && ahora > r . hora + 15 * 60000 )  return  'atrasada' ;
  volver  r . inicio ? 'en curso' : 'pendiente' ;
}
función  pintarRondas ( )  {
  $ ( 'rondas' ) . HTML interno = '' ;
  E . rondas . forEach ( r => {
    const  e = estadoRonda ( r ) , li = documento . crearElemento ( 'li' ) ;
    li . className = e === 'en curso' ? '' : e ;
    li . contenido de texto = 'Ronda ' + r . n + ' · ' + hhmm ( r . hora ) + ' · ' + e ;
    $ ( 'rondas' ) . appendChild ( li ) ;
  } ) ;
}
 función  asíncrona cerrarRonda ( r )  {
  r.fin = Fecha.ahora ( ) ;​​​​
  r . incompleta = r . puntos . algunos ( p => p . estado === 'rojo' ) ;
  mi . real = nulo ; guardarE ( ) ;
  await  registrador ( ' ronda_fin ' , {  rondaId : r.id , guardia : E.turno.guardia , estado : estadoRonda ( r ) } ) ;​​​​ 
  mostrar ( 2 ) ; pintar Rondas ( ) ;
}

$ ( 'btnIngreso' ) . onclick = async  ( ) => {
  const  id = $ ( 'idGuardia' ) . value . trim ( ) , f = $ ( 'fotoCara' ) . files [ 0 ] ;
  if  ( ! id || ! f )  return  aviso ( 'Falta el ID del guardia o la foto de cara.' ) ;
  aviso ( 'Tomando ubicación...' ) ;
  const  base = inicioProgramado ( ) , pos = await  posicion ( ) ;
  const  dif = Math.round ( ( Date.now ( ) - base ) / 60000 ) ;​​​​
  const dentro = Math.abs(dif) <= CONFIG.VENTANA_MIN;
  E = { turno: { guardia: id, base, ingreso: Date.now() }, rondas: armarRondas(base), actual: null };
  guardarE();
  await registrar('ingreso', { guardia: id, foto: await foto(f), pos, sinGPS: !pos, programado: new Date(base).toISOString(), difMin: dif, ventana: dentro ? 'en ventana' : 'fuera de ventana' });
  aviso(dentro ? (pos ? '' : 'Ingreso guardado sin GPS.') : 'Ingreso fuera de la ventana de media hora.');
  mostrar(2); pintarRondas();
};$('btnIngreso').onclick = async () => {
  try {
    const id = $('idGuardia').value.trim(), f = $('fotoCara').files[0];
    if (!id || !f) return aviso('Falta el ID del guardia o la foto de cara.');
    aviso('Tomando ubicación...');
    const ahora = Date.now(), programado = inicioProgramado(), pos = await posicion();
    const dif = Math.round((ahora - programado) / 60000);
    const dentro = Math.abs(dif) <= CONFIG.VENTANA_MIN;
    const txtDif = dif > 0 ? dif + ' min después del horario' : -dif + ' min antes del horario';
    let motivo = '', nota = '';
    if (!dentro) {
      const op = (prompt('Ingresas fuera de la media hora del turno (' + txtDif + '). ¿Por qué?\n1 = Atraso\n2 = Reemplazo de otro guardia\n3 = Otro\n(Puedes dejarlo vacío)') || '').trim();
      motivo = { '1': 'atraso', '2': 'reemplazo', '3': 'otro' }[op] || (op ? 'otro' : 'sin motivo');
      if (op) nota = (prompt('Nota para la central (opcional)') || '').trim();
    }
    E = { turno: { guardia: id, base: ahora, ingreso: ahora, programado }, rondas: armarRondas(ahora), actual: null };
    guardarE();
    await registrar('ingreso', { guardia: id, foto: await foto(f), pos, sinGPS: !pos, fecha: new Date(ahora).toLocaleDateString('es-CL'), horaReal: hhmm(ahora), programado: new Date(programado).toISOString(), difMin: dif, ventana: dentro ? 'en ventana' : 'fuera de ventana', motivo, nota });
    if (!dentro) await registrar('alerta', { clase: 'ingreso fuera de horario', urgente: false, guardia: id, detalle: [motivo, nota, txtDif].filter(Boolean).join(' · '), pos });
    aviso(dentro ? (pos ? '' : 'Ingreso guardado sin GPS.') : 'Ingreso fuera de horario guardado. La central lo verá.');
    mostrar(2); pintarRondas();
  } catch (e) {
    aviso('Error al marcar ingreso: ' + (e && e.message ? e.message : e));
  }
};

$('btnIniciar').onclick = async () => {
  const r = E.rondas.find(x => !x.fin);
  if (!r) return aviso('Ya hiciste las ' + CONFIG.RONDAS + ' rondas.');
  if (Date.now() < r.hora - 15 * 60000) return aviso('Aún no es hora de la ronda ' + r.n + ' (' + hhmm(r.hora) + ').');
  if (!r.inicio) {
    r.inicio = Date.now();
    await registrar('ronda_inicio', { rondaId: r.id, guardia: E.turno.guardia, programada: new Date(r.hora).toISOString() });
  }
  E.actual = { r: r.n - 1, p: r.puntos.length }; guardarE();
  aviso(''); irPunto();
};

$('btnSalida').onclick = async () => {
  const fin = E.turno.base + CONFIG.TURNO_H * 3600000, dif = Math.round((Date.now() - fin) / 60000);
  const dentro = Math.abs(dif) <= CONFIG.VENTANA_MIN;
  if (!dentro && !confirm('Estás fuera de la ventana de salida. ¿Marcar salida igual?')) return;
  const pos = await posicion();
  await registrar('salida', { guardia: E.turno.guardia, pos, sinGPS: !pos, difMin: dif, ventana: dentro ? 'en ventana' : 'fuera de ventana' });
  E = { turno: null, rondas: [], actual: null }; guardarE();
  $('idGuardia').value = ''; $('fotoCara').value = '';
  mostrar(1); aviso('Salida marcada.');
};

setInterval(() => {
  const ahora = Date.now(), av = CONFIG.AVISO_MIN * 60000;
  if (!E.turno) {
    const antes = inicioProgramado() - ahora;
    if (antes > 0 && antes <= av && !avisoIngreso) { avisoIngreso = true; alarma('Faltan ' + CONFIG.AVISO_MIN + ' minutos para el ingreso. Marca tu ingreso.'); }
    return;
  }
  E.rondas.forEach(r => {
    const antes = r.hora - ahora;
    if (!r.inicio && !r.avisada && antes > 0 && antes <= av) { r.avisada = true; guardarE(); alarma('Faltan ' + CONFIG.AVISO_MIN + ' minutos para la ronda ' + r.n + '.'); }
    if (!r.inicio && !r.atrasoAvisado && estadoRonda(r) === 'atrasada') { r.atrasoAvisado = true; guardarE(); registrar('alerta', { clase: 'ronda atrasada', rondaId: r.id, guardia: E.turno.guardia }); }
  });
  pintarRondas();
}, 15000);
p
// app.js - parte 3: punto de control, QR, SOS y arranque
let P = null;
let ref = leer('referencias', {});
let flujo = null;
function pedir(m) { let t = ''; while (!t) t = (prompt(m) || '').trim(); return t; }
function pintarEstado() {
  const g = P.gps ? 'GPS: ' + P.gps.estado + (P.gps.metros != null ? ' (' + P.gps.metros + ' m)' : '') : 'GPS: buscando...';
  $('estado3').textContent = g + ' · QR: ' + (P.qrOk ? 'correcto' : 'falta') + ' · Foto: ' + (P.foto ? 'lista' : 'falta');
}
function detenerCamara() {
  if (flujo) flujo.getTracks().forEach(t => t.stop());
  flujo = null; $('video').hidden = true;
}
function irPunto() {
  detenerCamara();
  const r = E.rondas[E.actual.r], punto = RUTA.puntos[E.actual.p];
  P = { punto, intentos: 0, leidos: [], qrOk: false, manual: false, foto: null, gps: null };
  $('nombrePunto').textContent = 'Ronda ' + r.n + ' · Punto ' + (E.actual.p + 1) + ' de ' + RUTA.puntos.length + ': ' + punto.nombre;
  $('intentos').textContent = 'Intento 1 de ' + CONFIG.INTENTOS;
  $('fotoPunto').value = '';
  mostrar(3); pintarEstado(); medirGPS();
}
async function medirGPS() {
  const pos = await posicion(), p = P.punto;
  if (!pos) P.gps = { estado: 'sin GPS' };
  else {
    let o = p.lat != null ? p : ref[p.nombre], est = 'sin referencia', d = null;
    if (!o) { d = null; }
    else { d = Math.round(metros(pos, o)); est = d <= CONFIG.RADIO_M ? 'dentro' : 'fuera'; }
    P.gps = { estado: est, metros: d, prec: pos.prec, lat: pos.lat, lon: pos.lon };
  }
  pintarEstado();
}
$('fotoPunto').onchange = async e => {
  if (e.target.files[0]) { P.foto = await foto(e.target.files[0]); pintarEstado(); }
};

$('btnQR').onclick = async () => {
  if (P.qrOk) return aviso('El QR de este punto ya está validado.');
  if (!('BarcodeDetector' in window)) {
    const t = prompt('Este teléfono no lee QR. Solo para pruebas: escribe el nombre del QR');
    if (t) { P.manual = true; await revisarQR(t); }
    return;
  }
  try { flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch (e) { return aviso('No se pudo abrir la cámara.'); }
  const v = $('video'), det = new BarcodeDetector({ formats: ['qr_code'] });
  v.srcObject = flujo; v.hidden = false; await v.play();
  const buscar = async () => {
    if (!flujo) return;
    const c = await det.detect(v).catch(() => []);
    if (c.length) { detenerCamara(); return revisarQR(c[0].rawValue); }
    setTimeout(buscar, 300);
  };
  buscar();
};
async function revisarQR(texto) {
  P.leidos.push(texto);
  if (normal(texto) === normal(P.punto.nombre)) {
    P.qrOk = true; aviso(''); await medirGPS(); fijarReferencia();
    $('intentos').textContent = 'QR correcto: ' + P.punto.nombre;
    return pintarEstado();
  }
  P.intentos++;
  if (P.intentos < CONFIG.INTENTOS) {
    aviso('El QR leído (' + texto + ') no coincide con este punto. Intenta de nuevo.');
    $('intentos').textContent = 'Intento ' + (P.intentos + 1) + ' de ' + CONFIG.INTENTOS;
    return;
  }
  const motivo = pedir('Fallaron los ' + CONFIG.INTENTOS + ' intentos. Explica por qué no se pudo validar el QR');
  await cerrarPorFallaQR('QR no validado: ' + motivo);
}

async function cerrarPunto(est, extra, alertar) {
  if (est === 'marcado' && !(P.gps && (P.gps.estado === 'dentro' || P.gps.estado === 'calibrado'))) {
    est = 'qr'; alertar = true;
    extra.avisoGPS = 'QR marcado, pero GPS ' + (P.gps ? P.gps.estado : 'sin dato');
    aviso('Marcaste el QR sin estar dentro del punto por GPS. Se avisa a la central.');
  }
  detenerCamara();
  const r = E.rondas[E.actual.r];
  const reg = Object.assign({ rondaId: r.id, guardia: E.turno.guardia, punto: P.punto.nombre, estado: est, gps: P.gps, qr: P.qrOk ? 'ok' : 'no', qrManual: P.manual, intentos: P.intentos }, extra);
  if (P.foto) reg.foto = P.foto;
  r.puntos.push({ nombre: P.punto.nombre, estado: est }); guardarE();
  await registrar('marcaje', reg);
  if (alertar) {
    const clase = reg.urgente ? 'lugar vulnerado' : (est === 'rojo' ? 'punto no marcado' : (est === 'gps' ? 'QR no validado, GPS confirma presencia' : (est === 'qr' ? 'QR marcado sin GPS en el punto' : 'novedad')));
    await registrar('alerta', { clase, urgente: !!reg.urgente, rondaId: r.id, punto: P.punto.nombre, detalle: [reg.motivo, reg.avisoGPS, reg.novedad].filter(Boolean).join(' · '), guardia: E.turno.guardia, gps: P.gps });
  }
  E.actual.p++; guardarE();
  if (E.actual.p >= RUTA.puntos.length) return cerrarRonda(r);
  irPunto();
}
function fijarReferencia() {
  const p = P.punto, g = P.gps;
  if (p.lat == null && !ref[p.nombre] && g && g.lat != null) { ref[p.nombre] = { lat: g.lat, lon: g.lon }; guardar('referencias', ref); g.estado = 'calibrado'; g.metros = 0; pintarEstado(); }
}
async function cerrarPorFallaQR(motivo) {
  aviso('Tomando ubicación del guardia...');
  await medirGPS();
  const estuvo = !!(P.gps && P.gps.estado === 'dentro');
  await cerrarPunto(estuvo ? 'gps' : 'rojo', { motivo, presenciaGPS: estuvo, qrLeidos: P.leidos }, true);
}
function listo() {
  if (!P.qrOk) { aviso('Falta validar el QR del punto.'); return false; }
  if (!P.foto) { aviso('Falta la foto del punto.'); return false; }
  aviso(''); return true;
}
$('sinNovedad').onclick = () => { if (listo()) cerrarPunto('marcado', { novedad: '' }, false); };
$('conNovedad').onclick = () => { if (listo()) cerrarPunto('marcado', { novedad: pedir('Describe la novedad') }, true); };
$('vulnerado').onclick = () => cerrarPunto('urgente', { urgente: true, novedad: prompt('Lugar vulnerado. Describe lo que ves (opcional)') || '' }, true);
$('noPude').onclick = () => cerrarPorFallaQR(pedir('¿Por qué no pudiste pasar por este punto?'));

$('sos').onclick = async () => {
  if (!confirm('¿Enviar SOS? La central recibirá tu ubicación y verificará contigo.')) return;
  const guardia = E.turno ? E.turno.guardia : $('idGuardia').value.trim();
  registrar('alerta', { clase: 'SOS', urgente: true, guardia });
  alarma('SOS enviado. La central verificará contigo.');
  const pos = await posicion();
  if (pos) registrar('alerta', { clase: 'SOS ubicación', urgente: true, guardia, pos });
};

if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => r.update());
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) aviso('App actualizada. Ciérrala y ábrela de nuevo.'); });
}
sincronizar();
if (E.turno) { pintarRondas(); if (E.actual) irPunto(); else mostrar(2); } else mostrar(1);
