// Buscador de lugares: escribe cualquier sitio de España (o usa lo que se ve en el mapa) y la app se prepara para esa zona.
//   · Lugares: Open-Meteo Geocoding (nombres de GeoNames). El nombre de «lo que veo en el mapa»: Nominatim (OpenStreetMap), una petición por toque.
//   · Qué hay: Wikidata, Wikipedia y OpenStreetMap (zona-osm.js). Todo queda guardado en el móvil (las últimas 6 zonas).
//   · Si OpenStreetMap está saturado, la zona se abre igual con lo que haya y se completa sola un poco después.
{
const A = window.APP, { $, t, esc, map } = A, Z = window.ZONA_OSM, LANG = window.LANG, MAX = 6, CADUCA = 30;   // CADUCA: días que vale una zona guardada
const PREPARADAS = [{ id: 'leon', nombre: 'León', region: 'Castilla y León', lat: 42.5987, lon: -5.5671 }];   // van dentro de la app (scripts/zona.mjs)
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const json = async (u, ms = 9000, o = {}) => { const r = await fetch(u, { ...o, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); return r.json(); };

/* ---------- zonas guardadas ---------- */
const guardadas = () => leer('zonas', []).filter(z => z && z.id && z.nombre);
function borrar(id) { Object.keys(localStorage).forEach(k => { const s = k.replace(/^beta:/, ''); if (s === 'zona-datos:' + id || s.startsWith(`zona:${id}:tiempo:`)) localStorage.removeItem(s); }); }
function guardar(f) {
  let l = [{ id: f.id, nombre: f.nombre, region: f.region || '', t: Date.now() }, ...guardadas().filter(z => z.id !== f.id)];
  l.slice(MAX).forEach(z => borrar(z.id)); l = l.slice(0, MAX);
  for (;;) {
    try { localStorage.setItem('zona-datos:' + f.id, JSON.stringify(f)); localStorage.setItem('zonas', JSON.stringify(l)); return true; }
    catch { if (l.length < 2) return false; borrar(l.pop().id); }   // móvil sin sitio: se quita la zona más antigua
  }
}
function abrirZona(id) { try { localStorage.setItem('zona-actual', id); } catch {} location.href = location.pathname; }

/* ---------- datos de una zona nueva ---------- */
// Datos de toda España ya preparados en la propia web. null = no se han podido leer (entonces se prueba con Overpass)
let indice;
async function preparados(l) {
  try {
    indice = indice || await json('espana/indice.json');
    const trae = pre => Promise.all(Z.cuadrosDe(l.limites, indice.paso, indice[pre]).map(c => json(`espana/${pre}_${c}.json`)));
    const [s, v, w] = await Promise.all([trae('s'), trae('v'), trae('w')]);
    return { s: Z.sitiosDe(s), v: Z.serviciosDe(v, l), d: Z.conocidosDe(w) };
  } catch { return null; }
}
const deOverpass = async (l, ms) => { const [s, v] = await Promise.all([overpass(Z.consultaSitios(l.limites), 0), overpass(Z.consultaServicios(l.lat, l.lon), 1)].map(p => ms ? tope(p, ms) : p)); return { s, v }; };
async function overpass(q, i = 0) {
  for (let n = 0; n < 2; n++) {
    try {
      const j = await json(OVERPASS[(i + n) % 2], 26000, { method: 'POST', body: new URLSearchParams({ data: q }) });
      if (Array.isArray(j.elements) && !j.remark) return j.elements;
    } catch {}
    if (!n) await new Promise(r => setTimeout(r, 2500));
  }
  return null;
}
const wiki = l => json(Z.urlWiki(l.lat, l.lon)).then(Z.paginas).catch(() => []);
const wikidata = l => json(Z.urlWikidata(l), 15000).then(Z.filasWd).catch(() => null);
// Junta las fuentes; a las playas que quedan sin orientación se les busca el mar con las alturas
async function montar(l, s, v, w, d) {
  const f = Z.construir(l, s, v, w, d || []);
  if (!f.sinRumbo.length) return f;
  const r = await Promise.all(Z.urlsAltura(f.sinRumbo).map(u => json(u).catch(() => null)));
  return Z.construir(l, s, v, w, d || [], Z.rumbosDe(f.sinRumbo, r));
}
const tope = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
async function crear(l) {
  const id = l.id || `${Z.plano(l.nombre).replace(/ /g, '-')}-${l.lat.toFixed(2)}-${l.lon.toFixed(2)}`, ya = guardadas().find(z => z.id === id);
  if (ya && Date.now() - ya.t < CADUCA * 864e5 && leer('zona-datos:' + id)) return abrirZona(id);
  A.abrirModal(l.nombre, `<div class="bzCarga"><div class="bzGira">${ICO('compass')}</div><b>${t('Preparando {z}…', { z: esc(l.nombre) })}</b><p>${t('Buscando miradores, monumentos, playas y servicios. Puede tardar unos segundos.')}</p></div>`);
  try {
    let f;
    if (PREPARADAS.some(p => p.id === id)) f = await json(`zonas/${id}.json`);
    else {
      const lugar = { id, nombre: l.nombre, region: l.region || '', lat: l.lat, lon: l.lon, tz: l.tz || (l.lon < -12 ? 'Atlantic/Canary' : 'Europe/Madrid'), limites: l.limites || Z.cuadro(l.lat, l.lon, l.medio || 18) };
      // Si hay que ir a OpenStreetMap en directo, tiene 9 segundos: si no llega, se abre sin él y completar() lo pide después
      const pre = await preparados(lugar);
      const [w, d, { s, v }] = await Promise.all([wiki(lugar), pre ? pre.d : wikidata(lugar), pre || deOverpass(lugar, 9000)]);
      if (!w.length && !d && !s) throw new Error('sin red');
      f = await montar(lugar, s, v, w, d);
    }
    if (!$('.bzCarga')) return;   // han cerrado la ventana: no se cambia de zona
    if (!guardar(f)) throw new Error('sin sitio');
    abrirZona(id);
  } catch { A.abrirModal(l.nombre, `<p class="note">${t('No se ha podido preparar esta zona. Revisa la conexión y prueba otra vez.')}</p>`); }
}
// Si faltó algo porque OpenStreetMap no respondía, se vuelve a pedir con la zona ya abierta
async function completar() {
  const f = leer('zona-datos:' + FICHA.id); if (FICHA.id === 'menorca' || !f || !(f.falta || []).length) return;
  const pre = await preparados(f), { s, v } = pre || await deOverpass(f);
  if (!s && !v) return;
  const base = { id: f.id, nombre: f.nombre, region: f.region, lat: f.lat, lon: f.lon, tz: f.tz, limites: f.limites };
  let n;
  if (s) { const [w, d] = await Promise.all([wiki(f), pre ? pre.d : wikidata(f)]); if (!d) return; n = await montar(base, s, v, w, d); }
  else n = { ...f, servicios: Z.construir(base, null, v, []).servicios };
  if (s && !v) n.servicios = f.servicios;
  n.falta = f.falta.filter(x => !(x === 'sitios' ? s : v));
  if (!guardar(n)) return;
  boton.hidden = false; boton.dataset.que = 'recargar'; boton.innerHTML = `${ICO('refresh-cw')} ${t('Hay más sitios: actualizar')}`;
}
setTimeout(completar, 5000);

/* ---------- buscar ---------- */
const VALE = /^(PPL|ISL|MT|PK|ADM[1-3]|CAPE|PEN|PRK|VAL|RGN|BCH|COVE|BAY|LK|RSV|HDLD)/;
const region = r => [r.admin2, r.admin1].filter(Boolean).map(x => x.replace(/^Provincia de (las |los |la )?|^Comunidad Autónoma de(l| las| la)? ?|^(Principado|Región) de /g, '')).filter((x, i, l) => x && l.indexOf(x) === i).join(', ');
const medio = r => /^(ADM|ISLS)/.test(r.feature_code) ? 45 : /^ISL/.test(r.feature_code) ? (r.population > 200000 ? 45 : r.population > 15000 ? 25 : 14) : /^(MT|PRK|RGN|VAL)/.test(r.feature_code) ? 22 : /^PPLC/.test(r.feature_code) ? 14 : 18;
let vez = 0;
async function buscar(q) {
  const caja = $('#bzRes'), n = ++vez; if (!caja) return;
  if (q.trim().length < 2) { caja.innerHTML = ''; return; }
  let l;
  try { l = (await json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=20&language=${LANG === 'ca' ? 'es' : LANG}&countryCode=ES&format=json`)).results || []; } catch { l = null; }
  if (n !== vez || !$('#bzRes')) return;
  if (!l) { caja.innerHTML = `<p class="note">${t('No se ha podido buscar. Revisa la conexión.')}</p>`; return; }
  l = l.filter(r => VALE.test(r.feature_code || '')).slice(0, 7);
  if ('menorca'.startsWith(Z.plano(q))) l = [{ menorca: true }, ...l.filter(r => Z.plano(r.name) !== 'menorca')];
  caja.innerHTML = l.map((r, i) => `<button class="row" data-bz="${i}"><span class="plIco">${ICO('map-pin')}</span><div><b>${esc(r.menorca ? 'Menorca' : r.name)}</b><span>${esc(r.menorca ? 'Islas Baleares' : region(r))}</span></div></button>`).join('') || `<p class="note">${t('No encuentro ese sitio en España. Prueba con el nombre del pueblo o la ciudad.')}</p>`;
  caja.querySelectorAll('[data-bz]').forEach(b => b.onclick = () => {
    const r = l[+b.dataset.bz]; if (r.menorca) return abrirZona('menorca');
    const p = { nombre: r.name, region: region(r), lat: r.latitude, lon: r.longitude, tz: r.timezone, medio: medio(r) }, hecha = PREPARADAS.find(x => Z.plano(x.nombre) === Z.plano(p.nombre) && Z.km(x, p) < 5);
    crear(hecha || p);
  });
}

/* ---------- «Usar lo que veo en el mapa» ---------- */
function loQueVeo() {
  const s = map.getSize(), ancha = innerWidth >= 900, abajo = ancha ? 0 : ($('#ficha') && !$('#v-mapa').classList.contains('conHoja') ? $('#ficha').offsetHeight + 90 : 0);
  const a = map.containerPointToLatLng([0, 60]), b = map.containerPointToLatLng([s.x, Math.max(200, s.y - abajo)]);
  const c = { lat: (a.lat + b.lat) / 2, lon: (a.lng + b.lng) / 2 };
  return { ...c, medio: Math.max(8, Math.min(Z.km({ lat: c.lat, lon: a.lng }, { lat: c.lat, lon: b.lng }), Z.km({ lat: a.lat, lon: c.lon }, { lat: b.lat, lon: c.lon })) / 2) };
}
async function usarMapa() {
  const v = loQueVeo();
  if (v.medio > Z.LADO + 10) { $('#mClose').click(); return A.toast(t('Se ve demasiado trozo: acerca un poco más el mapa'), 3500); }
  A.toast(t('Mirando qué sitio es…'));
  let d; try { d = await json(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${v.lat.toFixed(4)}&lon=${v.lon.toFixed(4)}&zoom=10&accept-language=es`); } catch { return A.toast(t('No se ha podido buscar. Revisa la conexión.'), 3500); }
  const a = d.address || {};
  if (a.country_code !== 'es') return A.toast(t('De momento solo funciona en España. Mueve el mapa hasta allí.'), 3500);
  const nombre = a.city || a.town || a.village || a.municipality || a.county || a.island || a.province || d.name; if (!nombre) return A.toast(t('No encuentro ese sitio en España. Prueba con el nombre del pueblo o la ciudad.'), 3500);
  crear({ ...v, nombre, region: [a.province, a.state].filter((x, i, l) => x && x !== nombre && l.indexOf(x) === i).join(', ') });
}

/* ---------- ventana del buscador ---------- */
function abrir() {
  const otras = [{ id: 'menorca', nombre: 'Menorca', region: 'Islas Baleares' }, ...PREPARADAS, ...guardadas().filter(z => !PREPARADAS.some(p => p.id === z.id))];
  A.abrirModal(t('¿Dónde quieres ir?'), `<div class="about bz">
    <label class="bzQ">${ICO('search')}<input id="bzQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="${t('Pueblo, ciudad, isla, sierra…')}" aria-label="${t('Busca cualquier lugar')}"></label>
    <div class="list" id="bzRes" aria-live="polite"></div>
    <button class="btn alt" id="bzMapa">${ICO('map')} ${t('Usar lo que veo en el mapa')}</button>
    <h3>${t('Tus zonas')}</h3>
    <div class="list">${otras.map(z => `<button class="row${z.id === FICHA.id ? ' top' : ''}" data-zg="${esc(z.id)}"><span class="plIco">${ICO('map-pin')}</span><div><b>${esc(z.nombre)}</b><span>${esc(z.region || '')}</span></div>${z.id === FICHA.id ? `<div class="r">${t('Estás aquí')}</div>` : ''}</button>`).join('')}</div>
    <p class="note">${t('De momento, cualquier lugar de España. Los sitios salen de Wikidata, OpenStreetMap y Wikipedia, así que puede faltar alguno. Menorca está hecha a mano y tiene más cosas: webcams, agenda y guía.')}</p></div>`);
  let timer; const q = $('#bzQ');
  q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => buscar(q.value), 350); };
  q.onkeydown = e => { if (e.key === 'Enter') { clearTimeout(timer); buscar(q.value); q.blur(); } };
  $('#bzMapa').onclick = usarMapa;
  document.querySelectorAll('[data-zg]').forEach(b => b.onclick = () => { const id = b.dataset.zg; if (id === FICHA.id) return $('#mClose').click(); const p = PREPARADAS.find(x => x.id === id); p && !leer('zona-datos:' + id) ? crear(p) : abrirZona(id); });
  if (innerWidth >= 900) q.focus();
}
window.buscarLugar = abrir;

