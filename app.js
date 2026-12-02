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
  const r = indexedDB.open('rondas', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('cola', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => mal(r.error);
});
async function bd(modo, fn) {
  const db = await abrirBD();
  return new Promise((ok, mal) => {
    const t = db.transaction('cola', modo);
    const q = fn(t.objectStore('cola'));
    t.oncomplete = () => ok(q && q.result);
    t.onerror = () => mal(t.error);
  });
}
async function registrar(tipo, datos) {
  const reg = Object.assign({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), tipo, hora: new Date().toISOString(), ruta: RUTA.id }, datos);
  await bd('readwrite', s => s.put(reg));
  sincronizar();
}
let subiendo = false;
async function sincronizar() {
  if (subiendo) return;
  const pend = (await bd('readonly', s => s.getAll())) || [];
  $('titulo').title = 'Pendientes de subir: ' + pend.length;
  if (!CONFIG.URL_NUBE || !navigator.onLine) return;
  subiendo = true;
  try {
    for (const r of pend.sort((a, b) => a.hora < b.hora ? -1 : 1)) {
      const res = await fetch(CONFIG.URL_NUBE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
      if (!res.ok) break;
      await bd('readwrite', s => s.delete(r.id));
    }
  } catch (e) {}
  subiendo = false;
}
window.addEventListener('online', sincronizar);
setInterval(sincronizar, 30000);

const posicion = () => new Promise(ok => {
  if (!navigator.geolocation) return ok(null);
  navigator.geolocation.getCurrentPosition(
    p => ok({ lat: p.coords.latitude, lon: p.coords.longitude, prec: Math.round(p.coords.accuracy) }),
    () => ok(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 2000 });
});
function metros(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function foto(archivo) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.6);
}
let audio;
document.addEventListener('pointerdown', () => { audio = audio || new AudioContext(); }, { once: true });
function alarma(texto) {
  aviso(texto);
  if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]);
  if (audio) { const o = audio.createOscillator(); o.connect(audio.destination); o.frequency.value = 880; o.start(); o.stop(audio.currentTime + 1); }
   }
