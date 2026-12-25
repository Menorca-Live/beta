// Previsión del tiempo: direcciones de Open-Meteo y cómo se piden.
//  1) Si se ha pedido hace menos de una hora, se usa la que está guardada en el móvil (no se hace ninguna petición).
//  2) Si no, se pide a Open-Meteo y se guarda.
//  3) Si Open-Meteo falla (sin conexión o límite diario), se usa tiempo.json: una copia que GitHub
//     prepara cada 3 horas (scripts/tiempo.mjs), sacada de Open-Meteo o, si falla, de MET Noruega (yr.no).
//  4) Si todo falla, la última guardada en el móvil, aunque sea antigua.
// Las coordenadas, la zona horaria y si hay mar salen de la ficha de la zona (window.FICHA, ver fichas.js).
// Este archivo también lo usa scripts/tiempo.mjs, por eso no depende de nada más.
{
const F = window.FICHA;
const OM = 'https://api.open-meteo.com/v1/forecast', MAR = 'https://marine-api.open-meteo.com/v1/marine', TZ = 'timezone=' + encodeURIComponent(F.tz);
const BASE = F.centro, base = `latitude=${BASE[0]}&longitude=${BASE[1]}&${TZ}`;
const COSTAS = F.costas;
const ll = pts => `latitude=${pts.map(p => p[0]).join(',')}&longitude=${pts.map(p => p[1]).join(',')}`;
const DIR = {
  wx: `${OM}?${base}&forecast_days=7&hourly=temperature_2m,cloud_cover_low,cloud_cover_mid,cloud_cover_high,cloud_cover,visibility,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max,wind_direction_10m_dominant,precipitation_probability_max`,
  // Sin mar no hay nada que pedir (null)
  mar: F.mar ? `${MAR}?${F.id === 'menorca' ? base : `latitude=${Object.values(COSTAS)[0][0]}&longitude=${Object.values(COSTAS)[0][1]}&${TZ}`}&forecast_days=7&hourly=wave_height,sea_surface_temperature` : null,
  pts: mira => `${OM}?${ll(mira.map(m => [m.lat, m.lon]))}&${TZ}&forecast_days=3&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high,cloud_cover,visibility,relative_humidity_2m,precipitation_probability`,
  costas: F.mar ? `${MAR}?${ll(Object.values(COSTAS))}&hourly=wave_height&forecast_days=7&${TZ}` : null,
  viento: pts => `${OM}?${ll(pts)}&hourly=wind_speed_10m,wind_direction_10m&forecast_days=2&${TZ}`,
  olas: pts => `${MAR}?${ll(pts)}&hourly=wave_height,wave_direction&forecast_days=2&${TZ}`,
};
const VIGENCIA = 60; // minutos que vale la previsión guardada
let copia = null;
// La copia de respaldo solo vale para la zona que la tiene en su ficha (hoy, Menorca)
const leerCopia = () => !F.copia ? null : copia || (copia = fetch(ENTORNO.datos + F.copia, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null));

// Una previsión guardada de ayer empieza ayer: se recorta para que el primer día sea siempre hoy
function recortar(j) {
  if (Array.isArray(j)) return j.map(recortar);
  const hoy = F.local().slice(0, 10);
  for (const k of ['hourly', 'daily']) {
    const s = j && j[k]; if (!s || !Array.isArray(s.time)) continue;
    const i = s.time.findIndex(x => x >= hoy);
    if (i > 0) for (const c in s) if (Array.isArray(s[c])) s[c] = s[c].slice(i);
  }
  return j;
}
async function pedir(clave, url) {
  const k = F.llave('tiempo:' + clave); let g = null;
  try { g = JSON.parse(localStorage.getItem(k)); } catch {}
  if (!g || !g.j) g = null;
  if (g && Date.now() - g.t < VIGENCIA * 60000) return recortar(g.j);
  const guardar = j => { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), j })); } catch {} return recortar(j); };
  try {
    const r = await fetch(url), j = await r.json();
    if (!r.ok || !j || j.error) throw new Error(j && j.reason || r.status);
    return guardar(j);
  } catch (e) {
    // La copia también se guarda: así durante una hora no se vuelve a intentar
    const c = await leerCopia(), tc = c && c[clave] ? Date.parse(c.actualizado) : 0;
    if (tc && (!g || tc > g.t)) return guardar(c[clave]);
    if (g) return recortar(g.j);
    throw e;
  }
}
// Nota del cielo (0-100), igual para el atardecer y el amanecer. Los factores (nubes por capas, visibilidad,
// humedad y lluvia) se inspiran en el modelo de r-ayin/sunset-prediction (MIT); el cálculo es nuestro.
// Se hace la media de la hora del sol, la anterior y la siguiente. Si falta la visibilidad o la humedad
// (copia de MET Noruega), ese factor cuenta como neutro.
function medias(h, k) {
  const m = c => { const a = h[c]; if (!a) return null; const v = [k - 1, k, k + 1].map(i => a[i]).filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const low = m('cloud_cover_low'), mid = m('cloud_cover_mid'), high = m('cloud_cover_high');
  if (low == null || high == null) return null;
  const alto = Math.max(mid ?? 0, high);
  return { low, alto, tc: m('cloud_cover') ?? 100 - (100 - low) * (100 - alto) / 100, vis: m('visibility'), hum: m('relative_humidity_2m'), lluvia: m('precipitation_probability') ?? 0 };
}
function nota(h, k) {
  const x = k < 0 || !h ? null : medias(h, k); if (!x) return null;
  const { low, alto, tc, hum, lluvia } = x, vis = x.vis == null ? null : x.vis / 1000, cubierto = tc > 80;
  let p = 0;
  // 1. Tipo de nubes: las altas y medias se tiñen de color; las bajas tapan el sol
  if (alto >= 30 && low < 40 && !cubierto) p += 45;
  else if (low >= 20 && low <= 55 && alto < 40 && !cubierto) p += 30;
  else if (tc >= 10 && tc <= 75) p += 25;
  else if (tc < 10) p += 8;
  else p -= 10;
  if (alto > 15 && low > 10) p += 8; else if (alto > 40 && low < 40 && !cubierto) p += 4;
  // 2. Visibilidad (aire limpio = colores más vivos)
  p += vis == null ? 10 : vis >= 20 ? 20 : vis >= 12 ? 14 : vis >= 6 ? 6 : -8;
  // 3. Humedad
  p += hum == null ? 8 : hum >= 40 && hum <= 60 ? 16 : (hum >= 30 && hum < 40) || (hum > 60 && hum <= 75) ? 9 : hum > 85 ? -10 : hum > 75 ? 3 : 5;
  // 4. Lluvia
  p -= lluvia > 50 ? 18 : lluvia > 25 ? 9 : 0;
  // 5. Cielo total: muy cubierto resta, algo de nubes suma
  if (tc > 75) p -= 10 * (tc - 75) / 25; else if (tc >= 15 && tc <= 60) p += 6;
  return Math.max(0, Math.min(100, Math.round(p * 100 / 95)));
}
window.TIEMPO = { DIR, COSTAS, BASE, pedir, medias, nota };
}