/* ---------- en el mapa: la barra de búsqueda y el botón que sale al alejarse de la zona ---------- */
const barra = document.createElement('button'); barra.id = 'buscaLugar'; barra.innerHTML = `${ICO('search')}<span>${t('Busca cualquier lugar')}</span>`; barra.onclick = abrir;
const boton = document.createElement('button'); boton.id = 'usarMapa'; boton.hidden = true;
boton.onclick = () => boton.dataset.que === 'recargar' ? location.reload() : usarMapa();
$('#v-mapa').append(barra, boton);
map.on('moveend', () => {
  if (boton.dataset.que === 'recargar') return;
  const v = loQueVeo(); boton.hidden = map.getBounds().intersects(FICHA.limites) || v.medio > Z.LADO + 10;   // solo si la zona ya no se ve
  if (!boton.hidden) boton.innerHTML = `${ICO('map')} ${t('Usar lo que veo en el mapa')}`;
});

// ?zona=leon abre esa zona (sirve para enseñar un ejemplo con un enlace)
{ const z = new URLSearchParams(location.search).get('zona'), p = PREPARADAS.find(x => x.id === z);
  if (z === 'menorca' && FICHA.id !== 'menorca') abrirZona('menorca');
  else if (p && FICHA.id !== p.id) crear(p);
  else if (z) history.replaceState(null, '', location.pathname); }
}
