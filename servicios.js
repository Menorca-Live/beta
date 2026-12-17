// «Servicios»: grupo desplegable del panel de capas (farmacias, supermercados, hospitales, policía, autobuses…).
// Cada subsección es una capa que se enciende y se apaga, y tiene una lista (de más cerca a más lejos) con enlaces y teléfonos.
// Datos en servicios-datos.js (OpenStreetMap, se genera con scripts/servicios.mjs). Los estilos están en cristal.css.
{
const A = window.APP, { $, map, t, esc } = A, TODO = window.SERVICIOS, vista = $('#v-mapa'), hoja = $('#sheet');
const mou = id => `https://mou-tmenorca.com/Contingut.aspx?IdPub=${id}&idioma=${{ ca: 1, es: 2, en: 3, it: 4, fr: 5, de: 6 }[window.LANG] || 2}`;   // Mou-t Menorca: portal de movilidad del Consell Insular
const aena = `https://www.aena.es/${{ en: 'en', ca: 'ca', de: 'de', fr: 'fr' }[window.LANG] || 'es'}/menorca.html`;
// [texto, icono, color, enlaces arriba de la lista [texto, dirección]]
const CATS = {
  farmacia: ['Farmacias', 'pill', '#1b8a55', [['Farmacias de guardia', 'https://www.cofib.es/es/llistat_guardies.aspx']]],
  super: ['Supermercados', 'shopping-cart', '#2f7d32'],
  hospital: ['Hospitales', 'hospital', '#c8372d', [['Emergencias 112', 'tel:112'], ['Urgencias médicas 061', 'tel:061']]],
  medico: ['Centros médicos', 'stethoscope', '#c0504d', [['Emergencias 112', 'tel:112'], ['Urgencias médicas 061', 'tel:061']]],
  policia: ['Policía', 'shield', '#2456a6', [['Emergencias 112', 'tel:112'], ['Policía Nacional 091', 'tel:091'], ['Policía Local 092', 'tel:092']]],
  gc: ['Guardia Civil', 'siren', '#1f6b4a', [['Emergencias 112', 'tel:112'], ['Guardia Civil 062', 'tel:062']], 'En Ciutadella también hay cuartel, pero no tenemos su posición exacta: llama al 062.'],
  aero: ['Aeropuerto y puertos', 'plane', '#3a6ea5', [['Vuelos (Aena)', aena], ['Bus al aeropuerto', mou(8411)]]],
  bus: ['Autobuses', 'bus', '#b25b00', [['Horarios: toda la isla', mou(8388)], ['Horarios: playas', mou(8394)], ['Horarios: aeropuerto', mou(8411)]], 'Muchas líneas de playa solo funcionan en temporada.'],
  lava: ['Lavanderías', 'washing-machine', '#3b7f95'],
  deporte: ['Tiendas de deporte', 'dumbbell', '#2f62c9'],
  electro: ['Electrónica', 'laptop', '#6a4bb0'],
  casa: ['Casa y bricolaje', 'hammer', '#a85a12'],
};
// Icono y nombre de cada sitio: en «Aeropuerto y puertos», los puertos llevan un barco
const icoDe = p => p.barco ? 'ship' : CATS[p.k][1];
const tipoDe = p => p.k === 'aero' ? t(p.barco ? 'Puerto' : 'Aeropuerto') : t(CATS[p.k][0]);
const km = (a, b) => map.distance([a.lat, a.lon], [b.lat, b.lon]) / 1000;
const pueblo = p => window.PUEBLOS.reduce((m, x) => km(p, x) < km(p, m) ? x : m).nombre;
const fmt = d => d < 1 ? `${Math.max(50, Math.round(d * 20) * 50)} m` : `${d.toFixed(1).replace('.', window.LANG === 'en' ? '.' : ',')} km`;
const nombre = p => ['Aeropuerto de Menorca', 'Estación de autobuses de Maó', 'Estación de autobuses de Ciutadella', 'Farmacia', 'Lavandería', 'Policía Local', 'Policía Nacional'].includes(p.n) ? t(p.n) : p.n;
TODO.forEach(p => { p.pu = pueblo(p); });

/* ---------- horario de OpenStreetMap («Mo-Sa 09:00-21:00; Su off») con los días en el idioma de la app ---------- */
const DIAS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((k, i) => [k, new Date(2024, 0, 1 + i).toLocaleDateString(window.LANG, { weekday: 'short' }).replace('.', '')]);
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((k, i) => [k, new Date(2024, i, 1).toLocaleDateString(window.LANG, { month: 'short' }).replace('.', '')]);
function horario(h) {
  return h.split(/\s*;\s*/).filter(Boolean).map(x => {
    const m = /^(.*?)\s*((?:\d\d?:\d\d\s*-\s*\d\d?:\d\d\+?(?:\s*,\s*)?)+|off|closed|24\/7)$/.exec(x); let [d, r] = m ? [m[1], m[2]] : [x, ''];
    d = d.replace(/:$/, ''); [...DIAS, ...MESES].forEach(([a, b]) => { d = d.replace(new RegExp('\\b' + a + '\\b', 'g'), b); });
    d = d.replace(/\bPH\b/g, t('festivos')).replace(/,\s*/g, ', ') || t('Todos los días');
    r = /off|closed/.test(r) ? t('cerrado') : r === '24/7' ? '24 h' : r.replace(/\s*-\s*/g, '–').replace(/,\s*/g, ' · ');
    return `<span>${esc(d.charAt(0).toUpperCase() + d.slice(1))}</span><b>${esc(r)}</b>`;
  }).join('');
}

/* ---------- ficha de un sitio ---------- */
function abrir(p) {
  window.quitarSolMapa && quitarSolMapa();
  const bus = p.k === 'bus';
  L.popup({ maxWidth: 290, minWidth: 240, ...ENTORNO.popup }).setLatLng([p.lat, p.lon]).setContent(`<div class="ficha">
    <small>${bus ? (p.top ? t('Estación de autobuses') : t('Parada de autobús')) : tipoDe(p)}</small><b>${esc(nombre(p))}</b>
    <span>${p.d ? esc(p.d) + ' · ' : ''}${esc(p.pu)}</span>
    ${p.h ? `<div class="tHoras">${horario(p.h)}</div><span class="otraVez" style="text-align:left">${t('El horario puede haber cambiado, sobre todo en invierno.')}</span>` : ''}
    ${bus ? `<a class="btn" target="_blank" rel="noopener" href="${mou(8388)}">${t('Ver horarios')}</a>` : ''}
    <a class="btn${bus ? ' claro' : ''}" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}">${t('Cómo llegar')}</a>
    ${p.t || A.web(p.w) ? `<div class="tEnl">${p.t ? `<a href="tel:+34${esc(p.t.replace(/ /g, ''))}">${t('Llamar')}</a>` : ''}${A.web(p.w) ? `<a href="${A.web(p.w)}" target="_blank" rel="noopener">Web ↗</a>` : ''}</div>` : ''}</div>`).openOn(map);
}

/* ---------- capas: una por subsección, dentro del grupo «Servicios» del panel de capas ---------- */
const DE = {}; Object.keys(CATS).forEach(k => { DE[k] = { l: TODO.filter(p => p.k === k), g: L.layerGroup([], { attribution: 'Servicios © OpenStreetMap' }), reg: null, como: null }; });
let cat = null;   // subsección con la lista abierta: mientras tanto, en el mapa solo se ven sus puntos
function llenar(k) {
  const d = DE[k], c = d.l.length < 25 || map.getZoom() >= 12.5; if (d.como === c) return;   // muchos puntos y de lejos: pequeños
  d.como = c; d.g.clearLayers(); const [, ico, col] = CATS[k];
  d.l.forEach(p => (c || p.top
    ? L.marker([p.lat, p.lon], { title: nombre(p), alt: nombre(p), zIndexOffset: p.top ? 2500 : 2000, icon: L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 14], html: `<div class="srvPin" style="background:${col}">${ICO(icoDe(p))}</div>` }) })
    : L.circleMarker([p.lat, p.lon], { radius: 5, color: '#fff', weight: 1.5, fillColor: col, fillOpacity: 1 }))
    .on('click', e => { L.DomEvent.stop(e); abrir(p); }).addTo(d.g));
}
const visible = k => cat ? k === cat : !!(DE[k].reg && DE[k].reg.on);
function pintarPuntos() { Object.keys(CATS).forEach(k => { if (visible(k)) { llenar(k); DE[k].g.addTo(map); DE[k].g.eachLayer(m => m.bringToFront && m.bringToFront()); } else map.removeLayer(DE[k].g); }); }
map.on('zoomend', pintarPuntos);
CAPAS.grupo({ id: 'serv', nombre: t('Servicios'), ico: 'layout-grid', col: '#0f6f78', nota: t('Farmacias, supermercados, autobuses…') });
Object.entries(CATS).forEach(([k, [n, ico, col]]) => {
  DE[k].g.on('add', () => { llenar(k); setTimeout(() => DE[k].g.eachLayer(m => m._map && m.bringToFront && m.bringToFront())); });
  DE[k].reg = CAPAS.add({ id: 'srv-' + k, grupo: 'serv', nombre: t(n), ico, col, capa: DE[k].g, on: false, lista: () => abrirLista(k) });
});
// Tocar cerca de un servicio abre su ficha. Con una lista abierta, tocar el mapa no abre nada más (tampoco el planificador).
const antes = window.lugarCerca;
window.lugarCerca = ll => {
  const q = map.latLngToContainerPoint(ll); let mejor = null, dm = 26;
  TODO.forEach(p => { if (!visible(p.k)) return; const d = q.distanceTo(map.latLngToContainerPoint([p.lat, p.lon])); if (d < dm) { dm = d; mejor = p; } });
  if (mejor) { abrir(mejor); return true; }
  return cat ? true : antes ? antes(ll) : false;
};

/* ---------- lista de una subsección ---------- */
const panel = document.createElement('section'); panel.id = 'servicios'; panel.setAttribute('aria-label', t('Servicios'));
vista.append(panel);
let todas = false;
function lista(k) {
  const nueva = cat !== k; cat = k; if (nueva) todas = false;
  const [n, ico, col, enl, nota] = CATS[k], o = ORIGEN.get(), P = window.PUEBLOS;
  const l = DE[k].l.map(p => [km(o, p), p]).sort((a, b) => (b[1].top && k === 'bus' ? 1 : 0) - (a[1].top && k === 'bus' ? 1 : 0) || a[0] - b[0]), corta = todas ? l : l.slice(0, 20);
  panel.innerHTML = `<div class="srvCab"><button class="fRed" data-menu aria-label="${t('Volver')}">${ICO('chevron-left')}</button><h2>${t(n)}</h2><button class="fRed" data-cerrar aria-label="${t('Cerrar')}">${ICO('x')}</button></div>
    ${enl ? `<div class="srvEnl">${enl.map(([a, u]) => `<a href="${esc(u)}"${/^tel:/.test(u) ? '' : ' target="_blank" rel="noopener"'}>${ICO(/^tel:/.test(u) ? 'phone' : k === 'aero' ? 'plane' : 'clock')} ${t(a)}</a>`).join('')}</div>` : ''}
    ${nota ? `<p class="note">${t(nota)}</p>` : ''}
    <label class="srvDe"><span>${t('Cerca de')}</span><select><option value="gps"${o.gps ? ' selected' : ''}>${t('Mi ubicación')}</option>${P.map((x, i) => `<option value="${i}"${!o.gps && x.nombre === o.nombre ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
    <div class="srvLis">${corta.map(([d, p]) => `<button data-i="${TODO.indexOf(p)}"><i style="background:${col}">${ICO(icoDe(p))}</i><div><b>${esc(nombre(p))}</b><span>${esc(p.pu)}${p.d ? ' · ' + esc(p.d) : ''}</span></div><em>${fmt(d)}</em></button>`).join('')}</div>
    ${l.length > corta.length ? `<button class="btn alt" data-todas>${t('Ver todo')} (${l.length})</button>` : ''}`;
  panel.querySelector('select').onchange = async e => {
    if (e.target.value === 'gps') await ORIGEN.gps(); else ORIGEN.set({ ...P[+e.target.value] });
    if (cat === k) lista(k);
  };
  ver();
  if (nueva) { panel.scrollTop = 0; pintarPuntos(); A.verIsla(); }
}
const abierto = () => vista.classList.contains('conServ');
function ver() { vista.classList.add('conServ'); vista.classList.toggle('conCat', !!cat); }
function cerrar(quieto) {
  if (!abierto()) return;
  const habia = cat; cat = null; vista.classList.remove('conServ', 'conCat'); pintarPuntos();
  if (!quieto) { map.closePopup(); if (habia && !A.S.zona) A.verIsla(); }
}
const abrirLista = k => { hoja.classList.add('min'); map.closePopup(); lista(k); };
panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('cerrar' in b.dataset) cerrar();
  else if ('menu' in b.dataset) { cerrar(); CAPAS.abrir('serv'); }
  else if ('todas' in b.dataset) { todas = true; lista(cat); }
  else if (b.dataset.i) { const p = TODO[+b.dataset.i]; map.setView([p.lat, p.lon], 15, { animate: false }); pintarPuntos(); abrir(p); }
});
// Si se abre una zona o un plan, Servicios se cierra
new MutationObserver(() => { if (!hoja.classList.contains('min')) cerrar(true); }).observe(hoja, { attributes: true, attributeFilter: ['class'] });
window.verServicios = k => { A.ir('mapa'); k && CATS[k] ? abrirLista(k) : CAPAS.abrir('serv'); };
}
